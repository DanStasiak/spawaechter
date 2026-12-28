"""Attention and running of each tub."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorDeviceClass,
    BinarySensorEntity,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .entity import TubEntity, follow

PARALLEL_UPDATES = 0


class AttentionSensor(TubEntity, BinarySensorEntity):
    """On while there is a warning."""

    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    def read(self, tub: dict[str, Any]) -> None:
        """List the reasons."""
        mem = self.guard.mem.get(self.key, {})
        reasons = self.guard.warnings.get(self.key, [])
        self._attr_is_on = bool(reasons)
        self._attr_extra_state_attributes = {
            "reasons": reasons,
            "guardian": DOMAIN,
            "level": self.guard.level(self.key),
            "tub": self.key,
            "tub_name": tub["name"],
            "fault": (mem.get("fault") or {}).get("kind"),
            "water": mem.get("temp"),
            "empty": tub["empty"],
        }


class RunningSensor(TubEntity, BinarySensorEntity):
    """On while pump or heater runs."""

    _attr_device_class = BinarySensorDeviceClass.RUNNING

    def read(self, tub: dict[str, Any]) -> None:
        """A run that is going on."""
        self._attr_is_on = self.guard.open_run(self.key) is not None


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Two per tub."""
    follow(
        hass,
        entry,
        async_add_entities,
        lambda guard, key: [
            AttentionSensor(guard, key, "attention"),
            RunningSensor(guard, key, "running"),
        ],
    )
