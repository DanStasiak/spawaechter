"""The guardian: follows every tub, books its power and warns.

It never switches anything.
"""

from __future__ import annotations

import logging
import secrets
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any

import voluptuous as vol
from homeassistant.components.recorder import get_instance, statistics
from homeassistant.const import UnitOfTemperature
from homeassistant.core import Event, HomeAssistant, State, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import TemperatureConverter

from .const import (
    CARE,
    COLD_AFTER,
    DAYS_KEPT,
    DEAD_AFTER,
    DOMAIN,
    EVENT_WARNING,
    FAIR,
    GONE_AFTER,
    GOOD,
    LOG_DAYS,
    MAX_LOG,
    MAX_TUBS,
    NORMAL_FAULTS,
    PAGES,
    POOR,
    REAL_RUN,
    SILENT_AFTER,
    STORAGE_VERSION,
    UNKNOWN,
    WARNINGS,
)
from .notify import async_send, say
from .tubs import SETTINGS, slug, tub_checked

_LOGGER = logging.getLogger(__name__)
TICK = timedelta(seconds=30)
SAVE_DELAY = 5
SAVE_EVERY = timedelta(minutes=10)
# A run must last this long to count, and be over this long to end.
SETTLE = timedelta(seconds=60)
# Without a reading for longer than this nothing is added up.
LONGEST_STEP = 300
BACK_DAYS = 60
FREEZING = 3  # °C
# A meter that normally speaks often and then says nothing new is stuck. How often it
# speaks is learned for a day; a meter that is quieter than this is never judged.
STUCK_AFTER = 3600
STUCK_FACTOR = 4
STUCK_LIMIT = 12 * 3600
STUCK_COUNT = 100
GONE = ("unknown", "unavailable", "")
WATT = {"mW": 0.001, "W": 1, "kW": 1000, "MW": 1e6}
KWH = {"Wh": 0.001, "kWh": 1, "MWh": 1000}


class SpaError(ServiceValidationError):
    """A request that is refused. `code` goes to the page."""

    def __init__(self, code: str, message: str | None = None) -> None:
        """Keep the code next to the text."""
        super().__init__(message or code)
        self.code = code


def as_float(value: Any) -> float | None:
    """A finite number, or None."""
    try:
        out = float(value)
    except (TypeError, ValueError):
        return None
    return out if out == out and abs(out) != float("inf") else None


def number(state: State | None, units: dict[str, float] | None = None) -> float | None:
    """The state as a number in our unit, or None."""
    if state is None or state.state in GONE:
        return None
    value = as_float(state.state)
    if value is None or units is None:
        return value
    return value * units.get(state.attributes.get("unit_of_measurement") or "", 1)


def when(text: str | None) -> datetime | None:
    """Read a stored time."""
    return dt_util.parse_datetime(text) if text else None


def _day() -> dict[str, Any]:
    return {"kwh": 0.0, "own": 0.0, "cost": 0.0, "minutes": 0.0}


class Guard:
    """All tubs, what they used and their warnings."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Prepare an empty guardian."""
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(
            hass, STORAGE_VERSION, DOMAIN, private=True
        )
        self.tubs: dict[str, dict[str, Any]] = {}
        self.settings: dict[str, Any] = SETTINGS({})
        # One row per run of pump or heater
        self.log: list[dict[str, Any]] = []
        # Use per tub and day
        self.days: dict[str, dict[str, dict[str, Any]]] = {}
        # What must survive a restart: last run, meter, water, fault
        self.mem: dict[str, dict[str, Any]] = {}
        self.warnings: dict[str, list[str]] = {}
        self.low_soon: float | None = None
        self.energy_price: float | None = None
        self.admin_only = False
        self._last: dict[str, tuple[datetime, float | None, float]] = {}
        self._open: dict[str, list[float]] = {}
        self._since: dict[tuple[str, str], datetime] = {}
        self._beat: dict[str, datetime | None] = {}
        self._stuck: set[str] = set()
        self._begin: dict[str, dict[str, Any]] = {}
        # Mean temperature outside of the last days
        self.outs: dict[str, float] = {}
        self._dirty = False
        self._saved = dt_util.utcnow()
        self._listeners: list[Callable[[bool], None]] = []
        self._stops: list[Callable[[], None]] = []
        self._unfollow: Callable[[], None] | None = None

    # ---- life cycle ----

    async def async_load(self) -> None:
        """Read everything from disk."""
        data = await self._store.async_load() or {}
        for key, tub in (data.get("tubs") or {}).items():
            try:
                self.tubs[key] = tub_checked(tub)
            except vol.Invalid as err:
                _LOGGER.error("Tub %s could not be read: %s", key, err)
        try:
            self.settings = SETTINGS(data.get("settings") or {})
        except vol.Invalid as err:
            _LOGGER.error("The settings could not be read: %s", err)
        self.log = [r for r in data.get("log") or [] if isinstance(r, dict)]
        self.days = dict(data.get("days") or {})
        self.mem = {k: dict((data.get("mem") or {}).get(k) or {}) for k in self.tubs}

    def _data(self) -> dict[str, Any]:
        return {
            "tubs": self.tubs,
            "settings": self.settings,
            "log": self.log,
            "days": self.days,
            "mem": self.mem,
        }

    @callback
    def save(self) -> None:
        """Write soon."""
        self._dirty, self._saved = False, dt_util.utcnow()
        self._store.async_delay_save(self._data, SAVE_DELAY)

    async def async_flush(self) -> None:
        """Write now."""
        await self._store.async_save(self._data())

    async def async_start(self) -> None:
        """Begin to watch."""
        for key in self.tubs:
            self._catch_up(key)
        self._follow()
        self._stops = [
            async_track_time_interval(
                self.hass, self.async_tick, TICK, cancel_on_shutdown=True
            ),
            async_track_time_interval(
                self.hass, self.async_look, timedelta(hours=1), cancel_on_shutdown=True
            ),
            async_call_later(self.hass, 20, self.async_look),
        ]
        await self.async_look()
        self.async_tick()
        self.tell(True)

    @callback
    def stop_watching(self) -> None:
        """Let go of all listeners."""
        for stop in self._stops:
            stop()
        self._stops = []
        if self._unfollow:
            self._unfollow()
            self._unfollow = None

    @callback
    def listen(self, listener: Callable[[bool], None]) -> Callable[[], None]:
        """Call `listener(log_changed)` on every change."""
        self._listeners.append(listener)

        @callback
        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    @callback
    def tell(self, log: bool = False) -> None:
        """Tell the page and the entities."""
        for listener in [*self._listeners, *self.hass.data.get(PAGES, ())]:
            listener(log)

    @callback
    def _follow(self) -> None:
        if self._unfollow:
            self._unfollow()
        ids: dict[str, set[str]] = {}
        for key, tub in self.tubs.items():
            for name in ("power", "energy", "climate", "water", "fault"):
                if tub[name]:
                    ids.setdefault(tub[name], set()).add(key)
        if grid := self.settings["grid"]:
            ids.setdefault(grid, set()).update(self.tubs)

        @callback
        def changed(event: Event) -> None:
            for key in ids.get(event.data["entity_id"], ()):
                if key in self.tubs:
                    self._sample(key)
            self.check()
            self.tell()

        self._unfollow = (
            async_track_state_change_event(self.hass, list(ids), changed)
            if ids
            else None
        )

    @callback
    def async_tick(self, _now: Any = None) -> None:
        """Every half minute, also when no reading changes."""
        for key in self.tubs:
            self._sample(key)
        self.check()
        if self._dirty and dt_util.utcnow() - self._saved > SAVE_EVERY:
            self.save()
        self.tell()

    async def async_look(self, _now: Any = None) -> None:
        """Price of the Energy dashboard and the coldest hour of the next day."""
        self.energy_price = None
        if "energy" in self.hass.config.components:
            # Imported here: Home Assistant can run without it.
            from homeassistant.components.energy.data import async_get_manager

            data = (await async_get_manager(self.hass)).data or {}
            for source in data.get("energy_sources", []):
                if source.get("type") != "grid":
                    continue
                for flow in [source, *(source.get("flow_from") or [])]:
                    fixed = as_float(flow.get("number_energy_price"))
                    live = number(
                        self.hass.states.get(flow.get("entity_energy_price") or "")
                    )
                    if self.energy_price is None:
                        self.energy_price = live if live is not None else fixed
        await self._look_outside()
        self.low_soon = None
        weather = self.settings["weather"]
        if weather and self.hass.states.get(weather):
            try:
                answer = await self.hass.services.async_call(
                    "weather",
                    "get_forecasts",
                    {"entity_id": weather, "type": "hourly"},
                    blocking=True,
                    return_response=True,
                )
                rows = (answer or {}).get(weather, {}).get("forecast") or []
                end = dt_util.utcnow() + timedelta(hours=24)
                lows = [
                    t
                    for r in rows
                    if (at := when(r.get("datetime")))
                    and at <= end
                    and (t := as_float(r.get("temperature"))) is not None
                ]
                self.low_soon = min(lows) if lows else None
            except HomeAssistantError as err:
                _LOGGER.debug("No forecast: %s", err)
        self.check()
        self.tell()

    async def _look_outside(self) -> None:
        """How cold each of the last days was."""
        entity = self.settings["outside"]
        if not entity:
            self.outs = {}
            return
        try:
            rows = await get_instance(self.hass).async_add_executor_job(
                statistics.statistics_during_period,
                self.hass,
                dt_util.start_of_local_day() - timedelta(days=BACK_DAYS),
                None,
                {entity},
                "day",
                None,
                {"mean"},
            )
        except Exception:  # noqa: BLE001 - only a bonus
            _LOGGER.debug("No temperatures of the past", exc_info=True)
            return
        self.outs = {
            dt_util.as_local(dt_util.utc_from_timestamp(r["start"]))
            .date()
            .isoformat(): round(r["mean"], 1)
            for r in rows.get(entity, [])
            if r.get("mean") is not None
        }

    # ---- readings ----

    def power(self, tub: dict[str, Any]) -> float | None:
        """Watts right now. A stuck meter has none."""
        if not tub["power"] or tub["power"] in self._stuck:
            return None
        return number(self.hass.states.get(tub["power"]), WATT)

    @callback
    def _pulse(self, tub: dict[str, Any], mem: dict[str, Any], now: datetime) -> None:
        """Learn how often the meter speaks and notice when it is stuck."""
        meter = tub["power"]
        state = self.hass.states.get(meter) if meter else None
        if state is None or state.state in GONE:
            self._beat.pop(meter, None)
            self._stuck.discard(meter)
            return
        beat = mem.setdefault("beat", {"since": now.isoformat(), "n": 0, "longest": 0})
        last, self._beat[meter] = self._beat.get(meter), state.last_reported
        since = when(beat["since"]) or now
        learned = (
            beat["n"] >= STUCK_COUNT
            and now - since >= timedelta(days=1)
            and beat["longest"] * STUCK_FACTOR <= STUCK_LIMIT
        )
        if last is not None and last != state.last_reported:
            gap = (state.last_reported - last).total_seconds()
            if learned:
                # One long silence must not become the new normal at once.
                gap = min(gap, 2 * max(beat["longest"], STUCK_AFTER / STUCK_FACTOR))
            beat["n"] += 1
            beat["longest"] = max(beat["longest"], gap)
            today = dt_util.now().date().isoformat()
            if beat.get("day") != today:
                beat["day"], beat["longest"] = today, beat["longest"] * 0.9
        quiet = (now - state.last_reported).total_seconds()
        limit = max(STUCK_AFTER, beat["longest"] * STUCK_FACTOR)
        if learned and quiet > limit:
            self._stuck.add(meter)
        else:
            self._stuck.discard(meter)

    def water(self, tub: dict[str, Any]) -> float | None:
        """Temperature of the water. Many tubs only know it while the pump runs."""
        if tub["water"]:
            return number(self.hass.states.get(tub["water"]))
        state = self.hass.states.get(tub["climate"]) if tub["climate"] else None
        if state is None or state.state in GONE:
            return None
        return as_float(state.attributes.get("current_temperature"))

    def outside(self) -> float | None:
        """The sensor, else the weather."""
        if entity := self.settings["outside"]:
            return number(self.hass.states.get(entity))
        state = self.hass.states.get(self.settings["weather"] or "")
        return as_float(state.attributes.get("temperature")) if state else None

    def freezing(self) -> bool:
        """It is freezing or close to it, now or within a day."""
        line = TemperatureConverter.convert(
            FREEZING, UnitOfTemperature.CELSIUS, self.hass.config.units.temperature_unit
        )
        return any(t is not None and t <= line for t in (self.outside(), self.low_soon))

    def price(self) -> float | None:
        """What a kWh from the grid costs."""
        if entity := self.settings["price_from"]:
            state = self.hass.states.get(entity)
            value = number(state)
            if value is not None:
                unit = (state.attributes.get("unit_of_measurement") or "").lower()
                return value / 100 if unit.startswith(("ct", "c/", "cent")) else value
        if self.settings["price"] is not None:
            return self.settings["price"]
        return self.energy_price

    def own_share(self, watts: float | None) -> float:
        """How much of the tub is covered by sun or battery, from 0 to 1.

        The tub counts as the last device that was switched on: only what the
        house does not draw from the grid is its own power.
        """
        if not watts or watts <= 0 or not self.settings["grid"]:
            return 0.0
        grid = number(self.hass.states.get(self.settings["grid"]), WATT)
        if grid is None:
            return 0.0
        if self.settings["grid_flip"]:
            grid = -grid
        return min(1.0, max(0.0, (watts - max(0.0, grid)) / watts))

    # ---- adding up ----

    @callback
    def _sample(self, key: str) -> None:
        tub, mem, now = self.tubs[key], self.mem.setdefault(key, {}), dt_util.utcnow()
        self._pulse(tub, mem, now)
        watts = self.power(tub)
        before = self._last.get(key)
        self._last[key] = (now, watts, self.own_share(watts))
        used = own = 0.0
        if before and before[1] is not None:
            hours = min((now - before[0]).total_seconds(), LONGEST_STEP) / 3600
            used = max(0.0, before[1]) / 1000 * hours
            own = used * before[2]
            if before[1] >= tub["run_w"]:
                self._today(key)["minutes"] += hours * 60
        if tub["energy"]:
            pending = self._open.setdefault(key, [0.0, 0.0])
            pending[0] += used
            pending[1] += own
            meter = number(self.hass.states.get(tub["energy"]), KWH)
            if meter is not None:
                last = mem.get("meter")
                mem["meter"] = meter
                step = 0.0 if last is None else meter - last
                if step < 0:  # The meter began again at zero.
                    step = meter if meter < 5 else 0.0
                if 0 < step < 200:
                    share = pending[1] / pending[0] if pending[0] > 0 else 0.0
                    self._book(key, step, step * share)
                    self._open[key] = [0.0, 0.0]
        elif used:
            self._book(key, used, own)
        self._runs(key, tub, mem, watts, now)
        if (temp := self.water(tub)) is not None:
            mem["temp"], mem["temp_at"] = temp, now.isoformat()
            if row := self.open_run(key):
                if row["temp_from"] is None:
                    row["temp_from"], row["temp_since"] = temp, now.isoformat()
                row["temp_to"] = temp
        self._read_fault(tub, mem)
        self._dirty = True

    def _today(self, key: str) -> dict[str, Any]:
        days = self.days.setdefault(key, {})
        name = dt_util.now().date().isoformat()
        if name not in days:
            days[name] = _day()
            for old in sorted(days)[:-DAYS_KEPT]:
                del days[old]
        return days[name]

    @callback
    def _book(self, key: str, kwh: float, own: float) -> None:
        cost = (kwh - own) * (self.price() or 0) + own * self.settings["own_price"]
        rows = [self._today(key)]
        if run := self.open_run(key):
            rows.append(run)
        for row in rows:
            # From here on the day is measured and no longer only looked up.
            row.pop("past", None)
            row["kwh"] += kwh
            row["own"] += own
            row["cost"] += cost

    def open_run(self, key: str) -> dict[str, Any] | None:
        """The run that is going on."""
        for row in reversed(self.log):
            if row["tub"] == key:
                return row if row["end"] is None else None
        return None

    @callback
    def _runs(
        self,
        key: str,
        tub: dict[str, Any],
        mem: dict[str, Any],
        watts: float | None,
        now: datetime,
    ) -> None:
        if not tub["power"]:
            return
        row = self.open_run(key)
        if watts is not None and watts >= tub["run_w"]:
            self._since.pop((key, "quiet"), None)
            if (key, "busy") not in self._since:
                # What the first minute uses belongs to the run as well.
                self._begin[key] = dict(self._today(key))
            since = self._since.setdefault((key, "busy"), now)
            if row is None and now - since >= SETTLE:
                begin, today = self._begin.get(key, {}), self._today(key)
                first = {
                    k: max(0.0, today[k] - begin.get(k, today[k]))
                    for k in ("kwh", "own", "cost")
                }
                row = {
                    "id": secrets.token_hex(4),
                    "tub": key,
                    "start": since.isoformat(),
                    "end": None,
                    **first,
                    "peak": watts,
                    "temp_from": None,
                    "temp_to": None,
                }
                self.log.append(row)
                self._trim()
                self.tell(True)
            if row is not None:
                row["peak"] = max(row["peak"], watts)
                mem["seen_run"] = now.isoformat()
                if self._real(row, now):
                    mem["last_run"] = now.isoformat()
            return
        if watts is not None and watts >= tub["dead_w"]:
            # What it takes to stand by, slowly learned
            old = mem.get("rest_w")
            mem["rest_w"] = watts if old is None else old + (watts - old) * 0.01
        self._since.pop((key, "busy"), None)
        if row is None:
            self._since.pop((key, "quiet"), None)
            return
        since = self._since.setdefault((key, "quiet"), now)
        # Without a reading the end is not known yet, so wait longer.
        if now - since >= (SETTLE if watts is not None else timedelta(minutes=10)):
            row["end"] = since.isoformat()
            if self._real(row, since):
                mem["last_run"] = row["end"]
            if rate := self.heat_rate(row, since):
                old = mem.get("rate")
                mem["rate"] = round(rate if old is None else (old + rate) / 2, 2)
            self._since.pop((key, "quiet"), None)
            self.save()
            self.tell(True)

    @callback
    def _catch_up(self, key: str) -> None:
        """After a restart: end a run that is over by now."""
        tub, mem = self.tubs[key], self.mem.setdefault(key, {})
        row = self.open_run(key)
        if row is None:
            return
        watts = self.power(tub)
        if watts is not None and watts < tub["run_w"]:
            row["end"] = max(mem.get("seen_run") or "", row["start"])

    @staticmethod
    def _real(row: dict[str, Any], until: datetime) -> bool:
        """Long enough to warm the pipes."""
        start = when(row["start"])
        return bool(start) and until - start >= timedelta(minutes=REAL_RUN)

    @staticmethod
    def heat_rate(row: dict[str, Any], until: datetime) -> float | None:
        """Degrees per hour of a run that really heated."""
        since = when(row.get("temp_since"))
        if since is None or row["temp_to"] is None or row["peak"] < 1000:
            return None
        rise, hours = row["temp_to"] - row["temp_from"], until - since
        if rise < 1.5 or hours < timedelta(minutes=20):
            return None
        return rise / (hours.total_seconds() / 3600)

    def usual(self, key: str) -> str | None:
        """The time of day at which it runs by itself, if it is regular."""
        line = dt_util.utcnow() - timedelta(days=8)
        days: dict[str, list[int]] = {}
        for row in self.log:
            start, end = when(row["start"]), when(row["end"])
            if row["tub"] != key or not start or not end or start < line:
                continue
            if end - start >= timedelta(minutes=20):
                local = dt_util.as_local(start)
                days.setdefault(local.date().isoformat(), []).append(
                    # A run is seen a little late.
                    local.hour * 60 + local.minute
                )
        best: list[int] = []
        for at in (m for row in days.values() for m in row):
            near = [
                close[0]
                for row in days.values()
                if (close := [m for m in row if abs(m - at) <= 20])
            ]
            if len(near) > len(best):
                best = near
        if len(best) < 3 or len(best) < len(days) * 0.6:
            return None
        middle = round(sorted(best)[len(best) // 2] / 5) * 5 % 1440
        return f"{middle // 60:02d}:{middle % 60:02d}"

    def warm_at(self, key: str, tub: dict[str, Any]) -> str | None:
        """When the water reaches its target, while it heats."""
        climate = self.hass.states.get(tub["climate"]) if tub["climate"] else None
        water, row = self.water(tub), self.open_run(key)
        if climate is None or water is None or row is None:
            return None
        target = as_float(climate.attributes.get("temperature"))
        watts = self.power(tub) or 0
        if target is None or target - water < 0.5 or watts < 1000:
            return None
        now = dt_util.utcnow()
        rate = self.heat_rate(row, now) or self.mem.get(key, {}).get("rate")
        if not rate or (hours := (target - water) / rate) > 72:
            return None
        return (now + timedelta(hours=hours)).isoformat()

    # ---- care ----

    def care(self, key: str) -> list[dict[str, Any]]:
        """Filter and water: when it was done and when it is due."""
        done, out = self.mem.get(key, {}).get("care") or {}, []
        for kind, field in CARE.items():
            if not (days := self.tubs[key][field]):
                continue
            last = dt_util.parse_date(done.get(kind) or "")
            due = last + timedelta(days=days) if last else None
            out.append(
                {
                    "id": kind,
                    "last": last.isoformat() if last else None,
                    "due": due.isoformat() if due else None,
                    "late": bool(due) and due <= dt_util.now().date(),
                }
            )
        return out

    @callback
    def care_done(self, key: str, kind: str, day: str | None) -> str | None:
        """Note a day, or take it back. Returns what was there before."""
        if key not in self.tubs:
            raise SpaError("not_found")
        care = self.mem.setdefault(key, {}).setdefault("care", {})
        before = care.pop(kind, None)
        if day:
            care[kind] = day
        self.save()
        self.tell()
        return before

    # ---- messages ----

    def _message(self, key: str, kinds: list[str], extra: str = "") -> str:
        """What the phone shows."""
        tub, mem = self.tubs[key], self.mem.get(key, {})
        fault = str((mem.get("fault") or {}).get("kind") or "").replace("_", " ")
        lines = [f"{tub['name']} {say(self.hass, k, fault=fault)}" for k in kinds]
        if extra:
            lines.append(say(self.hass, extra))
        unit, facts = self.hass.config.units.temperature_unit, []
        if mem.get("temp") is not None:
            facts.append(f"{say(self.hass, 'water')} {mem['temp']:g} {unit}")
        if (out := self.outside()) is not None:
            facts.append(f"{say(self.hass, 'outside')} {out:g} {unit}")
        if facts:
            lines.append(", ".join(facts) + ".")
        if self.freezing() and any(k in WARNINGS for k in kinds):
            lines.append(say(self.hass, "frost"))
        return "\n".join(lines)

    def _send(self, key: str, kinds: list[str], extra: str = "") -> None:
        if targets := self.settings["notify"]:
            self.hass.async_create_task(
                async_send(self.hass, targets, self._message(key, kinds, extra))
            )

    def _over(self, key: str, warning: str) -> bool:
        """It is really over, and not only not seen yet after a restart."""
        tub, mem = self.tubs[key], self.mem.get(key, {})
        if tub["empty"]:
            return True
        watts = self.power(tub)
        if warning == "no_power":
            return not tub["power"] or (watts is not None and watts >= tub["dead_w"])
        if warning == "meter_silent":
            return not tub["power"] or watts is not None
        if warning == "tub_gone":
            climate = self.hass.states.get(tub["climate"]) if tub["climate"] else None
            return not tub["climate"] or (climate and climate.state not in GONE)
        if warning == "missed":
            last = when(mem.get("last_run"))
            gap = timedelta(hours=tub["max_gap"])
            return bool(last) and dt_util.utcnow() - last <= gap
        return not mem.get(warning)

    @callback
    def _speak(self, key: str, found: list[str]) -> None:
        """Tell each thing once, remind once a day, and say when it is over."""
        mem = self.mem[key]
        told, now = list(mem.get("told") or []), dt_util.now()
        today = now.date().isoformat()
        if new := [w for w in found if w not in told]:
            self._send(key, new)
            mem["told"], mem["reminded"] = told + new, today
            self.save()
            return
        if gone := [w for w in told if w not in found and self._over(key, w)]:
            mem["told"] = [w for w in told if w not in gone]
            if not mem["told"]:
                if self.settings["notify_clear"] and not self.tubs[key]["empty"]:
                    self._send(key, ["clear"])
            self.save()
            return
        if f"{now:%H:%M}" < self.settings["remind_at"] or mem.get("reminded") == today:
            return
        late = [c for c in self.care(key) if c["late"]]
        fresh = [
            c for c in late if (mem.get("care_told") or {}).get(c["id"]) != c["due"]
        ]
        open_ = found if self.settings["remind"] else []
        if (open_ or fresh) and not self.tubs[key]["empty"]:
            self._send(
                key, [*open_, *(c["id"] for c in fresh)], "still" if open_ else ""
            )
            mem["care_told"] = {
                **(mem.get("care_told") or {}),
                **{c["id"]: c["due"] for c in fresh},
            }
        mem["reminded"] = today
        self.save()

    async def async_test(self, targets: list[str]) -> list[str]:
        """Send a test message. Returns who was not reached."""
        try:
            targets = SETTINGS({"notify": targets})["notify"]
        except vol.Invalid as err:
            raise SpaError("invalid", str(err)) from err
        if not targets:
            raise SpaError("no_target")
        key = next(iter(self.tubs), None)
        name = self.tubs[key]["name"] if key else "Spawächter"
        return await async_send(self.hass, targets, f"{name} {say(self.hass, 'test')}")

    def _trim(self) -> None:
        line = (dt_util.utcnow() - timedelta(days=LOG_DAYS)).isoformat()
        self.log = [r for r in self.log if r["start"] >= line][-MAX_LOG:]

    @callback
    def _read_fault(self, tub: dict[str, Any], mem: dict[str, Any]) -> None:
        state = self.hass.states.get(tub["fault"]) if tub["fault"] else None
        if state is None or state.state in GONE:
            return
        if state.domain == "event":
            # The state is the time of the message. The same time again is no news.
            if mem.get("fault_state") == state.state:
                return
            first = "fault_state" not in mem
            mem["fault_state"] = state.state
            kind = state.attributes.get("event_type") or "unknown"
            if first or kind in NORMAL_FAULTS:
                return
            mem["fault"] = {"kind": kind, "at": state.state}
            return
        if state.state == "on":
            if (mem.get("fault") or {}).get("kind") != "on":
                mem["fault"] = {"kind": "on", "at": state.last_changed.isoformat()}
        else:
            mem.pop("fault", None)

    # ---- judging ----

    def _held(self, key: str, name: str, on: bool, minutes: float) -> bool:
        if not on:
            self._since.pop((key, name), None)
            return False
        now = dt_util.utcnow()
        return now - self._since.setdefault((key, name), now) >= timedelta(
            minutes=minutes
        )

    def severity(self, warning: str) -> str:
        """Some things only matter much while it freezes."""
        return WARNINGS[warning][1 if self.freezing() else 0]

    def level(self, key: str) -> str:
        """The face of the guardian for one tub."""
        found = {self.severity(w) for w in self.warnings.get(key, ())}
        if found:
            return POOR if POOR in found else FAIR
        tub = self.tubs[key]
        if tub["empty"]:
            return GOOD
        seen = self.power(tub) is not None or self.water(tub) is not None
        return GOOD if seen else UNKNOWN

    @callback
    def check(self) -> None:
        """Look at every tub and speak up about news."""
        now = dt_util.utcnow()
        for key, tub in self.tubs.items():
            mem, found = self.mem.setdefault(key, {}), []
            watts = self.power(tub)
            dead = self._held(
                key, "no_power", watts is not None and watts < tub["dead_w"], DEAD_AFTER
            )
            silent = self._held(
                key, "silent", bool(tub["power"]) and watts is None, SILENT_AFTER
            )
            if dead:
                found.append("no_power")
            if silent:
                found.append("meter_silent")
            if tub["power"] and not dead and watts is not None:
                last = when(mem.setdefault("last_run", now.isoformat()))
                if (
                    last
                    and watts < tub["run_w"]
                    and now - last > timedelta(hours=tub["max_gap"])
                ):
                    found.append("missed")
            temp = self.water(tub)
            if self._held(
                key, "cold", temp is not None and temp < tub["cold"], COLD_AFTER
            ):
                mem["cold"] = True
            elif temp is not None and temp >= tub["cold"]:
                mem.pop("cold", None)
            if mem.get("cold"):
                found.append("cold")
            if mem.get("fault"):
                found.append("fault")
            climate = self.hass.states.get(tub["climate"]) if tub["climate"] else None
            if self._held(
                key,
                "gone",
                bool(tub["climate"]) and (climate is None or climate.state in GONE),
                GONE_AFTER,
            ):
                found.append("tub_gone")
            if tub["empty"]:
                found = []
            for warning in found:
                if warning not in self.warnings.get(key, ()):
                    self.hass.bus.async_fire(
                        EVENT_WARNING,
                        {
                            "tub": key,
                            "name": tub["name"],
                            "warning": warning,
                            "level": self.severity(warning),
                        },
                    )
            self.warnings[key] = found
            self._speak(key, found)

    # ---- changes from the page ----

    async def async_save_tub(self, key: str | None, data: dict[str, Any]) -> str:
        """Add or change a tub."""
        if key is not None and key not in self.tubs:
            raise SpaError("not_found")
        if key is None and len(self.tubs) >= MAX_TUBS:
            raise SpaError("too_many")
        try:
            tub = tub_checked(data)
        except vol.Invalid as err:
            text = str(err)
            code = next((c for c in ("dead_run", "nothing_linked") if c in text), None)
            raise SpaError(code or "invalid", text) from err
        old = self.tubs.get(key) if key else None
        key = key or slug(tub["name"], self.tubs)
        mem = self.mem.setdefault(key, {})
        if old and old["energy"] != tub["energy"]:
            mem.pop("meter", None)
        if old and old["fault"] != tub["fault"]:
            mem.pop("fault_state", None)
            mem.pop("fault", None)
        if old is None or old["power"] != tub["power"]:
            mem.pop("last_run", None)
            mem.pop("beat", None)
            if (row := self.open_run(key)) is not None:
                row["end"] = dt_util.utcnow().isoformat()
        self._last.pop(key, None)
        self._open.pop(key, None)
        self._since = {k: v for k, v in self._since.items() if k[0] != key}
        self.tubs[key] = tub
        try:
            await self._look_back(key, tub)
        except Exception:  # noqa: BLE001 - the past is only a bonus
            _LOGGER.exception("The past of %s could not be read", key)
        self._follow()
        self._sample(key)
        self.check()
        self.save()
        self.tell(True)
        return key

    async def _look_back(self, key: str, tub: dict[str, Any]) -> None:
        """Fill the days before from the statistics of Home Assistant."""
        source = tub["energy"] or tub["power"]
        if not source:
            return
        now = dt_util.now()
        midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
        kinds = {"change"} if tub["energy"] else {"mean"}
        recorder = get_instance(self.hass)
        rows = await recorder.async_add_executor_job(
            statistics.statistics_during_period,
            self.hass,
            midnight - timedelta(days=BACK_DAYS),
            None,
            {source},
            "day",
            {"energy": "kWh", "power": "W"},
            kinds,
        )
        days, price = self.days.setdefault(key, {}), self.price() or 0
        for row in rows.get(source, []):
            start = dt_util.as_local(dt_util.utc_from_timestamp(row["start"]))
            name = start.date().isoformat()
            if name in days:
                continue
            if tub["energy"]:
                kwh = row.get("change")
            else:
                hours = min(24, (now - start).total_seconds() / 3600)
                kwh = None if row.get("mean") is None else row["mean"] / 1000 * hours
            if kwh is None or not 0 <= kwh < 500:
                continue
            # What came from the sun is not known for the past.
            days[name] = {**_day(), "kwh": kwh, "cost": kwh * price, "past": True}
        if tub["power"] and "last_run" not in self.mem[key]:
            hours = await recorder.async_add_executor_job(
                statistics.statistics_during_period,
                self.hass,
                now - timedelta(days=3),
                None,
                {tub["power"]},
                "hour",
                {"power": "W"},
                {"max"},
            )
            busy = [
                r["end"]
                for r in hours.get(tub["power"], [])
                if (r.get("max") or 0) >= tub["run_w"]
            ]
            if busy:
                at = min(dt_util.utc_from_timestamp(busy[-1]), dt_util.utcnow())
                self.mem[key]["last_run"] = at.isoformat()

    @callback
    def delete_tub(self, key: str) -> None:
        """Remove a tub with its log and its costs."""
        if key not in self.tubs:
            raise SpaError("not_found")
        del self.tubs[key]
        for store in (self.mem, self.days, self.warnings, self._last, self._open):
            store.pop(key, None)
        self._since = {k: v for k, v in self._since.items() if k[0] != key}
        self.log = [r for r in self.log if r["tub"] != key]
        self._follow()
        self.save()
        self.tell(True)

    async def async_save_settings(self, data: dict[str, Any]) -> None:
        """Price, grid and weather."""
        try:
            self.settings = SETTINGS(data)
        except vol.Invalid as err:
            raise SpaError("invalid", str(err)) from err
        await self.async_look()
        price = self.price() or 0
        for days in self.days.values():
            for row in days.values():
                if row.get("past"):
                    row["cost"] = row["kwh"] * price
        self._follow()
        self.save()
        self.tell(True)

    @callback
    def fault_seen(self, key: str) -> None:
        """A person took care of the message."""
        if key not in self.tubs:
            raise SpaError("not_found")
        mem = self.mem[key]
        mem.pop("fault", None)
        # Whoever clears it knows about it and needs no all-clear.
        mem["told"] = [w for w in mem.get("told") or [] if w != "fault"]
        self.check()
        self.save()
        self.tell()

    # ---- for the page and the entities ----

    def used(self, key: str, days: int) -> dict[str, float]:
        """Sum of today and the days before."""
        first = (dt_util.now().date() - timedelta(days=days - 1)).isoformat()
        rows = [r for d, r in self.days.get(key, {}).items() if d >= first]
        return {k: sum(r[k] for r in rows) for k in ("kwh", "own", "cost", "minutes")}

    def snapshot(self) -> dict[str, Any]:
        """Everything the page shows, without the log."""
        tubs = []
        for key, tub in self.tubs.items():
            mem = self.mem.get(key, {})
            climate = self.hass.states.get(tub["climate"]) if tub["climate"] else None
            attrs = climate.attributes if climate and climate.state not in GONE else {}
            watts = self.power(tub)
            tubs.append(
                {
                    "id": key,
                    "cfg": tub,
                    "level": self.level(key),
                    "warnings": [
                        {"id": w, "level": self.severity(w)}
                        for w in self.warnings.get(key, [])
                    ],
                    "power": watts,
                    "running": watts is not None and watts >= tub["run_w"],
                    "run": self.open_run(key),
                    "own_share": self.own_share(watts),
                    "water": self.water(tub),
                    "temp": mem.get("temp"),
                    "temp_at": mem.get("temp_at"),
                    "target": as_float(attrs.get("temperature")),
                    "heating": attrs.get("hvac_action") == "heating",
                    "target_range": [
                        as_float(attrs.get("min_temp")),
                        as_float(attrs.get("max_temp")),
                        as_float(attrs.get("target_temp_step")) or 0.5,
                    ],
                    "last_run": mem.get("last_run"),
                    "fault": mem.get("fault"),
                    "ai": mem.get("ai"),
                    "usual": self.usual(key),
                    "warm_at": self.warm_at(key, tub),
                    "rest_w": mem.get("rest_w"),
                    "care": self.care(key),
                    "days": self.days.get(key, {}),
                    "used": {str(n): self.used(key, n) for n in (1, 7, 30)},
                }
            )
        return {
            "tubs": tubs,
            "settings": self.settings,
            "price": self.price(),
            "price_auto": self.energy_price,
            "currency": self.hass.config.currency,
            "unit": self.hass.config.units.temperature_unit,
            "outside": self.outside(),
            "low_soon": self.low_soon,
            "freezing": self.freezing(),
            "outs": self.outs,
        }

    def export(self) -> dict[str, Any]:
        """Everything, to keep or to move."""
        return {"app": DOMAIN, "format": 1, **self._data()}
