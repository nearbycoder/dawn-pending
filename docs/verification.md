# How to verify a sunrise

## Build and simulation

Use the [pinned toolchain](../README.md#build-the-game). Run `npm run check` and `npm test`. For a cold build, point `DAWN_BLOOD_CACHE` to an empty directory outside the checkout. Blood refuses cache directories inside a working tree. The checked-in [dawn.wasm](../public/play/dawn.wasm) built with Blood v0.0.28 and LLD 21.1.8 is 26,989 bytes and has SHA-256 `fffe3fb012401be8d1227a744e631cb2167a2963cf895fff901b2d584d092b7f`.

For comparison, the 25,820-byte v1.0 module built with Blood v0.0.24 and LLD 22.1.8 has SHA-256 `91569eac223502202023dbdba1c26ef78fc47338a8d704264ab2d6fdcdaef3f0`.

[Blood tests](../simulation/game_tests.blood) cover directed kicks, torque in open air, a bridge jam, full-speed cable catches, hanging, release and the socket. The JavaScript tests load the compiled module with an empty import table. [Simulation tests](../tests/simulation.test.mjs) exercise the shipped map and include 2,560,000 seeded stress ticks. [Story tests](../tests/story.test.mjs) check subtitle timing, context, cue separation and the extra breakfast ending. [Caption tests](../tests/trailer.test.mjs) compare every spoken word with the descriptive transcript. All 19 cues stay under 20 characters per second, including spaces and speaker labels.

A [replay](../tests/replays/) is a JSON array of triples. Each triple gives a duration in 120 Hz ticks, a turn of −1, 0 or +1 and a ray button state of 0 or 1. Replays begin at the pier and contain no positions, teleports or checkpoint loads.

| Run | Result |
| --- | --- |
| [Sunrise](../tests/replays/sunrise.json) | 5,097 ticks, 42.475 s, 24 kicks, breakfast served. |
| [Winding](../tests/replays/winding.json) | 9,745 ticks, 81.208 s. Every input change is on a 100 ms boundary. |
| [Shutters](../tests/replays/shutters.json) | 12,059 ticks, 100.492 s. A 396.8 m drop to the water, a second rejection, a hook rescue and the final lock, all in one run. |
| [Shortcut](../tests/replays/shortcut.json) | Take the slanted roof across the channel to bypass the cargo rack. |
| [Socket](../tests/replays/socket.json) | Stop before the last press. The tests try a mistimed lock and catch a balcony or tram cable at terminal velocity. |

## Browser suite

Use the [browser setup](../README.md#browser-checks-and-production). The individual commands are `npm run test:player` and `npm run test:site`. By default they start and shut down a loopback server with a project subpath. For an installed Chrome use `CHROME_CHANNEL=chrome`. The player tests also accept `BROWSERS=chromium,webkit,firefox`.

The [browser driver](../tests/browser/client.mjs) controls animation timestamps to make input playback repeatable. It watches calls to the real Wasm exports, reads the state after each event and sends inputs through the page. It never writes a save or changes the wheel’s memory. A fresh clear must call the module 5,097 times. The browser suite checks that the served module matches the local file.

- Chromium plays the whole game and restarts with keyboard, mouse, two-finger touch events and a standard-mapping gamepad simulation. Touch sizes include 390 × 844, 568 × 320 and 768 × 1024. Firefox and WebKit play through using the keyboard. The phone, tablet and controller cases are emulations.
- Recovery tests cover save and reload in free fall, a paused hook, a full-speed cable catch, controller disconnect, rotating a small screen, denied storage, restart and persistent records. Audio tests check that playback starts on a gesture.
- The site tests use the real browser clock. They open and seek both film sizes, check decoded audio and WebVTT cues, swipe the gallery, operate the control guide and reveal the attic visitor. Separate-origin hosts exercise playback with captions, the standalone voice clip, frame focus, resizing, touch and a sandbox without storage. Axe checks the DOM across the site, media and game menus. The physics game itself needs visual play.
- The game pauses on lost focus. Some browsers restrict audio until a keyboard, pointer or touch gesture. Captions and play continue in silence if audio is blocked.

## Film, pictures and sound

The checked-in assets are ready to serve. To re-record the trailer, install the browser dependencies and provide Python 3 with NumPy, plus FFmpeg with libx264 and AAC. The release edit used Node 26.14.0, Python 3.9.6, NumPy 2.0.2 and FFmpeg 9.1.

```sh
CHROME_CHANNEL=chrome npm run film
npm run test:media
```

[Capture](../production/capture.mjs) drives the actual player with the Shutters replay. [The cut list](../production/cuts.mjs) sets the in and out ticks, pans, crops and speed changes. The film uses the city canvas with a separate control legend and title card. [The mix](../production/mix.py) follows actual play events, adds the explanation and score and cuts the rooster off. The result is 1,440 frames over 48 seconds at 30 fps in two resolutions, H.264 with stereo AAC at 48 kHz. The check decodes both films, tests faststart, measures loudness and true peak, decodes the audio banks and checks the press images. Rendering and encoding may vary slightly with browser, fonts and codecs.

## Static hosting

Serve [public](../public/) as one directory, preserving names, MIME types, byte ranges and its subdirectories. The GitHub Pages branch is the tree of that directory. No runtime services or account are required. For a fork, update canonical and social URLs in the HTML. Keep the trailing slash in the base URL. The direct video and caption files support a cross-origin HTML video element with `crossorigin="anonymous"`. The player can also run inside an iframe with `allow="autoplay; gamepad; fullscreen"`.

```sh
export BASE_URL=https://nearbycoder.github.io/dawn-pending/
npm run verify
CHROME_CHANNEL=chrome BROWSERS=chromium,webkit,firefox npm run test:player
CHROME_CHANNEL=chrome npm run test:site
```

[The release check](../scripts/verify.mjs) compares every deployed file with the local assets and checks MIME types, media CORS, frame headers and local links. It ignores the Pages control file. Without a base URL, the same command verifies a local copy.
