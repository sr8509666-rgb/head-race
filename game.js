// משחק מירוץ בפרספקטיבה תלת-ממדית מדומה
export const CFG = { lap: 9000, max: 45, oncoming: true, slow: true }; // oncoming/slow:false מבטלים רכבים ממול / רכבים לעקיפה
const W = 960, H = 540, HZ = Math.round(H * 0.45), ZS = 30, SEG = 6;
const curve = z => (2.4 * Math.sin(z / 260) + 1.6 * Math.sin(z / 110 + 1)) * Math.min(1, z / 300);
const COLORS = ['#2f7de1', '#f2c230', '#34b36a', '#8e5bd6'];
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Game {
  constructor(cv, ui, input) {
    this.cv = cv; cv.width = W; cv.height = H; this.c = cv.getContext('2d');
    this.ui = ui; this.input = input; this.keys = {}; this.on = false;
    this.cx = new Float32Array(H); this.hw = new Float32Array(H);
    addEventListener('keydown', e => { this.keys[e.key] = 1; if (e.key === ' ' && this.on && !this.run) this.go(); });
    addEventListener('keyup', e => this.keys[e.key] = 0);
    cv.addEventListener('pointerdown', () => { if (this.on && !this.run) this.go(); });
    this.reset();
  }
  reset() { this.s = { pos: 0, px: 0.5, v: 0, t: 0, flash: 0, cars: [], next: 300, hd: 0, steer: 0, score: 0, wasOff: false, phase: 'o', phaseEnd: 700, slowOut: false };
    this.run = false; if (this.ui.score) this.ui.score.textContent = 0; this.draw(); }
  start() { this.on = true; this.reset(); this.ui.msg.textContent = 'לחצו רווח או געו במסך כדי להתחיל'; }
  stop() { this.on = false; this.run = false; cancelAnimationFrame(this.raf); }
  go() {
    this.reset(); this.run = true; this.ui.msg.textContent = ''; let l = performance.now();
    const f = n => { if (!this.run) return; const dt = Math.min(0.05, (n - l) / 1000); l = n; this.step(dt); this.draw(); this.raf = requestAnimationFrame(f); };
    this.raf = requestAnimationFrame(f);
  }
  step(dt) {
    const s = this.s, k = this.keys, cam = this.input();
    let st = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0), br = !!(k.ArrowDown || k.s);
    if (cam) { if (Math.abs(cam.steer) > Math.abs(st)) st = cam.steer; br = br || cam.brake; }
    s.steer += (st - s.steer) * Math.min(1, dt * 8);
    const off = Math.abs(s.px) > 1.05, tg = br ? 0.35 * CFG.max : off ? 0.4 * CFG.max : CFG.max;
    s.v += (tg - s.v) * (br ? 2.5 : 0.8) * dt;
    const r = s.v / CFG.max;
    s.px += s.steer * dt * 1.7 * (0.3 + 0.7 * r) - curve(s.pos + 15) * r * dt * 0.1;
    s.px = Math.max(-1.8, Math.min(1.8, s.px));
    s.pos += s.v * dt; s.t += dt; s.hd += curve(s.pos + 15) * r * dt; s.flash = Math.max(0, s.flash - dt);
    const offNow = Math.abs(s.px) > 1.05;
    if (offNow && !s.wasOff) this.note(-25);   // ירידה לשוליים
    s.wasOff = offNow;
    if (!offNow) s.score += s.v * dt / 5;       // נקודה על כל 5 יחידות נסיעה
    this.traffic(dt);
    const u = this.ui;
    u.time.textContent = s.t.toFixed(1) + ' ש׳'; u.speed.textContent = Math.round(s.v * 3.2) + ' קמ״ש';
    u.score.textContent = Math.round(s.score);
    u.bar.style.width = Math.min(100, s.pos / CFG.lap * 100) + '%';
    if (s.pos >= CFG.lap) { this.run = false; u.msg.textContent = 'סיימתם!\nניקוד: ' + Math.round(s.score) + '   זמן: ' + s.t.toFixed(1) + ' שניות\nרווח או לחיצה: שוב'; }
  }
  note(n) {
    const s = this.s, e = this.ui.pen; s.score = Math.max(0, s.score + n);
    e.textContent = (n > 0 ? '+' : '−') + Math.abs(n); e.style.color = n > 0 ? '#8ff0b0' : '#ff9a9a';
    e.style.transition = 'none'; e.style.opacity = 0.9; e.offsetWidth;
    e.style.transition = 'opacity 1.6s'; e.style.opacity = 0;
  }
  // תנועה הוגנת: לסירוגין, או רכבים ממול, או רכב איטי בנתיב שלי לעקיפה. לעולם לא שניהם יחד
  traffic(dt) {
    const s = this.s, L = CFG.lap;
    if (s.phase === 'o') {
      if (CFG.oncoming && s.pos > s.next && s.pos < L - 300) {
        s.cars.push({ k: 'o', z: s.pos + 900, px: -0.5 + (hash(s.pos) - 0.5) * 0.3 });
        s.next = s.pos + 250 + hash(s.pos + 1) * 350;
      }
      if (s.pos > s.phaseEnd) s.phase = 'f';
    } else if (!s.slowOut) {
      if (!CFG.slow || s.pos > L - 800) { s.phase = 'o'; s.phaseEnd = 1e9; }
      else if (!s.cars.some(c => c.k === 'o' && c.z > s.pos - 5)) {   // ממתינים שהנתיב ממול יתפנה לגמרי
        s.cars.push({ k: 'f', z: s.pos + 700, px: 0.5 + (hash(s.pos) - 0.5) * 0.1, sp: 20 + hash(s.pos + 3) * 6, col: COLORS[Math.floor(hash(s.pos + 5) * 4)] });
        s.slowOut = true;
      }
    } else if (!s.cars.some(c => c.k === 'f')) {
      s.slowOut = false; s.phase = 'o'; s.phaseEnd = s.pos + 900 + hash(s.pos + 2) * 700; s.next = s.pos + 150;
    }
    for (const c of s.cars) {
      c.z += (c.k === 'o' ? -25 : c.sp) * dt;
      const d = c.z - s.pos, close = Math.abs(d) < 1.8 || (c.d !== undefined && c.d * d < 0);
      if (!c.hit && close && Math.abs(c.px - s.px) < 0.3) { c.hit = 1; s.v *= 0.2; s.flash = 0.5; this.note(-100); }
      if (c.k === 'f' && !c.hit && !c.pass && d < -3) { c.pass = 1; this.note(20); }   // בונוס עקיפה
      c.d = d;
    }
    s.cars = s.cars.filter(c => c.z > s.pos - 5 && c.z < s.pos + 1300);
  }
  proj(z) {
    const p = ZS / (z - this.s.pos);
    if (!(p <= 1 && p >= 0.025)) return null;
    const y = Math.min(H - 1, Math.max(HZ + 1, Math.round(HZ + p * (H - HZ))));
    return { p, y, x0: this.cx[y], w: this.hw[y] };
  }
  draw() {
    const c = this.c, s = this.s, cx = this.cx, hw = this.hw;
    let g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, '#5db8ff'); g.addColorStop(1, '#e6f6ff');
    c.fillStyle = g; c.fillRect(0, 0, W, HZ + 2);
    c.fillStyle = 'rgba(255,255,255,.85)';
    [[.2, .12], [.55, .2], [.85, .1]].forEach(([a, b]) => {
      const x = ((a * W - s.hd * 80 + W * 3) % (W * 1.3)) - W * .15;
      c.beginPath(); c.ellipse(x, b * H, 70, 18, 0, 0, 7); c.ellipse(x + 40, b * H + 5, 50, 14, 0, 0, 7); c.fill();
    });
    [['#a7d9a0', 60, .004, .3], ['#8cc78a', 40, .007, .6]].forEach(([col, h, f, par], i) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, HZ);
      for (let x = 0; x <= W; x += 16) c.lineTo(x, HZ - h * (.6 + .4 * Math.sin((x + s.hd * 400 * par) * f * 2 + i * 2)) - 8 * i);
      c.lineTo(W, HZ); c.fill();
    });
    let x = 0, dx = 0;
    for (let y = H - 1; y > HZ; y--) {
      const p = (y - HZ) / (H - HZ), z = s.pos + ZS / p, seg = Math.floor(z / SEG) % 2;
      const w = p * W * 0.38, ctr = W / 2 + x - s.px * w; cx[y] = ctr; hw[y] = w;
      c.fillStyle = seg ? '#79c96a' : '#6dbd5f'; c.fillRect(0, y, W, 1.5);
      c.fillStyle = seg ? '#e34a4a' : '#fff'; c.fillRect(ctr - w * 1.12, y, w * 2.24, 1.5);
      c.fillStyle = seg ? '#3b4054' : '#41475c'; c.fillRect(ctr - w, y, w * 2, 1.5);
      if (seg) { c.fillStyle = '#fff'; c.fillRect(ctr - w * .015, y, w * .03, 1.5); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(ctr - w * .97, y, w * .02, 1.5); c.fillRect(ctr + w * .95, y, w * .02, 1.5);
      if (Math.abs(z - CFG.lap) < 2) { c.fillStyle = Math.floor(z * 3) % 2 ? '#fff' : '#111'; c.fillRect(ctr - w, y, w * 2, 1.5); }
      dx += curve(z) * .0035; x += dx;
    }
    g = c.createLinearGradient(0, HZ, 0, HZ + 70); g.addColorStop(0, 'rgba(230,246,255,.95)'); g.addColorStop(1, 'rgba(230,246,255,0)');
    c.fillStyle = g; c.fillRect(0, HZ, W, 70);
    // עצים עגולים משני צידי הכביש
    for (let i = Math.floor((s.pos + 1200) / 9); i > (s.pos + ZS) / 9; i--) {
      for (const side of [-1, 1]) {
        if (hash(i * 2 + side) < .35) continue;
        const o = this.proj(i * 9); if (!o) continue;
        const sx = o.x0 + side * (1.35 + hash(i + side * 7) * 2.2) * o.w, r = o.p * W * .1;
        c.fillStyle = '#7a5230'; c.fillRect(sx - r * .12, o.y - r, r * .24, r);
        c.fillStyle = '#2f9e57'; c.beginPath(); c.arc(sx, o.y - r * 1.5, r, 0, 7); c.fill();
        c.fillStyle = '#44bb6c'; c.beginPath(); c.arc(sx - r * .3, o.y - r * 1.8, r * .6, 0, 7); c.fill();
      }
    }
    for (const q of [...s.cars].sort((a, b) => b.z - a.z)) {
      const o = this.proj(q.z); if (!o) continue;
      const cw = o.w * .28, sx = o.x0 + q.px * o.w, y = o.y;
      if (q.k === 'f') {
        c.fillStyle = '#111'; c.fillRect(sx - cw * .55, y - cw * .2, cw * .18, cw * .22); c.fillRect(sx + cw * .37, y - cw * .2, cw * .18, cw * .22);
        c.fillStyle = q.col; c.beginPath(); c.roundRect(sx - cw / 2, y - cw * .62, cw, cw * .6, cw * .1); c.fill();
        c.fillStyle = '#1d2b4a'; c.fillRect(sx - cw * .36, y - cw * .58, cw * .72, cw * .2);
        c.fillStyle = '#ff2d2d'; c.fillRect(sx - cw * .45, y - cw * .3, cw * .2, cw * .1); c.fillRect(sx + cw * .25, y - cw * .3, cw * .2, cw * .1);
        continue;
      }
      c.fillStyle = '#111'; c.fillRect(sx - cw * .55, y - cw * .2, cw * .18, cw * .22); c.fillRect(sx + cw * .37, y - cw * .2, cw * .18, cw * .22);
      c.fillStyle = '#d62839'; c.beginPath(); c.roundRect(sx - cw / 2, y - cw * .62, cw, cw * .6, cw * .1); c.fill();
      c.fillStyle = '#1d2b4a'; c.fillRect(sx - cw * .36, y - cw * .58, cw * .72, cw * .2);
      c.fillStyle = '#ffe566'; c.fillRect(sx - cw * .45, y - cw * .3, cw * .2, cw * .1); c.fillRect(sx + cw * .25, y - cw * .3, cw * .2, cw * .1);
    }
    const cw = W * .12, py = H * .86 + Math.sin(s.t * 30) * s.v / CFG.max * 1.2, rr = (a, b, w, h, r) => { c.beginPath(); c.roundRect(a, b, w, h, r); c.fill(); };
    c.save(); c.translate(W / 2, py); c.rotate(s.steer * .07);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, cw * .35, cw * .72, cw * .16, 0, 0, 7); c.fill();
    c.fillStyle = '#111'; rr(-cw * .64, -cw * .12, cw * .22, cw * .42, 5); rr(cw * .42, -cw * .12, cw * .22, cw * .42, 5);
    c.fillStyle = '#e8602c'; rr(-cw * .6, -cw * .28, cw * 1.2, cw * .55, 12);
    c.fillStyle = '#c94a1c'; rr(-cw * .6, cw * .05, cw * 1.2, cw * .22, 8);
    c.fillStyle = '#e8602c'; rr(-cw * .4, -cw * .62, cw * .8, cw * .4, 12);
    c.fillStyle = '#8fd0e8'; rr(-cw * .32, -cw * .56, cw * .64, cw * .26, 8);
    c.fillStyle = '#ff2d2d'; rr(-cw * .56, -cw * .14, cw * .2, cw * .1, 3); rr(cw * .36, -cw * .14, cw * .2, cw * .1, 3);
    c.restore();
    if (s.flash > 0) { c.fillStyle = 'rgba(255,40,40,' + s.flash + ')'; c.fillRect(0, 0, W, H); }
  }
}
