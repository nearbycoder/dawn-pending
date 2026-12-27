[![A little brass sun rises over a sleeping port. Dawn Pending.](public/media/cover.jpg)](https://nearbycoder.github.io/dawn-pending/)

# Dawn Pending

**Roll the sun up a sleeping city. One bad kick can undo the whole morning.**

A single-player climbing game by nearbycoder. You’re a brass wheel with eight telescoping rays. Wake the fish market, cross the tram cable and wind yourself into the empty sky socket, 390 metres above the pier. When you fall, the streets go back to sleep in reverse order.

The harbour light keeps you company. She has watched a baker put out two cups every morning for forty years. She’s been trying to thank him for something ever since.

**[Play now](https://nearbycoder.github.io/dawn-pending/play/)** · [Game site](https://nearbycoder.github.io/dawn-pending/) · [Watch the trailer and read the transcript](https://nearbycoder.github.io/dawn-pending/trailer/) · [Press kit](docs/press.md)

## Three controls

| Input | Roll on a surface, turn in the air | Extend all eight rays |
| --- | --- | --- |
| Keyboard | A / D or left / right | Space |
| Touch | Hold the arrow buttons | Tap or hold the sun button |
| Mouse | Point into the left or right third. Centre to coast. | Left button |
| Gamepad | Left stick or D-pad | Bottom face button or right trigger |

Let the wheel come to rest on the pier. Tap to kick off, then release to roll. The little brass rivets show where the rays will strike. Turning in the air changes the next contact. It can’t bend your flight.

- **Climb** by extending beside the cargo rack and holding left. Keep the rays tucked in under the bridge.
- **Save a fall** by extending just below a balcony. Keep holding and turn toward the ledge. At full speed, a gap between two rays can catch the tram cable.
- **Lock** by rolling briskly through the observatory slot, turning until the grooves glow mint, then extending once.
- **Breakfast stays served** if you make it to the top without putting the baker back to bed. The little cup beside your altitude tracks the challenge.

Esc, P, the pause button or gamepad Menu opens the pause menu. Hold R or the top face button for a quick restart. M toggles sound. Settings include four separate sound levels, captions, reduced motion, climbing hints, touch controls and a run timer.

The current climb, settings and records stay in local browser storage if available. Leaving the page pauses play. A saved hook or rack waits for you to hold the rays again. Your first clear opens the observatory records and an illustrated ending. The light’s story can be read or heard again from Records.

[![A long fall interrupted by a single hooked ray on a brass ledge.](public/media/catch.jpg)](https://nearbycoder.github.io/dawn-pending/play/)

## Run the release locally

The complete static site is in [public](public), including the compiled Blood module. Use Node.js 22.12 or newer. Serving the release requires no packages, service keys or backend.

```sh
git clone https://github.com/nearbycoder/dawn-pending.git
cd dawn-pending
npm run serve
```

Open [the site](http://127.0.0.1:4762/dawn-pending/) or [the player](http://127.0.0.1:4762/dawn-pending/play/). Use an HTTP server so that the browser can load modules, WebAssembly and media.

## Build the game

Download the [Blood v0.0.24 release](https://github.com/anomalyco/blood/releases/tag/v0.0.24) for your platform and extract the whole distribution together. The build accepts the pinned compiler at `~/.blood/toolchains/v0.0.24/blood`, an absolute path in `BLOOD_BIN` or a matching `blood` on PATH. Use a POSIX shell, Clang and `wasm-ld`. The release build used LLVM and LLD 22.1.8 on Apple silicon. The [build script](scripts/blood.sh) recognises Homebrew’s versioned LLVM 22 packages and supports explicit `BLOOD_CC` and `BLOOD_WASM_LD` paths. It gives each checkout its own Blood store. Set `DAWN_BLOOD_CACHE` to choose another directory outside the working tree.

```sh
npm run check
npm run build
npm test
npm run verify
```

Blood compiles [the simulation](simulation/) directly to [dawn.wasm](public/play/dawn.wasm) for `wasm32-unknown-unknown`. Its 120 Hz tick owns the contacts, angular and linear motion, all 33 solid and cable surfaces, gears, catches, reversals, socket, challenge and scoring. [The adapter](public/play/engine.js) reads its exported layout. The player has no JavaScript physics fallback.

The [renderer](public/play/scene.js) combines illustrated layers, procedural ironwork, shutters, commuters, boats and the animated sun. [Web Audio](public/play/sound.js) crossfades instrumental loops with altitude, softens the mix under dialogue and stops the rooster on a missed lock. [Story cues](public/play/story.js) expire when the moment has passed.

## Browser checks and production

Install the development dependencies with `npm ci`. With a local Chrome installation for H.264 playback, use the following commands.

```sh
npx playwright install firefox webkit
CHROME_CHANNEL=chrome BROWSERS=chromium,webkit,firefox npm run qa
npm run test:media
```

The optional media check uses FFmpeg and ffprobe. [Verification notes](docs/verification.md) cover deterministic runs, input emulation, deployment checks and how to capture the film from the shipping player.

## Reuse

[MIT](LICENSE) covers the code. [Asset credits and licences](ASSETS.md) cover the original game art, audio, film and text under CC BY 4.0 to the extent rights are held, the SIL Open Font License fonts and upstream software notices.
