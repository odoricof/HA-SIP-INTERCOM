"""Constants for the SIP Client integration."""

import logging

DOMAIN = "sip"
LOGGER = logging.getLogger(__package__)

# Config fields
CONF_SERVER = "server"
CONF_PORT = "port"
CONF_USERNAME = "username"
CONF_PASSWORD = "password"
CONF_DOMAIN = "domain"
CONF_CALLER_ID = "caller_id"
CONF_REGISTER_EXPIRATION = "register_expiration"
CONF_LOCAL_RTP_PORT = "local_rtp_port"
CONF_OUTBOUND_PROXY = "outbound_proxy"
CONF_AUTH_USERNAME = "authentication_username"
CONF_MEDIA_TIMEOUT = "media_timeout"
CONF_MAX_CALL_DURATION = "max_call_duration"
CONF_CODEC_PREFERENCE = "codec_preference"
CONF_USE_OBSERVED_ADDRESS = "use_observed_address"
# Automatic call recording (options).
# Apriporta BPT (SIP MESSAGE OPEN_DOOR, senza chiamare).
CONF_DOOR_TARGET = "door_target"
# Nome mostrato al posto del numero del posto esterno (vuoto = numero).
CONF_DOOR_NAME = "door_name"
CONF_DOOR_METHOD = "door_method"
CONF_DOOR_DTMF = "door_dtmf"
CONF_RECORDING_FOLDER = "recording_folder"
CONF_RECORDING_RETENTION_DAYS = "recording_retention_days"

# Defaults
DEFAULT_PORT = 5060
DEFAULT_REGISTER_EXPIRATION = 300
DEFAULT_LOCAL_RTP_PORT = 7078
DEFAULT_MEDIA_TIMEOUT = 30
DEFAULT_MAX_CALL_DURATION = 3600
DEFAULT_CODEC_PREFERENCE = "auto"
DEFAULT_USE_OBSERVED_ADDRESS = False
DEFAULT_RECORDING_FOLDER = "intercom"
DEFAULT_RECORDING_RETENTION_DAYS = 30
# Le registrazioni di "Attiva video" (chiamata in uscita) piu' brevi di questi
# secondi vengono scartate: aprendo l'app/card e chiudendo subito resterebbe un
# file di pochi secondi inutile. Le chiamate in arrivo si salvano sempre.
MIN_WATCH_RECORDING_SECONDS = 5
# Indirizzi BPT fissi (non in opzioni): ricavati dal traffico dell'impianto.
DEFAULT_DOOR_SRC_ADDR = "00e70100"
DEFAULT_DOOR_DST_ADDR = "00e00000"
DEFAULT_DOOR_TARGET = "00800000000"
# message = prova OPEN_DOOR e poi ripiega sul DTMF; dtmf = solo chiamata+DTMF.
DOOR_METHOD_OPTIONS = ("message", "dtmf")
DEFAULT_DOOR_METHOD = "message"
# Codice DTMF di ripiego / per il metodo dtmf. Vuoto = nessun ripiego.
DEFAULT_DOOR_DTMF = ""
# Keys of sip_client.codecs.PRESETS (kept in sync by a test).
CODEC_PREFERENCE_OPTIONS = (
    "auto",
    "g711_pcmu_first",
    "g711_pcma_first",
    "g711_only_pcmu_first",
    "g711_only_pcma_first",
)

# Events fired by the integration
EVENT_SIP_STATE_CHANGED = "sip_state_changed"
EVENT_SIP_REGISTERED = "sip_registered"
EVENT_SIP_INCOMING_CALL = "sip_incoming_call"
EVENT_SIP_CALL_CONNECTED = "sip_call_connected"
EVENT_SIP_CALL_ENDED = "sip_call_ended"
EVENT_SIP_DTMF_DIGIT = "sip_dtmf_digit"
EVENT_SIP_RECORDING_STARTED = "sip_recording_started"
EVENT_SIP_RECORDING_STOPPED = "sip_recording_stopped"

# Linea occupata: attributi esposti dal media_player alle card. "line_owner" e'
# il gettone della card che tiene la linea (vuoto = libera); "line_in_use" dice
# se qualcuno la sta usando, cosi' le altre card mostrano "Occupato".
ATTR_LINE_IN_USE = "line_in_use"
ATTR_LINE_OWNER = "line_owner"
# Stato di registrazione SIP, per il badge "Online/Offline" della card.
ATTR_REGISTERED = "registered"
