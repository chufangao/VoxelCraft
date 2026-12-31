# VoxelCraft

**Play live in your browser:** https://chufangao.github.io/VoxelCraft/

A **zero-dependency** Minecraft clone written in pure vanilla JavaScript, raw WebGL2, Canvas 2D, Web Audio API, and CSS3 — playable directly in any modern web browser with no build step, no bundler, no npm packages, and no CDN imports.

## Features

- **Pure WebGL2 Voxel Engine**: Custom shaders, `TEXTURE_2D_ARRAY` procedural 16×16 pixel-art textures (zero atlas bleeding), frustum culling, per-vertex 4-level Ambient Occlusion (AO), directional face shading, animated translucent water, crossed flora, and 3D torches.
- **Infinite Procedural World & 10 Liminal Spaces (50/50)**: By default, every new seed rolls a **50% Regular Minecraft Overworld** (Plains, Forest, Desert, Mountains, Snowy Taiga, Beaches, Oceans, 3D caves, ores, trees, starter cottage) or **50% Liminal Space** across 10 handcrafted infinite realms — or pick any realm directly from the Title Screen:
  1. **Level 0 — The Backrooms** (yellow wallpaper maze, damp carpet, humming fluorescent drop-ceiling)
  2. **Level 37 — The Poolrooms** (glossy white ceramic basins, turquoise water, arched colonnades, skylights)
  3. **The Dead Mall** (abandoned 90s two-story terrazzo atrium, glass storefronts, neon fascia)
  4. **Level 5 — The Endless Hotel** (burgundy carpet corridors, vintage striped walls, identical dimly lit rooms)
  5. **Level 1 — Endless Parking Deck** (multi-level raw concrete decks, hazard-striped pillars, ramps)
  6. **Level 94 — Dreamcore Suburbia** (uncannily smooth green hills, empty roads, identical minimal houses)
  7. **The Ghost Subway** (glossy white tile tunnels, yellow safety platform edges, empty twin tracks)
  8. **The Checkerboard Void** (infinite B&W checkerboard plaza, vaporwave neon arches, impossible stairs)
  9. **The Endless Archive** (towering multi-story mahogany bookshelf galleries & chandeliers)
  10. **Brutalist Megastructure** (colossal misty concrete monoliths & suspended skybridges)
- **Voxel Lighting & Day/Night Cycle**: Real-time BFS skylight & warm torch/glowstone blocklight propagation, dynamic sky dome with sunset glow, sun, moon, twinkling stars, and drifting blocky clouds.
- **Authentic Minecraft Physics**: Axis-separated AABB collision, gravity, jumping, sprinting (with FOV boost), sneaking with ledge-fall protection, swimming & underwater oxygen, fall damage, and Creative flight.
- **Survival & Creative Modes**: Health, hunger, progressive block breaking with 10-stage crack animations, tool tiers (Wood, Stone, Iron, Diamond), 36-slot inventory, **2×2 & 3×3 Crafting** + 1-click Quick Craft recipe book, edible food, TNT detonation, and roaming articulated mobs (Pigs, Sheep, Cows, and nighttime Zombies).
- **100% Procedural Audio**: Web Audio API footsteps by surface material, digging/placing/glass/explosion SFX, and gentle ambient piano music.
- **Instant Delta Saves**: Saves modified block deltas, player state, seed, and inventory to `localStorage`.

## How to Play

Because there are **zero dependencies** and no build step, you can run it any of these ways:

1. **Directly open** `index.html` in Chrome, Firefox, Edge, or Safari.
2. **Or start the included zero-dependency Node server**:
   ```bash
   npm start
   ```
   Then open `http://localhost:8080`.
3. **Or use any static server** (e.g., `python3 -m http.server 8080`).

## Controls

| Key / Input | Action |
|---|---|
| `W A S D` | Move |
| `Mouse` (or `Arrow Keys`) | Look around |
| `Space` | Jump / Swim up / Double-tap to Fly (Creative) |
| `Shift` | Sneak (prevents falling off ledges) / Fly down |
| `Ctrl` or Double-tap `W` | Sprint |
| `Left Click` | Mine block / Attack mob |
| `Right Click` | Place block / Eat food / Open Crafting Table / Ignite TNT |
| `Middle Click` | Pick targeted block |
| `1–9` or `Scroll Wheel` | Select hotbar slot |
| `E` | Open Inventory & Crafting / Creative Catalog |
| `Q` | Drop 1 item from active slot |
| `M` | Toggle Survival / Creative Mode |
| `F3` or `F` | Toggle Debug HUD |
| `Esc` | Pause & Settings Menu |
