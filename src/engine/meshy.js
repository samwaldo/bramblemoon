// One driver for every character made in Meshy (docs/style-guide.md, from "Moth's game model" on): one skinned mesh on
// a 24-bone humanoid skeleton, with Walking and Running clips. The game's animation code (animHuman in main.js, or a
// resident's own little loop) writes the same rig parts it writes for the Blender-built friends: body, head, armL and
// armR, plus the pose's sink and lie. Here those are stand-ins, and pose() turns them into bone rotations each frame.
// While walking, the model's own Walking clip moves the bones instead.
//
// Bone names: the storybook models (November 2026) have Hips, Spine02, Spine01, Spine, neck, Head, LeftShoulder,
// LeftArm, LeftForeArm, LeftHand, LeftUpLeg, LeftLeg, LeftFoot and the right side; the older Meshy Nocturna has the
// same with a "mixamorig:" prefix and Spine1, Spine2, Neck. Only the shared names are used, with the prefix dropped.
//
// A bone is turned by asking for an orientation in the model's own frame and working its local rotation out through
// its parent's new orientation (setWorld below). Never rotateOnWorldAxis: it assumes an unrotated parent, and once
// bent an arm into the body.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { LOOK } from './look.js';
import { celMat } from './materials.js';
import { Models } from './assets.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);

// gltf: the loaded file (Models.gltf[name]). Options:
//   height     how tall the character stands in the game, soles to the top of the head or crown
//   scale      or: the scale to draw the model at, so several outfits of one character (each its own model, rigged at
//              the matching size by tools/models/rig_height.mjs) come out exactly the same size
//   material   (map) => material for the skin mesh; default: cel shading in the ink look, plain standard otherwise
//   armHang    how far the arms hang out from straight down at rest, in radians: more for a wide skirt, below 0 to
//              tuck them in (Nocturna's hang into her robe)
//   stride     how much of the walking clip plays, 0..1: below 1 the steps are shorter (long gowns)
//   pace       clip speed for each unit of walking speed
//   headTilt   tip the head back this much while standing (a hat brim hides the face from the camera above)
//   elbows     straighten the forearms to hang in line with the upper arms (the rigging pose bends them outwards);
//              false keeps the rest bend (Nocturna, whose staff hangs from her hand)
function meshyRig(gltf, { height, scale = null, material = null, armHang = 0.2, stride = 1, pace = 0.55, headTilt = 0, elbows = true } = {}) {
  const model = cloneSkinned(gltf.scene);
  model.updateMatrixWorld(true);   // the skeleton has to be in place before measuring a skinned mesh
  const box = new THREE.Box3().setFromObject(model), s = scale || height / (box.max.y - box.min.y);
  height = (box.max.y - box.min.y) * s;
  model.scale.setScalar(s); model.position.y = -box.min.y * s;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(model);
  const bones = {}, skins = [];
  model.traverse((o) => {
    if (o.isSkinnedMesh) { skins.push(o); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false; }
    if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '').replace(/^Neck$/, 'neck')] = o;
  });
  const makeMat = material || ((map) => (LOOK.ink ? celMat({ map }) : new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 })));
  for (const sk of skins) { const m = makeMat(sk.material.map); m.name = 'meshy'; sk.material = m; }
  root.updateMatrixWorld(true);
  // rest orientations, in the model's frame (the root is at the origin while this runs)
  const restW = new Map(), restL = new Map(), wp = (b) => b.getWorldPosition(new THREE.Vector3());
  for (const b of Object.values(bones)) { restL.set(b, b.quaternion.clone()); restW.set(b, b.getWorldQuaternion(new THREE.Quaternion())); }

  // stand-ins the animation code writes into; the head one sits where the head bone is (bubbles, portraits)
  const head = new THREE.Object3D(); body.add(head); head.position.copy(wp(bones.Head));
  const armL = new THREE.Object3D(), armR = new THREE.Object3D(); body.add(armL, armR);

  // how far each arm has to come down from the rest pose (A-pose or T-pose) to hang at `armHang` from straight down
  const hang = (a, b, sign, out) => {
    const v = wp(bones[b]).sub(wp(bones[a]));
    const from = Math.atan2(v.y, sign * v.x), to = -Math.PI / 2 + out;   // angle from the horizontal, outwards
    return new THREE.Quaternion().setFromAxisAngle(AZ, sign * (to - from));
  };
  const lowerL = hang('LeftArm', 'LeftForeArm', 1, armHang), lowerR = hang('RightArm', 'RightForeArm', -1, armHang);
  // the forearms the same way, a little closer in than the upper arms, as arms hang
  const foreL = elbows && hang('LeftForeArm', 'LeftHand', 1, armHang * 0.7), foreR = elbows && hang('RightForeArm', 'RightHand', -1, armHang * 0.7);

  // walking: the model's own clip without its forward drift, shortened by blending with the rest pose
  const mixer = new THREE.AnimationMixer(model);
  const clipOf = (name) => { const c = gltf.animations.find((a) => a.name === name); if (!c) return null; const k = c.clone(); k.tracks = k.tracks.filter((t) => !/Hips\.position$/.test(t.name)); return k; };
  const walkClip = clipOf('Walking'), walk = walkClip && mixer.clipAction(walkClip);
  if (walk) walk.setEffectiveWeight(clamp(stride, 0.05, 1));
  let walking = false;

  const R = { root, body, head, armL, armR, eyes: [], mouth: null, height, species: 'h', headC: new THREE.Vector3(0, 0.12, 0), noOptimize: true,
    model, bones, skins, scale: s, props: {}, cup: null };
  const newW = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler(), hp = new THREE.Vector3();
  // Hand to mouth. The rig's arm rotations were made for the figurines' short arms: raising one forward by about 1.9
  // brings the hand to the mouth. A long straight arm raised that far points at the sky, so for poses near that the
  // upper arm stops about level and the elbow bends instead; arms raised overhead (magic, about 2.7) stay straight.
  const toMouth = (x) => clamp(1 - Math.abs(-x - 1.9) * 1.15, 0, 1);   // 1 at the mouth, 0 at the sides and overhead
  const reach = (x) => (x < -1.25 ? x + toMouth(x) * (-1.25 - x) : x);
  // a teacup (main.js addTeacup) sits in the right hand, upright, tipping only for a sip
  const holdCup = (P) => {
    const cup = R.cup; if (!cup || !cup.visible) return;
    bones.RightHand.getWorldPosition(hp); cup.parent.worldToLocal(hp);
    cup.position.set(hp.x, hp.y - 0.02, hp.z + 0.05); cup.rotation.set(cup.rotation.x + (P.aRx || 0), 0, 0);
  };
  // turn bone b so its orientation in the model's frame is D times its rest orientation
  const setWorld = (b, D) => {
    const pw = newW.get(b.parent) || restW.get(b.parent) || new THREE.Quaternion();
    const w = D.clone().multiply(restW.get(b)); newW.set(b, w);
    b.quaternion.copy(pw.clone().invert().multiply(w));
  };
  const stand = () => {
    newW.clear(); for (const [b, ql] of restL) b.quaternion.copy(ql);
    setWorld(bones.LeftArm, lowerL); setWorld(bones.RightArm, lowerR);
    if (elbows) { setWorld(bones.LeftForeArm, foreL); setWorld(bones.RightForeArm, foreR); }
  };
  // agent: anything with .pose ({ sink, lie }) and .def.speed; v: what it is doing ('walk' plays the clip)
  const pose = (agent, v, dt) => {
    if (v === 'walk' && walk) {
      // A short stride blends the clip with the pose the bones are in when it starts, so stand straight with the arms
      // down first: from a seat (Julia on her throne) the walk came out as a squat, and from rest with the arms out
      // (version 43)
      if (!walking) { walking = true; stand(); walk.reset().play(); }
      mixer.update(dt * (agent.def.speed || 1) * pace); holdCup(agent.pose || {}); return;
    }
    if (walking) { walking = false; walk.stop(); }
    newW.clear();
    for (const [b, ql] of restL) b.quaternion.copy(ql);
    const P = agent.pose || {};
    const ax = elbows ? reach(armL.rotation.x) : armL.rotation.x, bx = elbows ? reach(armR.rotation.x) : armR.rotation.x;
    const rl = new THREE.Quaternion().setFromEuler(e.set(ax, 0, armL.rotation.z)), rr = new THREE.Quaternion().setFromEuler(e.set(bx, 0, armR.rotation.z));
    setWorld(bones.LeftArm, rl.clone().multiply(lowerL)); setWorld(bones.RightArm, rr.clone().multiply(lowerR));
    if (elbows) {   // the elbow bends to bring the hand to the mouth (eating, a sip, a microphone)
      // (and `lap` bends them forward to rest the hands in the lap, or higher to hold a book)
      const lap = P.lap || 0, fl = q.setFromAxisAngle(AX, -1.9 * toMouth(armL.rotation.x) - lap * (1 - toMouth(armL.rotation.x))).clone(), fr = new THREE.Quaternion().setFromAxisAngle(AX, -1.9 * toMouth(armR.rotation.x) - lap * (1 - toMouth(armR.rotation.x)));
      setWorld(bones.LeftForeArm, rl.clone().multiply(fl).multiply(foreL)); setWorld(bones.RightForeArm, rr.clone().multiply(fr).multiply(foreR));
    }
    setWorld(bones.Head, q.setFromEuler(e.set(head.rotation.x - headTilt * (1 - (P.lie || 0)), head.rotation.y, head.rotation.z)).clone());
    // sitting bends the hips forward and keeps the shins straight down
    const k = clamp((P.sink || 0) / 0.3, 0, 1) * (1 - (P.lie || 0));
    if (k > 0.01) for (const side of ['Left', 'Right']) { setWorld(bones[side + 'UpLeg'], q.setFromAxisAngle(AX, -1.45 * k).clone()); setWorld(bones[side + 'Leg'], new THREE.Quaternion()); }
    holdCup(P);
  };
  // something held or worn: a group on a bone, placed at a point given in the model's frame, at the game's scale and
  // upright in the model's frame while the bone is at rest (it then turns with the bone). Call it while the rig is
  // still standing at the origin, before it is put in the world.
  const attach = (boneName, at) => {
    const bone = bones[boneName], g = new THREE.Group(); bone.add(g);
    g.position.copy(bone.worldToLocal(at.clone())); g.scale.setScalar(1 / bone.getWorldScale(new THREE.Vector3()).x);
    g.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion())).invert();
    return g;
  };
  // where a bone is in the model's frame, at rest
  const at = (boneName) => wp(bones[boneName]);
  return Object.assign(R, { meshyPose: pose, attach, at });
}

// A character with several outfits, each its own Meshy model on its own skeleton, swapped whole (Clementine's four
// gowns, Julia's two; see "For dress-up" in docs/style-guide.md). The animation code sees one rig: its stand-ins are
// copied each frame to the outfit being worn. `files` maps an outfit key to a model name in Models; any of them may
// arrive later (load them in the background and call refresh()), and until one has the character is invisible. All are drawn at the
// first one's scale: the outfits were rigged at matching sizes (tools/models/rig_height.mjs). onOutfit(rig, key) runs
// as each outfit's model is set up.
function meshyOutfits(files, opts = {}, onOutfit = null) {
  const keys = Object.keys(files).map(Number);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const head = new THREE.Object3D(), armL = new THREE.Object3D(), armR = new THREE.Object3D(); body.add(head, armL, armR);
  const R = { root, body, head, armL, armR, eyes: [], mouth: null, species: 'h', headC: new THREE.Vector3(0, 0.12, 0), noOptimize: true,
    props: {}, cup: null, outfit: keys[0], shown: null, outfits: {} };
  let scale = null;
  const make = (k) => {
    if (R.outfits[k]) return R.outfits[k];
    if (!Models.has(files[k])) return null;
    const r = meshyRig(Models.gltf[files[k]], scale ? { ...opts, scale } : opts); if (!scale) scale = r.scale;
    if (onOutfit) onOutfit(r, k);   // a chance to dress it up further, while it still stands at the origin (attach measures there)
    r.root.visible = false; body.add(r.root); R.outfits[k] = r;
    return r;
  };
  const show = (k) => {
    for (const [j, r] of Object.entries(R.outfits)) r.root.visible = +j === k;
    if (R.shown == null) { const r = R.outfits[k]; R.height = r.height; head.position.copy(r.head.position); }   // the first model to arrive sets the size
    R.shown = k; R.bones = R.outfits[k].bones;
  };
  // wear outfit k; if its model has not arrived yet the current one stays on until refresh()
  R.setOutfit = (k) => { R.outfit = k; if (make(k)) show(k); };
  R.refresh = () => { if (R.shown !== R.outfit) R.setOutfit(R.outfit); };
  R.has = (k) => k in files;
  R.ready = (k) => k in files && Models.has(files[k]);   // its model has arrived
  R.baseScale = () => scale;   // the scale every outfit is drawn at (the wardrobe's preview copies it)
  R.meshyPose = (agent, v, dt) => {
    const r = R.outfits[R.shown]; if (!r) return; r.cup = R.cup;
    r.head.rotation.copy(head.rotation); r.armL.rotation.copy(armL.rotation); r.armR.rotation.copy(armR.rotation);
    r.meshyPose(agent, v, dt);
  };
  // a character whose model has not arrived yet (it loads in the background) stands invisible at its given height
  R.height = opts.height || 1.6; head.position.set(0, R.height * 0.85, 0);
  if (make(keys[0])) show(keys[0]);
  return R;
}

export { meshyOutfits, meshyRig };
