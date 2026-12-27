"""Audio sinks for the RTP stream.

:class:`AudioSink` receives the call audio (RX) from ``RtpSession.on_audio``.
:class:`TeeSink` fans it out to several listeners; the browser bridge and the
MP4 recorder implement the same tiny interface.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod

_LOGGER = logging.getLogger(__name__)


class AudioSink(ABC):
    """Consumes s16le / mono PCM coming off the RTP RX path."""

    @abstractmethod
    def write(self, pcm_le: bytes) -> None: ...

    def close(self) -> None:  # optional
        ...


class TeeSink(AudioSink):
    """Fan-out PCM to registered sinks; one failure does not stop the others."""

    def __init__(self, *sinks: AudioSink) -> None:
        self._sinks: list[AudioSink] = []
        for sink in sinks:
            self.add(sink)

    def add(self, sink: AudioSink) -> None:
        if sink is self or sink in self._sinks:
            return
        self._sinks.append(sink)

    def remove(self, sink: AudioSink) -> None:
        try:
            self._sinks.remove(sink)
        except ValueError:
            pass

    def clear(self) -> None:
        self._sinks.clear()

    @property
    def sinks(self) -> tuple[AudioSink, ...]:
        return tuple(self._sinks)

    def write(self, pcm_le: bytes) -> None:
        for sink in list(self._sinks):
            try:
                sink.write(pcm_le)
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Audio sink error")

    def close(self) -> None:
        for sink in list(self._sinks):
            try:
                sink.close()
            except Exception:  # noqa: BLE001
                _LOGGER.exception("Audio sink close error")
