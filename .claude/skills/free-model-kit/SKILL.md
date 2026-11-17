---
name: free-model-kit
description: Turn a free CC0 model pack (Quaternius, Kenney and similar low-poly libraries) into one small file a web game can load and recolour from its own palette - list and fetch the pack, pack the OBJ models into a quantized .glb whose parts are named by material, colour them in the game, and credit the source. Use this whenever scenery, buildings, props or "something from a free library" are wanted, when someone mentions Quaternius, Kenney, Poly Haven or ambientCG, or when sourced models need to match an art style.
---

# A free model pack as a recolourable kit

This built the village in Bramblemoon Castle (version 31): ten buildings from Quaternius's Medieval Village pack in
one 1.9 MB file of 66,500 triangles, every roof a different colour from the game's palette, with the game's ink lines
on them and no other art work.

The scripts are in `scripts/` beside this file; inside the Bramblemoon repository use `tools/drive_fetch.py`,
`tools/models/obj_kit.mjs` and `tools/shoot_glb.mjs`. `obj_kit.mjs` needs `@gltf-transform/core`, `/extensions` and
`/functions` from npm.

## Choosing a pack

- Style fit beats detail. For a drawn, flat-colour game, low-poly models with a flat colour per material are ideal:
  shape and palette carry the look. Photoreal scans (Poly Haven, ambientCG) fight it.
- Take one coordinated family, not attractive strangers.
- Licence: the game's files are public, so use CC0, or CC-BY with the credit recorded. Avoid non-commercial,
  no-derivatives and marketplace licences that forbid extractable game files.
- Nothing is bought without the owner saying so.

## Getting the files

Quaternius shares its older packs as public Google Drive folders (the folder id is the last part of the address).

1. `python3 scripts/drive_fetch.py <folder id> out --list --ids` lists every file with its Drive id. No account needed.
2. Downloading without an account is usually refused from a cloud sandbox ("too many users have viewed or downloaded
   this file"). Fetch each wanted file through the Google Drive connector (`download_file_content` with the file id),
   which uses the owner's sign-in. Large files are saved to disk as JSON with the content in base64; decode them.
   Files under about 100 KB come back into the conversation instead, which is costly, so fetch only what matters
   (buildings yes, dozens of tiny props no) and build small props in code.
3. Newer Quaternius "MegaKit" packs are on itch.io and Kenney's downloads refuse scripts: the owner downloads those in
   a browser and adds them to the repository.
4. Keep originals, with the pack's licence file, apart from the game copy (in Bramblemoon: `assets/incoming/<pack>/`,
   never merged into `main`).

## Packing

`node scripts/obj_kit.mjs <folder of .obj files> kit.glb [--only Inn,House_1]`

- Each model becomes a node named after its file, standing on the ground and centred on its footprint, with its size
  in the node's `extras.size`.
- Each model has one mesh part per material, named after the material (`Plaster`, `RoofTiles`, `Wood` ...). The
  `.mtl` files and the pack's own colours are not needed.
- Positions and normals are stored compactly (the `KHR_mesh_quantization` extension), which roughly halves the file.
  If the game merges geometry, unpack those attributes to plain floats first.

Check it with `node scripts/shoot_glb.mjs kit.glb sheet.png` or by loading one model in the game before laying
anything out. The script prints each model's triangle count and material names; write the names down, they are the
colouring interface.

## Colouring and placing in the game

- Keep one table of material name to palette colour, and let each placed model override entries. One line then gives
  each house its own roof colour.
- Share one material for all window parts so the game can tint it by day and light it at night.
- Find out which way the pack's models face before laying out (Quaternius's village faces +z) and turn each one to
  face the square or road.
- Count the triangles against the frame budget, and give each building a simple round obstacle for walking around.

In Bramblemoon the worked example is `src/places/village.js` (`PAINT`, `building(...)`).

## Credit

Add a row to the credits file when the first model comes in: title, creator, source address, licence, date and what
was changed (recoloured, repacked).
