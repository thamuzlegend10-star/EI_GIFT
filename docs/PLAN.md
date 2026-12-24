# Pixel-Art Island Integration Plan

Architecture for embedding the explorable Japanese countryside pixel-art island inside the 2027 New Year gift web (`Vite + React 19 + TypeScript + Tailwind v4`, single-file `index.html`).

## Why Pure Canvas 2D Engine (Zero Heavy Deps)
The gift app bundles into one standalone `index.html` opened directly via `file://`. A pure pixel-buffer Canvas 2D engine gives:
- True `1 texel = 1 art pixel` integer-scaled rendering (`2×`–`5×`).
- Instant boot on `file://` and mobile phones with zero WebGPU/worker bloat.
- 60fps via offscreen cached sprite canvases, chunk-style terrain buffer, pooled particles, and zero React re-renders inside the game loop.

## File Layout
```text
docs/
  STYLE.md              # Palette ramps, light direction, pixel rules
  PLAN.md               # This file
src/island/
  palette.ts            # 48-color hue-shifted ramps, season swaps, 4x4 Bayer matrix
  sprites.ts            # Pixel-by-pixel procedural generators + cleanup + item registry
  world.ts              # 28x28 designed island generator, autotile flags, commands, JSON save/load
  audio.ts              # WebAudio ambience (wind, water, chimes) & UI SFX
  IslandEngine.ts       # Fixed-step simulation, depth sorting, render pipeline, input
  IslandView.tsx        # React shell, glassy bottom toolbar, inventory, time/weather/season panel
```

## Integration into Gift Web
- `src/App.tsx`: Adds an **"Island"** button to the keepsake header and cover stage (plus an optional `isExploringIsland` state) so visitors can jump seamlessly between the New Year keepsake letter/wishes/gift voucher and the fullscreen explorable pixel-art island.

## Phases
1. **Vertical Slice (Current):** Full palette, procedural pixel generators (sakura with 4 wind frames, maple, pine, bamboo, shrine, torii, house, kura, watermill with 8-frame wheel, stone lantern, lantern string, rocks, bush, flowers, bench, well, fence, bridge, rice paddy), 28×28 terraced island with organic sand/water edges & foam, koi, drifting cloud shadows, wind waves, pooled particles, birds, day/night/weather/seasons, glassy toolbar, inventory, undo/redo, localStorage persistence, WebAudio ambience.
2. **Next Polish (if desired):** Scale terrain to 64×64–192×192 with 32×32 chunk baking, `/dev/sprites` atlas inspector, drag-resize handles for buildings, and optional hand-drawn PNG/Aseprite overrides.
