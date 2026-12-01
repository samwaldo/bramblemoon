// Hide and seek (version 91): the 🙈 button by the camera sends one of the castle seven off to hide somewhere in
// Bramblemoon, and the storyteller says who. A badge under the gem counter shows their face; tap it for a hint (which
// room to look in). Find them and tap them: "You found Mochi!", confetti, hearts and a style star. Tap the button again
// while someone is hiding and you get a hint. Lines are in HIDE_LINES (lines.js), filled in here exactly as the voice
// tools expand them ({name}: the friend's short name, {room}: roomWord), so the recordings match.
// main.js calls HideSeek.init(kit): { FRIENDS(), send(agent, room), narrate(text), FX, face(agent), greet(agent), started() },
// and asks HideSeek.hello(agent) first whenever a friend is tapped (true: found, so no hello).
import * as THREE from 'three';
import { ROOMS, ROOM_IDS, roomWord } from '../content/rooms.js';
import { HIDE_LINES } from '../content/lines.js';
import { Progress } from '../engine/progress.js';
import { AudioSys } from '../engine/audio.js';

let K = null;
const pick = (a) => a[(Math.random() * a.length) | 0];
const fill = (t, a, room) => t.replace('{name}', a ? a.def.short : '').replace('{room}', room ? roomWord(room) : '');

const HideSeek = {
  who: null, room: null, chip: null,
  init(kit) {
    K = kit;
    const c = this.chip = document.createElement('button'); c.id = 'hideseek'; c.type = 'button'; c.title = 'Hide and seek: tap for a hint';
    c.innerHTML = '<img alt=""><span></span>'; c.onclick = () => this.hint(); document.body.appendChild(c);
  },
  // the button: someone runs off to hide (or, while someone is hiding, a hint)
  start() {
    if (!K.started()) return;
    if (this.who) { this.hint(); return; }
    const pool = K.FRIENDS().filter((a) => !(a.mode === 'act' && (a.verb === 'sleep' || a.verb === 'nap')));
    const a = pick(pool.length ? pool : K.FRIENDS()); if (!a) return;
    // (not the Royal Wing's bedrooms: the hint would only say "the bedroom", and there are seven: version 95)
    const rooms = ROOM_IDS.filter((r) => r !== a.room && r !== 'meadow' && !(r !== 'bedroom' && /'s Bedroom$/.test(ROOMS[r].name)));
    const room = pick(rooms);
    this.who = a; this.room = room;
    K.send(a, room);
    K.narrate(fill(pick(HIDE_LINES.start), a)); AudioSys.whoosh && AudioSys.whoosh();
    this.setFace(a); this.chip.querySelector('span').textContent = `Find ${a.def.short}!`;
    this.chip.classList.add('on');
  },
  // (the faces may not have arrived in the first moments after the gate opens: try again until they have, version 137)
  setFace(a, n = 0) { const img = this.chip.querySelector('img'), f = K.face(a); if (f) img.src = f; else { img.removeAttribute('src'); if (n < 10) setTimeout(() => { if (this.who === a) this.setFace(a, n + 1); }, 1000); } },
  hint() { if (!this.who) return; AudioSys.select && AudioSys.select(); K.narrate(fill(pick(HIDE_LINES.hint), this.who, this.room)); },
  hello(a) {
    if (!this.who || a !== this.who) return false;
    const p = a.root.position.clone().add(new THREE.Vector3(0, 1.6, 0));
    for (const c of [0xff8fb8, 0xf2c14e, 0x8fd0ff, 0x9fe0a0, 0xc8a8ff]) K.FX.burst('star', p, 7, { color: c, spread: 1.2 });
    K.FX.burst('heart', p, 6); AudioSys.chime && AudioSys.chime(3); K.greet(a);
    K.narrate(fill(pick(HIDE_LINES.found), a));
    Progress.update('wish', (w) => ({ ...(w || {}), stars: ((w && w.stars) || 0) + 1 }), {});
    Progress.update('hideFound', (n) => (n || 0) + 1, 0);
    this.who = null; this.room = null; this.chip.classList.remove('on');
    return true;
  },
};

export { HideSeek };
