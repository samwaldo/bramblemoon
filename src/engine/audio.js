// Sound: synthesized effects, generative music and the voice bus, all Web Audio.
import { clamp, pick, rand } from './util.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const AudioSys = {
  ctx: null, ok: false, muted: false,
  init() {
    if (this.ctx) { this.ctx.resume && this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
      this.sfx = ctx.createGain(); this.sfx.gain.value = 0.6; this.sfx.connect(this.master);
      this.voice = ctx.createGain(); this.voice.gain.value = 1.0; this.voice.connect(this.master);
      const rev = ctx.createConvolver(); rev.buffer = this.makeIR(2.6, 2.4);
      const revOut = ctx.createGain(); revOut.gain.value = 0.32; rev.connect(revOut); revOut.connect(this.master);
      this.rev = rev;
      const len = ctx.sampleRate * 2, nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
      this.ok = true;
      this.music.gain.setTargetAtTime(this.musicLevel(), ctx.currentTime + 0.5, 1.2);
      this.nextBeat = ctx.currentTime + 0.3; this.step = 0; this.melody = 7;
      this.timer = setInterval(() => this.schedule(), 60);
    } catch (e) { console.warn('audio unavailable', e); }
  },
  makeIR(dur, decay) {
    const rate = this.ctx.sampleRate, len = Math.floor(rate * dur), buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return buf;
  },
  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.08);
  },
  mood: null,   // a place's own music while the camera is there (set in View.set)
  daySlot: () => 0,   // set by the game (see Day) so the music follows the time of day
  musicLevel() { return this.daySlot() === 3 ? 0.13 : 0.17; },
  duck(on) { if (!this.ok || this.quiet) return; this.music.gain.setTargetAtTime(on ? 0.06 : this.musicLevel(), this.ctx.currentTime, on ? 0.12 : 0.6); },
  // (version 116) everything but the voices hushed, while a bedtime story is read
  quiet: false,
  setQuiet(on) {
    this.quiet = on; if (!this.ok) return;
    const t = this.ctx.currentTime; this.music.gain.setTargetAtTime(on ? 0 : this.musicLevel(), t, 0.25); this.sfx.gain.setTargetAtTime(on ? 0 : 0.6, t, 0.25);
  },
  // ---- primitives ----
  tone({ f, type = 'sine', at = 0, dur = 0.3, gain = 0.2, attack = 0.005, f2 = null, bus = 'sfx', rev = 0.2, lp = 0, vib = 0 }) {
    if (!this.ok) return; const ctx = this.ctx, t0 = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur * 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let src = o;
    if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib; lg.gain.value = f * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.1); }
    if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); src = fl; }
    src.connect(g); g.connect(this[bus]);
    if (rev) { const s = ctx.createGain(); s.gain.value = rev; g.connect(s); s.connect(this.rev); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  noise({ at = 0, dur = 0.3, gain = 0.2, type = 'bandpass', f = 1000, f2 = null, q = 1, attack = 0.01, rev = 0.1 }) {
    if (!this.ok) return; const ctx = this.ctx, t0 = ctx.currentTime + at;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(this.sfx); if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.rev); }
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  },
  // recorded voice clips: fetched and decoded once, then played on the voice bus
  clips: new Map(),
  loadClip(url) {
    if (!this.ok) return Promise.reject(new Error('audio off'));
    let p = this.clips.get(url);
    if (!p) {
      p = fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)));
      this.clips.set(url, p); p.catch(() => this.clips.delete(url));
    }
    return p;
  },
  // even out loudness between voices: scale each clip toward the same speaking level (measured once)
  clipGain(buf) {
    if (buf.levelGain) return buf.levelGain;
    const d = buf.getChannelData(0); let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { const v = d[i]; if (v > 0.01 || v < -0.01) { sum += v * v; n++; } }
    return (buf.levelGain = clamp(0.14 / (n ? Math.sqrt(sum / n) : 0.14), 0.4, 2.0));
  },
  playClip(buf, onEnd, tone = {}) {
    const ctx = this.ctx, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf;
    g.gain.value = this.clipGain(buf) * (tone.gain ?? 1);
    let node = s;
    if (tone.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone.lowpass; f.Q.value = 0.5; s.connect(f); node = f; }
    node.connect(g); g.connect(this.voice); s.onended = onEnd; s.start(); return s;
  },
  bell(f, at = 0, gain = 0.12, dur = 1.6) { for (const [m, g] of [[1, 1], [2.76, 0.35], [5.4, 0.15]]) this.tone({ f: f * m, at, dur: dur / (m > 1 ? 1.8 : 1), gain: gain * g, rev: 0.4 }); },
  // ---- effects ----
  select() { this.tone({ f: 880, f2: 1320, dur: 0.14, gain: 0.08, rev: 0.2 }); this.tone({ f: 1760, at: 0.06, dur: 0.2, gain: 0.05, rev: 0.4 }); },
  go() { [0, 4, 7].forEach((n, i) => this.tone({ f: mtof(76 + n), at: i * 0.06, dur: 0.25, gain: 0.06, type: 'triangle', rev: 0.3 })); },
  sparkle() { [84, 88, 91, 96, 100].forEach((m, i) => this.tone({ f: mtof(m), at: i * 0.045, dur: 0.35, gain: 0.045, rev: 0.6 })); },
  chime(v = 0) { const base = [79, 83, 86][v % 3]; [0, 4, 7, 12].forEach((n, i) => this.bell(mtof(base + n), i * 0.09, 0.05, 1.2)); },
  shutter() { this.noise({ dur: 0.05, gain: 0.25, f: 3200 }); this.tone({ f: 2200, f2: 1100, dur: 0.04, gain: 0.05, type: 'square', at: 0.06 }); this.noise({ dur: 0.04, gain: 0.18, f: 2600, at: 0.09 }); },   // the snapshot camera (version 80)
  whoosh() { this.noise({ dur: 0.55, gain: 0.22, f: 400, f2: 2400, q: 0.8, attack: 0.08 }); this.tone({ f: 120, f2: 60, dur: 0.4, gain: 0.08 }); },
  splash() { this.noise({ dur: 0.6, gain: 0.3, f: 2500, f2: 500, q: 0.7, attack: 0.01, rev: 0.25 }); for (let i = 0; i < 6; i++) this.tone({ f: rand(500, 1100), f2: rand(1200, 1800), at: 0.05 + i * 0.07, dur: 0.08, gain: 0.05 }); },
  bubble() { this.tone({ f: rand(300, 500), f2: rand(900, 1300), dur: 0.09, gain: 0.05, rev: 0.2 }); },
  poof() { this.noise({ dur: 0.7, gain: 0.25, type: 'lowpass', f: 1800, f2: 200, q: 0.5, attack: 0.02, rev: 0.4 }); for (let i = 0; i < 5; i++) this.tone({ f: rand(300, 600), f2: rand(800, 1400), at: 0.1 + i * 0.08, dur: 0.1, gain: 0.05 }); this.sparkle(); },
  chain(dur = 3) {
    for (let i = 0; i < dur * 14; i++) { const at = i / 14 + rand(0, 0.02), f = rand(1800, 2600); for (const [m, g] of [[1, 1], [2.7, 0.4]]) this.tone({ f: f * m, at, dur: 0.07, gain: 0.025 * g, type: 'square', lp: 5000, rev: 0.15 }); }
    this.noise({ dur, gain: 0.08, type: 'lowpass', f: 180, q: 0.5, attack: 0.3, rev: 0.1 });
    this.tone({ f: 110, f2: 45, at: dur, dur: 0.5, gain: 0.25, rev: 0.3 }); this.noise({ at: dur, dur: 0.3, gain: 0.2, type: 'lowpass', f: 400, q: 0.5 });
  },
  coins() { for (let i = 0; i < 9; i++) { const f = rand(2600, 3600); this.tone({ f, at: i * 0.07, dur: 0.18, gain: 0.04, rev: 0.4 }); this.tone({ f: f * 2.4, at: i * 0.07, dur: 0.1, gain: 0.02 }); } this.sparkle(); },
  clank() { for (let i = 0; i < 3; i++) { const f = rand(500, 800); for (const [m, g] of [[1, 1], [2.3, 0.5], [3.9, 0.3]]) this.tone({ f: f * m, at: i * 0.18, dur: 0.35, gain: 0.07 * g, type: 'triangle', rev: 0.3 }); } this.noise({ dur: 0.15, gain: 0.1, f: 3000, q: 1 }); },
  ding() { this.bell(mtof(88), 0, 0.12, 1.8); this.tone({ f: 200, f2: 120, dur: 0.2, gain: 0.08 }); },
  rustle() { for (let i = 0; i < 4; i++) this.noise({ at: i * 0.08, dur: 0.18, gain: 0.12, type: 'highpass', f: 2500, q: 0.4 }); },
  quack() { for (let i = 0; i < 2; i++) { this.tone({ f: 520, f2: 360, at: i * 0.2, dur: 0.14, gain: 0.12, type: 'sawtooth', lp: 1400, rev: 0.1 }); } },
  squeak() { this.tone({ f: 900, f2: 1500, dur: 0.1, gain: 0.08, rev: 0.1 }); this.tone({ f: 1100, f2: 1600, at: 0.13, dur: 0.09, gain: 0.07 }); },
  neigh() { this.tone({ f: 760, f2: 420, dur: 0.75, gain: 0.08, type: 'sawtooth', lp: 1800, vib: 13, rev: 0.25 }); this.tone({ f: 540, f2: 330, at: 0.05, dur: 0.7, gain: 0.05, type: 'triangle', vib: 11 }); },
  flutter() { for (let i = 0; i < 16; i++) this.noise({ at: i * 0.05, dur: 0.05, gain: 0.08, f: 1200, q: 2 }); },
  snore() { this.tone({ f: 90, f2: 140, dur: 0.9, gain: 0.08, type: 'triangle', lp: 500, vib: 30 }); },
  meow() { this.tone({ f: 620, f2: 880, dur: 0.18, gain: 0.07, type: 'triangle', lp: 2600, rev: 0.15 }); this.tone({ f: 880, f2: 560, at: 0.17, dur: 0.32, gain: 0.07, type: 'triangle', lp: 2400, vib: 6, rev: 0.2 }); this.tone({ f: 70, dur: 1.2, at: 0.6, gain: 0.04, type: 'triangle', lp: 300, vib: 24 }); },   // and a purr (Moth's cat, version 40)
  yip() { this.tone({ f: 900, f2: 1500, dur: 0.09, gain: 0.08, type: 'triangle' }); this.tone({ f: 1000, f2: 1700, dur: 0.08, gain: 0.07, type: 'triangle', at: 0.14 }); },   // Biscuit the puppy (version 83)
  pop() { this.tone({ f: 600, f2: 1200, dur: 0.07, gain: 0.07 }); },
  boing() { this.tone({ f: 180, f2: 520, dur: 0.35, gain: 0.12, type: 'triangle', vib: 18 }); this.tone({ f: 520, f2: 260, at: 0.3, dur: 0.3, gain: 0.08, type: 'triangle' }); this.sparkle(); },
  pour() { this.noise({ dur: 1.3, gain: 0.12, f: 900, f2: 1500, q: 2.5, attack: 0.15, rev: 0.2 }); for (let i = 0; i < 5; i++) this.tone({ f: rand(700, 1000), f2: rand(1100, 1500), at: 0.2 + i * 0.2, dur: 0.06, gain: 0.03 }); },
  clink(n = 4) { for (let i = 0; i < Math.min(n, 7); i++) this.bell(mtof(pick([96, 98, 100, 103])) * rand(0.99, 1.01), i * rand(0.05, 0.09), 0.045, 0.7); },
  // the dungeon
  descend() { [79, 76, 72, 67, 64, 60].forEach((m, i) => this.tone({ f: mtof(m), at: i * 0.06, dur: 0.4, gain: 0.05, type: 'triangle', rev: 0.6 })); this.noise({ dur: 0.6, gain: 0.12, type: 'lowpass', f: 1600, f2: 300, q: 0.5, attack: 0.05, rev: 0.4 }); },
  ascend() { [60, 64, 67, 72, 76, 79].forEach((m, i) => this.tone({ f: mtof(m), at: i * 0.06, dur: 0.4, gain: 0.05, type: 'triangle', rev: 0.5 })); this.noise({ dur: 0.5, gain: 0.1, type: 'lowpass', f: 300, f2: 1800, q: 0.5, attack: 0.05, rev: 0.3 }); },
  boo() { this.tone({ f: 560, f2: 330, dur: 1.0, gain: 0.07, vib: 6, rev: 0.7 }); [988, 1175, 1319, 1175].forEach((f, i) => this.tone({ f, at: 0.85 + i * 0.09, dur: 0.12, gain: 0.04, rev: 0.5 })); },
  rattle() { for (let i = 0; i < 12; i++) { this.noise({ at: i * 0.05, dur: 0.04, gain: 0.1, f: rand(1800, 3400), q: 6, rev: 0.25 }); this.tone({ f: rand(700, 1100), at: i * 0.05, dur: 0.04, gain: 0.04, type: 'triangle' }); } },
  creak() { this.tone({ f: 170, f2: 290, dur: 0.7, gain: 0.05, type: 'sawtooth', lp: 900, vib: 22, rev: 0.4 }); this.clank(); },
  drip() { this.tone({ f: rand(1500, 2100), f2: rand(600, 800), dur: 0.12, gain: 0.025, rev: 0.7 }); },
  roar() {   // a big, friendly rumble: low growl, rising breath, then a cheerful little fanfare
    this.noise({ dur: 1.3, gain: 0.35, type: 'lowpass', f: 300, f2: 1400, q: 0.8, attack: 0.1, rev: 0.4 });
    this.tone({ f: 70, f2: 130, dur: 1.2, gain: 0.25, type: 'sawtooth', lp: 500, vib: 22, rev: 0.3 });
    this.tone({ f: 105, f2: 180, at: 0.1, dur: 1.0, gain: 0.12, type: 'sawtooth', lp: 700, vib: 18 });
    [67, 71, 74, 79].forEach((m, i) => this.bell(mtof(m + 12), 1.1 + i * 0.1, 0.05, 1.2));
  },
  twirl() { [72, 76, 79, 84, 88].forEach((m, i) => this.tone({ f: mtof(m), at: i * 0.05, dur: 0.3, gain: 0.04, type: 'triangle', rev: 0.4 })); },
  magic(id) {
    if (id === 'isla') [91, 95, 98, 103].forEach((m, i) => this.bell(mtof(m), i * 0.08, 0.035, 1.2));
    else if (id === 'nocturna') { this.tone({ f: 220, f2: 880, dur: 0.6, gain: 0.05, type: 'triangle', rev: 0.5 }); [81, 84, 88].forEach((m, i) => this.bell(mtof(m), 0.2 + i * 0.1, 0.04)); }
    else this.sparkle();
  },
  slotCue(slot) {
    if (slot === 0) [72, 76, 79, 84].forEach((m, i) => this.bell(mtof(m), i * 0.14, 0.07, 1.6));
    else if (slot === 1) [79, 83, 86, 91].forEach((m, i) => this.bell(mtof(m), i * 0.11, 0.06, 1.2));
    else if (slot === 2) [84, 79, 76, 72].forEach((m, i) => this.bell(mtof(m), i * 0.16, 0.06, 1.8));
    else { this.bell(mtof(67), 0, 0.06, 2.4); this.bell(mtof(60), 0.35, 0.06, 2.6); this.tone({ f: 420, f2: 380, at: 0.9, dur: 0.35, gain: 0.05, rev: 0.5 }); this.tone({ f: 420, f2: 360, at: 1.35, dur: 0.5, gain: 0.05, rev: 0.5 }); }
  },
  lullaby() { const notes = [76, 79, 84, 83, 79, 76, 74, 76, 79, 76, 72, 74, 76]; notes.forEach((m, i) => this.bell(mtof(m + 12), i * 0.42, 0.05, 1.4)); },
  // ---- generative music ----
  MOODS: [
    { bpm: 84, root: 62, prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], lead: 'flute', arp: 'harp', dens: 0.55 },
    { bpm: 100, root: 67, prog: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], lead: 'box', arp: 'harp', dens: 0.7 },
    { bpm: 76, root: 65, prog: [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]], lead: 'harp', arp: 'harp', dens: 0.5 },
    { bpm: 60, root: 63, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: 'box', arp: 'box', dens: 0.32 },
  ],
  SCALE: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21],
  inst(kind, m, at, v = 1, dur = 0.5) {
    const f = mtof(m), o = { bus: 'music', at, rev: 0.45 };
    if (kind === 'harp') { this.tone({ ...o, f, type: 'triangle', dur: 1.5, gain: 0.05 * v, attack: 0.004, lp: 3200 }); this.tone({ ...o, f: f * 2, dur: 0.8, gain: 0.012 * v }); }
    else if (kind === 'box') { this.tone({ ...o, f, dur: 1.3, gain: 0.04 * v, attack: 0.002 }); this.tone({ ...o, f: f * 4, dur: 0.5, gain: 0.008 * v, attack: 0.002 }); this.tone({ ...o, f: f * 2.98, dur: 0.35, gain: 0.006 * v }); }
    else if (kind === 'flute') this.tone({ ...o, f, dur: Math.max(0.4, dur), gain: 0.035 * v, attack: 0.07, vib: 5.5 });
    else if (kind === 'pad') { for (const d of [-5, 5]) { const ctx = this.ctx, t0 = ctx.currentTime + at, osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = f; osc.detune.value = d; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.018 * v, t0 + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t0 + dur * 1.1); osc.connect(lp); lp.connect(g); g.connect(this.music); const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(this.rev); osc.start(t0); osc.stop(t0 + dur * 1.15); } }
    else if (kind === 'bass') this.tone({ ...o, f, dur, gain: 0.05 * v, attack: 0.03, rev: 0.1 });
  },
  schedule() {
    if (!this.ok || this.muted) { if (this.ok) this.nextBeat = Math.max(this.nextBeat, this.ctx.currentTime + 0.1); return; }
    const ctx = this.ctx;
    while (this.nextBeat < ctx.currentTime + 0.25) {
      // `mood` is set by the place the camera is in when it has music of its own (the ballroom's waltz); otherwise
      // the time of day picks one. `per` is how many eighth notes make a bar: 8 normally, 6 for a waltz.
      const mood = this.mood || this.MOODS[this.daySlot()] || this.MOODS[0], per = mood.per || 8, spb = 60 / mood.bpm / 2;   // eighth notes
      const at = this.nextBeat - ctx.currentTime, st = this.step % (per * 4), bar = Math.floor(st / per) % 4, chord = mood.prog[bar], beat = st % per;
      if (beat === 0) { chord.forEach((n) => this.inst('pad', mood.root + n - 12, at, 1, spb * per)); this.inst('bass', mood.root + chord[0] - 24, at, 1, spb * (per - 1)); }
      if (mood.waltz && (beat === 2 || beat === 4)) chord.forEach((n) => this.inst('harp', mood.root + n, at, 0.5));   // oom-pah-pah
      if (Math.random() < mood.dens) { const n = chord[(st + (st % 3)) % 3] + (beat >= per / 2 ? 12 : 0); this.inst(mood.arp, mood.root + n, at, 0.8 + Math.random() * 0.3); }
      if (beat % (mood.waltz ? 2 : 4) === 0 && Math.random() < 0.55) {
        this.melody = clamp(this.melody + pick([-2, -1, 1, 1, 2, 0]), 2, this.SCALE.length - 1);
        this.inst(mood.lead, mood.root + 12 + this.SCALE[this.melody], at, 0.9, spb * 3);
      }
      this.nextBeat += spb; this.step++;
    }
  },
};

export { AudioSys };
