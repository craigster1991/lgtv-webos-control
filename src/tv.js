import lgtv2 from 'lgtv2';
import dgram from 'node:dgram';
import { SSAP } from './commands.js';

/**
 * Create a connected LG webOS TV controller.
 *
 * @param {object} opts
 * @param {string} opts.ip    TV IP address
 * @param {string} [opts.port='3001']  3001 = TLS (wss), 3000 = plain (ws)
 * @param {string} [opts.mac] TV MAC address — required only for turnOn() (Wake-on-LAN)
 * @returns {object} controller with helper methods + lifecycle hooks
 */
export function createTV({ ip, port = '3001', mac } = {}) {
  if (!ip) throw new Error('createTV: ip is required');

  const isSecure = String(port) === '3001';
  const url = `${isSecure ? 'wss' : 'ws'}://${ip}:${port}`;

  const lgtv = lgtv2({
    url,
    // webOS serves a self-signed cert on the TLS port.
    wsconfig: isSecure
      ? {
          keepalive: true,
          keepaliveInterval: 10000,
          dropConnectionOnKeepaliveTimeout: true,
          keepaliveGracePeriod: 5000,
          tlsOptions: { rejectUnauthorized: false },
        }
      : undefined,
  });

  // Resolves on the first successful connect+pair; handy to `await` at startup.
  let markReady;
  const ready = new Promise((resolve) => {
    markReady = resolve;
  });
  lgtv.on('connect', () => markReady());

  /** Promisified request. Rejects on error or if not connected. */
  function request(uri, payload) {
    return new Promise((resolve, reject) => {
      lgtv.request(uri, payload, (err, res) => {
        if (err) return reject(err instanceof Error ? err : new Error(String(err)));
        if (res && res.returnValue === false) {
          return reject(new Error(`TV rejected ${uri}: ${JSON.stringify(res)}`));
        }
        resolve(res);
      });
    });
  }

  /** Subscribe to a value stream. cb receives (err, res) on every update. */
  function subscribe(uri, cb) {
    return lgtv.subscribe(uri, cb);
  }

  /** Lazily-opened pointer/keyboard socket for remote-control button presses. */
  function getPointerSocket() {
    return new Promise((resolve, reject) => {
      lgtv.getSocket(SSAP.getPointerInputSocket, (err, sock) =>
        err ? reject(err) : resolve(sock)
      );
    });
  }

  /** Send a magic packet to wake the TV. Needs the TV's MAC; no websocket required. */
  function wakeOnLan(targetMac = mac) {
    return new Promise((resolve, reject) => {
      if (!targetMac) {
        return reject(new Error('turnOn requires a MAC address (set LGTV_MAC / pass mac).'));
      }
      const clean = targetMac.replace(/[^0-9a-fA-F]/g, '');
      if (clean.length !== 12) return reject(new Error(`Invalid MAC: ${targetMac}`));

      const macBytes = Buffer.from(clean, 'hex');
      const packet = Buffer.alloc(102);
      packet.fill(0xff, 0, 6); // 6 bytes of 0xFF
      for (let i = 1; i <= 16; i++) macBytes.copy(packet, i * 6); // MAC x16

      const socket = dgram.createSocket('udp4');
      socket.once('error', (err) => {
        socket.close();
        reject(err);
      });
      socket.bind(() => {
        socket.setBroadcast(true);
        socket.send(packet, 0, packet.length, 9, '255.255.255.255', (err) => {
          socket.close();
          err ? reject(err) : resolve(true);
        });
      });
    });
  }

  const api = {
    // lifecycle / escape hatches
    ready,
    request,
    subscribe,
    raw: lgtv,
    on: (...args) => lgtv.on(...args),
    disconnect: () => lgtv.disconnect(),

    // --- Audio ---
    // Normalizes across firmware: newer nests under volumeStatus, older is flat;
    // mute is muteStatus or muted depending on version.
    getVolume: () =>
      request(SSAP.getVolume).then((res) => {
        const s = res.volumeStatus || res;
        return {
          volume: s.volume,
          muted: s.muteStatus ?? s.muted,
          maxVolume: s.maxVolume,
          soundOutput: s.soundOutput,
          raw: res,
        };
      }),
    setVolume: (volume) => request(SSAP.setVolume, { volume }),
    volumeUp: () => request(SSAP.volumeUp),
    volumeDown: () => request(SSAP.volumeDown),
    setMute: (mute) => request(SSAP.setMute, { mute }),
    mute: () => request(SSAP.setMute, { mute: true }),
    unmute: () => request(SSAP.setMute, { mute: false }),
    getAudioStatus: () => request(SSAP.getAudioStatus),
    getSoundOutput: () => request(SSAP.getSoundOutput).then((res) => res.soundOutput ?? res),
    changeSoundOutput: (output) => request(SSAP.changeSoundOutput, { output }),

    // --- Power ---
    turnOff: () => request(SSAP.turnOff),
    turnOn: (m) => wakeOnLan(m), // Wake-on-LAN — TV must have "Mobile TV On" enabled
    getSwInfo: () => request(SSAP.getSwInfo),
    getSystemInfo: () => request(SSAP.getSystemInfo),

    // --- Notifications ---
    sendToast: (message) => request(SSAP.createToast, { message }),
    sendAlert: (payload) => request(SSAP.createAlert, payload),

    // --- Apps ---
    listApps: () => request(SSAP.listApps).then((res) => res.launchPoints ?? res),
    getForegroundApp: () => request(SSAP.getForegroundApp).then((res) => res.appId ?? res),
    launchApp: (id, params) => request(SSAP.launchApp, { id, ...(params ? { params } : {}) }),
    closeApp: (id) => request(SSAP.closeApp, { id }),
    getAppState: (id, sessionId) => request(SSAP.getAppState, { id, sessionId }),
    openUrl: (target) => request(SSAP.openUrl, { target }),

    // --- Media controls ---
    play: () => request(SSAP.play),
    pause: () => request(SSAP.pause),
    stop: () => request(SSAP.stop),
    rewind: () => request(SSAP.rewind),
    fastForward: () => request(SSAP.fastForward),

    // --- TV / channels / inputs ---
    channelUp: () => request(SSAP.channelUp),
    channelDown: () => request(SSAP.channelDown),
    openChannel: (channelNumber) => request(SSAP.openChannel, { channelNumber }),
    getChannelList: () => request(SSAP.getChannelList).then((res) => res.channelList ?? res),
    getCurrentChannel: () => request(SSAP.getCurrentChannel),
    getChannelProgramInfo: () => request(SSAP.getChannelProgramInfo),
    listInputs: () => request(SSAP.listInputs).then((res) => res.devices ?? res),
    switchInput: (inputId) => request(SSAP.switchInput, { inputId }),

    // --- Text entry ---
    insertText: (text, replace = 0) => request(SSAP.insertText, { text, replace }),
    sendEnterKey: () => request(SSAP.sendEnterKey),
    deleteCharacters: (count = 1) => request(SSAP.deleteCharacters, { count }),

    // --- Remote-control buttons (HOME, BACK, UP, DOWN, LEFT, RIGHT, ENTER, ...) ---
    sendButton: async (name) => {
      const sock = await getPointerSocket();
      sock.send('button', { name });
    },
    click: async () => {
      const sock = await getPointerSocket();
      sock.send('click');
    },

    // --- Misc ---
    getServiceList: () => request(SSAP.getServiceList).then((res) => res.services ?? res),
  };

  return api;
}
