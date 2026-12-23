<p align="center">
  <img src="docs/icon.png" width="96" alt="Drift icon">
</p>

<h1 align="center">%drift</h1>

<p align="center">
  Screensavers for your Urbit ship.<br>
  Put it fullscreen on a spare monitor or TV and let it drift.
</p>

![Flow: particles riding a churning noise field](docs/screenshots/flow.png)

## What it does

Drift is one fullscreen page that cycles through eight screensavers with slow fades through black. It's all drawn live in your browser (canvas and WebGL), so nothing repeats exactly.

| | |
|---|---|
| ![Warp](docs/screenshots/warp.png) **Warp**: a hyperspace starfield that surges into light-speed streaks every few seconds. | ![Flow](docs/screenshots/flow.png) **Flow**: thousands of glowing particles tracing swirling currents in a curl-noise field, with a new colour every visit. |
| ![Nebula](docs/screenshots/nebula.png) **Nebula**: a GPU shader of warped, layered noise, like slowly drifting cosmic clouds over a starfield. | ![Neon tunnel](docs/screenshots/tunnel.png) **Neon tunnel**: a GPU shader flying down an endless glowing grid tunnel that shifts colour as it goes. |
| ![Syllables](docs/screenshots/syllables.png) **Syllables**: rain made of Urbit `@p` syllables. Every few seconds a whole planet name assembles and its sigil blooms in the centre. | ![Sigil kaleidoscope](docs/screenshots/kaleidoscope.png) **Sigil kaleidoscope**: random Urbit sigils mirrored eight ways into a slowly turning, tinted mandala. |
| ![Life](docs/screenshots/life.png) **Life**: Conway's Game of Life, with cells glowing as they age and fading trails. It reseeds itself when it stalls. | ![Harmonograph](docs/screenshots/harmonograph.png) **Harmonograph**: damped pendulums tracing delicate curves over about 40 seconds, then fading for the next drawing. |

### Controls

The controls and cursor disappear after three seconds without mouse movement. Move the mouse to bring them back.

- **Previous / next**, or the dots to jump to a scene
- **Pause** the cycle, and choose how long each scene runs (30 s, 1, 3 or 10 minutes, or stay)
- **Shuffle** the order
- **Clock**: the time, large in the corner, with your ship's name under it
- **Fullscreen**

| Key | |
|---|---|
| `←` `→` | previous / next scene |
| `space` | pause or resume the cycle |
| `f` | fullscreen |
| `c` | clock |
| `h` | hide the controls entirely |

The page asks the browser to keep the screen awake while it's open. Your choices (scene, timing, shuffle, clock) are saved on your ship, so they follow you to any browser.

### In Vantage

[Vantage](https://github.com/itsTylerIRL/vantage) uses Drift as its screensaver: once you pick a time in Vantage's Settings, it comes up when you've been away, with your timing, shuffle and clock, and any key or movement ends it. The screen can still go to sleep as usual.

## Install

From your ship's dojo:

```
|install ~nosfyl %drift
```

Then open the Drift tile in Landscape, or go to `/apps/drift` on your ship, and press `f`.

## How it works

The `%drift` agent is tiny. It serves the page and stores one small JSON blob of your settings. Everything else runs in the browser:

- **2D scenes** use a canvas with additive blending for the glow. Flow's particles follow the *curl* of 3D Perlin noise, which swirls without sinks, so they never clump into a few streams.
- **Shader scenes** are GLSL fragment shaders on a single fullscreen triangle. Nebula renders at a reduced internal resolution so it stays smooth on large displays.
- **Urbit touches**: the syllable rain uses the real 256 prefixes and 256 suffixes `@p` names are built from, and sigils are drawn with [`@urbit/sigil-js`](https://github.com/urbit/sigil-js) (MIT, vendored as `web/sigil.js`).

How smooth it runs depends on your GPU. If a scene stutters on an older machine, set it to skip that scene with next, or pick a longer time per scene for the lighter ones.

## Development

```
desk/
  app/drift.hoon   agent: serves the page, keeps the settings blob
  web/             index.html, app.js (all scenes), style.css, sigil.js, icon.png
  desk.docket-0    Landscape tile
dev.sh             copy desk/ into a pier and |commit
```

On a fake ship or comet:

```
|new-desk %drift, =gall &
|mount %drift
```

Then, after each edit:

```sh
./dev.sh <pier-dir> <tmux-session-running-the-ship>
```

The first time, run `|install our %drift`.

### Adding a scene

Scenes live in the `SCENES` array in `desk/web/app.js`.

- A **2D scene** has `id`, `name`, `blurb`, and `init(s)` / `frame(s, t, dt)`. `s.c` is the canvas context, and `s.w` / `s.h` are the size in CSS pixels.
- A **shader scene** has `id`, `name`, `blurb` and a `gl` string: a fragment shader with `uniform vec2 R` (resolution) and `uniform float T` (seconds).

### Publishing from your own ship

```
|new-desk %drift
|mount %drift
```

Copy `desk/*` into `<pier>/drift/`, then run:

```
|commit %drift
|install our %drift
:treaty|publish %drift
```

## License

MIT. See [LICENSE](LICENSE).
