"""Call-media view shared by the sensors and media_player.

No Home Assistant imports. Tests load this module standalone.
"""

from __future__ import annotations

from typing import Any


def call_duration_seconds(runtime: dict[str, Any], now: float) -> int | None:
    """Live duration while connected, else the last history entry."""
    connect = runtime.get("call_connect_time")
    if connect:
        return max(0, int(now - connect))
    history = runtime.get("call_history") or []
    if not history:
        return None
    duration = history[0].get("duration")
    if duration is None:
        return None
    return int(duration)


def media_view(
    client: Any | None, runtime: dict[str, Any], now: float
) -> dict[str, Any]:
    """Flatten SIP diagnostics into entity-friendly fields."""
    snap = client.diagnostics_snapshot() if client is not None else {}
    rtp = snap.get("rtp") or {}
    codec = snap.get("codec") or {}
    call = snap.get("call") or {}
    rx = int(rtp.get("bytes_received") or 0)
    tx = int(rtp.get("bytes_sent") or 0)
    path = rtp.get("audio_path") or "none"
    return {
        "codec": codec.get("negotiated"),
        "bytes_received": rx,
        "bytes_sent": tx,
        "audio_path": path,
        "last_end_reason": call.get("last_end_reason"),
        "call_duration": call_duration_seconds(runtime, now),
    }
