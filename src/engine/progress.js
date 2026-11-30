// One save (version 57, step 5 of the architecture roadmap: "one save file"): everything the player has done that the
// game remembers from one visit to the next, in one place in this browser's storage: the Magic Mirror's wish and the
// style stars (src/ui/atelier.js), the treasure gems found (src/features/treasure.js), and whatever comes next
// (missions, story progress). Saved looks keep their own key, as they hold pictures.
// Progress.get(key, fallback), Progress.set(key, value) (saves at once), Progress.update(key, fn, fallback).
const KEY = 'bramblemoon.save';
const Progress = {
  d: null,
  load() {
    if (this.d) return this.d;
    try { this.d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { this.d = null; }
    if (!this.d) {
      this.d = { v: 1 };
      try { const w = JSON.parse(localStorage.getItem('bramblemoon.wish') || 'null'); if (w) this.d.wish = w; } catch (e) { /* none */ }   // (the wish's own key before version 57)
    }
    return this.d;
  },
  get(k, fallback = null) { const d = this.load(); return k in d ? d[k] : fallback; },
  set(k, v, { quiet = false } = {}) {
    this.load()[k] = v; this.d.savedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* no storage: kept for this visit */ }
    if (!quiet && this.onSave) this.onSave(k);   // (the little "Saved" tick: src/ui/savepanel.js, version 116)
    return v;
  },
  onSave: null,
  update(k, fn, fallback = null) { return this.set(k, fn(this.get(k, fallback))); },
};

export { Progress };
