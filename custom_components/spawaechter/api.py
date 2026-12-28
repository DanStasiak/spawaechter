"""Websocket commands used by the page."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later

from . import ai
from .const import CARE, DOMAIN, LOG_SENT, PAGES, VERSION
from .guard import Guard, SpaError

GATHER = 0.5
Handler = Callable[[HomeAssistant, Guard, Any, dict[str, Any]], Awaitable[Any]]


def _command(kind: str, extra: dict[Any, Any] | None = None, *, write: bool = True):
    """Shared checks and error answers."""

    def decorate(func: Handler):
        @websocket_api.websocket_command(
            {vol.Required("type"): f"{DOMAIN}/{kind}", **(extra or {})}
        )
        @websocket_api.async_response
        async def wrapper(
            hass: HomeAssistant,
            connection: websocket_api.ActiveConnection,
            msg: dict[str, Any],
        ) -> None:
            guard: Guard | None = hass.data.get(DOMAIN)
            if guard is None:
                connection.send_error(msg["id"], "not_ready", "Not set up")
                return
            if not connection.user.is_admin and (write or guard.admin_only):
                connection.send_error(msg["id"], "unauthorized", "Not allowed")
                return
            try:
                result = await func(hass, guard, connection, msg)
            except SpaError as err:
                connection.send_error(msg["id"], err.code, str(err))
            except HomeAssistantError as err:
                connection.send_error(msg["id"], "device_error", str(err))
            else:
                connection.send_result(msg["id"], result)

        return wrapper

    return decorate


@_command("subscribe", write=False)
async def ws_subscribe(hass, guard, connection, msg):
    """Everything now, then every change. Quick changes are gathered."""
    waiting: dict[str, Any] = {"stop": None, "log": False}
    pages = hass.data.setdefault(PAGES, [])

    @callback
    def send(_now: Any) -> None:
        waiting["stop"] = None
        # After a reload of the integration there is a new guardian.
        if (guard := hass.data.get(DOMAIN)) is None:
            return
        data = guard.snapshot()
        data.update(
            version=VERSION, can_write=connection.user.is_admin, ai=ai.available(hass)
        )
        if waiting["log"]:
            data["log"] = guard.log[-LOG_SENT:]
        waiting["log"] = False
        connection.send_event(msg["id"], data)

    @callback
    def changed(log: bool) -> None:
        waiting["log"] |= log
        if waiting["stop"] is None:
            waiting["stop"] = async_call_later(hass, GATHER, send)

    pages.append(changed)

    @callback
    def end() -> None:
        if changed in pages:
            pages.remove(changed)
        if waiting["stop"]:
            waiting["stop"]()
            waiting["stop"] = None

    connection.subscriptions[msg["id"]] = end
    waiting["log"] = True
    waiting["stop"] = async_call_later(hass, 0, send)


@_command(
    "save_tub",
    {vol.Optional("tub"): vol.Any(str, None), vol.Required("data"): dict},
)
async def ws_save_tub(hass, guard, connection, msg):
    """Add or change a tub."""
    return {"tub": await guard.async_save_tub(msg.get("tub"), msg["data"])}


@_command("delete_tub", {vol.Required("tub"): str})
async def ws_delete_tub(hass, guard, connection, msg):
    """Remove a tub."""
    guard.delete_tub(msg["tub"])


@_command("save_settings", {vol.Required("data"): dict})
async def ws_save_settings(hass, guard, connection, msg):
    """Price, grid and weather."""
    await guard.async_save_settings(msg["data"])


@_command("fault_seen", {vol.Required("tub"): str})
async def ws_fault_seen(hass, guard, connection, msg):
    """The message of the tub is dealt with."""
    guard.fault_seen(msg["tub"])


@_command("test_message", {vol.Required("targets"): [str]})
async def ws_test_message(hass, guard, connection, msg):
    """Try the messages before they are needed."""
    return {"failed": await guard.async_test(msg["targets"])}


@_command(
    "care_done",
    {
        vol.Required("tub"): str,
        vol.Required("kind"): vol.In(list(CARE)),
        vol.Optional("day"): vol.Any(
            None, vol.All(str, vol.Match(r"^\d{4}-\d\d-\d\d$"))
        ),
    },
)
async def ws_care_done(hass, guard, connection, msg):
    """The filter is clean or the water is new."""
    return {"before": guard.care_done(msg["tub"], msg["kind"], msg.get("day"))}


@_command(
    "ask_ai", {vol.Required("tub"): str, vol.Optional("language"): vol.In(["en", "de"])}
)
async def ws_ask_ai(hass, guard, connection, msg):
    """Why it costs what it costs."""
    return await ai.async_ask(hass, guard, msg["tub"], msg.get("language"))


@_command("export")
async def ws_export(hass, guard, connection, msg):
    """Tubs, settings, costs and log."""
    return guard.export()


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register all commands."""
    for command in (
        ws_subscribe,
        ws_save_tub,
        ws_delete_tub,
        ws_save_settings,
        ws_fault_seen,
        ws_test_message,
        ws_care_done,
        ws_ask_ai,
        ws_export,
    ):
        websocket_api.async_register_command(hass, command)
