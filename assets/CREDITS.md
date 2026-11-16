# Credits for sourced and generated assets

Every model, texture or sound in the game that was not built by the game's own code or tools is recorded here: what it is, where it came from, its licence, when it came in and what was changed. The rules are in `docs/style-guide.md` ("Sourcing assets"). Originals stay in `assets/incoming/` and never go into `main`; the game uses the shrunk copies.

| Asset | Game file | Source | Licence | Date | What was changed |
|---|---|---|---|---|---|
| Moth (Tansy Morrow), full body in outfit 2 | `assets/models/moth.glb` | Made for Sam in Meshy from Sam's own storybook art. Reference picture painted with OpenAI's image model from `docs/style/moth-portrait.jpg` and `docs/style/moth-outfits.jpg` (`tools/char_sheet.py`). Meshy tasks: model `01a1e323-aa6b-76ff-b965-5854e8981141` (30 credits), rigging `01a1e331-0f35-74bb-ba35-7c3e803393d6` (5 credits). | Sam's own (generated on Sam's Meshy account) | 16 November 2026 | Texture shrunk to 1024 pixels, mesh thinned from 723,972 to 18,818 triangles before rigging, walking and running clips joined into the one file. Originals in `assets/incoming/moth/`. |
