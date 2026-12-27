"""Helper utilities for the SIP Client integration."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.helpers.device_registry import DeviceInfo

from .const import DOMAIN


def build_device_info(entry: ConfigEntry, config) -> DeviceInfo:
    """Common device info for all entities of one SIP account.

    Surfaces the extension number and the SIP server so the device card is
    self-explanatory.
    """
    return DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name=f"SIP Extension {config.username}",
        manufacturer="Home Assistant",
        model=f"SIP Extension ({config.username} @ {config.server})",
        serial_number=config.username,
        configuration_url=f"http://{config.server}",
    )
