"""What a tub and the settings of the house look like, and how they are checked."""

from __future__ import annotations

import re
from typing import Any

import voluptuous as vol
from homeassistant.helpers import config_validation as cv


def _entity(value: Any) -> str:
    return "" if value in (None, "") else cv.entity_id(value)


def _list(limit: int) -> vol.All:
    return vol.All(
        cv.ensure_list,
        [cv.entity_id],
        lambda v: list(dict.fromkeys(v)),
        vol.Length(max=limit),
    )


def _num(low: float, high: float) -> vol.All:
    return vol.All(vol.Coerce(float), vol.Range(min=low, max=high))


TUB = vol.Schema(
    {
        vol.Required("name"): vol.All(str, str.strip, vol.Length(min=1, max=60)),
        vol.Optional("climate", default=""): _entity,
        vol.Optional("water", default=""): _entity,
        vol.Optional("power", default=""): _entity,
        vol.Optional("energy", default=""): _entity,
        vol.Optional("fault", default=""): _entity,
        # From this power on the pump or the heater runs
        vol.Optional("run_w", default=100): _num(5, 5000),
        # Below this the tub has no power at all
        vol.Optional("dead_w", default=2): _num(0, 100),
        # It must run at least this often, in hours
        vol.Optional("max_gap", default=26): _num(1, 240),
        vol.Optional("cold", default=7): _num(1, 100),
        vol.Optional("devices", default=list): _list(12),
        vol.Optional("extras", default=list): _list(20),
        # One tap for each: resting and bathing
        vol.Optional("temp_rest", default=None): vol.Any(None, _num(1, 110)),
        vol.Optional("temp_bath", default=None): vol.Any(None, _num(1, 110)),
        # Days between two cleanings of the filter and two changes of the water, 0: never
        vol.Optional("care_filter", default=28): _num(0, 400),
        vol.Optional("care_change", default=90): _num(0, 400),
        # Drained on purpose: nothing to warn about
        vol.Optional("empty", default=False): cv.boolean,
    }
)


def tub_checked(data: dict[str, Any]) -> dict[str, Any]:
    """Return a complete tub, or raise."""
    tub = TUB(data)
    if tub["dead_w"] >= tub["run_w"]:
        raise vol.Invalid("dead_run")
    if not (tub["power"] or tub["climate"] or tub["water"]):
        raise vol.Invalid("nothing_linked")
    return tub


SETTINGS = vol.Schema(
    {
        # None: from the Energy dashboard
        vol.Optional("price", default=None): vol.Any(None, _num(0, 100)),
        vol.Optional("price_from", default=""): _entity,
        # What a kWh of your own is worth, for example the feed-in tariff
        vol.Optional("own_price", default=0): _num(0, 100),
        vol.Optional("grid", default=""): _entity,
        vol.Optional("grid_flip", default=False): cv.boolean,
        vol.Optional("outside", default=""): _entity,
        vol.Optional("weather", default=""): _entity,
        # Who gets the messages: notify entities or notify actions
        vol.Optional("notify", default=list): vol.All(
            cv.ensure_list,
            [vol.All(str, vol.Match(r"^notify\.[a-z0-9_]+$"))],
            lambda v: list(dict.fromkeys(v)),
            vol.Length(max=5),
        ),
        vol.Optional("notify_clear", default=True): cv.boolean,
        vol.Optional("remind", default=True): cv.boolean,
        vol.Optional("remind_at", default="10:00"): vol.All(
            str, vol.Match(r"^([01]\d|2[0-3]):[0-5]\d$")
        ),
    }
)


def slug(name: str, taken: Any) -> str:
    """An id from the name."""
    text = name.casefold()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        text = text.replace(a, b)
    base = re.sub(r"[^a-z0-9]+", "_", text).strip("_") or "tub"
    key, i = base, 2
    while key in taken:
        key, i = f"{base}_{i}", i + 1
    return key
