# 🏮 Tidebound Vale — An Open World

![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bimaadijaya007/tidebound-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bimaadijaya007/tidebound-vale/reward.svg)

A complete open world in the browser: one wide valley of harbours, forest,
lake, desert and snow that you cross **on foot, on horseback and by boat**,
following a gold quest route between twelve named landmarks to relight the
Lantern Festival.

Built for the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).
Plain static files, no build step, no network requests: open `game/index.html`
through any static server (or run `node serve.ts` and visit
http://localhost:8080).

## How to play

| Key | Action |
| --- | --- |
| WASD / arrows | Move (walk, ride or sail) |
| Mouse click | Set a course to that point |
| SHIFT | Sprint / gallop (stamina) |
| E | Talk, ride Biscuit, sail, dismount |
| M | Full map of the Vale |
| F | Lantern on/off |
| Wheel | Zoom camera |
| P / Esc | Pause · R restart · N mute · H help |

## The world

- **12 landmarks** — Port Lumen, Old Windmill, Emberwood, Glasslake, Shrine
  of Tides, Skybridge, Dune Bazaar, Crystal Caves, Frostpeak, Mist Falls,
  Gull Harbor and Sunspire Lighthouse — each discovered, named on screen and
  inked onto the map.
- **A map that matches the world** — live minimap plus a full Vale map (M)
  with roads, biomes, your position, heading and the dotted quest route.
- **8 festival tasks** — talk to Mira, gather 5 sun-shards, ride the horse,
  sail Glasslake, cross the desert to the bazaar, ring the Frostpeak bell,
  light the lighthouse, and bring the light home.
- **Three ways to cross** — walk with sprint/stamina, gallop on Biscuit the
  horse, sail Tomas' boat; water and land rules keep each in its element.
- **Living details** — six named villagers with dialogue, coins along the
  roads, windmill sails, a rotating lighthouse beam, festival lanterns,
  particles, dusk light and a synthesised WebAudio theme (no audio files).
- **Deterministic screenshot staging** — `?shot=cover|map|ride|quest`
  renders seeded gameplay frames (see `shots.json`).

## Source layout

- `game/src/world.js` — biomes, landmarks, roads, villages, people, pickups
- `game/src/quests.js` — the 8-task Lantern Festival chain and route targets
- `game/src/render.js` — terrain, structures, characters, vehicles, HUD, maps
- `game/src/main.js` — state, input, movement, discovery, screenshot staging
- `game/src/audio.js` — synthesised music and effects
- `game/src/config.js` — world scale, palette and tuning

All artwork is drawn in code; all names, characters and places are original.
