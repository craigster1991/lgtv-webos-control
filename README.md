# LGTV

Prototype. Connects to an LG webOS TV and listens for volume button presses on the remote.

End goal: relay those volume events to an amp. Amp part is WIP.

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `LGTV_IP` — TV IP address
- `LGTV_PORT` — 3001 (TLS) or 3000 (plain). Default 3001.
- `LGTV_MAC` — only needed for `turnOn()` (Wake-on-LAN)

## Run

```bash
npm start
```

First run, accept the pairing prompt on the TV screen. After that it stays connected and logs every volume up/down. Ctrl+C to stop.

## Layout

- `index.js` — entry, subscribes to volume stream, logs presses
- `src/tv.js` — TV controller (connect, pair, helpers)
- `src/commands.js` — webOS SSAP endpoint registry

## TODO

- Forward volume events to amp
- Keep alive 24/7, reconnect on drop
- maybe rewrite in python for pi

## Credits

Built on [lgtv2](https://github.com/hobbyquaker/lgtv2) by hobbyquaker for the webOS connection and SSAP requests.
