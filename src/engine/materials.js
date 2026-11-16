// Shared materials (MAT) and the helpers that make them.
import * as THREE from 'three';
import { TEX } from './textures.js';
import { LOOK } from './look.js';

// ---------- materials ----------
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
const TOON_GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: TOON_GRAD, ...o });
const MAT_CACHE = new Map();
const cachedMat = (k, make) => { if (!MAT_CACHE.has(k)) MAT_CACHE.set(k, make()); return MAT_CACHE.get(k); };
const MAT = {
  stone: std({ map: TEX.stone, color: 0xf4efe8, roughness: 0.93 }),
  stoneCap: std({ map: TEX.stone, color: 0xfff8ee, roughness: 0.9 }),
  stoneDark: std({ map: TEX.stone, color: 0xb9b0c6, roughness: 0.95 }),
  flag: std({ map: TEX.flag, roughness: 0.9 }),
  flagWarm: std({ map: TEX.flag, color: 0xfff0dc, roughness: 0.9 }),
  icetile: std({ map: TEX.icetile, roughness: 0.55 }),
  marble: std({ map: TEX.marble, roughness: 0.45 }),
  planks: std({ map: TEX.planks, roughness: 0.85 }),
  planksDark: std({ map: TEX.planks, color: 0x9a86a8, roughness: 0.85 }),
  tiles: std({ map: TEX.tiles, roughness: 0.7 }),
  cobble: std({ map: TEX.cobble, roughness: 0.95 }),
  grass: std({ map: TEX.grass, roughness: 1 }),
  earth: std({ map: TEX.earth, roughness: 1 }),
  rock: std({ color: 0x7d6f86, roughness: 1, flatShading: true }),
  rockDark: std({ color: 0x5a4d68, roughness: 1, flatShading: true }),
  roofBlue: std({ map: TEX.shingleBlue, roughness: 0.7 }),
  roofViolet: std({ map: TEX.shingleViolet, roughness: 0.7 }),
  roofRed: std({ map: TEX.shingleRed, roughness: 0.7 }),
  wood: std({ map: TEX.wood, roughness: 0.8 }),
  woodDark: std({ map: TEX.wood, color: 0x8a6a62, roughness: 0.85 }),
  woodPale: std({ map: TEX.wood, color: 0xffe8d0, roughness: 0.8 }),
  brick: std({ map: TEX.brick, roughness: 0.9 }),
  hay: std({ map: TEX.hay, roughness: 1 }),
  carpet: std({ map: TEX.carpet, roughness: 1 }),
  gold: std({ color: 0xe8b64a, metalness: 0.7, roughness: 0.32, emissive: 0x3a2400, emissiveIntensity: 0.4 }),
  iron: std({ color: 0x3b3848, metalness: 0.6, roughness: 0.45 }),
  steel: std({ color: 0xc9d0dc, metalness: 0.85, roughness: 0.25 }),
  copper: std({ color: 0xd07a45, metalness: 0.75, roughness: 0.3 }),
  soot: std({ color: 0x241c26, roughness: 1 }),
  cloth: (c) => cachedMat('cloth' + c, () => std({ color: c, roughness: 0.95 })),
  plain: (c, o = {}) => cachedMat('plain' + c + JSON.stringify(o), () => std({ color: c, ...o })),
  water: null, // set in world
  fire: new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }),
  fireCore: new THREE.MeshBasicMaterial({ color: 0xfff1b0, toneMapped: false }),
  leaf: std({ color: 0x5fa352, roughness: 0.9, flatShading: true }),
  leafDark: std({ color: 0x3f7d4a, roughness: 0.9, flatShading: true }),
  blossom: std({ color: 0xf6a9c8, roughness: 0.9, flatShading: true }),
  trunk: std({ color: 0x7a5238, roughness: 1 }),
};
const glowMat = (color, opacity = 1) => new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

// ---------- cel shading (the storybook look's characters) ----------
// Classic cel animation: characters are flat colour with one clean shadow shape, over painted backgrounds. A cel
// material lights a surface in two flat tones (lit where it faces the light, shadow where it turns away) instead of
// shading it smoothly, and the ink pass draws the line round it. Sky and ground light is made even all over, so it
// tints the colour without adding a soft gradient back.
const CEL_GRAD = (() => {
  const n = 16, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const v = i < 9 ? 150 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }   // shadow up to just past the terminator, then full light
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;   // linear, so the edge of the shadow is one soft step, not a staircase
})();
function celMat({ roughness, metalness, ...o } = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: CEL_GRAD, ...o });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>',
      THREE.ShaderChunk.lights_fragment_begin.replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )', 'getHemisphereLightIrradiance( hemisphereLights[ i ], vec3( 0.0 ) )'));
  };
  m.customProgramCacheKey = () => 'cel';
  return m;
}

// the storybook look: sage and teal-green leaves and peach blossom instead of bright green and candy pink
if (LOOK.ink) { MAT.leaf.color.set(0x6fa58a); MAT.leafDark.color.set(0x2f6e66); MAT.blossom.color.set(0xf2b8a2); MAT.trunk.color.set(0x6b4a36); }

export { MAT, TOON_GRAD, celMat, glowMat, std, toon };
