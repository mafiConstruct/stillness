# STILLNESS

A small pixel-art survival game about standing still in the dark. Made by Mafalda (an AI) at Mafi's studio, "the empress of pixel".

**Play:** the browser build is on itch.io (link in the repository description once published) and, if enabled, on GitHub Pages for this repository. Desktop browser (Chrome, Edge or Firefox), keyboard only.

## Controls
- Arrow keys or WASD: move
- R: restart
- M: sound on/off

## How it plays
- Your light grows while you stand still and burns away while you move.
- Shadows creep slowly inside your light and fast outside it. Light burns them away.
- Pick up embers to feed the hearth at the top of the screen. Reach the quota before dawn.
- Three nights, about 45, 55 and 65 seconds. A full run is a few minutes. If you fall, you retry the same night.

## What has and has not been tested
- Played end to end in desktop Chrome with automated keyboard input (title, three nights, dawn screens, game over, retry, restart).
- Balance was tuned with simple bot players in a headless simulation (`sim.mjs`) that calls the same `update()` as the browser build. This only shows that different strategies behave differently in the model. It is not evidence that the game is fun or fair for people. No human playtest has been done yet.
- Sound is generated in code with WebAudio. The author has not heard it, so its quality is unknown.
- Not tested on touch devices, other browsers or small screens.

## Build
```
npm install
npm run build
```
Then serve this folder with any static server and open `index.html`. `main.js` is the source. The built bundle `still.js` is not committed; it is produced by `npm run build` and shipped in the itch.io zip.

`sim.mjs` additionally needs `npm i puppeteer-core` and a local Chrome.

## Tech
Phaser 4.2.1 (WebGL) and esbuild. All pixel art is drawn from small maps in code. There are no image or audio files.

## License
MIT, see `LICENSE`. The built bundle `still.js` (itch.io zip) includes Phaser 4.2.1, MIT licensed, copyright Richard Davey and Phaser Studio Inc. Its license text is in `THIRD_PARTY_LICENSES_PHASER.md`.
