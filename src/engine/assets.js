// Files the game downloads before the world is built: Blender/Meshy models (Models) and Sam's texture packs (TexPack).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import * as THREE from 'three';
import { TEX } from './textures.js';
import { MAX_ANISO } from './renderer.js';
import { LOOK } from './look.js';

// ---------- models made in Blender (assets/models/*.glb, built by tools/models/) ----------
// Loaded before the world is built. Anything that fails to load (or a page opened from disk) falls back
// to the shapes built in code, so the game always runs.
const Models = {
  gltf: {},
  async load(names) {
    if (location.protocol === 'file:') return;
    const loader = new GLTFLoader();
    await Promise.all(names.map((n) => loader.loadAsync(`assets/models/${n}.glb`)
      .then((g) => { this.gltf[n] = g; })
      .catch((e) => console.warn('Using the built-in shapes for', n, e))));
  },
  has(n) { return !!this.gltf[n]; },
  clone(n) { return cloneSkinned(this.gltf[n].scene); },
};

// ---------- texture pack (version 17): Sam's painted textures replace the code-painted ones they're named after ----------
// tools/textures.py writes assets/textures/<key>.webp (+ <key>_n.webp normal maps) and index.json. Each image is
// swapped into the existing TEX.<key> before the world is built, so every material using it changes at once; a key the
// game doesn't paint (shinglePink) becomes a new texture. Without the files the painted ones stay.
const TexPack = {
  index: null, imgs: {}, normals: new Map(),
  async load() {
    if (location.protocol === 'file:') return;
    try { const r = await fetch('assets/textures/index.json'); if (!r.ok) return; this.index = await r.json(); } catch (e) { return; }
    const img = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = u; });
    // the storybook ink look has its own recoloured copy of each texture (tools/ink_textures.py); normal maps are shared
    await Promise.all(Object.entries(this.index).map(async ([k, e]) => {
      this.imgs[k] = (LOOK.ink && await img(`assets/textures/ink/${k}.webp`)) || await img(`assets/textures/${k}.webp`);
      if (e.normal) this.imgs[k + '_n'] = await img(`assets/textures/${k}_n.webp`);
    }));
  },
  applyImages() {
    if (!this.index) return;
    for (const [k, e] of Object.entries(this.index)) {
      const im = this.imgs[k]; if (!im) continue;
      let t = TEX[k];
      if (!t) { t = TEX[k] = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; }
      t.image = im; t.repeat.multiplyScalar(e.repeat); t.needsUpdate = true;
      const ni = this.imgs[k + '_n'];
      if (ni) { const n = new THREE.Texture(ni); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.copy(t.repeat); n.anisotropy = MAX_ANISO; n.needsUpdate = true; this.normals.set(t, n); }
    }
  },
  // after the world is built (and its materials copied for sinking walls): normal maps on every material using a swapped texture
  applyNormals(roots) {
    const all = new Set();
    for (const g of roots) g && g.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => all.add(m)); });
    for (const m of all) { const n = m.map && this.normals.get(m.map); if (n && m.normalMap !== n) { m.normalMap = n; m.normalScale = new THREE.Vector2(0.9, 0.9); m.needsUpdate = true; } }
  },
};

export { Models, TexPack };
