"""Messages to a phone or a messenger, in the words of a person."""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

_LOGGER = logging.getLogger(__name__)

# English, German
TEXT = {
    "no_power": (
        "has no power. Please check its breaker and the residual current device.",
        "hat keinen Strom. Bitte prüfe die Sicherung und den FI-Schalter.",
    ),
    "meter_silent": (
        "cannot be watched: its power meter gives no new reading. Please check the meter and whether the tub has power.",
        "ist nicht zu überwachen: Der Leistungsmesser liefert keinen neuen Wert. Bitte prüfe den Zähler und ob der Whirlpool Strom hat.",
    ),
    "missed": (
        "has not run its pump for too long. Please check its display and the filter times.",
        "hat zu lange keine Pumpe laufen lassen. Bitte sieh auf das Display und nach den Filterzeiten.",
    ),
    "cold": (
        "is too cold. Please check the heater and the cover.",
        "ist zu kalt. Bitte prüfe die Heizung und die Abdeckung.",
    ),
    "fault": (
        "reports a fault: {fault}. Please look at its display.",
        "meldet eine Störung: {fault}. Bitte sieh auf das Display.",
    ),
    "tub_gone": (
        "has not been reached for hours. The tub itself may be fine; please check its Wi-Fi.",
        "ist seit Stunden nicht erreichbar. Ihm selbst kann es gut gehen; bitte prüfe sein WLAN.",
    ),
    "filter": ("is due to have its filter cleaned.", "braucht eine Filterreinigung."),
    "change": ("is due for fresh water.", "braucht frisches Wasser."),
    "clear": ("is fine again.", "ist wieder in Ordnung."),
    "test": (
        "is being watched. This is a test message.",
        "wird bewacht. Das ist eine Testnachricht.",
    ),
    "still": ("Still open today.", "Heute noch offen."),
    "water": ("Water", "Wasser"),
    "outside": ("Outside", "Draußen"),
    "frost": (
        "It is close to freezing: standing water can burst pipes within hours.",
        "Es ist nahe am Gefrierpunkt: Stehendes Wasser kann in wenigen Stunden Rohre zerstören.",
    ),
}


def say(hass: HomeAssistant, kind: str, **more: Any) -> str:
    """One text in the language of this Home Assistant."""
    return TEXT[kind][1 if hass.config.language.startswith("de") else 0].format(**more)


def reachable(hass: HomeAssistant, target: str) -> bool:
    """It is a notify entity or a notify action."""
    return bool(hass.states.get(target)) or hass.services.has_service(
        "notify", target.removeprefix("notify.")
    )


async def async_send(
    hass: HomeAssistant, targets: list[str], message: str
) -> list[str]:
    """Send it to all. Returns those it did not reach."""
    failed = []
    for target in targets:
        data = {"title": "Spawächter", "message": message}
        name = target.removeprefix("notify.")
        try:
            if hass.states.get(target):
                await hass.services.async_call(
                    "notify",
                    "send_message",
                    {"entity_id": target, **data},
                    blocking=True,
                )
            elif hass.services.has_service("notify", name):
                await hass.services.async_call("notify", name, data, blocking=True)
            else:
                raise HomeAssistantError("not found")
        except Exception as err:  # noqa: BLE001 - one bad target must not stop the rest
            _LOGGER.warning("No message to %s: %s", target, err)
            failed.append(target)
    return failed
