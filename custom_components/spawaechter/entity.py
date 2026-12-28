"""Entities: one device per tub."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .guard import Guard

ALL = "all"


def device(key: str, name: str) -> dr.DeviceInfo:
    """The device a tub is shown as."""
    return dr.DeviceInfo(
        identifiers={(DOMAIN, key)},
        name=name,
        manufacturer="Spawächter",
        entry_type=dr.DeviceEntryType.SERVICE,
        configuration_url=f"homeassistant://{DOMAIN}",
    )


class TubEntity(Entity):
    """Something about one tub."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, guard: Guard, key: str, kind: str) -> None:
        """Name it after the tub."""
        self.guard, self.key = guard, key
        self._attr_translation_key = kind
        self._attr_unique_id = f"{key}.{kind}"
        self._attr_device_info = device(key, guard.tubs[key]["name"])
        self.read(guard.tubs[key])

    def read(self, tub: dict[str, Any]) -> None:
        """Set the state."""
        raise NotImplementedError

    async def async_added_to_hass(self) -> None:
        """Follow the guardian."""

        @callback
        def changed(_log: bool) -> None:
            tub = self.guard.tubs.get(self.key)
            self._attr_available = tub is not None
            if tub:
                self.read(tub)
            self.async_write_ha_state()

        self.async_on_remove(self.guard.listen(changed))


@callback
def follow(
    hass: HomeAssistant,
    entry: ConfigEntry,
    add: AddConfigEntryEntitiesCallback,
    make: Callable[[Guard, str], list[Entity]],
) -> None:
    """Add entities for new tubs, remove the device of deleted ones."""
    guard: Guard = hass.data[DOMAIN]
    known: set[str] = set()

    @callback
    def sync(_log: bool = False) -> None:
        now = set(guard.tubs)
        if now == known:
            return
        if new := now - known:
            add([entity for key in sorted(new) for entity in make(guard, key)])
        known.clear()
        known.update(now)
        registry = dr.async_get(hass)
        for item in dr.async_entries_for_config_entry(registry, entry.entry_id):
            if not any(d == DOMAIN and k in now | {ALL} for d, k in item.identifiers):
                registry.async_remove_device(item.id)

    sync()
    entry.async_on_unload(guard.listen(sync))
