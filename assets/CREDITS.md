# Credits for sourced and generated assets

Every model, texture or sound in the game that was not built by the game's own code or tools is recorded here: what it is, where it came from, its licence, when it came in and what was changed. The rules are in `docs/style-guide.md` ("Sourcing assets"). Originals stay in `assets/incoming/` and never go into `main`; the game uses the shrunk copies.

| Asset | Game file | Source | Licence | Date | What was changed |
|---|---|---|---|---|---|
| Moth (Tansy Morrow), full body in outfit 2 | `assets/models/moth.glb` | Made for Sam in Meshy from Sam's own storybook art. Reference pictures (front, side, back) painted with OpenAI's image model from `docs/style/moth-portrait.jpg` and `docs/style/moth-outfits.jpg` (`tools/char_sheet.py`). Meshy tasks: model `01a1e3dc-7b6e-733b-b061-2810bc354cd4` (image-to-3d, 30 credits), rigging `01a1e3e2-8a5c-73f4-8521-0c6a3441061a` (5 credits). | Sam's own (generated on Sam's Meshy account) | 16 November 2026 | Texture shrunk to 1024 pixels, mesh thinned from 715,966 to 18,464 triangles before rigging, skin repainted cooler and eyes brighter amber (`tools/models/retouch_glb.py`), walking and running clips joined into the one file. Originals in `assets/incoming/moth/`. |
