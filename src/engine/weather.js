// Weather and night magic (version 56): surprises over the castle's grounds, the village and the lake (every outdoor
// place, which shares the castle's sky). Now and then on a morning or at midday a spring shower falls, the sun dims a
// little, and when it stops a rainbow comes out over the meadow. In the evening and at night fireflies glow over the
// meadow, the garden and the lake shore; at midnight shooting stars cross the sky; and on a rare night it snows. When
// Princess Tindra does magic a flurry of snowflakes falls round her, wherever she is.
// Everything is a few hundred points or lines round the camera, moved on the processor each frame: cheap on a phone.
// main.js calls Weather.init(kit) once and Weather.update(dt, t) every frame; the kit gives it what is still in main.js:
//   { Cam, Day, outdoor(): is the camera's place outdoors, setRainbow(key, secs), narrate(text), AGENTS, FX }
import * as THREE from 'three';
import { scene } from './renderer.js';
import { WEATHER_LINES } from '../content/lines.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
// a soft round dot for points (fireflies, snow)
const dotTex = (() => { let t = null; return () => {
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (t = new THREE.CanvasTexture(c));
}; })();

const BOX = 26, TOP = 20;   // rain and snow fill a box this wide round where the camera looks, this tall
const RAIN_N = 900, SNOW_N = 520, FLY_N = 70;
// where fireflies gather: the meadow, the kitchen garden and the lake shore (x0, z0, x1, z1)
const FLY_AREAS = [[-12, 17, 12, 28], [-36, -10, -25, 17], [46, -8, 54, 12]];

const Weather = {
  rain: 0, rainGoal: 0, snow: 0, snowGoal: 0, showerLeft: 0, nextShower: 50 + Math.random() * 60, snowNight: false, starT: 6, wished: false,
  init(kit) {
    K = kit;
    // rain: short slanted streaks
    const rp = new Float32Array(RAIN_N * 6);
    for (let i = 0; i < RAIN_N; i++) this.dropAt(rp, i, Math.random() * TOP);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9cc8ec, transparent: true, opacity: 0, depthWrite: false }));
    // snow: soft dots drifting down
    const sp = new Float32Array(SNOW_N * 3); this.snowPh = new Float32Array(SNOW_N);
    for (let i = 0; i < SNOW_N; i++) { sp[i * 3] = (Math.random() - 0.5) * BOX * 2; sp[i * 3 + 1] = Math.random() * TOP; sp[i * 3 + 2] = (Math.random() - 0.5) * BOX * 2; this.snowPh[i] = Math.random() * 6.3; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.snowMesh = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 6, sizeAttenuation: false, map: dotTex(), transparent: true, opacity: 0, depthWrite: false }));   // (point sizes are in pixels: the camera is orthographic)
    // fireflies: glowing dots that bob about over the grass
    const fp = new Float32Array(FLY_N * 3); this.flyBase = [];
    for (let i = 0; i < FLY_N; i++) { const [x0, z0, x1, z1] = FLY_AREAS[i % FLY_AREAS.length]; this.flyBase.push([x0 + Math.random() * (x1 - x0), 0.4 + Math.random() * 1.4, z0 + Math.random() * (z1 - z0), Math.random() * 6.3]); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    this.flyMesh = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xe6ff8a, size: 9, sizeAttenuation: false, map: dotTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.flyMesh.frustumCulled = false;
    // a shooting star: a bright line that streaks across the sky and fades
    const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.star = new THREE.Line(stg, new THREE.LineBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0, depthWrite: false })); this.star.frustumCulled = false; this.starLife = 0;
    for (const m of [this.rainMesh, this.snowMesh, this.flyMesh, this.star]) { m.userData.noAO = true; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); }
  },
  dropAt(a, i, y) { const x = (Math.random() - 0.5) * BOX * 2, z = (Math.random() - 0.5) * BOX * 2; a[i * 6] = x; a[i * 6 + 1] = y; a[i * 6 + 2] = z; a[i * 6 + 3] = x - 0.12; a[i * 6 + 4] = y - 0.9; a[i * 6 + 5] = z - 0.08; },
  // what the day brings: called when the time of day changes
  onSlot(slot) {
    if (slot === 3) { this.snowNight = Math.random() < 0.22; if (this.snowNight && K.outdoor()) K.narrate(pick(WEATHER_LINES.snow)); this.wished = false; }
    if (slot === 0) this.snowNight = false;
  },
  update(dt, t) {
    if (!K) return;
    const out = K.outdoor(), D = K.Day, c = K.Cam.goal;
    // a shower now and then on a morning or at midday, while the day is running
    if (D.playing && (D.slot === 0 || D.slot === 1)) {
      if (this.showerLeft > 0) { this.showerLeft -= dt; if (this.showerLeft <= 0) { this.rainGoal = 0; K.setRainbow('meadow', 28); if (out) K.narrate(pick(WEATHER_LINES.rainbow)); } }
      else if ((this.nextShower -= dt) <= 0) { this.nextShower = this.rainy ? 35 + Math.random() * 30 : 120 + Math.random() * 160; if (this.rainy || Math.random() < 0.6) { this.showerLeft = (this.rainy ? 34 : 18) + Math.random() * 14;   /* (a rainy day: showers often and long, version 126) */ this.rainGoal = 1; if (out) K.narrate(pick(WEATHER_LINES.rain)); } }
    } else if (this.showerLeft > 0) { this.showerLeft = 0; this.rainGoal = 0; }
    if (this.potionSnow > 0) this.potionSnow -= dt;   // (a Snow Potion: version 109)
    this.snowGoal = (this.snowNight && D.slot === 3) || this.potionSnow > 0 ? 1 : 0;
    this.rain += (this.rainGoal - this.rain) * Math.min(1, dt * 0.8); this.snow += (this.snowGoal - this.snow) * Math.min(1, dt * 0.5);
    // rain
    const rm = this.rainMesh; rm.visible = out && this.rain > 0.01; rm.material.opacity = this.rain * 0.8;
    if (rm.visible) {
      rm.position.set(c.x, 0, c.z); const a = rm.geometry.attributes.position.array, v = 16 * dt;
      for (let i = 0; i < RAIN_N; i++) { a[i * 6 + 1] -= v; a[i * 6 + 4] -= v; a[i * 6] -= v * 0.15; a[i * 6 + 3] -= v * 0.15; if (a[i * 6 + 4] < 0) this.dropAt(a, i, TOP); }
      rm.geometry.attributes.position.needsUpdate = true;
    }
    // snow
    const sm = this.snowMesh; sm.visible = out && this.snow > 0.01; sm.material.opacity = this.snow * 0.95;
    if (sm.visible) {
      sm.position.set(c.x, 0, c.z); const a = sm.geometry.attributes.position.array;
      for (let i = 0; i < SNOW_N; i++) { a[i * 3 + 1] -= dt * 1.1; a[i * 3] += Math.sin(t * 0.8 + this.snowPh[i]) * dt * 0.4; if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = TOP; a[i * 3] = (Math.random() - 0.5) * BOX * 2; a[i * 3 + 2] = (Math.random() - 0.5) * BOX * 2; } }
      sm.geometry.attributes.position.needsUpdate = true;
    }
    // fireflies, in the evening and at night
    const night = D.night || 0, fm = this.flyMesh; fm.visible = out && night > 0.25 && this.rain < 0.5; fm.material.opacity = Math.min(1, (night - 0.25) * 2) * (1 - this.rain);
    if (fm.visible) {
      const a = fm.geometry.attributes.position.array;
      this.flyBase.forEach(([x, y, z, ph], i) => { a[i * 3] = x + Math.sin(t * 0.5 + ph) * 0.8; a[i * 3 + 1] = y + Math.sin(t * 1.3 + ph * 2) * 0.3; a[i * 3 + 2] = z + Math.cos(t * 0.4 + ph) * 0.8; });
      fm.geometry.attributes.position.needsUpdate = true;
      fm.material.size = (8 + Math.sin(t * 3) * 2.5) * (window.devicePixelRatio || 1);
    }
    // shooting stars at midnight
    const st = this.star;
    if (out && D.slot === 3 && this.snow < 0.5 && (this.starT -= dt) <= 0 && this.starLife <= 0) {
      this.starT = 7 + Math.random() * 12; this.starLife = 1;
      const a = st.geometry.attributes.position.array, x = c.x - 30 + Math.random() * 30, z = c.z - 45 - Math.random() * 20, y = 32 + Math.random() * 10;
      this.starFrom = [x, y, z]; a.set([x, y, z, x, y, z]);
      if (!this.wished && Math.random() < 0.5) { this.wished = true; K.narrate(pick(WEATHER_LINES.star)); }
    }
    if (this.starLife > 0) {
      this.starLife -= dt * 0.9; const k = 1 - this.starLife, [x, y, z] = this.starFrom, a = st.geometry.attributes.position.array;
      a[0] = x + k * 26; a[1] = y - k * 10; a[2] = z + k * 4; a[3] = x + Math.max(0, k - 0.25) * 26; a[4] = y - Math.max(0, k - 0.25) * 10; a[5] = z + Math.max(0, k - 0.25) * 4;
      st.geometry.attributes.position.needsUpdate = true; st.material.opacity = Math.sin(Math.max(0, this.starLife) * Math.PI); st.visible = out;
    } else st.visible = false;
    // Tindra's magic: snowflakes round her
    if ((this.flurry = (this.flurry || 0) - dt) <= 0) {
      this.flurry = 0.18;
      for (const a of K.AGENTS) if (a.id === 'isla' && a.mode === 'act' && a.verb === 'magic') K.FX.burst('sparkle', a.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 2.4, (Math.random() - 0.5) * 2)), 2, { color: 0xeaf6ff });
    }
  },
  // how much the sun dims for the weather (main.js multiplies the sun's strength by this)
  get dim() { return 1 - this.rain * 0.35 - this.snow * 0.15; },
};

export { Weather };
