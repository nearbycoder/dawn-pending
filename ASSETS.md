# Artwork, recordings and other assets

The [MIT licence](LICENSE) covers the game and site code, build tools, tests and replay inputs written for Dawn Pending. The original visual and sound assets are available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) to the extent nearbycoder holds rights in them. This includes the film, music, voice and effects masters, icons, artwork, stills, original narrative and captions. Third-party notices and fonts keep their own terms. The [credits](public/credits.txt) travel with the playable build.

Suggested attribution for the unmodified media is “Dawn Pending by [nearbycoder](https://github.com/nearbycoder/dawn-pending) (2026), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).” Indicate edits if you make any.

## Illustrations and animation

The nine WebP plates in [public/media](public/media) were generated for this project with OpenAI ImageGen. [Illustration notes](docs/illustration.md) include prompts and reference credits. The SVGs, the animated brass sun, gears, street life, water, changing light, character expressions and moving shutters use original vector and Canvas 2D drawing code. The cover and social card are set in HTML and CSS over the harbour painting. All six gameplay stills and the poster use the actual player.

## Sound and narration

OpenAI Sound generated original instrumental music, ambience, mechanical and street effects, and the fictional harbour light’s spoken English. The same synthetic character performs in the trailer. No existing song, third-party recording or impersonation was requested. The files here are edited production assets. The game and film need no online sound service.

| Recording | Use |
| --- | --- |
| [Breakwater](public/audio/breakwater.mp3), [Cable](public/audio/cable.mp3), [Orrery](public/audio/orrery.mp3) | Three instrumental loops. The mix follows the height of the wheel. |
| [Inlet](public/audio/inlet.mp3), [Wind](public/audio/wind.mp3) | Harbour and air beds. A fast descent brings the wind forward. |
| [Sunrise](public/audio/sunrise.mp3) | The music after a successful lock. |
| [Foley](public/audio/foley.mp3) | Ten edited sounds for the mechanism and the city. The rooster cuts off on a missed lock. |
| [Voice](public/audio/voice.mp3) | Thirty-six lines with a [timed cue sheet and transcript](public/audio/cues.js). |
| [Breakfast](public/audio/breakfast.mp3) | Standalone voice excerpt, “You just undid breakfast.” |
| [Score](production/score.flac), [Invitation](production/invitation.flac) | Edited music and speech masters for the trailer. The trailer also uses sounds and dialogue from the game banks. |

[The mastering script](scripts/master.py) documents the original edits and gain staging, including equal-power loop seams. Its input would be replacement 48 kHz stereo PCM16 WAV reels matching the edit list. The published banks are sufficient to rebuild the game and trailer. Source sessions, unselected takes and generation state are excluded.

## Third-party notices

- [Blood](https://github.com/anomalyco/blood) v0.0.24 supplies the Wasm runtime and maths. [Credits](public/credits.txt) includes its MIT licence and the upstream musl and FDLIBM notices.
- [Marcellus](https://fontsource.org/fonts/marcellus) and [DM Sans](https://fontsource.org/fonts/dm-sans) are self-hosted Latin WOFF2 fonts from Fontsource. Their SIL Open Font License 1.1 notices are [Marcellus](public/fonts/marcellus-OFL.txt) and [DM Sans](public/fonts/dm-sans-OFL.txt).
- Playwright and axe-core are test dependencies. NumPy and FFmpeg are optional production tools. None is loaded by the site.
