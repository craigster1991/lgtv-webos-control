import 'dotenv/config';
import { createTV } from './src/tv.js';
import { SSAP } from './src/commands.js';

const tv = createTV({
  ip: process.env.LGTV_IP,
  port: process.env.LGTV_PORT,
  mac: process.env.LGTV_MAC,
});

tv.on('connecting', () => console.log('Connecting...'));
tv.on('prompt', () => console.log('Accept the pairing request on your TV screen.'));
tv.on('error', (err) => console.error('Error:', err.message || err));
tv.on('close', () => console.log('Connection closed.'));

try {
  await tv.ready;
  console.log('Connected and paired. Listening for volume button presses... (Ctrl+C to stop)');

  // Subscribing to the volume stream makes the TV push an update on every
  // change — pressing Volume Up/Down on the remote fires this callback.
  let last = null;
  tv.subscribe(SSAP.getVolume, (err, res) => {
    if (err) return console.error('Subscription error:', err.message || err);

    const s = res.volumeStatus || res;
    const volume = s.volume;
    if (volume == null) return;

    const direction =
      last == null ? 'init' : volume > last ? 'VOLUME UP' : volume < last ? 'VOLUME DOWN' : 'unchanged';
    console.log(`[${new Date().toISOString()}] ${direction} → volume ${volume}  muted=${s.muteStatus ?? s.muted}`);
    last = volume;
  });
} catch (err) {
  console.error('Failed:', err.message || err);
  tv.disconnect();
}

// Keep the process alive and disconnect cleanly on Ctrl+C.
process.on('SIGINT', () => {
  console.log('\nStopping...');
  tv.disconnect();
  process.exit(0);
});
