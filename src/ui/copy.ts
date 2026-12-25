/** Longer player-facing texts, kept together so they can be checked against docs/PRD.md. */
import type { BreathFrom, FailureReason, SetupStep } from '../app/ports.ts';
import type { IconName } from './art.ts';

export const CONSENT: readonly { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'smile', title: 'What the camera reads',
    text: 'Your smile, blinks, closed eyes, talking (yes or no), breathing movement and pulse. The animals copy them. That is all they are for.',
  },
  {
    icon: 'camera', title: 'Where the video goes',
    text: 'From this browser to the Node program on this same computer, and nowhere else. It is never saved.',
  },
  {
    icon: 'door', title: 'What Presage receives',
    text: 'While the camera is on, the Presage SDK checks the API key and sends numbers to Presage about once a minute: pulse, heart rhythm and breathing rate, for its AI summary service. Never video. The game does not use the summaries, and the SDK has no switch for them. Its telemetry is off.',
  },
  {
    icon: 'book', title: 'What is kept',
    text: 'Stars, keepsakes, settings, a skyline shaped by your breath, and the Snow Day timer, in this browser only. “Erase guestbook” in Settings deletes it all.',
  },
];
/** The morning line about the hills, by whose breathing drew them. */
export const HILLS: Readonly<Record<BreathFrom, string>> = {
  camera: 'See those mountains? That is how you breathed last night.',
  paw: 'See those mountains? They follow the breathing you did with your paws.',
  both: 'See those mountains? Your own breath drew some, your paws the rest.',
};
export const NOT_MEDICAL = 'This is a cozy toy, not a medical device. It says nothing about your health.';

export const SETUP: Readonly<Record<SetupStep, { title: string; text: string }>> = {
  starting: { title: 'Opening the shutters', text: 'If the browser asks about your camera, choose Allow.' },
  find: { title: 'Let the inn see you', text: 'Face and shoulders in the mirror, please.' },
  neutral: { title: 'Rest your face', text: 'No smile yet. Just look at the mirror.' },
  smile: { title: 'Now smile at Pip', text: 'Go on, a big one. Pip smiles when you do.' },
  breath: { title: 'Breathe as you like', text: 'Sit still for a moment while Pip finds your rhythm.' },
  done: { title: 'The inn is open', text: 'Guests are on their way.' },
};

export const FAILURES: Readonly<Record<FailureReason, { title: string; text: string; retry: boolean }>> = {
  'no-key': { title: 'The key is missing', text: 'Camera play needs a Presage API key in the .env file next to the game. Add it, restart the server, then try again.', retry: true },
  auth: { title: 'Presage did not accept the key', text: 'Check that the API key in the .env file is copied in full, restart the server, then try again.', retry: true },
  credits: { title: 'The key has run out of credits', text: 'Presage says this key has none left. Paw Mode needs no key at all.', retry: false },
  network: { title: 'The inn lost its line', text: 'The game server or the internet is out of reach. Check that the server window is still open, then try again.', retry: true },
  'no-camera': { title: 'No camera found', text: 'Plug one in or switch it on, then try again.', retry: true },
  'camera-busy': { title: 'The camera is busy', text: 'Another app is using it. Close video calls and camera apps, then try again.', retry: true },
  denied: { title: 'The camera is not allowed', text: 'Click the camera or lock icon in the address bar, choose Allow, then try again.', retry: true },
  'no-picture': { title: 'The camera stopped before sending a picture', text: 'Try again. If it keeps happening, close and reopen the browser.', retry: true },
  'low-fps': { title: 'This computer is very busy', text: 'It cannot pass on enough pictures a second right now. Closing other apps and plugging in the charger helps.', retry: true },
  'slow-camera': { title: 'Your camera slowed down', text: 'In dim light this webcam takes fewer than the 20 pictures a second the Presage SDK needs. The game already tried to speed it up. A small lamp facing you should be enough; you do not need daylight.', retry: true },
  'metric-not-authorized': { title: 'This key cannot read everything', text: 'The Presage key is missing a permission the guests need. Paw Mode works without it.', retry: false },
  online: { title: 'Camera play lives on your own computer', text: 'It reads your smile and breath with a small program next to the game, so your video never travels the internet. Get it at github.com/Dronzer2code/Copycat-Inn. Here you can play everything with your paws.', retry: false },
  browser: { title: 'Camera play needs Chrome or Edge', text: 'This browser cannot pass camera pictures to the inn. Open this page in Chrome or Edge on this computer, or play right here in Paw Mode.', retry: false },
  unsupported: { title: 'Camera play cannot run on this computer', text: 'The Presage SDK runs on Windows (x64), macOS (Apple silicon) and Linux (x64 or arm64, glibc 2.35 or later). Paw Mode works everywhere.', retry: false },
  unknown: { title: 'The camera stopped', text: 'Something went wrong between the camera and the inn. Trying again usually helps.', retry: true },
};
