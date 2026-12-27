"""Media Player platform for SIP Client integration."""

from __future__ import annotations

import time
from typing import Any

from homeassistant.components.media_player import (
    MediaPlayerEntity,
    MediaPlayerEntityFeature,
    MediaPlayerState,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import (
    ATTR_LINE_IN_USE,
    ATTR_LINE_OWNER,
    ATTR_REGISTERED,
    DOMAIN,
)
from .helpers import build_device_info
from .media_status import media_view
from .sip_client.sip_client import SipClient, SipState


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up SIP Client media player from a config entry."""
    entry_data = entry.runtime_data
    async_add_entities([SipMediaPlayer(entry, entry_data)])


class SipMediaPlayer(MediaPlayerEntity):
    """Media Player representing the active SIP call stream."""

    _attr_icon = "mdi:phone-in-talk"
    _attr_has_entity_name = True
    # Rappresenta la linea: stato e dati della chiamata, nessun comando di
    # riproduzione.
    _attr_supported_features = MediaPlayerEntityFeature(0)

    def __init__(self, entry: ConfigEntry, entry_data: dict[str, Any]) -> None:
        """Initialize the media player."""
        self.entry = entry
        self.entry_data = entry_data
        self._client: SipClient = entry_data["client"]
        self._config = entry_data["config"]
        self._attr_unique_id = f"{entry.entry_id}_media_player"
        self._attr_translation_key = "phone_line"
        self._attr_device_info = build_device_info(entry, self._config)

    async def async_added_to_hass(self) -> None:
        """Register dispatcher callback on mount."""
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass,
                f"{DOMAIN}_state_update_{self.entry.entry_id}",
                self._update_callback,
            )
        )

    @callback
    def _update_callback(self) -> None:
        """Update HA state."""
        self.async_write_ha_state()

    @property
    def state(self) -> MediaPlayerState:
        """Return the state of the player."""
        state = self.entry_data.get("state", SipState.IDLE)
        if state == SipState.IDLE:
            return MediaPlayerState.OFF

        if state == SipState.IN_CALL:
            return MediaPlayerState.IDLE

        if state in (
            SipState.INVITING,
            SipState.RINGING_OUT,
            SipState.INCOMING,
            SipState.ANSWERING,
        ):
            return MediaPlayerState.ON

        return MediaPlayerState.OFF

    # -- read-only call info shown on the card -----------------
    @property
    def media_title(self) -> str | None:
        """Human-readable description of what the line is doing."""
        state = self.entry_data.get("state", SipState.IDLE)
        if state in (SipState.INVITING, SipState.RINGING_OUT):
            return "Dialing"
        if state == SipState.INCOMING:
            return "Incoming call"
        if state == SipState.ANSWERING:
            return "Connecting"
        if state == SipState.IN_CALL:
            return "In call"
        return None

    @property
    def media_artist(self) -> str | None:
        """The remote party (friendly name if known, otherwise the number)."""
        if self.entry_data.get("state", SipState.IDLE) == SipState.IDLE:
            return None
        party = self.entry_data.get("last_caller") or self.entry_data.get("call_number")
        return party or None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Expose call details for dashboards/automations."""
        state = self.entry_data.get("state", SipState.IDLE)
        view = media_view(self._client, self.entry_data, time.time())
        return {
            # Permette alla card di ricavare da sola l'entry_id (niente YAML).
            "entry_id": self.entry.entry_id,
            # Cartella delle registrazioni scelta nelle opzioni, per il lettore
            # della card.
            "recordings_media_id": self.entry_data.get("recordings_media_id") or "",
            "sip_state": str(state),
            "remote_party": self.entry_data.get("call_number") or "",
            "remote_name": self.entry_data.get("last_caller") or "",
            "call_direction": self.entry_data.get("call_direction"),
            "call_duration": view["call_duration"],
            "codec": view["codec"],
            "bytes_received": view["bytes_received"],
            "bytes_sent": view["bytes_sent"],
            "audio_path": view["audio_path"],
            "last_end_reason": view["last_end_reason"],
            # Linea occupata (una card alla volta): le altre card mostrano "Occupato".
            ATTR_LINE_IN_USE: self.entry_data.get("line_owner") is not None,
            ATTR_LINE_OWNER: self.entry_data.get("line_owner") or "",
            # Stato online del server/videocitofono (registrazione SIP).
            ATTR_REGISTERED: bool(self.entry_data.get("registered")),
        }
