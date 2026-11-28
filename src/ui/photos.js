// The snapshot camera (version 80): the camera button takes a picture of the game as it is, with a shutter click and a
// white flash, and a little polaroid of it pops into the corner. The last twelve are kept in this browser (their own
// key, as pictures are big) and shown in the book's "My photos" tab (src/ui/storybook.js). Tap a photo there to see it
// large. Tapping the button counts down 3, 2, 1 first while the friends in view wave (`cheese`, version 81).
// This module never imports main.js: init(kit) gives it { snap() -> a picture of the game as a data URL, sound(name),
// started(), where() -> the name of the place the camera is in, pose() -> the friends in view wave }.
const KEY = 'bramblemoon.photos', MAX = 12;
let K = null;

const Photos = {
  all() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } },
  save(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); return true; } catch (e) { return false; } },
  init(kit) {
    K = kit;
    const flash = this.flash = document.createElement('div'); flash.id = 'photoflash'; document.body.appendChild(flash);
    const count = this.count = document.createElement('div'); count.id = 'photocount'; count.setAttribute('aria-live', 'polite'); document.body.appendChild(count);
    const pop = this.pop = document.createElement('div'); pop.id = 'photopop'; pop.innerHTML = '<img alt=""><span></span>'; document.body.appendChild(pop);
  },
  // "Say cheese!" (version 81): a 3, 2, 1 countdown in big numbers while the friends in view wave, then the photo
  cheese() {
    if (!K.started() || this.counting) return;
    this.counting = true; const el = this.count; let n = 3;
    K.pose && K.pose(); K.sound('select');
    const step = () => {
      if (n === 0) { el.classList.remove('on'); this.counting = false; this.take(); return; }
      el.textContent = n === 1 ? '1… cheese!' : String(n); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      K.sound('pop'); n--; setTimeout(step, 700);
    };
    step();
  },
  // take one: draw the game, shrink it to a polaroid (360 wide), keep it, and show it popping into the corner
  take() {
    if (!K.started()) return;
    let url; try { url = K.snap(); } catch (e) { return; }
    const img = new Image();
    img.onload = () => {
      const w = 360, h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      const small = c.toDataURL('image/jpeg', 0.78), where = K.where(), when = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      let list = [{ img: small, where, when }, ...this.all()];
      while (list.length && !this.save(list)) list = list.slice(0, list.length - 1);   // (a full store: drop the oldest)
      this.pop.querySelector('img').src = small; this.pop.querySelector('span').textContent = where;
      this.pop.classList.remove('on'); void this.pop.offsetWidth; this.pop.classList.add('on');
    };
    img.src = url;
    this.flash.classList.remove('on'); void this.flash.offsetWidth; this.flash.classList.add('on');
    K.sound('shutter');
  },
  forget(i) { const list = this.all(); list.splice(i, 1); this.save(list); },
};

export { Photos };
