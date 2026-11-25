// The wardrobe (the tailoring screen, version 43): a full panel for dressing up. On the left a live, full-body 3D
// preview of the character in what is being tried on (drag to turn her); on the right tabs of gowns (cards with a
// rendered picture of her in each gown), hair colours and sparkly things to wear; "Wear it!" puts the lot on her in
// the game, wherever she is. Everyone who dresses up can wear every gown (Clementine and Julia so far).
// It is opened from the top bar or the wardrobe in the Secret Tower. Everything it needs from the game comes through
// init(kit), so this module never imports main.js:
//   kit.THREE, kit.Models (Models.has / Models.gltf / Models.load), kit.meshyRig, kit.hairDye, kit.setDye,
//   kit.GOWNS ([key, name, emoji]), kit.DRESSERS ({ id: { name, files, hairs, lift, height, rigOpts, face } }),
//   kit.ACCESSORIES ({ key: (rig) => group }), kit.ACC_NAMES ({ key: [name, emoji] }),
//   kit.current(id) -> { gown, hair, wear: Set }, kit.apply(id, draft), kit.sound(name), kit.toneMapping
// Card pictures are pre-rendered (assets/wardrobe/<id>-<gown>.webp, made by tools/shoot_wardrobe.mjs from snapshot()).

let K = null;
const $ = (s, el = document) => el.querySelector(s);
const Atelier = {
  open: false, who: null, draft: null, tab: 'gowns', resolve: null,
  init(kit) { K = kit; this.kit = kit; },
  // open the wardrobe, for one character or with the choice of who; resolves with the draft worn, or null if closed
  show(who = null) {
    if (this.open) return Promise.resolve(null);
    this.build();
    this.open = true; this.el.hidden = false; document.body.classList.add('atelier-on');
    this.faces();
    this.pick(who || this.who || Object.keys(K.DRESSERS)[0]);
    this.whoRow.hidden = !!who;
    requestAnimationFrame(() => this.loop());
    return new Promise((res) => { this.resolve = res; });
  },
  // the round faces for choosing who: the paintings load after the game starts, so try again until they are there
  faces() {
    let ok = true;
    for (const b of this.whoRow.children) { const img = $('img', b), f = K.DRESSERS[b.dataset.who].face(); if (f && img.getAttribute('src') !== f) img.src = f; if (!f) ok = false; }
    if (!ok && this.open) setTimeout(() => this.faces(), 700);
  },
  close(result = null) {
    if (!this.open) return;
    this.open = false; this.el.hidden = true; document.body.classList.remove('atelier-on');
    const r = this.resolve; this.resolve = null; if (r) r(result);
  },
  // choose whose turn it is: the draft starts as what she is wearing now
  pick(who) {
    this.who = who; const c = K.current(who);
    this.draft = { gown: c.gown, hair: c.hair, wear: new Set(c.wear) };
    for (const b of this.whoRow.children) b.classList.toggle('on', b.dataset.who === who);
    this.name.textContent = K.DRESSERS[who].name;
    this.fill(); this.refreshPreview();
  },
  // ---------- the panel ----------
  build() {
    if (this.el) return;
    const el = this.el = document.getElementById('atelier');
    el.innerHTML = `
      <div class="at-stage"><canvas></canvas><p class="at-name"></p><p class="at-wait" hidden>Fetching the gown…</p>
        <div class="at-turn"><button type="button" data-turn="-1" aria-label="Turn her left">⟲</button><button type="button" data-turn="1" aria-label="Turn her right">⟳</button></div></div>
      <div class="at-side">
        <div class="at-head"><h2>The Wardrobe</h2><div class="at-who"></div><button type="button" class="at-x" aria-label="Close the wardrobe">✕</button></div>
        <div class="at-tabs" role="tablist"><button type="button" data-tab="gowns" role="tab">Gowns</button><button type="button" data-tab="hair" role="tab">Hair</button><button type="button" data-tab="things" role="tab">Sparkles</button></div>
        <div class="at-grid"></div>
        <div class="at-actions"><button type="button" class="at-reset">As she was</button><button type="button" class="at-wear">Wear it!</button></div>
      </div>`;
    this.canvas = $('canvas', el); this.name = $('.at-name', el); this.wait = $('.at-wait', el); this.grid = $('.at-grid', el); this.whoRow = $('.at-who', el);
    for (const [id, d] of Object.entries(K.DRESSERS)) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.who = id; b.title = d.name;
      b.innerHTML = `<img alt="${d.name}">`; b.onclick = () => { K.sound('select'); this.pick(id); };
      this.whoRow.appendChild(b);
    }
    for (const t of el.querySelectorAll('.at-tabs button')) t.onclick = () => { K.sound('select'); this.tab = t.dataset.tab; this.fill(); };
    $('.at-x', el).onclick = () => { K.sound('select'); this.close(null); };
    $('.at-reset', el).onclick = () => { K.sound('select'); this.pick(this.who); };
    $('.at-wear', el).onclick = () => { const d = this.draft; this.close({ who: this.who, gown: d.gown, hair: d.hair, wear: new Set(d.wear) }); K.apply(this.who, d); };
    for (const b of el.querySelectorAll('.at-turn button')) b.onclick = () => { this.spinTo += +b.dataset.turn * Math.PI / 2; };
    // drag the preview to turn her
    let drag = null;
    this.canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => { if (drag == null) return; this.spinTo += (e.clientX - drag) * 0.012; drag = e.clientX; });
    this.canvas.addEventListener('pointerup', () => { drag = null; });
    addEventListener('keydown', (e) => { if (this.open && e.key === 'Escape') this.close(null); });
  },
  fill() {
    const d = this.draft, D = K.DRESSERS[this.who], g = this.grid; g.innerHTML = ''; g.dataset.tab = this.tab;
    for (const t of this.el.querySelectorAll('.at-tabs button')) t.setAttribute('aria-selected', String(t.dataset.tab === this.tab));
    const card = (on, html, title, click) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'at-card' + (on ? ' on' : ''); b.title = title;
      b.innerHTML = html; b.onclick = () => { K.sound('select'); click(); this.fill(); this.refreshPreview(); }; g.appendChild(b); return b;
    };
    if (this.tab === 'gowns') {
      for (const [k, name, emoji] of K.GOWNS) {
        if (!(k in D.files)) continue;
        const b = card(d.gown === k, `<img alt="" loading="lazy" src="assets/wardrobe/${this.who}-${k}.webp"><span>${name}</span>`, name, () => { d.gown = k; });
        $('img', b).onerror = (e) => { e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'at-emoji', textContent: emoji })); };
      }
    } else if (this.tab === 'hair') {
      for (const [key, , css] of D.hairs) card(d.hair === key, `<span class="at-swatch" style="background:${css}"></span><span>${K.HAIR_NAMES[key] || key}</span>`, K.HAIR_NAMES[key] || key, () => { d.hair = key; });
    } else {
      for (const [key, [name, emoji]] of Object.entries(K.ACC_NAMES)) card(d.wear.has(key), `<span class="at-emoji">${emoji}</span><span>${name}</span>`, name, () => { if (d.wear.has(key)) d.wear.delete(key); else d.wear.add(key); });
    }
  },
  // ---------- the live preview ----------
  spin: 0.35, spinTo: 0.35, rigs: new Map(),
  setup() {
    if (this.renderer) return;
    const T = K.THREE;
    const r = this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = K.toneMapping; r.toneMappingExposure = 1.05;
    const s = this.scene = new T.Scene();
    s.add(new T.HemisphereLight(0xfff4e2, 0x6f8f8a, 1.6));
    const sun = new T.DirectionalLight(0xfff0dc, 2.2); sun.position.set(2, 4, 3); s.add(sun);
    const rim = new T.DirectionalLight(0xbfe8ff, 0.8); rim.position.set(-3, 2, -2); s.add(rim);
    this.cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
    this.stage = new T.Group(); s.add(this.stage);
    const floor = new T.Mesh(new T.CircleGeometry(0.75, 40), new T.MeshBasicMaterial({ color: 0x7a5a30, transparent: true, opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; s.add(floor);
  },
  // a preview copy of one character in one gown: its own clone of the model, hair dye and sparkles, kept for reuse
  rigFor(who, k) {
    const id = who + ':' + k; if (this.rigs.has(id)) return this.rigs.get(id);
    const D = K.DRESSERS[who], file = D.files[k]; if (!K.Models.has(file)) return null;
    const r = K.meshyRig(K.Models.gltf[file], { ...D.rigOpts, height: 1.6, scale: D.scale ? D.scale() * 1.6 / D.height : null });
    const U = K.hairDye(r.skins[0], `assets/models/${file}-hair.webp`, D.lift);
    const acc = {}; for (const [key, make] of Object.entries(K.ACCESSORIES)) { const g = make(r); g.visible = false; acc[key] = g; }
    const e = { r, U, acc }; this.rigs.set(id, e); return e;
  },
  refreshPreview() {
    const d = this.draft, who = this.who, D = K.DRESSERS[who], file = D.files[d.gown];
    if (!K.Models.has(file)) {   // a gown nobody has worn yet is fetched now
      this.wait.hidden = false; const want = [who, d.gown];
      K.Models.load([file]).then(() => { if (this.open && this.who === want[0] && this.draft.gown === want[1]) this.refreshPreview(); });
      return;
    }
    this.wait.hidden = true; this.setup();
    const e = this.rigFor(who, d.gown); if (!e) return;
    this.stage.clear(); this.stage.add(e.r.root); this.cur = e;
    K.setDye(e.U, d.hair, D.hairs);
    for (const [key, g] of Object.entries(e.acc)) g.visible = d.wear.has(key);
    this.frame(e.r.height);
  },
  frame(h) {
    const w = this.canvas.clientWidth || 300, ht = this.canvas.clientHeight || 450;
    this.renderer.setSize(w, ht, false); this.cam.aspect = w / ht;
    const dist = (h * 1.18) / (2 * Math.tan(this.cam.fov * Math.PI / 360)) / Math.min(1, this.cam.aspect * 1.4);
    this.cam.position.set(0, h * 0.56, dist); this.cam.lookAt(0, h * 0.5, 0); this.cam.updateProjectionMatrix();
  },
  stub: { pose: {}, def: { speed: 1 }, mode: 'idle' },
  loop() {
    if (!this.open) return;
    requestAnimationFrame(() => this.loop());
    const e = this.cur; if (!e || !this.renderer) return;
    const t = performance.now() / 1000;
    this.spin += (this.spinTo - this.spin) * 0.12;
    e.r.root.rotation.y = this.spin;
    e.r.head.rotation.set(Math.sin(t * 0.7) * 0.04, Math.sin(t * 0.45) * 0.25, 0);
    e.r.meshyPose(this.stub, 'idle', 1 / 60);
    // the fairy wings flutter here too
    if (e.acc.wings && e.acc.wings.visible) for (const w of e.acc.wings.children) w.rotation.y = w.userData.sx * (0.35 + Math.sin(t * 4) * 0.3);
    if (this.canvas.clientWidth && Math.abs(this.canvas.width - this.canvas.clientWidth * this.renderer.getPixelRatio()) > 2) this.frame(e.r.height);
    this.renderer.render(this.scene, this.cam);
  },
  // every [character, gown, model file] there is a card for (tools/shoot_wardrobe.mjs)
  jobs() { const out = []; for (const [id, D] of Object.entries(K.DRESSERS)) for (const [k] of K.GOWNS) if (k in D.files) out.push([id, k, D.files[k]]); return out; },
  // a picture of one character in one gown, facing a little to the side, for the gown cards (tools/shoot_wardrobe.mjs)
  async snapshot(who, k, w = 240, h = 360) {
    this.build(); this.setup();
    const D = K.DRESSERS[who]; await K.Models.load([D.files[k]]);
    const e = this.rigFor(who, k); if (!e) return null;
    this.stage.clear(); this.stage.add(e.r.root); K.setDye(e.U, D.hairs[0][0], D.hairs); for (const g of Object.values(e.acc)) g.visible = false;
    e.r.root.rotation.y = 0.35; e.r.head.rotation.set(0, 0, 0); e.r.meshyPose(this.stub, 'idle', 1 / 60);
    const c = this.canvas, was = [c.style.width, c.style.height]; c.style.width = w + 'px'; c.style.height = h + 'px';
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.cam.aspect = w / h;
    const H = e.r.height, dist = (H * 1.12) / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    this.cam.position.set(0, H * 0.52, dist); this.cam.lookAt(0, H * 0.5, 0); this.cam.updateProjectionMatrix();
    this.renderer.render(this.scene, this.cam);
    const url = c.toDataURL('image/webp', 0.86); [c.style.width, c.style.height] = was; return url;
  },
};

export { Atelier };
