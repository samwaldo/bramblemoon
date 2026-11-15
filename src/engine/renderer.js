// The WebGL renderer, the scene, and the quality settings that decide how hard the picture works the graphics chip.
import * as THREE from 'three';

// ---------- renderer & scene ----------
const viewEl = document.getElementById('view');
// ---------- quality: how hard the picture works the graphics chip ----------
// Phones and tablets (touch screens with no mouse) start on the lighter picture: no ambient occlusion, a smaller
// shadow map and fewer pixels. Add ?lite or ?full to the address to try either on any device. Every device also has
// a pixel budget, so a huge window isn't drawn at full Retina sharpness, and watchPerf still lowers things further
// if frames are slow.
const QUALITY = (() => {
  const q = new URLSearchParams(location.search);
  const lite = q.has('lite') || (!q.has('full') && window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  return { lite, maxPixels: lite ? 2.6e6 : 8e6, shadow: lite ? 2048 : 4096, ao: !lite, fps: 60, idleFps: 30, idleAfter: 20 };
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
