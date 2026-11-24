// The WebGL renderer, the scene, and the quality settings that decide how hard the picture works the graphics chip.
import * as THREE from 'three';

// ---------- renderer & scene ----------
const viewEl = document.getElementById('view');
// ---------- quality: how hard the picture works the graphics chip ----------
// Phones and tablets (touch screens with no mouse) start on the lighter picture: no ambient occlusion, a smaller
// shadow map and fewer pixels. Add ?lite or ?full to the address to try either on any device. Every device also has
// a pixel budget, so a huge window isn't drawn at full Retina sharpness, and watchPerf still lowers things further
// if frames are slow.
// Cooler (version 44, Sam: "it runs my computer really hot"): a strong computer never has slow frames, so nothing
// held it back and its graphics chip ran flat out. Now the picture is drawn 60 times a second only while you are
// touching or moving the view (busyFor seconds after the last touch), 30 while you watch, and 20 once nobody has
// touched anything for idleAfter seconds; a big screen is drawn at fewer pixels and the shadow map is smaller.
// ?full brings back the old, hotter picture (60 a second, up to 8 million pixels, the large shadow map).
const QUALITY = (() => {
  const q = new URLSearchParams(location.search), full = q.has('full');
  const lite = q.has('lite') || (!full && window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  return { lite, full, maxPixels: lite ? 2.6e6 : full ? 8e6 : 4e6, shadow: lite || !full ? 2048 : 4096, ao: !lite,
    fps: 60, calmFps: full ? 60 : 30, idleFps: full ? 30 : 20, busyFor: 2.5, idleAfter: 20 };
})();
const basePixelRatio = () => Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(QUALITY.maxPixels / Math.max(1, innerWidth * innerHeight))));
// antialiasing is done on the post-processing buffer (Post.init), so the canvas itself doesn't need it
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
renderer.setPixelRatio(basePixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;   // shadows are redrawn about 30 times a second, not every frame (see frame)
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x6b7fd0, 1);
viewEl.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

export { MAX_ANISO, QUALITY, basePixelRatio, renderer, scene, viewEl };
