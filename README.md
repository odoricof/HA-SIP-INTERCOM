# Intercom Video Assistant

SIP video intercom integration for Home Assistant.

A Home Assistant custom integration that registers as a SIP client on your
video intercom (or any SIP server) and lets you see, hear and talk to the
person at the door from the Home Assistant dashboard and the Companion app.

Audio and video travel inside the Home Assistant WebSocket connection (no
WebRTC, no TURN server, no extra ports), so they work at home and remotely
through the same address you already use to reach Home Assistant.

> Based on [hass-sip](https://github.com/eigger/hass-sip) by eigger (MIT
> license). The integration domain is still `sip`.

## Features

- SIP registration, incoming and outgoing calls, DTMF (RTP events and SIP INFO).
- Two-way audio in the browser and in the Companion app (G.722, PCMU, PCMA).
- H.264 video from the SIP call, forwarded as is and decoded by the browser,
  with automatic fallback to JPEG images on browsers that cannot decode H.264.
- **Video preview while ringing** (SIP early media): you see who is at the door
  before answering.
- Push notifications on incoming calls to every phone with the Companion app,
  with Answer / Decline buttons.
- Automatic call recording, turned on and off with the **Record calls**
  switch: every call is recorded from the first ring (the video preview is
  included) until it ends, as `.mp4` with audio and video (the H.264 video is
  copied as is, the audio is stored as AAC).
  Old recordings are deleted after a set number of days.
- Door opener without calling, for BPT/CAME intercoms: a single SIP MESSAGE
  (`OPEN_DOOR`) sent over the local network, so it works even with no internet.
  Available as an **Open door** button entity, the `sip.open_door` action and
  the card's key button. A call with a DTMF code is supported too.
- Lovelace card `custom:sip-webrtc-card` (registered automatically), with a
  visual editor and a built-in player for the recorded calls.
- One device at a time: while a phone or browser is using the line, the other
  cards show "Occupato" (busy) and their buttons are disabled.
- A name of your choice instead of the number of the outdoor station, in the
  card, the notifications and the call history.
- **Do Not Disturb** switch: incoming calls are refused at once, with no
  ringing, notification or recording.
- Actions: `sip.dial`, `sip.answer`, `sip.hangup`, `sip.send_dtmf`,
  `sip.open_door`.

## Call recording

Turn recording on and off with the **Record calls** switch of the SIP device
(it can also be switched by an automation, for example only at night). While
it is on, every call is recorded from the first ring until it ends, answered
or not. Turning it off during a call stops that recording.

The integration options (**Settings → Devices & services → SIP → Configure**)
set how:

- **Recordings folder**: `intercom` by default, i.e. `/media/intercom`, so the
  recordings show up in **Media**.
- **Keep recordings for**: 30 days by default; older recordings are deleted
  (checked every 6 hours). `0` keeps them forever. Only files named by the
  integration (`2026-12-12_18-30-05_in_<number>.mp4`) are ever deleted.

The events `sip_recording_started` (with the file name) and
`sip_recording_stopped` can trigger automations, for example a notification
with the recording. Only the audio coming from the intercom is recorded (the
visitor's voice).

## Door opener (BPT/CAME)

BPT/CAME intercoms open the door with a SIP `MESSAGE` carrying an XML
`OPEN_DOOR` command, sent to the outdoor station over the local network — no
call and no internet needed. The integration sends the same message with the
`sip.open_door` action, and the card's **key** button uses it in every state.

Everything is set in the integration options (**Settings → Devices & services →
SIP → Configure**):

- **Outdoor station SIP user** — the SIP user of the outdoor station. It is
  called for the live view (the key "view" button) and is the one the door
  command is sent to.
- **Door opener method** — *SIP MESSAGE (BPT)*, i.e. the BPT `OPEN_DOOR`
  command without calling, or *Call+DTMF (Universal)*.
- **Door opener DTMF code** — the code sent during the call to open the door.
  With the *SIP MESSAGE* method it is used only if the intercom refuses the
  message or does not reply; leave it empty if your intercom does not need it.

The BPT addresses of the command are fixed in the code (`door.py`), taken from
the captured traffic; change them there for a different system. The **Open
door** button, the `sip.open_door` action and the card's key button all run the
same logic. The intercom confirms the message; a DTMF code has no confirmation,
so in that case "door open" only means that the code was sent.

## Requirements

- Home Assistant opened over **HTTPS** (browsers allow the microphone only on
  secure pages), both at home and remotely.
- A SIP account on the intercom or SIP server.

## Installation

### HACS (custom repository)

1. HACS → three dots menu → **Custom repositories**.
2. Add `https://github.com/odoricof/Intercom-Video-Assistant`, type **Integration**.
3. Install **Intercom Video Assistant** and restart Home Assistant.

### Manual

Copy `custom_components/sip` into the `custom_components` folder of your Home
Assistant configuration and restart.

## Configuration

**Settings → Devices & services → Add integration → SIP**, then enter the SIP
server, user name and password of the intercom account.

Then open **Configure** on the integration to set the phone notifications, the
recordings, the audio codecs and the outdoor station: its SIP user, the **name**
shown instead of the number (leave it empty to show the number) and the door
opener. The name is shown when the number of the caller is the same as the SIP
user of the outdoor station.

## Card

Add the card from the dashboard editor (**SIP WebRTC**): every option can be set
there. With a single intercom no option is needed, the card finds it by itself:

```yaml
type: custom:sip-webrtc-card
```

All the options are optional:

| Option | Default | Description |
| --- | --- | --- |
| `media_player` | automatic | The SIP line; needed only with more than one intercom |
| `entry_id` | automatic | SIP config entry id, normally read from the media player |
| `name` | `Videocitofono` | Card title |
| `number` | outdoor station | Number called by the view button |
| `width` | `100` | Card width in percent (10-100); video and buttons scale together |
| `align` | `center` | `center`, `left` or `right`, when the width is below 100 |
| `video` | `true` | Show the call video; `false` for audio only |
| `preview` | `true` | Video preview while ringing, before answering |
| `ring` | `true` | Ringtone in the browser |
| `popup` | `true` | Open the page with the card on incoming calls |
| `auto_view` | `false` | Start the live view when the card is opened |
| `recorder` | `true` | Show the player for the recorded calls |
| `rec_folder` | `intercom` | Recordings folder inside the local media folder |
| `video_mode` | `auto` | `auto`, `h264` or `jpeg` |
| `fps` | `15` | Images per second (1-25), only for the JPEG fallback |

If you change the recordings folder in the integration options, set the same one
in `rec_folder`.

## Known limitations

- On Android the call audio always plays on the loudspeaker and the volume keys
  control the ringer volume: a web page cannot choose the earpiece or the call
  volume. This needs support in the Companion app.

## License

MIT, see [LICENSE](LICENSE).
