"""Diagnostics for bug reports: limits and states, no names and no entity ids."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN, VERSION

_LINKS = ("climate", "water", "power", "energy", "fault")
_PRIVATE = {"name", "devices", "extras", *_LINKS}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ConfigEntry
) -> dict[str, Any]:
    """Describe the tubs without their names."""
    guard = hass.data[DOMAIN]

    def link(entity_id: str) -> str:
        state = hass.states.get(entity_id)
        kind = entity_id.partition(".")[0]
        if state is None:
            return f"{kind}: missing"
        gone = state.state in ("unknown", "unavailable")
        return f"{kind}: {state.state if gone else 'ok'}"

    return {
        "version": VERSION,
        "options": dict(entry.options),
        "price_known": guard.price() is not None,
        "grid": bool(guard.settings["grid"]),
        "outside_known": guard.outside() is not None,
        "log_rows": len(guard.log),
        "tubs": [
            {
                "limits": {k: v for k, v in tub.items() if k not in _PRIVATE},
                "linked": {k: link(tub[k]) for k in _LINKS if tub[k]},
                "warnings": guard.warnings.get(key, []),
                "days": len(guard.days.get(key, {})),
                "last_run": guard.mem.get(key, {}).get("last_run"),
            }
            for key, tub in guard.tubs.items()
        ],
    }
