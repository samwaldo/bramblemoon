# three.js r169 (version 0.169.0)

A copy of the parts of three.js the game uses, so the game doesn't depend on a CDN being up and loads from the same
place as everything else. `build/three.module.min.js` is the library; `addons/` holds the add-ons the game imports
(post-processing passes, the glTF loader and their helpers), copied from `examples/jsm` in the three package.
The import map in `index.html` points `three` and `three/addons/` here. MIT licence (see LICENSE).

To update: change the version in `tools/package.json`, `npm install` in `tools/`, and copy the same files again.
