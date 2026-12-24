# Pixel-Art Island Style Guide

Source of truth for all procedural pixel-art generation inside the 2027 gift web.

## 1. Projection & Scale
- **Isometric ratio:** 2:1 (`TILE_W = 32`, `TILE_H = 16`, terrace step `ELEV_H = 8`).
- **Low-res buffer:** World renders into an offscreen canvas where `1 texel = 1 art pixel`.
- **Display scaling:** Blitted to the viewport at exact **integer scales (`2×`–`5×`)** with `imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`.
- **Sub-pixel pan:** Camera floats in art-pixel space; sprites/world snap to whole pixels while only the final upscaled blit applies the fractional remainder.
- **No runtime rotation or fractional scaling** on sprites. Motion uses pre-baked frames or whole-pixel offsets.

## 2. Light Direction
- Single sun from **top-left**.
- Isometric faces use consistent ramp steps:
  - **Top face:** Brightest lit step (`3` or `4`)
  - **Left face:** Mid-lit step (`2`)
  - **Right face:** Shadow step (`1`)
  - **Outline (sel-out):** Darkest step (`0`) on shadow edges, shifted one step lighter (`1`) where the sun hits top-left. Never pure `#000000`.

## 3. 48-Color Hue-Shifted Palette
Material ramps live exclusively in `src/island/palette.ts`. Shadows shift cooler (blue/purple); highlights shift warmer (yellow/peach).

| Ramp | Indices | Notes |
| --- | --- | --- |
| `grass` | 0–4 | Deep teal shadow → warm yellow-green tip |
| `sakura` | 5–8 | Muted plum shadow → pale blush highlight |
| `maple` | 9–12 | Burgundy shadow → bright autumn amber |
| `pine` | 13–16 | Cool indigo-green → mossy highlight |
| `bark` | 17–19 | Dark purple-brown → warm cedar |
| `wood` | 20–23 | Deep walnut → warm timber |
| `plaster` | 24–26 | Cool slate white → warm cream |
| `roof` | 27–30 | Indigo-charcoal → blue-slate highlight |
| `stone` | 31–34 | Cool violet-grey → pale limestone |
| `sand` | 35–37 | Warm ochre shadow → sunlit cream |
| `water` | 38–42 | Deep teal → turquoise → foam white |
| `earth` | 43–45 | Deep clay → sunlit terracotta edge |
| `lacquer` | 46–48 | Deep crimson → bright vermilion torii |
| `paper` | 49–50 | Warm cream → glowing lantern amber |

## 4. Clustering, Outlines & Dithering
- **Do:** Group pixels into readable 2×2+ clusters. Run an orphan-pixel cleanup pass on foliage/rock silhouettes.
- **Do:** Use 4×4 Bayer dithering strictly for water depth bands, cloud shadows, lantern halos, and time-of-day grading.
- **Don't:** Pillow-shade (bright center, dark border ignoring the sun), use pure black outlines, or scatter random noise pixels.
- **Shadows:** Every prop pre-bakes a dithered drop shadow extending bottom-right and a 1px darker contact line at ground level.
