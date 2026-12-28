"""State, last run, use and cost of each tub."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfEnergy
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import FAIR, GOOD, POOR, UNKNOWN
from .entity import TubEntity, follow
from .guard import when

PARALLEL_UPDATES = 0


class StatusSensor(TubEntity, SensorEntity):
    """The face of the guardian."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = [GOOD, FAIR, POOR]

    def read(self, tub: dict[str, Any]) -> None:
        """Unknown when there is nothing to judge."""
        level = self.guard.level(self.key)
        self._attr_native_value = None if level == UNKNOWN else level
        self._attr_extra_state_attributes = {
            "warnings": self.guard.warnings.get(self.key, []),
            "tub": self.key,
        }


class LastSensor(TubEntity, SensorEntity):
    """When pump or heater last ran."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP

    def read(self, tub: dict[str, Any]) -> None:
        """While it runs this stays at its start, to keep the history small."""
        run = self.guard.open_run(self.key)
        text = run["start"] if run else self.guard.mem.get(self.key, {}).get("last_run")
        self._attr_native_value = when(text)


class EnergySensor(TubEntity, SensorEntity):
    """kWh since midnight."""

    _attr_device_class = SensorDeviceClass.ENERGY
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_native_unit_of_measurement = UnitOfEnergy.KILO_WATT_HOUR
    _attr_suggested_display_precision = 2

    def read(self, tub: dict[str, Any]) -> None:
        """With the own share as an attribute."""
        today = self.guard.used(self.key, 1)
        self._attr_native_value = round(today["kwh"], 3)
        self._attr_extra_state_attributes = {
            "own_power": round(today["own"], 3),
            "in_7_days": round(self.guard.used(self.key, 7)["kwh"], 2),
            "in_30_days": round(self.guard.used(self.key, 30)["kwh"], 2),
        }


class CostSensor(TubEntity, SensorEntity):
    """Money since midnight."""

    _attr_device_class = SensorDeviceClass.MONETARY
    _attr_state_class = SensorStateClass.TOTAL
    _attr_suggested_display_precision = 2

    def read(self, tub: dict[str, Any]) -> None:
        """Unknown without a price."""
        self._attr_native_unit_of_measurement = self.guard.hass.config.currency
        self._attr_last_reset = dt_util.start_of_local_day()
        known = self.guard.price() is not None
        self._attr_native_value = (
            round(self.guard.used(self.key, 1)["cost"], 4) if known else None
        )
        self._attr_extra_state_attributes = {
            "in_7_days": round(self.guard.used(self.key, 7)["cost"], 2),
            "in_30_days": round(self.guard.used(self.key, 30)["cost"], 2),
        }


class MonthSensor(TubEntity, SensorEntity):
    """Money since the first of the month."""

    _attr_device_class = SensorDeviceClass.MONETARY
    _attr_state_class = SensorStateClass.TOTAL
    _attr_suggested_display_precision = 2

    def read(self, tub: dict[str, Any]) -> None:
        """Unknown without a price."""
        self._attr_native_unit_of_measurement = self.guard.hass.config.currency
        self._attr_last_reset = dt_util.start_of_local_day(
            dt_util.now().date().replace(day=1)
        )
        known = self.guard.price() is not None
        days = dt_util.now().day
        self._attr_native_value = (
            round(self.guard.used(self.key, days)["cost"], 2) if known else None
        )


class WaterSensor(TubEntity, SensorEntity):
    """The last water temperature. Many tubs only know it while the pump runs."""

    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_suggested_display_precision = 1

    def read(self, tub: dict[str, Any]) -> None:
        """With the time it was seen."""
        mem = self.guard.mem.get(self.key, {})
        self._attr_native_unit_of_measurement = (
            self.guard.hass.config.units.temperature_unit
        )
        self._attr_native_value = mem.get("temp")
        # To the hour, to keep the history small
        self._attr_extra_state_attributes = {"seen": (mem.get("temp_at") or "")[:13]}


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Six per tub."""
    follow(
        hass,
        entry,
        async_add_entities,
        lambda guard, key: [
            StatusSensor(guard, key, "status"),
            LastSensor(guard, key, "last_run"),
            EnergySensor(guard, key, "energy_today"),
            CostSensor(guard, key, "cost_today"),
            MonthSensor(guard, key, "cost_month"),
            WaterSensor(guard, key, "water"),
        ],
    )
