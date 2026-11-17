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

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);

// gltf: the loaded file (Models.gltf[name]). Options:
//   height     how tall the character stands in the game, soles to the top of the head or crown
//   material   (map) => material for the skin mesh; default: cel shading in the ink look, plain standard otherwise
//   armHang    how far the arms hang out from straight down at rest, in radians: more for a wide skirt, below 0 to
//              tuck them in (Nocturna's hang into her robe)
//   stride     how much of the walking clip plays, 0..1: below 1 the steps are shorter (long gowns)
//   pace       clip speed for each unit of walking speed
//   headTilt   tip the head back this much while standing (a hat brim hides the face from the camera above)
//   elbows     straighten the forearms to hang in line with the upper arms (the rigging pose bends them outwards);
//              false keeps the rest bend (Nocturna, whose staff hangs from her hand)
function meshyRig(gltf, { height, material = null, armHang = 0.2, stride = 1, pace = 0.55, headTilt = 0, elbows = true } = {}) {
  const model = cloneSkinned(gltf.scene);
  model.updateMatrixWorld(true);   // the skeleton has to be in place before measuring a skinned mesh
  const box = new THREE.Box3().setFromObject(model), s = height / (box.max.y - box.min.y);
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

  const newW = new Map(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // turn bone b so its orientation in the model's frame is D times its rest orientation
  const setWorld = (b, D) => {
    const pw = newW.get(b.parent) || restW.get(b.parent) || new THREE.Quaternion();
    const w = D.clone().multiply(restW.get(b)); newW.set(b, w);
    b.quaternion.copy(pw.clone().invert().multiply(w));
  };
  // agent: anything with .pose ({ sink, lie }) and .def.speed; v: what it is doing ('walk' plays the clip)
  const pose = (agent, v, dt) => {
    if (v === 'walk' && walk) {
      if (!walking) { walking = true; walk.reset().play(); }
      mixer.update(dt * (agent.def.speed || 1) * pace); return;
    }
    if (walking) { walking = false; walk.stop(); }
    newW.clear();
    for (const [b, ql] of restL) b.quaternion.copy(ql);
    const P = agent.pose || {};
    const rl = new THREE.Quaternion().setFromEuler(e.set(armL.rotation.x, 0, armL.rotation.z)), rr = new THREE.Quaternion().setFromEuler(e.set(armR.rotation.x, 0, armR.rotation.z));
    setWorld(bones.LeftArm, rl.clone().multiply(lowerL)); setWorld(bones.RightArm, rr.clone().multiply(lowerR));
    if (elbows) { setWorld(bones.LeftForeArm, rl.clone().multiply(foreL)); setWorld(bones.RightForeArm, rr.clone().multiply(foreR)); }
    setWorld(bones.Head, q.setFromEuler(e.set(head.rotation.x - headTilt * (1 - (P.lie || 0)), head.rotation.y, head.rotation.z)).clone());
    // sitting bends the hips forward and keeps the shins straight down
    const k = clamp((P.sink || 0) / 0.3, 0, 1) * (1 - (P.lie || 0));
    if (k > 0.01) for (const side of ['Left', 'Right']) { setWorld(bones[side + 'UpLeg'], q.setFromAxisAngle(AX, -1.45 * k).clone()); setWorld(bones[side + 'Leg'], new THREE.Quaternion()); }
  };
  // something held: a group on a bone, placed at a point given in the model's frame, at the model's own scale
  const attach = (boneName, at) => {
    const bone = bones[boneName], g = new THREE.Group(); bone.add(g);
    g.position.copy(bone.worldToLocal(at.clone())); g.scale.setScalar(1 / bone.getWorldScale(new THREE.Vector3()).x);
    return g;
  };
  return { root, body, head, armL, armR, eyes: [], mouth: null, height, species: 'h', headC: new THREE.Vector3(0, 0.12, 0), noOptimize: true,
    meshyPose: pose, model, bones, skins, scale: s, attach, props: {} };
}

export { meshyRig };
