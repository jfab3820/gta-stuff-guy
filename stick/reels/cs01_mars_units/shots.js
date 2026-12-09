// A Cause for Common Sense: the Mars orbiter lost to pounds vs metric (1999).
// Times come from the Kokoro voice through LINES/WORDS (see kit.js at()).

const ENGINEER = { cols: ['#8a8f99', '#8a8f99'], hat: 'none', belt: false };
const ENGINEER2 = { cols: ['#c46a3a', '#c46a3a'], hat: 'hardhat', hatCol: '#f2b52a', belt: false };
const NAV = { cols: ['#f2b52a', '#f2b52a'], hat: 'none', headset: true, belt: false };
const NAV2 = { cols: ['#7a4bc4', '#7a4bc4'], hat: 'none', headset: true, belt: false };

function paperPx(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -60, -78, 120, 156, 8); fillStroke(ctx, '#fffdf6', 6);
  for (let i = 0; i < 5; i++) line(ctx, -38, -46 + i * 24, 38, -46 + i * 24, 5, '#9aa3ad');
  ctx.restore();
}
function stampMark(ctx, str, x, y, size, col, t, t0, rot = -.14) {
  const k = clamp((t - t0) / .14); if (k <= 0) return;
  const sc = lerp(2.2, 1, easeOut(k));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = k;
  ctx.font = `700 ${size}px Poppins`; const w = ctx.measureText(str).width + size * .7, h = size * 1.35;
  rrect(ctx, -w / 2, -h / 2, w, h, 12); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill(); ctx.lineWidth = size * .1; ctx.strokeStyle = col; ctx.stroke();
  text(ctx, str, 0, 2, size, col, col, 0);
  ctx.restore();
}
function officeBG(ctx, cam, wall = '#dfe7ee', floor = '#a9b4c0') {
  applyCam(ctx, cam, .6);
  ctx.fillStyle = wall; ctx.fillRect(-400, -400, 1880, 1600);
  for (let x = -400; x < 1480; x += 160) line(ctx, x, -400, x, 1200, 3, 'rgba(0,0,0,.05)');
  applyCam(ctx, cam, .85);
  ctx.fillStyle = floor; ctx.fillRect(-400, 1180, 1880, 1100); line(ctx, -400, 1180, 1480, 1180, 6, 'rgba(0,0,0,.25)');
}
function consoleDesk(ctx, x0, x1, y, col = '#55606e') {
  rrect(ctx, x0, y, x1 - x0, 40, 8); fillStroke(ctx, col, 6);
  rrect(ctx, x0 + 20, y + 36, x1 - x0 - 40, 400, 6); fillStroke(ctx, '#3b434e', 6);
  for (let x = x0 + 60; x < x1 - 40; x += 70) { circle(ctx, x, y + 90, 10); ctx.fillStyle = ['#3fa35b', '#f2b52a', '#e0392f'][Math.round(x) % 3]; ctx.fill(); }
}
function numbersScreen(unit, t, col = '#7CFC9A') {
  return (ctx, x, y, w, h) => {
    const vals = ['12.6', '8.1', '15.3', '9.7', '11.2', '6.4', '13.9'];
    for (let i = 0; i < 6; i++) {
      const v = vals[(i + Math.floor(t * 3)) % vals.length];
      text(ctx, `${v} ${unit}`, x - w / 2 + 34, y - h / 2 + 42 + i * 44, 34, col, INK, 0, 'Poppins', 700, 'left');
    }
  };
}

seq([
  // 0 hook: the studio, $125 million
  { line: 0, draw(ctx, lt, t) {
    const hh = handheld(t, 3), cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1 + lt * .02 };
    studioBG(ctx, cam, t);
    applyCam(ctx, cam, 1);
    const tPrice = at(0, '$125'), shock = t > tPrice + .1;
    orbiter(ctx, 720, 330 + Math.sin(t * 2) * 10, .5 * popK(t, .25), Math.sin(t) * .05);
    drawStick(ctx, C(CSC, { x: 300, y: 1240, s: 560, bob: Math.sin(t * 2.4) * .004,
      arms: { L: [.5, -.9], R: [2.35 + Math.sin(t * 3) * .05, .1] },
      face: { look: [.4, -.5], mouth: talk(t, 0), blink: blinkAt(t), browUp: shock ? .6 : 0 } }));
    const spit = clamp((t - tPrice - .15) / .8);
    drawStick(ctx, C(RCR, { x: 770, y: 1240, s: 560, flip: -1, bob: shock ? 0 : Math.sin(t * 2.2 + 1) * .004,
      arms: { L: { ik: [-.05, shock ? -.66 : -.55], bend: -1 }, R: [.35, -.2] }, prop: inHand('L', mug),
      face: { eyes: shock ? 'wide' : 'normal', look: shock ? [0, 0] : [.7, 0], mouth: shock ? 'o' : 'smile', blink: shock ? 0 : blinkAt(t, 2.7, 1), browUp: shock ? 1 : 0 } }));
    if (spit > 0 && spit < 1) for (let i = 0; i < 3; i++) puff(ctx, 690 - spit * (160 + i * 60), 780 - i * 30 + spit * 40, 26 + i * 6, t, '#8a5a34', 3 + i, 1 - spit);
    desk(ctx, cam);
    popText(ctx, '$125 MILLION', 540, 560, 88, t, tPrice, { bg: '#f2b52a', fill: INK, rot: -.04 });
  } },
  // 1 the builder's software: pounds
  { line: 1, draw(ctx, lt, t) {
    const hh = handheld(t, 2), cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.02 + lt * .02 };
    officeBG(ctx, cam);
    applyCam(ctx, cam, 1);
    popText(ctx, 'TEAM 1: THE BUILDER', 540, 320, 60, t, LINES[1].s, { bg: '#ffffff', fill: INK });
    const tSent = at(1, 'sent'), tLb = at(1, 'pounds');
    rrect(ctx, 100, 980, 620, 40, 8); fillStroke(ctx, '#a0693c', 6); rrect(ctx, 130, 1016, 560, 400, 6); fillStroke(ctx, '#7a4a28', 6);
    line(ctx, 400, 980, 400, 930, 14, '#2b2b33');
    monitor(ctx, 400, 760, 480, 300, numbersScreen('lbf·s', t));
    drawStick(ctx, C(ENGINEER, { x: 820, y: 1240, s: 540, flip: -1,
      arms: { L: [1.35 + Math.sin(t * 14) * .05, -.5], R: [.3, -.1] },
      face: { look: [.6, .2], mouth: 'smile', blink: blinkAt(t, 2.9) } }));
    const fly = clamp((t - tSent) / 1.1);
    if (fly > 0 && fly < 1) paperPx(ctx, lerp(560, 1180, easeIn(fly)), lerp(820, 560, fly) - Math.sin(fly * Math.PI) * 120, .9, fly * 5);
    stampMark(ctx, 'POUNDS', 400, 760, 86, '#d8312b', t, tLb);
  } },
  // 2 the navigation team: metric
  { line: 2, draw(ctx, lt, t) {
    const hh = handheld(t, 2), cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1.02 + lt * .02 };
    officeBG(ctx, cam, '#22324a', '#3b434e');
    applyCam(ctx, cam, .7);
    monitor(ctx, 540, 560, 720, 250, (c, x, y, w, h) => {
      c.save(); c.setLineDash([14, 12]); c.beginPath(); c.ellipse(x, y + 20, 260, 80, 0, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#7CFC9A'; c.stroke(); c.restore();
      circle(c, x, y + 20, 34); c.fillStyle = '#e0703b'; c.fill();
      const a = t * 1.3; circle(c, x + Math.cos(a) * 260, y + 20 + Math.sin(a) * 80, 10); c.fillStyle = '#fff'; c.fill();
    });
    applyCam(ctx, cam, 1);
    popText(ctx, 'TEAM 2: NAVIGATION', 540, 320, 60, t, LINES[2].s, { bg: '#ffffff', fill: INK });
    const tRead = at(2, 'read'), tM = at(2, 'metric');
    const caught = t > tRead;
    const fly = clamp((t - (tRead - .7)) / .7);
    if (!caught && fly > 0) paperPx(ctx, lerp(-120, 600, easeOut(fly)), lerp(560, 860, fly), .9, (1 - fly) * 4);
    drawStick(ctx, C(NAV, { x: 560, y: 1250, s: 560,
      arms: caught ? { L: { ik: [-.13, -.6], bend: -1 }, R: { ik: [.13, -.6], bend: 1 } } : { L: [.3, -.1], R: [.9, -.6] },
      face: { look: caught ? [0, .7] : [-.7, -.2], mouth: t > tM ? 'smile' : 'flat', blink: blinkAt(t, 3.3), browUp: t > tM ? .5 : 0 } }));
    if (caught) paperPx(ctx, 560, 900, 1.15, -.04);
    consoleDesk(ctx, 80, 1000, 1100);
    stampMark(ctx, 'METRIC', 540, 760, 86, '#2e9a50', t, tM, .1);
  } },
  // 3 every push looked 4.5x smaller
  { line: 3, draw(ctx, lt, t) {
    const cam = { x: 540, y: 960, z: 1 + lt * .02 };
    spaceBG(ctx, cam, t);
    applyCam(ctx, cam, 1);
    const ox = 400, oy = 640;
    const fire = (t * 2.2) % 1;
    if (fire < .4) puff(ctx, ox - 68 - fire * 160, oy + 30 + fire * 60, 26 + fire * 40, t, '#ffd27a', 5, 1 - fire / .4);
    orbiter(ctx, ox, oy + Math.sin(t * 1.5) * 8, .85, -.08);
    const tPush = at(3, 'push'), tLook = at(3, 'looked'), tFour = at(3, 'four');
    const real = 760 * easeOut(clamp((t - tPush) / .5)), saw = 171 * easeOut(clamp((t - tLook) / .5));
    ctx.save(); ctx.globalAlpha = clamp((t - tPush) / .2); text(ctx, 'REAL PUSH', 110, 960, 44, '#fff', INK, 9, 'Poppins', 700, 'left'); ctx.restore();
    arrow(ctx, 110, 1030, 110 + real, 1030, 46, '#f08a2b');
    ctx.save(); ctx.globalAlpha = clamp((t - tLook) / .2); text(ctx, 'WHAT THE MATH SAW', 110, 1120, 44, '#fff', INK, 9, 'Poppins', 700, 'left'); ctx.restore();
    arrow(ctx, 110, 1190, 110 + saw, 1190, 46, '#9aa3ad');
    popText(ctx, '4.45× SMALLER', 540, 320, 80, t, tFour, { bg: '#f2b52a', fill: INK, rot: .03 });
  } },
  // 4 nine months later, too low
  { line: 4, draw(ctx, lt, t) {
    const cam = { x: 540, y: 960 - lt * 12, z: 1 + lt * .015 };
    spaceBG(ctx, cam, t);
    applyCam(ctx, cam, 1);
    const cx = 540, cy = 1800, r = 720, rPlan = r + 300, rReal = r + 80;
    const tMars = at(4, 'reached'), tLow = at(4, 'low');
    const rise = easeOut(clamp((t - LINES[4].s) / 1.2));
    ctx.save(); ctx.translate(0, (1 - rise) * 600);
    mars(ctx, cx, cy, r, .55);
    ctx.save(); ctx.setLineDash([22, 18]); ctx.beginPath(); ctx.arc(cx, cy, rPlan, Math.PI * 1.08, Math.PI * 1.92); ctx.lineWidth = 9; ctx.strokeStyle = '#7CFC9A'; ctx.stroke(); ctx.restore();
    text(ctx, 'THE PLAN', 820, 760, 46, '#7CFC9A', INK, 9);
    const prog = clamp((t - tMars + .6) / (tLow - tMars + 1.2));
    const a0 = Math.PI * 1.12, a = lerp(a0, Math.PI * 1.86, prog);
    ctx.beginPath(); ctx.arc(cx, cy, rReal, a0, a); ctx.lineWidth = 9; ctx.strokeStyle = '#ff5a4a'; ctx.stroke();
    if (prog > 0) orbiter(ctx, cx + Math.cos(a) * rReal, cy + Math.sin(a) * rReal, .3, a + Math.PI / 2 + Math.PI, clamp((prog - .3) * 2));
    ctx.restore();
    popText(ctx, '9 MONTHS LATER', 540, 320, 72, t, at(4, 'nine'), { bg: '#ffffff', fill: INK });
    popText(ctx, 'WAY TOO LOW', 540, 520, 76, t, tLow - .1, { bg: '#ff5a4a', fill: '#fff', rot: -.05 });
  } },
  // 5 September 1999: signal lost
  { line: 5, draw(ctx, lt, t) {
    const tSig = at(5, 'signal'), gone = t > tSig;
    const sh = gone ? [0, 0] : shake(t, 6 + lt * 4, 3);
    const cam = { x: 540 + sh[0], y: 960 + sh[1], z: 1.05 };
    applyCam(ctx, cam, .3);
    const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#1a1440'); g.addColorStop(1, gone ? '#3a1a2a' : '#c0502a'); ctx.fillStyle = g; ctx.fillRect(-500, -500, 2080, 2920);
    applyCam(ctx, cam, 1);
    if (!gone) {
      for (let i = 0; i < 14; i++) { const R = rng(i + 3), y = 300 + R() * 1000, x = 1300 - ((t * 1400 + R() * 2000) % 1800); line(ctx, x, y, x + 200 + R() * 200, y, 6, 'rgba(255,190,120,.6)'); }
      orbiter(ctx, 420, 720, .95, -.25, clamp(.4 + lt * .25));
      const bars = Math.max(0, 4 - Math.floor((t - at(5, 'September')) / ((tSig - at(5, 'September')) / 4)));
      for (let i = 0; i < 4; i++) { rrect(ctx, 820 + i * 36, 620 - i * 30, 26, 40 + i * 30, 5); fillStroke(ctx, i < bars ? '#7CFC9A' : 'rgba(255,255,255,.2)', 4); }
    } else {
      const k = clamp((t - tSig) / .5);
      if (k < 1) { ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff'; ctx.fillRect(-200, -200, 1480, 2320); ctx.restore(); }
      puff(ctx, 420, 720, 140 + k * 80, t, '#e9dfc9', 7, 1 - k * .8);
      // one bolt drifts away, slowly
      const d = t - tSig; ctx.save(); ctx.translate(560 + d * 90, 700 - d * 40); ctx.rotate(d * 2); rrect(ctx, -18, -8, 36, 16, 4); fillStroke(ctx, '#9aa3ad', 4); ctx.restore();
      popText(ctx, 'SIGNAL LOST', 540, 980, 92, t, tSig + .15, { bg: '#e0392f', fill: '#fff', rot: -.03 });
    }
    popText(ctx, 'SEPT 23, 1999', 540, 320, 70, t, at(5, 'September'), { bg: '#ffffff', fill: INK });
  } },
  // 6 two smart teams, nobody asked
  { line: 6, draw(ctx, lt, t) {
    const cam = { x: 540, y: 960, z: 1 };
    applyCam(ctx, cam, 1);
    ctx.fillStyle = '#dfe7ee'; ctx.fillRect(-200, -200, 740, 2320); ctx.fillStyle = '#22324a'; ctx.fillRect(540, -200, 740, 2320);
    ctx.fillStyle = '#a9b4c0'; ctx.fillRect(-200, 1180, 740, 900); ctx.fillStyle = '#3b434e'; ctx.fillRect(540, 1180, 740, 900);
    line(ctx, 540, -200, 540, 2200, 10);
    const tNo = at(6, 'nobody'), smug = t < tNo + .2;
    const face = (look) => ({ eyes: smug ? 'smug' : 'wide', look, mouth: smug ? 'smirk' : 'o', blink: 0 });
    const team = [[ENGINEER, 170, 1], [ENGINEER2, 380, 1], [NAV, 700, -1], [NAV2, 910, -1]];
    team.forEach(([who, x, side], i) => drawStick(ctx, C(who, { x, y: 1200, s: 380, bob: Math.sin(t * 3 + i) * .006,
      arms: { L: [.3, -.1], R: smug ? [.7, 2.2] : [.3, -.2] }, prop: smug ? inHand('R', thumb) : null, face: face([side * .3, 0]) })));
    popText(ctx, 'POUNDS', 270, 330, 66, t, LINES[6].s, { bg: '#ffffff', fill: '#d8312b' });
    popText(ctx, 'METRIC', 810, 330, 66, t, LINES[6].s + .15, { bg: '#ffffff', fill: '#2e9a50' });
    popText(ctx, 'LOOKS GOOD', 270, 470, 44, t, at(6, 'smart'), { fill: '#fff' });
    popText(ctx, 'LOOKS GOOD', 810, 470, 44, t, at(6, 'smart') + .1, { fill: '#fff' });
    popText(ctx, '?', 540, 640, 300, t, tNo, { fill: '#f2b52a', rot: Math.sin(t * 4) * .06 });
  } },
  // 7 the dumb question
  { line: 7, draw(ctx, lt, t) {
    const hh = handheld(t, 2), cam = { x: 600 + hh[0], y: 990 + hh[1], z: 1.12 + lt * .03 };
    studioBG(ctx, cam, t);
    applyCam(ctx, cam, 1);
    const up = easeOut(clamp(lt / .3));
    drawStick(ctx, C(CSC, { x: 250, y: 1240, s: 560, face: { look: [.8, -.2], eyes: lt > .9 ? 'happy' : 'wide', mouth: lt > .9 ? 'smile' : 'o' } }));
    drawStick(ctx, C(RCR, { x: 760, y: 1240, s: 560, flip: -1, arms: { L: [.35, -.2], R: [lerp(.3, 2.2, up), lerp(-.1, .4, up)] },
      face: { look: [-.3, -.4], mouth: talk(t, 7, 'o', 'smile'), browUp: .8 } }));
    desk(ctx, cam);
    bubble(ctx, 560, 470, 640, 150, 700, 640, 'WHICH UNITS?', 70, popK(t, LINES[7].s));
  } },
  // 8 the lesson goes on the list
  { line: 8, draw(ctx, lt, t) {
    const hh = handheld(t, 2), cam = { x: 540 + hh[0], y: 960 + hh[1], z: 1 + lt * .015 };
    studioBG(ctx, cam, t);
    applyCam(ctx, cam, 1);
    const tAsk = at(8, 'ask'), tFirst = at(8, 'first');
    drawStick(ctx, C(CSC, { x: 300, y: 1240, s: 560, arms: { L: [.5, -.9], R: [.7, 2.2] }, prop: inHand('R', thumb),
      face: { eyes: 'happy', mouth: talk(t, 8, 'grin', 'smile') } }));
    drawStick(ctx, C(RCR, { x: 770, y: 1240, s: 560, flip: -1, arms: { L: { ik: [-.08, -.5], bend: -1 }, R: [.5, -.9] }, prop: inHand('L', (c, p) => clipboard(c, p)),
      face: { look: [.5, .6], mouth: 'smile', blink: blinkAt(t, 2.6) } }));
    desk(ctx, cam);
    // the to-do card
    const k = popK(t, tAsk - .2);
    if (k > 0) {
      ctx.save(); ctx.translate(540, 520); ctx.rotate(-.02); ctx.scale(k, k);
      rrect(ctx, -400, -150, 800, 300, 22); fillStroke(ctx, '#fffdf6', 8);
      for (let i = 0; i < 3; i++) line(ctx, -370, -40 + i * 70, 370, -40 + i * 70, 3, '#c9d6e3');
      text(ctx, 'TO-DO', -360, -95, 50, '#1B3A5C', INK, 0, 'Poppins', 700, 'left');
      rrect(ctx, -360, -10, 56, 56, 10); fillStroke(ctx, '#fff', 6);
      text(ctx, 'ASK THE DUMB QUESTION', -280, 20, 46, INK, INK, 0, 'Poppins', 700, 'left');
      const c = clamp((t - tFirst) / .35);
      if (c > 0) { ctx.beginPath(); ctx.moveTo(-352, 18); const p1 = [-334, 40], p2 = [-290, -30]; if (c < .4) ctx.lineTo(lerp(-352, p1[0], c / .4), lerp(18, p1[1], c / .4)); else { ctx.lineTo(...p1); ctx.lineTo(lerp(p1[0], p2[0], (c - .4) / .6), lerp(p1[1], p2[1], (c - .4) / .6)); } ctx.lineWidth = 14; ctx.strokeStyle = '#2e9a50'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
      ctx.restore();
    }
  } },
]);

// sound
sfx('pop', at(0, '$125'));
sfx('scribble', at(1, 'sent'), .8); sfx('stamp', at(1, 'pounds'));
sfx('whoosh', at(2, 'read') - .6, .5); sfx('stamp', at(2, 'metric'));
sfx('pop', at(3, 'push'), .7); sfx('pop_low', at(3, 'looked'), .7); sfx('pop', at(3, 'four'));
sfx('pop', at(4, 'nine'), .7); sfx('riser', at(4, 'reached') - .4, .6); sfx('pop_low', at(4, 'low'));
for (let i = 0; i < 4; i++) sfx('tick', at(5, 'September') + i * (at(5, 'signal') - at(5, 'September')) / 4, .6);
sfx('static', at(5, 'signal'), .9); sfx('wahwah', at(5, 'quiet') + .1, .8);
sfx('boing', at(6, 'nobody'), .8);
sfx('pop', LINES[7].s, .8);
sfx('pop', at(8, 'ask') - .2, .6); sfx('ding', at(8, 'first') + .1, .8);
music('playful', 0, LINES[4].s - .1, { prog: 'minor', glock: false });
music('tense', LINES[4].s - .1, LINES[6].s - .2, { g: .9 });
music('playful', LINES[6].s - .2, VO_END + .2, { prog: 'major' });
music('button', VO_END + .25, VO_END + 1);
