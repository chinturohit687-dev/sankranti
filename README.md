# Sankranti on the Godavari

An immersive, scroll-driven 3D walk — one kilometre through an Andhra Pradesh
village during Sankranti, from the Bhogi dawn bonfire to fireworks over the
Godavari at night.

Built as a **Next.js (App Router) + TypeScript + Tailwind CSS** application that
hosts the reference experience's procedural **Three.js** village engine
([reference site](https://sankranti-village.vercel.app/)):

- **Opening / loading screen** — hand-drawn "SANKRANTI ON THE GODAVARI" title,
  ember particles, sunrise glow and a live loading line.
- **Realistic procedural village** — mud houses and tiled roofs, lanes, coconut
  and banana trees, paddy fields, rangoli, kites, bullock carts, villagers,
  Shiva temple (with an enterable sanctum for darshan), the Godavari river and
  fireworks — every model generated in code, no placeholder boxes.
- **1 km journey in six acts**
  1. Village Dawn — sunrise, Bhogi bonfire, chimneys, rooster calls
  2. Traditional Village — decorated houses, rangoli, pongal pots, market
  3. Sankranti Celebrations — kites over the paddy, cockfight ring, fair
  4. Kanuma Celebration — decorated cattle, carts, fields and farmers
  5. Godavari River — animated shader water, boats, sunset, river harathi
  6. Grand Finale — night lights, temple town across the water, fireworks
- **Camera controls** — Eye level · Ground · Drone · From top · Turn left ·
  Turn right · Zoom in · Zoom out · Spin · Walk on · Sharpest, plus stop-anywhere
  free camera with mouse/touch orbit, pan and pinch zoom.
- **Scroll-based experience** — native smooth scroll drives the camera along the
  road; lighting, sky, fog and ambience shift from dawn to noon to sunset to night.
- **Animations** — clouds, birds, swaying trees, flying kites, walking and
  dancing villagers, bullock carts, river waves, fire, fireworks, fireflies.
- **Audio** — every sound (folk percussion, nadaswaram-like calls, temple bells,
  conch, crowd, river, birds, fireworks) is synthesised in the browser with the
  Web Audio API and spatialised along the road; mute toggle + per-sound volume.
- **Temple mantra layer** — on entering the temple, a second audio track (the
  first 25 seconds of the *Aum Namah Shivaya* chant, looped) fades in and plays
  alongside the unchanged village ambience; it follows the sound toggle and
  fades out when you walk back to the road.
- **Mobile responsive** — touch controls, adaptive resolution and quality levels.
- **Performance** — chunked procedural geometry, instancing, LOD/visibility
  culling, adaptive pixel ratio, quality presets and a loading percentage.
- No paid APIs or external 3D assets.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## Project structure

```
app/
  layout.tsx            Next.js metadata, viewport, global styles
  page.tsx              route entry
  globals.css           Tailwind CSS
  reference.css         reference experience styles (loader, HUD, camera bar)
components/
  VillageExperience.tsx mounts the village shell + Three.js engine
lib/
  bootstrap.ts          loader bootstrap (window.__open / window.__fail)
public/
  three.min.js          Three.js build used by the reference engine
  village-engine.js     the procedural 3D world, controls, audio and shaders
  village-markup.html   loader, canvas and HUD markup
  temple-mantra.js      temple-only mantra layer (mixes over the ambience)
  temple-mantra.mp3     chant segment, 0:00-0:25, looped while inside the temple
scripts/
  extract-reference.mjs regenerates the three extracted files from the reference
```

### How it works

`VillageExperience` is a client component. On mount it injects the reference
markup (`public/village-markup.html`), runs the small bootstrap that defines
`window.__open` / `window.__fail`, then loads `three.min.js` followed by
`village-engine.js`. The engine grabs `#gl`, builds the world in chunks while
updating the loading percentage, and takes over scrolling, rendering and audio.

To re-extract assets from an updated reference:

```bash
# place the reference index.html + three.min.js in ../sankranti-ref
node scripts/extract-reference.mjs
```

## Credits

- Experience and world engine based on the reference
  [Sankranti on the Godavari](https://sankranti-village.vercel.app/).
- [Three.js](https://threejs.org/) (MIT), [Next.js](https://nextjs.org/),
  React, Tailwind CSS, React Three Fiber and Drei are listed in `package.json`.
