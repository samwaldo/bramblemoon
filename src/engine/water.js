// Storybook water (version 102, Sam: "the water and rivers don't look great"). One shader for every lake, stream, brook,
// sea and pool outdoors: pale and clear at the edge, deeper in the middle, ripple lines drifting across it like little
// ink strokes, foam that laps along the shore, glints that twinkle, and a sandy bank round it. The shoreline wobbles, so
// a lake made of round pools reads as one natural shape.
// Where the shore is, by kind:
//   circles + inside: the water fills these circles ([x, z, r] in world units; a lake of round pools), and a sandy bank
//                     `bank` wide runs round the outside of them; anything beyond is not drawn (draw a plane over the lot)
//   circles + !inside: the water is everywhere outside the circles (the sea round an island); the bank lies inside them
//   ribbon (width):   a stream drawn as a ribbon (uv.x runs across it, 0 to 1): water in the middle, banks at its edges
//   blob: { x, z, r, waves: [[amp, freq, phase] x4] }: the sea round an island whose coast is r plus bulges,
//                     r + sum of amp * max(0, sin(freq * angle + phase)) (islandR below gives the same in JavaScript)
// The time, the light of the time of day (WATER.tint) and the castle's haze (WATER.haze, set by main.js) are shared.
import * as THREE from 'three';

const WATER = {
  time: { value: 0 },
  tint: { value: new THREE.Color(1, 1, 1) },     // multiplies everything: white by day, a deep blue at midnight (main.js)
  haze: null,                                    // the castle's haze uniforms (main.js), for water out on the castle's ground
};
const MAX_C = 6;
// an island's coast at an angle: its radius plus bulges that only ever push outwards
const islandR = (blob, a) => blob.r + blob.waves.reduce((s, [amp, f, ph]) => s + amp * Math.max(0, Math.sin(f * a + ph)), 0);

function storyWater({ deep = 0x2b8a96, shallow = 0x8fd3ca, foam = 0xfff8ea, bankCol = 0xe2cf9c, circles = null, inside = true, ribbon = 0, blob = null, bank = 1.1, fade = 3.0, glow = 0, wobble = 0.35, flow = [0.12, 0.05], hazy = false, scale = 1 } = {}) {
  const cs = (circles || []).slice(0, MAX_C).map(([x, z, r]) => new THREE.Vector3(x, z, r));
  while (cs.length < MAX_C) cs.push(new THREE.Vector3(0, 0, -1));
  const uniforms = {
    uTime: WATER.time, uTint: WATER.tint,
    uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uFoam: { value: new THREE.Color(foam) }, uBankC: { value: new THREE.Color(bankCol) },
    uBlob: { value: new THREE.Vector3(blob ? blob.x : 0, blob ? blob.z : 0, blob ? blob.r : -1) }, uWaves: { value: [0, 1, 2, 3].map((i) => new THREE.Vector3(...((blob && blob.waves[i]) || [0, 1, 0]))) },
    uC: { value: cs }, uN: { value: Math.min(MAX_C, (circles || []).length) }, uInside: { value: inside ? 1 : 0 }, uRibbon: { value: ribbon }, uBank: { value: bank },
    uFade: { value: fade }, uGlow: { value: glow }, uWob: { value: wobble }, uFlow: { value: new THREE.Vector2(...flow) }, uScale: { value: scale },
    uHaze: { value: new THREE.Color(0xcfefff) }, uNear: { value: 1e6 }, uFar: { value: 2e6 }, uCenter: { value: new THREE.Vector2() },
  };
  if (hazy && WATER.haze) Object.assign(uniforms, WATER.haze);
  const m = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vW; varying vec2 vUv;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uTint, uDeep, uShallow, uFoam, uBankC; uniform vec3 uC[${MAX_C}]; uniform vec3 uBlob; uniform vec3 uWaves[4]; uniform int uN; uniform float uInside, uRibbon, uBank, uFade, uGlow, uWob, uScale;
      uniform vec2 uFlow; uniform vec3 uHaze; uniform float uNear, uFar; uniform vec2 uCenter; varying vec2 vW; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        vec2 p = vW / uScale;
        // how far into the water this point is (negative: on the bank)
        float d = 100.0;
        if (uRibbon > 0.0) { d = (0.5 - abs(vUv.x - 0.5)) * uRibbon - uBank; }
        else if (uBlob.z > 0.0) {
          vec2 v = vW - uBlob.xy; float a = atan(v.y, v.x), R = uBlob.z;
          for (int i = 0; i < 4; i++) R += uWaves[i].x * max(0.0, sin(uWaves[i].y * a + uWaves[i].z));
          d = length(v) - R;
        }
        else if (uN > 0) {
          float best = uInside > 0.5 ? -1e5 : 1e5;
          for (int i = 0; i < ${MAX_C}; i++) { if (i >= uN) break; float e = uC[i].z - length(vW - uC[i].xy); if (uInside > 0.5) best = max(best, e); else best = min(best, -e); }
          d = best;
        }
        d += (noise(vW * 0.45) - 0.5) * uWob * 2.0 + (noise(vW * 1.3 + 7.0) - 0.5) * uWob * 0.6;   // a wobbly shoreline
        if (d < -uBank) discard;
        vec2 q = p + uFlow * uTime;
        vec3 c;
        if (d < 0.0) {   // the bank: sand, darker and wetter towards the water, with pebbles
          float k = clamp(-d / uBank, 0.0, 1.0);
          c = mix(uBankC * 0.82, uBankC, smoothstep(0.0, 0.6, k));
          c *= 0.94 + 0.12 * noise(vW * 3.1);
          if (hash(floor(vW * 4.0)) > 0.93 && k > 0.25) c *= 0.82;
        } else {
          float t = smoothstep(0.0, uFade, d);
          c = mix(uShallow, uDeep, t);
          c *= 0.96 + 0.08 * noise(q * 0.6);
          // ripple strokes: wavy bands broken into short dashes, drifting with the flow
          float n = noise(q * 0.55) * 2.2;
          float band = abs(fract(q.y * 0.9 + q.x * 0.25 + n) - 0.5);
          float dash = smoothstep(0.5, 0.72, noise(q * vec2(1.6, 0.9) + 3.0));
          if (uRibbon > 0.0) {   // a stream: long strokes that run with it and drift downstream
            vec2 s = vec2(vUv.x * uRibbon, vUv.y * uRibbon) / uScale - vec2(0.0, uTime * 0.45);
            band = abs(fract(s.x * 1.1 + noise(s * vec2(0.5, 0.18)) * 1.6) - 0.5);
            dash = smoothstep(0.45, 0.7, noise(s * vec2(0.9, 0.3) + 3.0));
            q = s;
          }
          float rip = smoothstep(0.045, 0.0, band - 0.012) * dash;
          c = mix(c, mix(uShallow, vec3(1.0), 0.55), rip * (0.55 - 0.3 * t));
          // foam along the shore: a soft edge and a thin line that comes and goes
          float lap = 0.32 + 0.16 * sin(uTime * 1.4 + noise(vW * 0.8) * 6.0);
          float foam = smoothstep(0.22, 0.0, d) * 0.9 + smoothstep(0.07, 0.0, abs(d - lap)) * 0.75;
          c = mix(c, uFoam, clamp(foam, 0.0, 1.0));
          // glints that twinkle
          vec2 cell = floor(q * 2.2); float h = hash(cell);
          float tw = step(0.965, h) * smoothstep(0.35, 0.0, length(fract(q * 2.2) - 0.5)) * (0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0));
          c += vec3(tw) * 0.75 * (0.4 + t);
          c += uShallow * uGlow;
        }
        c *= uTint;
        c = mix(c, uHaze, smoothstep(uNear, uFar, length(vW - uCenter)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.userData.noBake = true;
  return m;
}

export { WATER, islandR, storyWater };
