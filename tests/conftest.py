"""Shared test set-up."""

import pytest
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

DOMAIN = "spawaechter"
TUB = {
    "name": "Hot tub",
    "climate": "climate.tub",
    "power": "sensor.tub_power",
    "fault": "event.tub",
    "dead_w": 4,
}


@pytest.fixture(autouse=True)
def _custom(recorder_mock, enable_custom_integrations):
    """Allow the integration to load."""


@pytest.fixture
async def entry(hass, tmp_path, freezer):
    """One tub at rest, on a mild day."""
    freezer.move_to("2026-12-01 09:00:00+00:00")
    hass.config.config_dir = str(tmp_path)
    assert await async_setup_component(hass, "http", {})
    watts = {"unit_of_measurement": "W"}
    hass.states.async_set("sensor.tub_power", "9", watts)
    hass.states.async_set("sensor.grid", "500", watts)
    hass.states.async_set("sensor.outside", "12")
    hass.states.async_set(
        "climate.tub", "heat", {"current_temperature": 36, "temperature": 37}
    )
    hass.states.async_set(
        "event.tub", "2026-11-01T10:00:00+00:00", {"event_type": "low_flow"}
    )
    item = MockConfigEntry(domain=DOMAIN, options={"admin_only": False})
    item.add_to_hass(hass)
    assert await hass.config_entries.async_setup(item.entry_id)
    await hass.async_block_till_done()
    guard = hass.data[DOMAIN]
    await guard.async_save_settings(
        {
            "price": 0.3,
            "own_price": 0.08,
            "grid": "sensor.grid",
            "outside": "sensor.outside",
        }
    )
    await guard.async_save_tub(None, dict(TUB))
    await hass.async_block_till_done()
    return item
