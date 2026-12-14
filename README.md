# Past the War

An interactive graphic novel about the Vietnam War: part comic book, part film, part 3D space.
Scroll is the camera. Ink-wash environments drift in parallax, comic panels tilt past like pages in wind,
rain turns into falling bombs, and every sound is synthesized live in the browser.

## Run it

Any static server works. With Python:

```
python tools/serve.py        # http://127.0.0.1:8765 (caching disabled, good for editing)
python tools/serve.py --lan  # also reachable from a phone on the same Wi-Fi; prints the address
```

Open the URL, put on headphones, click **Click to begin** (**Tap to begin** on a phone), and scroll.
The ticks on the right jump between chapters (hover for titles); bottom-left toggles sound, auto-scroll and full screen.
Any comic panel opens full screen when clicked or tapped (Esc closes it); on a tall screen you swipe across the painting.

To check phone and tablet layouts side by side, open `http://127.0.0.1:8765/tools/devices.html`
(`?only=0&scale=0.8` shows just the phone, shrunk to fit).

## Publish

Live at https://past-the-war.netlify.app (Netlify project `past-the-war`; this folder is linked to it in `.netlify/`).
To publish an update:

```
netlify deploy --prod
```

`netlify.toml` runs `tools/build_site.py` first, which copies only what the page uses into `site/` (never `raw/`,
`dist/` or `tools/`), adds caching headers, and makes the share-preview image link absolute. Add `?lang=vi` to the
address to share the Vietnamese version.

## The story

A cold open in the middle of a B-52 strike on Vĩnh Linh in 1967 (the rain that becomes bombs),
then two years back to the river, the Bến Hải, the line that cut the country in two.
Hạnh, her brother Tuấn and his bamboo flute; the tunnels; the Trường Sơn road; Thomas, nineteen, from Ohio,
and his sister's photograph; a notebook found in the mud; forty years in a drawer; lanterns on the river.

Hạnh, Tuấn and Thomas are fictional. The history around them is not: the archive notes
(Geneva 1954, Rolling Thunder, Đà Nẵng, Vịnh Mốc, Arc Light, troop levels, casualty estimates, UXO)
are drawn from widely published figures and are written cautiously where estimates vary.

Faces are drawn without eyes on purpose: the characters are not anyone in particular, so they can be everyone.

## How it is built

| Path | What it is |
| --- | --- |
| `index.html` | The whole script: chapters, narration, panels, cues |
| `css/style.css` | Greyscale ink look, panels, captions, notebook, HUD |
| `js/main.js` | Scroll engine: cue system (environment, theme, sound, weather), parallax, tilting panels, sticky sequences (with a camera that pans across the painting on portrait screens), 3D notebook, lanterns, chapter rail, panel viewer |
| `js/fx.js` | Canvas FX: rain in depth that turns into bombs, ink-bloom explosions, ash, tunnel dust, tracers, fireflies, lanterns. Effects are wiped away around the narration ("quiet zones"), so nothing ever covers the words. Rain and bombs have separate particle budgets, so a full storm on a large screen never crowds out the bombs |
| `js/audio.js` | Procedural Web Audio: rain, wind, B-52 drone, whistles, explosions, tinnitus, heartbeat, crickets, birds, gunfire, jets, the flute (an original pentatonic air), a đàn bầu-like line |
| `assets/img` | Panels and environments (greyscale WebP, 2400 px; `-m` files are 1200 px for small screens) |
| `assets/layers` | Transparent ink cut-outs for parallax (mountains, village, paddies, jungle, bomb, blast, title), the side-on B-52 that crosses the sky in endless cells, and three seamless cloud bands that drift forever |
| `assets/video` | Short Flow animations, soft-looped against their still paintings |
| `tools/process_assets.py` | Converts Flow downloads (`raw/`) into web assets; turns ink-on-white into transparent ink |
| `tools/make_sky_layers.py` | Makes cloud bands horizontally seamless and trims the B-52 cut-out |
| `tools/make_mobile.py` | Makes the `-m` small-screen variants and `assets/og.jpg` (share image). Run it again after changing any painting |
| `tools/build_artifact.py` | Builds `dist/` for publishing |
| `tools/devices.html` | Dev-only phone / landscape / tablet preview |

Story beats are driven by `<div class="cue">` elements placed in the text. Each cue can set
`data-env`, `data-theme`, `data-beds` (ambient sound levels), `data-fx` (weather) and `data-on` (one-shot events
such as `whiteout`, `heartbeat`, `flute`, `jet`, `firefight`). Scrolling backwards restores the world exactly,
because the state at every cue is precomputed. Jumping to a chapter is a hard cut: the weather arrives at once
and nothing from the previous scene keeps falling.

Each sticky sequence takes `data-focus="from,to"`: the horizontal point of the painting (in %) that a portrait
screen centres on at the start and end of the scene, so a phone sees the right part of every wide painting.

### Languages

English and Tiếng Việt. English lives in `index.html`; `js/i18n.js` holds the Vietnamese, each line paired with the
English it replaces (gettext style), so a translation is corrected by editing its pair. A string without a pair stays
in English, and `I18N.missing()` in the browser console lists any. Readers choose on the start screen or with the
VI / EN button in the controls; the choice is remembered on the device, a Vietnamese-language browser starts in
Vietnamese, and `?lang=vi` or `?lang=en` in the address forces one for a shared link. Caveat Brush has no Vietnamese
tone marks, so in Vietnamese the brush lettering uses Sriracha. In the notebook, the left page is Tuấn's own Vietnamese
in both languages and the right page stays the English translation Thomas received.

### Small screens

Phones load the `-m` paintings through `<picture>` / `srcset`, skip the background sky video, draw the canvas
at a lower resolution and with fewer particles, fly fewer (but larger) bombers, and read the notebook one page
at a time. Images and the lantern clip load only as their scenes approach. Sound pauses when the tab is hidden.
Sound is budgeted: explosions, whistles, bomber passes and gunfire share small voice pools (smaller on phones,
where the reverb is also shorter), a `barrage` bed carries the density of a carpet strike, ambience beds that
no scene is using are unplugged from the mix, and muting suspends the whole audio engine.
During a raid the words hold still on phones and tablets (they are under the reader's thumb); the world and the
paintings carry the quake as a smooth tremor of about 14 Hz, sized to the screen so it takes the same share of a phone
as of a desktop. Desktops keep the original hard shake, words included.
`prefers-reduced-motion` turns lightning flicker into a slow glow and removes shake and the 3D lean.

## Credits

Images and video generated with Google Flow (Nano Banana 2.1, Omni 1.2 Flash).
Inspired by the form of SBS's *The Boat*; the story, art and code here are original.
