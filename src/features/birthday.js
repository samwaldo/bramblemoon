// Birthdays (version 115; docs/roadmap.md, "days that are different"): every third day is a birthday for one of Sam's own
// cast, in turn (Clementine, Julia, Mochi, Moth, Mum, the village girl, the stable boy). That day the Great Hall in the
// Royal Wing has a party: a big pink cake with candles on the feasting table (tap it: they blow out, confetti, "hip hip
// hooray", and they light again a little later), balloons bobbing at the table's ends and bunting over it. The birthday
// friend wears a party hat wherever they go, and tapped, says something about it in their own voice. The storyteller
// says whose birthday it is when the gates open. `?birthday=mochi` in the address makes it anyone's birthday today.
// main.js calls Birthday.init(kit) once the world is built: { PLACES, AGENTS, addProp, onTick, FX, narrate(text),
// say(id, text) }, Birthday.announce() when the gates open, and asks Birthday.hello(agent) when a friend is tapped.
import * as THREE from 'three';
import { BIRTHDAY_LINES } from '../content/lines.js';
import { AudioSys } from '../engine/audio.js';
import { scene } from '../engine/renderer.js';

const BIRTHDAYS_ENABLED = false; // Pause both scheduled birthdays and URL overrides.
let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const CAST = ['clementine', 'julia', 'mochi', 'moth', 'mum', 'girl', 'stableboy'];
const TABLE = { x: 6.1, z: -22, y: 0.86 };   // the feasting table in the Great Hall (src/places/wing.js)
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const Birthday = {
  who: null,
  init(kit) {
    if (!BIRTHDAYS_ENABLED) return;
    K = kit;
    const q = /[?&]birthday=([a-z]+)/.exec(location.search), day = Math.floor(Date.now() / 864e5 - new Date().getTimezoneOffset() / 1440);
    this.who = q && CAST.includes(q[1]) ? q[1] : day % 3 === 0 ? CAST[Math.floor(day / 3) % CAST.length] : null;
    if (!this.who) return;
    const g = new THREE.Group(); g.userData.keep = true; K.PLACES.castle.group.add(g);
    const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
    // the cake: three tiers of pink and cream with icing drips, and candles
    const cake = new THREE.Group(); cake.position.set(TABLE.x, TABLE.y, TABLE.z); g.add(cake);
    [[0.5, 0.28, 0xffb8d0], [0.38, 0.26, 0xfff3dc], [0.26, 0.24, 0xff9fc4]].reduce((y, [r, h, c]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat(c)); t.position.y = y + h / 2; cake.add(t); const ic = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 5, 20), mat(0xffffff)); ic.rotation.x = Math.PI / 2; ic.position.y = y + h; cake.add(ic); return y + h; }, 0);
    const flames = [], flameM = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), mat([0x8fd0ff, 0xf2c14e, 0x9fe0a0, 0xc8a8ff, 0xff8fa3][i])); c.position.set(Math.cos(a) * 0.15, 0.86, Math.sin(a) * 0.15); cake.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), flameM); f.scale.y = 1.6; f.position.set(c.position.x, 0.98, c.position.z); cake.add(f); flames.push(f); }
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.5; cake.add(hit);
    let out = 0;
    K.addProp(hit, 'birthdayCake', () => { if (out > 0) return; out = 20; for (const f of flames) f.visible = false; const p = cake.position.clone().add(V3(0, 1.1, 0)); K.FX.burst('star', p, 30, { color: 0xffe39a }); K.FX.burst('heart', p, 10); K.FX.burst('rainbow', p, 20); AudioSys.chime && AudioSys.chime(3); K.narrate(BIRTHDAY_LINES.cake[0]); });
    // balloons at the table's ends, and bunting over it
    const balloons = [];
    for (const [x, z, c] of [[4.05, -22.35, 0xff8fa3], [4.15, -21.65, 0x8fd0ff], [8.15, -22.35, 0xf2c14e], [8.05, -21.65, 0xc8a8ff], [3.95, -22.0, 0x9fe0a0], [8.25, -22.0, 0xff9fc4]]) {
      const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), mat(c, { roughness: 0.35 })); ball.scale.y = 1.15; ball.position.y = 2.3; b.add(ball);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.0, 3), mat(0xffffff)); str.position.y = 1.1; b.add(str);
      balloons.push({ b, ph: Math.random() * 6 });
    }
    for (let i = 0; i <= 12; i++) { const t = i / 12, x = 4.1 + t * 4.0, y = 2.8 - Math.sin(t * Math.PI) * 0.45; const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 3), mat([0xff8fa3, 0xf2c14e, 0x8fd0ff, 0x9fe0a0][i % 4], { side: THREE.DoubleSide })); fl.rotation.x = Math.PI; fl.position.set(x, y, -22.75); g.add(fl); }
    // the birthday friend's party hat, which goes where they go
    const hat = new THREE.Group(); scene.add(hat);   // (in the scene itself, so it goes with them into any place)
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 14), mat(0xff8fa3)); cone.position.y = 0.21; hat.add(cone);
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.14 - k * 0.035, 0.018, 4, 14), mat(0xfff3dc)); s.rotation.x = Math.PI / 2; s.position.y = 0.08 + k * 0.11; hat.add(s); }
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xf2c14e)); pom.position.y = 0.44; hat.add(pom);
    K.onTick((t, dt) => {
      if (out > 0) { out -= dt; if (out <= 0) for (const f of flames) f.visible = true; }
      for (const f of flames) f.scale.x = 1 + Math.sin(t * 17 + f.position.x * 40) * 0.2;
      for (const bl of balloons) { bl.b.rotation.z = Math.sin(t * 0.9 + bl.ph) * 0.06; bl.b.position.y = Math.sin(t * 1.3 + bl.ph) * 0.06; }
      const a = K.AGENTS.find((x) => x.id === this.who); hat.visible = !!a && a.root.visible;
      if (hat.visible) { a.root.updateMatrixWorld(); hat.position.copy(a.root.position); hat.position.y += (a.pose && a.pose.lie > 0.5 ? 0.7 : a.rig.height * a.root.scale.y) - 0.02; hat.rotation.set(0, a.root.rotation.y, 0.15); }
    });
  },
  announce() { if (this.who) setTimeout(() => K.narrate(BIRTHDAY_LINES.announce[this.who]), 9000); },
  hello(a) { if (!this.who || a.id !== this.who || Math.random() < 0.4) return false; K.say(a.id, pick(BIRTHDAY_LINES.me[a.id])); K.FX.burst('heart', a.root.position.clone().add(V3(0, 1.6, 0)), 5); return true; },
};

export { Birthday };
