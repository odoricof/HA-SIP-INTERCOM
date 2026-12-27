# HA SIP INTERCOM

SIP video intercom integration for Home Assistant.

It registers as a SIP client on your video intercom (or any SIP server) and lets you
see, hear and talk to the person at the door from the Home Assistant dashboard and
the Companion app. Audio and video travel inside the Home Assistant connection, so it
works at home and remotely through the address you already use.

> Based on [hass-sip](https://github.com/eigger/hass-sip) by eigger (MIT license).
> The integration domain is `sip`.

## Features

- **Calls**, incoming and outgoing, with two-way audio (G.722, PCMU, PCMA).
- **H.264 video** of the call, with automatic fallback to JPEG images on browsers that
  do not support it.
- **Video preview while ringing**: see who is at the door before answering.
- **Phone notifications** with Answer and Decline buttons.
- **Door opener** from the card, a button or an automation.
- **Automatic recording** of the calls, to watch again right in the card.
- **Do Not Disturb**: a switch that refuses incoming calls at once, with no ringing,
  notification or recording.
- **One device at a time**: while someone is using the line, the other cards show
  "Occupato" (busy).

## Requirements

- A SIP account on the intercom or SIP server.
- Home Assistant opened over **HTTPS**, both at home and remotely: browsers allow the
  microphone only on secure pages.
- `default_config:` in `configuration.yaml` (it is there unless you removed it): it
  loads the library used for the recordings and the JPEG images.

## Installation

**With HACS**

1. HACS → three dots menu → **Custom repositories**.
2. Add `https://github.com/odoricof/HA-SIP-INTERCOM`, type **Integration**.
3. Install **HA SIP INTERCOM** and restart Home Assistant.

**Manually**: copy `custom_components/sip` into the `custom_components` folder of your
Home Assistant configuration and restart.

## Configuration

In **Settings → Devices & services → Add integration** choose **HA SIP INTERCOM** and
enter the SIP server, user name and password of the account.

Everything else is set with the **Configure** button of the integration.

### Notifications and audio

You can turn on the notifications, choose the page opened by tapping Answer and exclude
single phones. Leave the audio codec on **Automatic**: change it only if the audio works
in one direction only.

### Outdoor station

- **Outdoor station SIP user**: the one called by the card's **Attiva video** (live
  view) button and the one the door opener command is sent to.
- **Outdoor station name**: shown instead of the number in the card, the notifications
  and the call history, when the caller is the user above.

### Door opener

There are two methods:

- **SIP MESSAGE (CUSTOM)**: for BPT intercoms. The intercom
  confirms that it received it.
- **Call+DTMF (Universal)**: for the other intercoms. It calls the outdoor station and
  sends the **DTMF code**. There is no confirmation: "door open" only means that the
  code was sent.

If you set a DTMF code with the first method too, it is used as a fallback when the
intercom refuses the message or does not reply.

### Recordings

The **Record calls** switch turns recording on and off. Every call is saved as `.mp4`
from the first ring until it ends, answered or not, with the video and the visitor's
voice (yours is not recorded).

The files go in the `intercom` folder of **Media** and are deleted after 30 days. You can
change both the folder and the days (`0` = keep forever). Other files in the folder are
left alone.

If you change the folder, choose one inside **Media**, otherwise the card cannot show the
recordings. Move the existing ones by hand: those left in the old folder no longer show
up in the card and are not deleted when they expire.

## Card

Add **SIP WebRTC** from the dashboard editor, where you find all the options. With a
single intercom there is nothing to set:

```yaml
type: custom:sip-webrtc-card
```

## Automations

- The `sip.open_door` action opens the door with the chosen method.
- The events `sip_recording_started` (with the file name) and `sip_recording_stopped`
  mark the start and the end of a recording, for example to get a notification.

## Known limitations

- On Android the call audio always plays on the loudspeaker and the volume keys control
  the ringer volume: a web page cannot change this, it needs support in the Companion
  app.

## License

MIT, see [LICENSE](LICENSE).
