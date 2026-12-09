// ---------- shared kit for A Cause for Common Sense stick reels ----------
// Loaded after words.js (WORDS, LINES, VO_END from make.py) and before the reel's shots.js.

// The two hosts: fictional people, original stick designs.
const CSC = { cols: ['#1B3A5C', '#1B3A5C'], hat: 'none', glasses: true, tie: '#e0392f', belt: false };   // Common Sense Correspondent
const RCR = { cols: ['#3ABFBF', '#3ABFBF'], hat: 'cap', hatCol: '#f2b52a', belt: false };               // Reality Check Reporter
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
function studioBG(ctx, cam, t) {
  applyCam(ctx, cam, .6);
  // wall: half painted, half bare studs (the studio is still unfinished)
  const g = ctx.createLinearGradient(0, -200, 0, 1200); g.addColorStop(0, '#f3e6cf'); g.addColorStop(1, '#e6d2b2');
  ctx.fillStyle = g; ctx.fillRect(-400, -400, 1880, 1700);
  ctx.fillStyle = '#d9c7a6'; ctx.fillRect(700, -400, 780, 1700);
  for (let x = 720; x < 1480; x += 120) { ctx.fillStyle = '#f0a7b5'; ctx.fillRect(x + 22, -400, 98, 1700); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let y = -380; y < 1300; y += 46) ctx.fillRect(x + 26, y, 90, 14); rrect(ctx, x, -400, 24, 1700, 0); fillStroke(ctx, '#c89b62', 4); }
  line(ctx, 700, -400, 700, 1300, 8, '#b69a72');
  // hand-made show sign, painter's tape corners
  ctx.save(); ctx.translate(330, 470); ctx.rotate(-.035);
  rrect(ctx, -230, -70, 460, 140, 14); fillStroke(ctx, '#1B3A5C', 7);
  text(ctx, 'COMMON SENSE', 0, -8, 58, '#fff', INK, 0); text(ctx, 'ON AIR-ISH', 0, 44, 28, '#3ABFBF', INK, 0);
  for (const [tx, ty, r] of [[-225, -66, -.6], [225, -66, .6]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(r); ctx.fillStyle = 'rgba(70,170,220,.85)'; ctx.fillRect(-34, -12, 68, 24); ctx.restore(); }
  ctx.restore();
  // floor
  applyCam(ctx, cam, .85);
  ctx.fillStyle = '#b98252'; ctx.fillRect(-400, 1180, 1880, 1100);
  for (let i = -8; i < 16; i++) line(ctx, 540 + i * 140, 1180, 540 + i * 330, 2300, 3, 'rgba(90,50,20,.35)');
  line(ctx, -400, 1180, 1480, 1180, 6, '#8a5a34');
}
function desk(ctx, cam, y = 1090) {
  applyCam(ctx, cam, 1);
  rrect(ctx, 90, y, 900, 46, 10); fillStroke(ctx, '#a0693c', 6);
  rrect(ctx, 120, y + 40, 840, 300, 6); fillStroke(ctx, '#7a4a28', 6);
  ctx.save(); rrect(ctx, 120, y + 40, 840, 300, 6); ctx.clip(); ctx.fillStyle = 'rgba(40,10,0,.18)'; ctx.fillRect(700, y, 300, 400); ctx.restore();
  // podcast mic
  line(ctx, 540, y, 540, y - 110, 9, '#3b3b46'); rrect(ctx, 516, y - 190, 48, 90, 22); fillStroke(ctx, '#55565f', 5);
  for (let i = 0; i < 4; i++) line(ctx, 522, y - 170 + i * 18, 558, y - 170 + i * 18, 3, '#2b2b33');
  ellipse(ctx, 540, y + 4, 60, 12); fillStroke(ctx, '#3b3b46', 4);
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
