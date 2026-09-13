# WebRTC calls — production setup

TaskFlow uses **WebRTC** for 1:1 audio/video calls with **Socket.IO signaling** (no media through the server).

## Development

Google public STUN is enabled by default:

```
stun:stun.l.google.com:19302
```

This works for local testing when both browsers are on the same network. Calls may fail across strict NAT/firewalls.

## Production (coturn)

For reliable calls in production, self-host **coturn** and configure these backend env vars in [backend/.env.example](../backend/.env.example):

```env
TURN_URL=turn:your-server.example.com:3478
TURN_USERNAME=taskflow
TURN_CREDENTIAL=your-shared-secret
```

The frontend fetches ICE servers from `GET /api/v1/chat/rtc-config`.

A single Metered URL is expanded to UDP, TCP, and TLS relays automatically. You can also set comma-separated URLs:

```env
TURN_URL=turn:example.com:3478,turns:example.com:443
```

### Quick coturn Docker example

```bash
docker run -d --network=host \
  -e TURN_USERNAME=taskflow \
  -e TURN_PASSWORD=your-secret \
  coturn/coturn
```

Point `TURN_URL` at your server's public IP/hostname.

## Limitations (v1)

- 1:1 calls only (no group video — requires an SFU like Livekit)
- No call recording
- Browser permission required for microphone/camera
