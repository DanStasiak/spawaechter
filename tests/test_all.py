"""Tests for Spawächter."""

import json
import re
from datetime import timedelta
from pathlib import Path

import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    async_capture_events,
    async_fire_time_changed,
)

from custom_components.spawaechter.const import VERSION
from custom_components.spawaechter.guard import SpaError
from custom_components.spawaechter.tubs import slug

from .conftest import DOMAIN, TUB

KEY = "hot_tub"
ROOT = Path(__file__).parents[1] / "custom_components" / DOMAIN


async def go(hass, freezer, seconds):
    """Let time pass in half minutes."""
    for _ in range(max(1, int(seconds // 30))):
        freezer.tick(timedelta(seconds=30))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done()


def power(hass, value, entity="sensor.tub_power"):
    hass.states.async_set(entity, str(value), {"unit_of_measurement": "W"})


async def test_quiet_tub(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    await go(hass, freezer, 3600)
    assert guard.warnings[KEY] == []
    assert guard.level(KEY) == "good"
    assert hass.states.get("binary_sensor.hot_tub_attention").state == "off"
    assert hass.states.get("sensor.hot_tub_status").state == "good"


async def test_no_power(hass, entry, freezer):
    guard, told = hass.data[DOMAIN], async_capture_events(hass, f"{DOMAIN}_warning")
    power(hass, 0.4)
    await go(hass, freezer, 14 * 60)
    assert guard.warnings[KEY] == []
    await go(hass, freezer, 3 * 60)
    assert guard.warnings[KEY] == ["no_power"]
    assert [e.data["warning"] for e in told] == ["no_power"]
    attrs = hass.states.get("binary_sensor.hot_tub_attention").attributes
    assert attrs["level"] == "poor" and attrs["guardian"] == DOMAIN
    power(hass, 9)
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []


async def test_silent_meter_is_worse_in_frost(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    hass.states.async_set("sensor.tub_power", "unavailable")
    await go(hass, freezer, 17 * 60)
    assert guard.warnings[KEY] == ["meter_silent"]
    assert guard.level(KEY) == "fair"
    hass.states.async_set("sensor.outside", "-2")
    await go(hass, freezer, 60)
    assert guard.level(KEY) == "poor"


async def test_stuck_meter(hass, entry, freezer):
    """A meter that hangs at its last value must not look like a healthy tub."""
    guard = hass.data[DOMAIN]
    guard.tubs[KEY]["max_gap"] = 72
    for n in range(150):
        power(hass, 8 + n % 3)
        freezer.tick(timedelta(minutes=10))
        await go(hass, freezer, 30)
    assert guard.warnings[KEY] == []
    freezer.tick(timedelta(minutes=50))
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []
    freezer.tick(timedelta(minutes=20))
    await go(hass, freezer, 17 * 60)
    assert guard.warnings[KEY] == ["meter_silent"]
    assert guard.power(guard.tubs[KEY]) is None
    power(hass, 9.5)
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []


async def test_missed_run(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    power(hass, 200)
    await go(hass, freezer, 15 * 60)
    power(hass, 9)
    await go(hass, freezer, 5 * 60)
    row = guard.log[-1]
    assert row["end"] and row["peak"] == 200
    minutes = (
        dt_util.parse_datetime(row["end"]) - dt_util.parse_datetime(row["start"])
    ).seconds / 60
    assert 14.5 <= minutes <= 15.5
    freezer.tick(timedelta(hours=25))
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []
    freezer.tick(timedelta(hours=1, minutes=10))
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == ["missed"]
    # A long heating is not a missed run.
    power(hass, 3000)
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []


async def test_short_peak_is_no_run(hass, entry, freezer):
    power(hass, 500)
    await go(hass, freezer, 30)
    power(hass, 9)
    await go(hass, freezer, 120)
    assert hass.data[DOMAIN].log == []


async def test_cold_water_stays_until_it_is_warm(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    hass.states.async_set("climate.tub", "heat", {"current_temperature": 5})
    await go(hass, freezer, 11 * 60)
    assert guard.warnings[KEY] == ["cold"]
    # The pump stops, and with it the reading.
    hass.states.async_set("climate.tub", "heat", {"current_temperature": None})
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == ["cold"]
    hass.states.async_set("climate.tub", "heat", {"current_temperature": 9})
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []


async def test_faults(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []  # The old message is no news.
    hass.states.async_set("event.tub", "unavailable")
    hass.states.async_set(
        "event.tub", "2026-11-01T10:00:00+00:00", {"event_type": "low_flow"}
    )
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []
    hass.states.async_set(
        "event.tub", "2026-12-01T10:00:00+00:00", {"event_type": "priming_mode"}
    )
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []
    hass.states.async_set(
        "event.tub", "2026-12-01T10:05:00+00:00", {"event_type": "heater_dry"}
    )
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == ["fault"]
    assert guard.mem[KEY]["fault"]["kind"] == "heater_dry"
    guard.fault_seen(KEY)
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == []


async def test_gone_and_empty(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    hass.states.async_set("climate.tub", "unavailable")
    await go(hass, freezer, 60)
    freezer.tick(timedelta(hours=6))
    await go(hass, freezer, 60)
    assert guard.warnings[KEY] == ["tub_gone"]
    power(hass, 0)
    await go(hass, freezer, 17 * 60)
    assert guard.warnings[KEY] == ["no_power", "tub_gone"]
    await guard.async_save_tub(KEY, {**TUB, "empty": True})
    await go(hass, freezer, 17 * 60)
    assert guard.warnings[KEY] == []


async def test_cost_with_sun(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    # Half of the 2000 W comes from the grid.
    power(hass, 1000, "sensor.grid")
    power(hass, 2000)
    await go(hass, freezer, 3600)
    used = guard.used(KEY, 1)
    assert used["kwh"] == pytest.approx(2, rel=0.02)
    assert used["own"] == pytest.approx(1, rel=0.02)
    assert used["cost"] == pytest.approx(0.3 + 0.08, rel=0.02)
    assert used["minutes"] == pytest.approx(60, abs=1)
    run = guard.open_run(KEY)
    assert run["kwh"] == pytest.approx(2, rel=0.03)
    state = hass.states.get("sensor.hot_tub_cost_today")
    assert float(state.state) == pytest.approx(0.38, rel=0.03)
    # Feeding in: all of it is your own power.
    power(hass, -300, "sensor.grid")
    assert guard.own_share(2000) == 1
    guard.settings["grid_flip"] = True
    assert guard.own_share(2000) == pytest.approx(0.85)


async def test_energy_meter(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    kwh = {"unit_of_measurement": "kWh"}
    hass.states.async_set("sensor.tub_energy", "100", kwh)
    await guard.async_save_tub(KEY, {**TUB, "energy": "sensor.tub_energy"})
    before = guard.used(KEY, 1)["kwh"]
    hass.states.async_set("sensor.tub_energy", "100.5", kwh)
    await go(hass, freezer, 60)
    assert guard.used(KEY, 1)["kwh"] - before == pytest.approx(0.5)
    # A new meter starts at zero, and a wild jump does not count.
    hass.states.async_set("sensor.tub_energy", "0.2", kwh)
    await go(hass, freezer, 60)
    hass.states.async_set("sensor.tub_energy", "9000", kwh)
    await go(hass, freezer, 60)
    assert guard.used(KEY, 1)["kwh"] - before == pytest.approx(0.7)


async def test_units(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    hass.states.async_set("sensor.tub_power", "2.5", {"unit_of_measurement": "kW"})
    assert guard.power(guard.tubs[KEY]) == 2500
    hass.states.async_set("sensor.price", "31.5", {"unit_of_measurement": "ct/kWh"})
    guard.settings["price_from"] = "sensor.price"
    assert guard.price() == pytest.approx(0.315)


async def test_restart_keeps_everything(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    power(hass, 3000)
    await go(hass, freezer, 10 * 60)
    assert guard.open_run(KEY)
    used = guard.used(KEY, 1)["kwh"]
    power(hass, 9)
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert DOMAIN not in hass.data
    freezer.tick(timedelta(hours=2))
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    guard = hass.data[DOMAIN]
    row = guard.log[-1]
    assert row["end"] and guard.open_run(KEY) is None
    # The two hours without us are not made up.
    assert guard.used(KEY, 1)["kwh"] == pytest.approx(used, rel=0.05)
    assert (
        dt_util.parse_datetime(row["end"]) - dt_util.parse_datetime(row["start"])
    ).seconds < 900


async def test_refusals(hass, entry):
    guard = hass.data[DOMAIN]
    for data, code in (
        ({"name": "X"}, "nothing_linked"),
        ({**TUB, "dead_w": 100, "run_w": 50}, "dead_run"),
        ({**TUB, "name": " "}, "invalid"),
        ({**TUB, "power": "nonsense"}, "invalid"),
    ):
        with pytest.raises(SpaError) as err:
            await guard.async_save_tub(None, data)
        assert err.value.code == code
    with pytest.raises(SpaError):
        await guard.async_save_tub("other", dict(TUB))
    assert slug("Pool für Gäste", {"pool_fuer_gaeste"}) == "pool_fuer_gaeste_2"


async def test_delete(hass, entry):
    guard = hass.data[DOMAIN]
    guard.delete_tub(KEY)
    await hass.async_block_till_done()
    assert hass.states.get("binary_sensor.hot_tub_attention") is None
    assert guard.days == {} and guard.mem == {}


async def test_page(hass, entry, freezer, hass_ws_client):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    await go(hass, freezer, 30)
    data = (await client.receive_json())["event"]
    assert data["tubs"][0]["cfg"]["name"] == "Hot tub"
    assert data["version"] == VERSION and data["can_write"] and data["log"] == []
    json.dumps(data)
    await client.send_json_auto_id({"type": f"{DOMAIN}/export"})
    while (answer := await client.receive_json())["type"] != "result":
        pass
    assert answer["result"]["app"] == DOMAIN


async def test_only_administrators_change(
    hass, entry, hass_ws_client, hass_read_only_access_token
):
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id({"type": f"{DOMAIN}/delete_tub", "tub": KEY})
    assert (await client.receive_json())["error"]["code"] == "unauthorized"


async def test_diagnostics_have_no_names(hass, entry):
    from custom_components.spawaechter.diagnostics import (
        async_get_config_entry_diagnostics,
    )

    text = json.dumps(await async_get_config_entry_diagnostics(hass, entry))
    assert "Hot tub" not in text and "sensor.tub_power" not in text


async def test_ai(hass, entry, freezer):
    from homeassistant.core import SupportsResponse

    from custom_components.spawaechter import ai

    guard, asked = hass.data[DOMAIN], {}
    with pytest.raises(SpaError) as err:
        await ai.async_ask(hass, guard, KEY)
    assert err.value.code == "no_ai"
    answer = {"text": " Heating. ", "tip": ""}

    async def generate(call):
        asked.update(call.data)
        return {"data": answer}

    hass.services.async_register(
        "ai_task", "generate_data", generate, supports_response=SupportsResponse.ONLY
    )
    power(hass, 2000)
    await go(hass, freezer, 5 * 60)
    power(hass, 9)
    await go(hass, freezer, 24 * 3600)
    got = await ai.async_ask(hass, guard, KEY, "de")
    assert got["text"] == "Heating." and guard.snapshot()["tubs"][0]["ai"] == got
    text = asked["instructions"]
    assert "language: German" in text and "Price per kWh from the grid: 0.3 " in text
    assert "about 0.22 kWh a day" in text and "Average per day, last 7 days" in text
    assert "75% own" in text and "sensor." not in text
    answer["text"] = ""
    with pytest.raises(SpaError) as err:
        await ai.async_ask(hass, guard, KEY)
    assert err.value.code == "ai_failed"


async def test_a_short_try_is_no_run_for_the_frost_guard(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    before = guard.mem[KEY]["last_run"]
    power(hass, 200)
    await go(hass, freezer, 3 * 60)
    power(hass, 9)
    await go(hass, freezer, 3 * 60)
    assert guard.log[-1]["end"] and guard.mem[KEY]["last_run"] == before


@pytest.fixture
def post(hass):
    """Two ways to write to somebody: an action and an entity."""
    got = []
    hass.services.async_register("notify", "chat", lambda c: got.append(dict(c.data)))
    hass.services.async_register(
        "notify", "send_message", lambda c: got.append(dict(c.data))
    )
    hass.states.async_set("notify.phone", "unknown")
    return got


async def test_messages(hass, entry, freezer, post):
    guard = hass.data[DOMAIN]
    guard.tubs[KEY]["max_gap"] = 200
    assert await guard.async_test(["notify.chat", "notify.nobody"]) == ["notify.nobody"]
    assert "test message" in post.pop()["message"]
    with pytest.raises(SpaError):
        await guard.async_test([])
    await guard.async_save_settings(
        {**guard.settings, "notify": ["notify.chat", "notify.phone"]}
    )
    hass.states.async_set("sensor.outside", "-2")
    power(hass, 0)
    await go(hass, freezer, 16 * 60)
    assert len(post) == 2 and post[1]["entity_id"] == "notify.phone"
    assert "has no power" in post[0]["message"] and "-2" in post[0]["message"]
    assert "freezing" in post[0]["message"]
    # Not again, also not after a restart of Home Assistant.
    guard._since.clear()
    await go(hass, freezer, 20 * 60)
    assert len(post) == 2
    # The next morning once more
    freezer.tick(timedelta(days=1, hours=9))
    await go(hass, freezer, 60)
    await go(hass, freezer, 60)
    assert len(post) == 4 and "Still open" in post[2]["message"]
    power(hass, 9)
    await go(hass, freezer, 60)
    assert len(post) == 6 and "fine again" in post[4]["message"]


async def test_messages_wait_for_a_silent_meter(hass, entry, freezer, post):
    """After a restart the meter is not there yet. That is no all-clear."""
    guard = hass.data[DOMAIN]
    await guard.async_save_settings({**guard.settings, "notify": ["notify.chat"]})
    guard.mem[KEY]["told"] = ["no_power", "missed"]
    guard.mem[KEY]["last_run"] = "2026-11-01T00:00:00+00:00"
    guard.mem[KEY]["reminded"] = "2026-12-01"
    hass.states.async_set("sensor.tub_power", "unavailable")
    await go(hass, freezer, 60)
    assert post == [] and guard.mem[KEY]["told"] == ["no_power", "missed"]


async def test_clearing_a_fault_needs_no_message(hass, entry, freezer, post):
    guard = hass.data[DOMAIN]
    await guard.async_save_settings({**guard.settings, "notify": ["notify.chat"]})
    hass.states.async_set(
        "event.tub", "2026-12-01T10:05:00+00:00", {"event_type": "low_flow"}
    )
    await go(hass, freezer, 60)
    assert "low flow" in post.pop()["message"]
    guard.fault_seen(KEY)
    await go(hass, freezer, 60)
    assert post == []


async def test_care(hass, entry, freezer, post):
    guard = hass.data[DOMAIN]
    await guard.async_save_settings({**guard.settings, "notify": ["notify.chat"]})
    assert [c["last"] for c in guard.care(KEY)] == [None, None]
    assert guard.care_done(KEY, "filter", "2026-11-02") is None
    care = guard.care(KEY)[0]
    assert care["due"] == "2026-11-30" and care["late"]
    guard.tubs[KEY]["max_gap"] = 200
    freezer.tick(timedelta(days=1, hours=10))
    await go(hass, freezer, 60)
    assert any("filter cleaned" in m["message"] for m in post)
    count = len(post)
    freezer.tick(timedelta(hours=23))
    await go(hass, freezer, 60)
    assert not any("filter" in m["message"] for m in post[count:])
    assert guard.care_done(KEY, "filter", None) == "2026-11-02"
    guard.tubs[KEY]["care_filter"] = 0
    assert [c["id"] for c in guard.care(KEY)] == ["change"]


async def test_usual_time_and_warm_at(hass, entry, freezer):
    guard = hass.data[DOMAIN]
    row = {"tub": KEY, "kwh": 1, "own": 0, "cost": 0, "peak": 2000}
    row |= {"temp_from": None, "temp_to": None}
    for day in ("27", "28", "29"):
        start, end = (f"2026-11-{day}T{h}:0{day[1]}:00+00:00" for h in (12, 14))
        guard.log.append({**row, "id": day, "start": start, "end": end})
        if day == "28":
            assert guard.usual(KEY) is None
    local = dt_util.as_local(dt_util.parse_datetime("2026-11-28T12:08:00+00:00"))
    assert guard.usual(KEY) == f"{local:%H}:10"
    heat = {"temperature": 38, "hvac_action": "heating"}
    power(hass, 3000)
    hass.states.async_set("climate.tub", "heat", {"current_temperature": 30, **heat})
    await go(hass, freezer, 3600)
    assert guard.snapshot()["tubs"][0]["warm_at"] is None
    hass.states.async_set("climate.tub", "heat", {"current_temperature": 32, **heat})
    await go(hass, freezer, 60)
    left = (
        dt_util.parse_datetime(guard.warm_at(KEY, guard.tubs[KEY])) - dt_util.utcnow()
    )
    assert timedelta(hours=2.8) < left < timedelta(hours=3.2)
    power(hass, 9)
    await go(hass, freezer, 180)
    assert 1.8 < guard.mem[KEY]["rate"] < 2.2
    assert guard.snapshot()["tubs"][0]["warm_at"] is None
    assert hass.states.get("sensor.hot_tub_water_last_measured").state == "32.0"
    assert float(hass.states.get("sensor.hot_tub_cost_this_month").state) > 0


def test_versions_and_texts():
    manifest = json.loads((ROOT / "manifest.json").read_text())
    assert manifest["version"] == VERSION
    changelog = (ROOT.parents[1] / "CHANGELOG.md").read_text()
    assert f"## {VERSION}\n" in changelog
    assert json.loads((ROOT / "strings.json").read_text()) == json.loads(
        (ROOT / "translations/en.json").read_text()
    )

    def keys(x):
        return {k: keys(v) for k, v in x.items()} if isinstance(x, dict) else 0

    en, de = (
        json.loads((ROOT / f"translations/{x}.json").read_text()) for x in ("en", "de")
    )
    assert keys(en["entity"]) == keys(de["entity"])


def test_page_knows_every_warning_and_error():
    from custom_components.spawaechter.const import WARNINGS

    page = (ROOT / "frontend/panel.js").read_text()
    for name in WARNINGS:
        assert re.search(rf"^  {name}: \[\[", page, re.M), name
    for code in (
        "no_ai",
        "ai_failed",
        "dead_run",
        "nothing_linked",
        "invalid",
        "not_found",
        "too_many",
    ):
        assert re.search(rf"\b{code}: \[", page), code
