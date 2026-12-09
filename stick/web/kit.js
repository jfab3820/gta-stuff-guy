// ---------- shared kit for A Cause for Common Sense stick reels ----------
// Loaded after words.js (WORDS, LINES, VO_END from make.py) and before the reel's shots.js.

// The two hosts: fictional people, original stick designs. Always a man and a woman (Johnathan, Dec 9).
// Common Sense (he): navy, glasses, red tie, short dark hair. Reality Check (she): teal, ponytail, yellow scrunchie.
const CSC = { cols: ['#1B3A5C', '#1B3A5C'], hat: 'none', glasses: true, tie: '#e0392f', belt: false, hair: { style: 'short', col: '#2b2230' } };
const RCR = { cols: ['#3ABFBF', '#3ABFBF'], hat: 'none', belt: false, lashes: true, earrings: '#f2c230', hair: { style: 'ponytail', col: '#5a3420', tie: '#f2b52a' } };
const HOST = { CS: CSC, RC: RCR };
window.CAPTION_COLORS = { CS: '#ffffff', RC: '#ffe14d' };  // captions take the speaker's color
// where the hosts stand in the studio (feet), and a camera that frames one of them
const SPOT = { CS: { x: 300, y: 1240, s: 560, flip: 1 }, RC: { x: 775, y: 1240, s: 560, flip: -1 } };
function camOn(who, t, z = 1.45, a = 2) { const h = handheld(t, a), sp = SPOT[who]; return { x: sp.x + (who === 'CS' ? 40 : -40) + h[0], y: 930 + h[1], z }; }
function twoShot(t, z = 1, a = 3) { const h = handheld(t, a); return { x: 540 + h[0], y: 960 + h[1], z }; }
// voice level 0..1 for a host at time t (from make.py), drives the mouth and a little head motion
const amp = (who, t) => { const A = (window.AMP || {})[who]; if (!A) return 0; const f = t * 30, i = Math.floor(f), k = f - i; return lerp(A[i] || 0, A[i + 1] || 0, k); };
function drawHost(ctx, who, t, o = {}) {
  const a = amp(who, t), sp = SPOT[who];
  const face = Object.assign({ open: a, blink: blinkAt(t, who === 'CS' ? 3.1 : 2.7, who === 'CS' ? 0 : 1.3), turn: .25 }, o.face || {});
  drawStick(ctx, C(HOST[who], Object.assign({}, sp, o, { face, t,
    bob: (o.bob || 0) + Math.sin(t * 2.2 + (who === 'CS' ? 0 : 1)) * .004 - a * .008,
    headTilt: (o.headTilt || 0) + Math.sin(t * 2.7) * .03 * a + Math.sin(t * .9 + (who === 'CS' ? 0 : 2)) * .015 })));
}
// a talking hand: gestures with the voice
const gesture = (who, t, base = [.55, -1.0]) => { const a = amp(who, t); return [base[0] + a * .5 + Math.sin(t * 5) * .08 * a, base[1] + a * .5]; };
const C = (base, extra) => Object.assign({}, base, extra);
const SHOTS = [];
const SFX_CUES = [], MUSIC_CUES = [];
window.SFX_CUES = SFX_CUES; window.MUSIC_CUES = MUSIC_CUES;
const TAIL = 1.0;

// time (s) of the first word in a line that contains `needle` (the line's first word when omitted)
function at(line, needle) {
  const ws = WORDS.filter(w => w.line === line);
  const w = needle == null ? ws[0] : ws.find(w => w.w.toLowerCase().includes(String(needle).toLowerCase()));
  if (!w) { console.log('at(): no word', line, needle); return LINES[line].s; }
  return w.s;
}
const lineEnd = line => LINES[line].e;
// shots from a list: each starts just before its line (or a word in it); the last runs to the end
function seq(defs) {
  defs.forEach((d, i) => {
    const start = i === 0 ? 0 : Math.max(0, (d.word ? at(d.line, d.word) : LINES[d.line].s) - .12);
    SHOTS.push(Object.assign({ tr: 'whip' }, d, { start, end: 0 }));
  });
  SHOTS.forEach((s, i) => { s.end = i < SHOTS.length - 1 ? SHOTS[i + 1].start : VO_END + TAIL; });
}
const sfx = (kind, t, g = 1) => SFX_CUES.push({ kind, t, g });
const music = (style, from, to, o = {}) => MUSIC_CUES.push(Object.assign({ style, from, to }, o));

// 0 -> 1 with overshoot, starting at t0
const popK = (t, t0, d = .32) => backOut(clamp((t - t0) / d));
const inK = (t, t0, d = .3) => ease(clamp((t - t0) / d));
const walkLegs = (t, sp = 9, amp = .55) => ({ L: [Math.sin(t * sp) * amp + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * amp + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);
const blinkAt = (t, every = 3.1, off = 0) => ((t + off) % every) < .12 ? 1 : 0;
// mouth flaps while a line is being spoken (simple, not lip sync)
function talk(t, line, open = 'o', closed = 'smile') {
  if (line == null) return closed;
  const L = LINES[line]; if (t < L.s || t > L.e) return closed;
  return Math.sin(t * 22) > .1 ? open : closed;
}

// ---------- text ----------
function popText(ctx, str, x, y, size, t, t0, o = {}) {
  const k = popK(t, t0, o.d || .32); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(k, k);
  if (o.bg) {
    ctx.font = `700 ${size}px Poppins`; const w = ctx.measureText(str).width + size * .9, h = size * 1.45;
    rrect(ctx, -w / 2, -h / 2, w, h, h * .28); fillStroke(ctx, o.bg, size * .09);
  }
  text(ctx, str, 0, 0, size, o.fill || '#fff', INK, o.bg ? 0 : size * .2);
  ctx.restore();
}
function bubble(ctx, x, y, w, h, tx, ty, str, size, k = 1, o = {}) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(tx, ty); ctx.scale(k, k); ctx.translate(-tx, -ty);
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * .35);
  const bx = clamp(tx, x - w / 2 + 40, x + w / 2 - 40);
  ctx.moveTo(bx - 26, y + h / 2 - 2); ctx.lineTo(tx, ty); ctx.lineTo(bx + 26, y + h / 2 - 2);
  fillStroke(ctx, o.fill || '#fff', 7);
  ctx.beginPath(); ctx.roundRect(x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, h * .33); ctx.fillStyle = o.fill || '#fff'; ctx.fill();
  text(ctx, str, x, y + 2, size, o.ink || INK, INK, 0);
  ctx.restore();
}

// ---------- props (drawn in the figure's local units; 1 = the figure's size s) ----------
const inHand = (hand, fn) => (ctx, k, p, ang, side) => { if (k === hand) fn(ctx, p, ang, side); };
function mug(ctx, p) {
  rrect(ctx, p[0] - .045, p[1] - .075, .09, .1, .015); fillStroke(ctx, '#f6f2ea', .012);
  ctx.beginPath(); ctx.arc(p[0] + .05, p[1] - .028, .025, -1.3, 1.3); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, p[0] - .045, p[1] - .045, .09, .025, 0); ctx.fillStyle = '#3ABFBF'; ctx.fill();
}
function clipboard(ctx, p, paper = '#fffdf6') {
  rrect(ctx, p[0] - .09, p[1] - .2, .18, .24, .015); fillStroke(ctx, '#a8743f', .012);
  rrect(ctx, p[0] - .075, p[1] - .18, .15, .2, .008); fillStroke(ctx, paper, .008);
  rrect(ctx, p[0] - .035, p[1] - .215, .07, .035, .01); fillStroke(ctx, '#9aa3ad', .008);
  for (let i = 0; i < 4; i++) line(ctx, p[0] - .055, p[1] - .14 + i * .04, p[0] + .055, p[1] - .14 + i * .04, .007, '#9aa3ad');
}
function thumb(ctx, p) {
  circle(ctx, p[0], p[1], .036); fillStroke(ctx, INK, 0);
  rrect(ctx, p[0] - .012, p[1] - .085, .024, .06, .012); ctx.fillStyle = INK; ctx.fill();
}
function paperSheet(ctx, p, label) {
  ctx.save(); ctx.translate(p[0], p[1] - .06); ctx.rotate(-.12);
  rrect(ctx, -.07, -.09, .14, .18, .01); fillStroke(ctx, '#fffdf6', .01);
  for (let i = 0; i < 4; i++) line(ctx, -.045, -.05 + i * .03, .045, -.05 + i * .03, .006, '#9aa3ad');
  ctx.restore();
}

// ---------- sets ----------
// the back wall is static, so it is drawn and blurred once, then reused every frame (blurring it
// live made renders ~15x slower)
const WALL = { x0: -500, y0: -500, w: 2080, h: 1800, cache: {} };
function wallLayer(blur) {
  if (WALL.cache[blur]) return WALL.cache[blur];
  const raw = document.createElement('canvas'); raw.width = WALL.w; raw.height = WALL.h;
  const ctx = raw.getContext('2d'); ctx.translate(-WALL.x0, -WALL.y0);
  const g = ctx.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, '#f6e9d2'); g.addColorStop(1, '#e4cfad');
  ctx.fillStyle = g; ctx.fillRect(-500, -500, 2080, 1800);
  for (let y = -380; y < 1200; y += 64) line(ctx, -500, y, 700, y, 2, 'rgba(160,120,70,.06)');
  ctx.fillStyle = '#d9c7a6'; ctx.fillRect(700, -500, 900, 1800);
  for (let x = 720; x < 1580; x += 120) { ctx.fillStyle = '#f0a7b5'; ctx.fillRect(x + 22, -500, 98, 1800); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let y = -480; y < 1300; y += 46) ctx.fillRect(x + 26, y, 90, 14); rrect(ctx, x, -500, 24, 1800, 0); fillStroke(ctx, '#c89b62', 4); }
  line(ctx, 700, -500, 700, 1300, 8, '#b69a72');
  // shelf: books, a plant, a trophy that says "DAY 1"
  rrect(ctx, 60, 640, 420, 22, 4); fillStroke(ctx, '#a0693c', 5);
  const books = [['#e0392f', 30, 120], ['#1B3A5C', 26, 140], ['#f2b52a', 34, 110], ['#3ABFBF', 24, 130], ['#7a4bc4', 30, 116]];
  let bx = 80; books.forEach(([c, w, h], i) => { ctx.save(); ctx.translate(bx + w / 2, 640); ctx.rotate(i === 4 ? -.25 : 0); rrect(ctx, -w / 2, -h, w, h, 4); fillStroke(ctx, c, 4); line(ctx, -w / 2 + 5, -h + 18, w / 2 - 5, -h + 18, 3, 'rgba(255,255,255,.5)'); ctx.restore(); bx += w + (i === 3 ? 22 : 2); });
  rrect(ctx, 300, 560, 60, 80, 8); fillStroke(ctx, '#c46a3a', 5);
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(330, 565); ctx.rotate(-1.1 + i * .45 + 0); ellipse(ctx, 0, -55, 18, 52); fillStroke(ctx, i % 2 ? '#3fa35b' : '#2e8a4c', 4); ctx.restore(); }
  rrect(ctx, 398, 600, 56, 40, 6); fillStroke(ctx, '#e8c04a', 4); circle(ctx, 426, 578, 22); fillStroke(ctx, '#e8c04a', 4); text(ctx, 'DAY 1', 426, 621, 15, INK, INK, 0);
  // show sign with painter's tape
  ctx.save(); ctx.translate(330, 420); ctx.rotate(-.035);
  rrect(ctx, -230, -70, 460, 140, 14); fillStroke(ctx, '#1B3A5C', 7);
  text(ctx, 'COMMON SENSE', 0, -8, 58, '#fff', INK, 0); text(ctx, 'ON AIR-ISH', 0, 44, 28, '#3ABFBF', INK, 0);
  for (const [tx, ty, r] of [[-225, -66, -.6], [225, -66, .6]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(r); ctx.fillStyle = 'rgba(70,170,220,.85)'; ctx.fillRect(-34, -12, 68, 24); ctx.restore(); }
  ctx.restore();
  // floor lamp on the stud side
  line(ctx, 990, 1180, 990, 520, 10, '#3b3b46'); ellipse(ctx, 990, 1180, 70, 14); fillStroke(ctx, '#3b3b46', 4);
  ctx.beginPath(); ctx.moveTo(930, 520); ctx.lineTo(1050, 520); ctx.lineTo(1025, 440); ctx.lineTo(955, 440); ctx.closePath(); fillStroke(ctx, '#f2b52a', 5);
  const out = document.createElement('canvas'); out.width = WALL.w; out.height = WALL.h;
  const oc = out.getContext('2d'); oc.filter = `blur(${blur}px)`; oc.drawImage(raw, 0, 0);
  return (WALL.cache[blur] = out);
}
function studioBG(ctx, cam, t, o = {}) {
  // back wall, slightly soft for depth: half painted, half bare studs (the studio is still unfinished)
  applyCam(ctx, cam, .6);
  ctx.drawImage(wallLayer(o.blur == null ? 2.5 : o.blur), WALL.x0, WALL.y0);
  // warm lamp glow and a key light from the upper left
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  let lg = ctx.createRadialGradient(990, 560, 20, 990, 640, 520); lg.addColorStop(0, 'rgba(255,210,120,.55)'); lg.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = lg; ctx.fillRect(400, 0, 1200, 1300);
  lg = ctx.createRadialGradient(200, 100, 50, 300, 300, 1100); lg.addColorStop(0, 'rgba(255,245,225,.35)'); lg.addColorStop(1, 'rgba(255,245,225,0)'); ctx.fillStyle = lg; ctx.fillRect(-500, -500, 2080, 1800);
  ctx.restore();
  // floor
  applyCam(ctx, cam, .85);
  const fg = ctx.createLinearGradient(0, 1180, 0, 2200); fg.addColorStop(0, '#a8714a'); fg.addColorStop(1, '#c48d5c');
  ctx.fillStyle = fg; ctx.fillRect(-500, 1180, 2080, 1200);
  for (let i = -10; i < 18; i++) line(ctx, 540 + i * 140, 1180, 540 + i * 330, 2300, 3, 'rgba(90,50,20,.3)');
  line(ctx, -500, 1180, 1580, 1180, 6, '#7a4a28');
  ctx.save(); ctx.globalAlpha = .35; ellipse(ctx, 540, 1260, 620, 70); ctx.fillStyle = '#3ABFBF'; ctx.fill(); ctx.restore();
}
function desk(ctx, cam, y = 1090) {
  applyCam(ctx, cam, 1);
  // soft shadow on the floor, then the desk
  ctx.save(); ctx.globalAlpha = .25; ellipse(ctx, 540, y + 360, 520, 50); ctx.fillStyle = '#2a1408'; ctx.fill(); ctx.restore();
  rrect(ctx, 120, y + 40, 840, 320, 8); fillStroke(ctx, '#7a4a28', 6);
  ctx.save(); rrect(ctx, 120, y + 40, 840, 320, 8); ctx.clip();
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(120, y + 80 + i * 48); ctx.bezierCurveTo(400, y + 60 + i * 48, 700, y + 110 + i * 48, 960, y + 84 + i * 48); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,15,0,.18)'; ctx.stroke(); }
  ctx.fillStyle = 'rgba(40,10,0,.2)'; ctx.fillRect(720, y, 300, 400);
  ctx.restore();
  rrect(ctx, 90, y, 900, 48, 12); fillStroke(ctx, '#b07a48', 6);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(100, y + 6, 880, 8);
  // a stack of notes
  ctx.save(); ctx.translate(880, y - 6); ctx.rotate(-.04); for (let i = 0; i < 3; i++) { rrect(ctx, -60 + i * 4, -8 - i * 7, 120, 12, 3); fillStroke(ctx, '#fffdf6', 4); } ctx.restore();
  // podcast mic on an arm
  line(ctx, 540, y, 540, y - 110, 9, '#3b3b46'); rrect(ctx, 516, y - 190, 48, 90, 22); fillStroke(ctx, '#55565f', 5);
  for (let i = 0; i < 4; i++) line(ctx, 522, y - 170 + i * 18, 558, y - 170 + i * 18, 3, '#2b2b33');
  ellipse(ctx, 540, y + 4, 60, 12); fillStroke(ctx, '#3b3b46', 4);
  // mug
  rrect(ctx, 150, y - 70, 56, 70, 10); fillStroke(ctx, '#f6f2ea', 5); ctx.beginPath(); ctx.arc(210, y - 38, 16, -1.3, 1.3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, 150, y - 50, 56, 16, 0); ctx.fillStyle = '#e0392f'; ctx.fill();
}
function monitor(ctx, x, y, w, h, drawScreen) {
  rrect(ctx, x - w / 2 - 16, y - h / 2 - 16, w + 32, h + 32, 18); fillStroke(ctx, '#2b2b33', 6);
  ctx.save(); rrect(ctx, x - w / 2, y - h / 2, w, h, 8); ctx.clip();
  ctx.fillStyle = '#0d1b2a'; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  drawScreen(ctx, x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x + w * .1, y - h / 2); ctx.lineTo(x - w * .25, y + h / 2); ctx.lineTo(x - w / 2, y + h / 2); ctx.fill();
  ctx.restore();
}
function stars(ctx, seed = 4, n = 90, tw = 0) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { const x = R() * 1400 - 160, y = R() * 2200 - 140, r = 1.5 + R() * 3.5; ctx.globalAlpha = .45 + .55 * Math.abs(Math.sin(tw * (1 + R() * 2) + i)); circle(ctx, x, y, r); ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.globalAlpha = 1;
}
function spaceBG(ctx, cam, t) {
  applyCam(ctx, cam, .2);
  const g = ctx.createLinearGradient(0, -300, 0, 2200); g.addColorStop(0, '#070b1f'); g.addColorStop(1, '#1a1440'); ctx.fillStyle = g; ctx.fillRect(-600, -600, 2280, 3100);
  stars(ctx, 4, 110, t);
}
// original simple orbiter: gold box, one solar wing, dish
function orbiter(ctx, x, y, s, rot = 0, heat = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (heat > 0) { const g = ctx.createRadialGradient(-60, 0, 10, -60, 0, 220); g.addColorStop(0, `rgba(255,200,90,${.9 * heat})`); g.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = g; ctx.fillRect(-300, -220, 440, 440); }
  line(ctx, 40, 0, 150, 0, 8);
  rrect(ctx, 150, -48, 230, 96, 6); fillStroke(ctx, '#2f63c9', 6);
  for (let i = 1; i < 5; i++) line(ctx, 150 + i * 46, -48, 150 + i * 46, 48, 3, '#9cc2ff');
  line(ctx, 150, 0, 380, 0, 3, '#9cc2ff');
  rrect(ctx, -70, -70, 120, 140, 12); fillStroke(ctx, '#e8b33a', 6);
  ctx.save(); rrect(ctx, -70, -70, 120, 140, 12); ctx.clip(); for (let i = 0; i < 6; i++) line(ctx, -80 + i * 30, -80, -40 + i * 30, 80, 3, 'rgba(150,90,10,.5)'); ctx.fillStyle = 'rgba(60,20,0,.18)'; ctx.fillRect(0, -80, 60, 160); ctx.restore();
  ctx.beginPath(); ctx.ellipse(-10, -96, 58, 22, 0, 0, Math.PI); fillStroke(ctx, '#f6f2ea', 5); line(ctx, -10, -96, -10, -72, 5);
  rrect(ctx, -96, 18, 30, 34, 6); fillStroke(ctx, '#55565f', 5);
  ctx.restore();
}
function mars(ctx, x, y, r, glow = .5) {
  const ag = ctx.createRadialGradient(x, y, r * .95, x, y, r * 1.18); ag.addColorStop(0, `rgba(255,150,90,${glow})`); ag.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(x, y, r * 1.2, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#f08a4b'); g.addColorStop(1, '#a8401f');
  circle(ctx, x, y, r); ctx.fillStyle = g; ctx.fill();
  ctx.save(); circle(ctx, x, y, r); ctx.clip();
  const R = rng(9); for (let i = 0; i < 14; i++) { const cx = x + (R() - .5) * r * 1.8, cy = y + (R() - .5) * r * 1.8, cr = r * (.04 + R() * .09); ellipse(ctx, cx, cy, cr, cr * .8); ctx.fillStyle = 'rgba(120,40,20,.35)'; ctx.fill(); }
  ctx.fillStyle = 'rgba(40,10,30,.28)'; ctx.beginPath(); ctx.arc(x + r * .35, y + r * .3, r * 1.05, 0, TAU); ctx.fill();
  ctx.restore();
  circle(ctx, x, y, r); fillStroke(ctx, null, 6);
}
function arrow(ctx, x0, y0, x1, y1, w, col) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  const hl = Math.min(L * .45, w * 2.2);
  path(ctx, [[0, -w / 2], [L - hl, -w / 2], [L - hl, -w], [L, 0], [L - hl, w], [L - hl, w / 2], [0, w / 2]]); fillStroke(ctx, col, 6);
  ctx.restore();
}
