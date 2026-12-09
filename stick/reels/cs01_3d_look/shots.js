// A Cause for Common Sense, 3D look test: the first four lines of cs01 (Mars orbiter, pounds vs metric).
// 3D scenes come from web/k3d.js (three.js); captions, pop text, sfx and music from kit.js and main.js.
window.CAPTION_WEIGHT = 900;
const T3 = THREE;

// ---------- 3D helpers for this reel ----------
const blink3 = (t, every, off) => { const p = ((t + off) % every) / .16; return p < 1 ? Math.sin(p * Math.PI) : 0; };
const REST = { raise: .15, fwd: 1.15, bend: .55 };
// talking pose driven by the voice level; o overrides
function hostPose(who, t, o = {}) {
  const a = amp(who, t), sd = who === 'CS' ? 0 : 1.7;
  return Object.assign({
    t, open: clamp(a * 1.3), blink: blink3(t, who === 'CS' ? 3.3 : 2.8, sd),
    nod: Math.sin(t * 2.1 + sd) * .03 + a * .07 * Math.sin(t * 8.5), yaw: Math.sin(t * .8 + sd) * .06, roll: Math.sin(t * 1.3 + sd) * .035,
    smile: .55, brows: [a * .35, a * .35], gaze: [0, 0], arms: [REST, REST],
  }, o);
}
// a hand that gestures with the voice
const talkArm = (who, t, side = 1, k = 1) => { const a = amp(who, t) * k; return { raise: .3 + a * .25, fwd: 1.05 + a * .35 + Math.sin(t * 4 + side) * .05, bend: 1.2 + a * .5, wristZ: -side * .3 }; };
const mixPose = (A, B, k) => { const o = {}; for (const key of Object.keys(A)) o[key] = lerp(A[key], B[key] == null ? A[key] : B[key], k); return o; };

// big punchy pop text (Poppins 900, heavy outline, soft drop shadow)
function pop9(ctx, str, x, y, size, t, t0, o = {}) {
  const k = popK(t, t0, o.d || .28); if (k <= 0) return;
  const out = o.until != null ? 1 - inK(t, o.until, .15) : 1; if (out <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(k * out, k * out);
  ctx.font = `900 ${size}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (o.bg) { const w = ctx.measureText(str).width + size * .8, h = size * 1.35; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; rrect(ctx, -w / 2, -h / 2, w, h, h * .3); ctx.fillStyle = o.bg; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = size * .08; ctx.strokeStyle = '#111'; ctx.stroke(); }
  else { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8; ctx.lineWidth = size * .2; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round'; ctx.strokeText(str, 0, 0); ctx.shadowColor = 'transparent'; }
  ctx.fillStyle = o.fill || '#fff'; ctx.fillText(str, 0, 2);
  ctx.restore();
}

// ---------- props (built once, on first use) ----------
let PROPS = null;
function props() {
  if (PROPS) return PROPS;
  const S = K3.studio(), P = {};
  // gym weight plate marked LB
  const kb = P.kb = K3.G(S.fg);
  const face = K3.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#1d2026'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3b3f48'; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 226, 0, TAU); g.stroke(); g.fillStyle = '#e0392f'; g.beginPath(); g.arc(256, 256, 150, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 170px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(256, 256); g.rotate(-Math.PI / 2); g.fillText('LB', 0, 12); });
  const iron = K3.std('#24272d', { roughness: .45, metalness: .5 }), faceM = new T3.MeshStandardMaterial({ map: face, roughness: .45, metalness: .3 });
  const plate = new T3.Mesh(new T3.CylinderGeometry(.24, .24, .06, 56), [iron, faceM, faceM]); plate.rotation.x = Math.PI / 2; plate.castShadow = true; kb.add(plate);
  kb.visible = false;
  // yellow metric ruler
  const ru = P.ruler = K3.G(S.fg);
  const tick = K3.canvasTex(64, 1024, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; for (let i = 0; i < 100; i++) { const y = i * h / 100; g.fillRect(0, y, i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 16, 3); } });
  K3.M(K3.rbox(.08, 1.0, .025, .008), new T3.MeshStandardMaterial({ map: tick, roughness: .5 }), 0, .45, 0, ru);
  ru.visible = false;
  return PROPS = P;
}
const _v = new T3.Vector3();
function handPos(host, i) { host.root.updateMatrixWorld(true); return host.arms[i].wr.getWorldPosition(_v).clone(); }

// ---------- cameras ----------
const camS = K3.camera(40), camT = K3.camera(26);
function space(t, o) {
  const S = K3.space();
  S.path.visible = false; S.marsMesh.rotation.set(...(o.marsRot || [1.35, 0, .25]));
  S.craft.rotation.set(0, o.yaw == null ? -.6 : o.yaw, 0); S.craft.position.set(...(o.at || [0, 0, 0]));
  S.mars.position.set(...(o.mars || [0, -52, -22]));
  S.update({ t, heat: o.heat, breakAt: o.breakAt, flow: o.flow || [-1, .45, -.2] });
  camS.fov = o.fov || 40; camS.updateProjectionMatrix();
  K3.aim(camS, o.pos, o.tgt, t, o.hand || 0, o.roll || 0);
  if (o.shake) { const [a, b] = shake(t, o.shake, 3, 9); camS.position.x += a; camS.position.y += b; camS.updateMatrixWorld(); }
  if (o.pre) o.pre(S);
  S.render(camS);
}
function studio(t, cam, blur, poseFn) {
  const S = K3.studio(); props();
  poseFn(S);
  S.props.mars.rotation.y = t * .35;
  K3.renderLayers(S.bg, S.fg, cam, blur);
}

// ---------- shots ----------
const tLost = at(0, 'lost'), tBreak = tLost + .1;
seq([
  { line: 0, tr: 'cut', draw(ctx, tl, t) {
    space(t, { heat: lerp(.55, .85, inK(tl, 0, 1.6)), pos: [lerp(4.6, 3.6, ease(clamp(tl / 1.8))), lerp(2.9, 2.3, ease(clamp(tl / 1.8))), lerp(10.5, 8.4, ease(clamp(tl / 1.8)))], tgt: [-1, -.8, 0], roll: -.3, shake: .02 });
    K3.draw(ctx);
    pop9(ctx, '1999', 540, 360, 150, t, at(0, '1999') + .05, { fill: '#ffe14d' });
  } },
  { line: 0, word: 'NASA', tr: 'cut', draw(ctx, tl, t) {
    const hit = clamp(1 - (t - tBreak) / .5);
    space(t, { heat: 1, breakAt: tBreak, pos: [lerp(2.4, 2.0, tl), 1.2, lerp(4.8, 4.3, tl)], tgt: [-.4, -.1, 0], roll: -.22, shake: .03 + (t > tBreak ? hit * .12 : 0) });
    K3.draw(ctx);
    if (t > tBreak) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,190,120,${hit * .55})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  } },
  { line: 0, word: '$125', tr: 'whip', draw(ctx, tl, t) {
    const d = tl * 1.4;
    space(t, { heat: 1, breakAt: tBreak, at: [d * .8, -d * .45, 0], fov: 38, pos: [lerp(9, 11, tl / 3), lerp(5, 5.6, tl / 3), lerp(22, 25, tl / 3)], tgt: [-1.5 + d * .5, -2.2 - d * .25, -4], roll: -.18, shake: .01 });
    K3.draw(ctx);
    pop9(ctx, '$125 MILLION', 540, 330, 118, t, at(0, '$125') + .08, { fill: '#ffe14d' });
    pop9(ctx, 'GONE', 540, 480, 96, t, at(0, 'spacecraft') + .2, { bg: '#e0392f', rot: -.06 });
  } },
  { line: 1, draw(ctx, tl, t) {
    const z = lerp(4.5, 4.0, ease(clamp(tl / 1.2))) - .55 * easeOut(clamp((t - at(1, 'couch')) / .18));
    K3.aim(camT, [.3, 1.86, z], [.62, 1.76, 0], t, 2);
    studio(t, camT, 1.9, S => {
      const sh = inK(t, at(1, 'Did'), .25);
      S.hosts.RC.pose(hostPose('RC', t, { brows: [.65, .1], browAng: -.2, smile: .3, yaw: -.08, roll: .06 + sh * .04, gaze: [-.1, .05],
        arms: [mixPose(REST, { raise: .55, fwd: 1.0, bend: 1.55, wristZ: .9 }, sh), mixPose(REST, { raise: .55, fwd: 1.0, bend: 1.55, wristZ: -.9 }, sh)] }));
      S.hosts.CS.pose(hostPose('CS', t, { open: 0 }));
    });
    K3.draw(ctx);
  } },
  { line: 2, draw(ctx, tl, t) {
    const cz = -tl * .5;
    space(t, { heat: 0, yaw: 2.05, at: [0, 0, cz], mars: [25, 22, -160], marsRot: [.35, 0, .2], fov: 50, pos: [.9, .7, 8.2 + cz * .6], tgt: [.6, 9.2, -160], pre: S => S.course([0, 0, cz], [13, 12, -128], clamp(tl / 1.1), t, camS) });
    K3.draw(ctx);
    pop9(ctx, 'NEXT STOP: MARS', 540, 250, 92, t, SHOTS[4].start + .15, { fill: '#ffffff', bg: '#1B3A5C' });
  } },
  { line: 2, word: 'One', tr: 'cut', draw(ctx, tl, t) {
    const tP = at(2, 'pounds'), lift = inK(t, at(2, 'team'), .5), slam = clamp((t - tP + .08) / .1);
    const sh = t > tP ? Math.exp(-(t - tP) * 7) * .06 : 0, [jx, jy] = shake(t, sh, 6, 3);
    K3.aim(camT, [-.2 + jx, 1.8 + jy, lerp(4.9, 4.5, ease(clamp(tl / 2.5)))], [-.55, 1.62, 0], t, 2);
    studio(t, camT, 1.8, S => {
      const up = { raise: .3, fwd: 1.45, bend: 1.05, wristZ: -.2 }, down = { raise: .25, fwd: 1.25, bend: .55, wristZ: -.1 };
      const arm1 = slam > 0 ? mixPose(up, down, easeIn(slam)) : mixPose(REST, up, lift);
      S.hosts.CS.pose(hostPose('CS', t, { brows: [.4 + slam * .3, .4 + slam * .3], smile: .8, yaw: .12, gaze: [.15, .05], arms: [talkArm('CS', t, -1, .8), arm1] }));
      S.hosts.RC.pose(hostPose('RC', t, { open: 0, gaze: [-.6, 0], yaw: -.25 }));
      const P = props(), h = handPos(S.hosts.CS, 1);
      P.kb.visible = true;
      if (slam < 1) { P.kb.position.set(h.x, h.y - .2 + slam * .12, h.z + .04 + slam * .1); P.kb.rotation.set(lerp(-.1, -1.3, easeIn(slam)), .3, 0); }
      else { const b = t - tP - .02, hop = Math.max(0, Math.sin(b * 18)) * Math.exp(-b * 6); P.kb.position.set(-.38, 1.03 + hop * .06, .42); P.kb.rotation.set(-Math.PI / 2 + hop * .25, .3, 0); }
      const bump = t > tP + .02 ? Math.exp(-(t - tP) * 9) * Math.abs(Math.sin((t - tP) * 30)) * .05 : 0;
      S.props.mugCS.position.y = 1.0 + bump; S.props.mars.parent.position.y = 1.0 + bump * .6;
    });
    K3.draw(ctx);
    pop9(ctx, 'POUNDS', 540, 330, 140, t, tP + .02, { fill: '#ffffff', bg: '#e0392f', rot: -.05 });
  } },
  { line: 3, draw(ctx, tl, t) {
    const tM = at(3, 'metric'), up = inK(t, at(3, 'read') - .2, .4);
    K3.aim(camT, [0, 1.75, lerp(7.8, 7.0, ease(clamp(tl / 2.6)))], [0, 1.55, 0], t, 2.5);
    studio(t, camT, 1.4, S => {
      S.hosts.CS.pose(hostPose('CS', t, { yaw: .3, gaze: [.5, 0], arms: [REST, talkArm('CS', t, 1)] }));
      S.hosts.RC.pose(hostPose('RC', t, { open: 0, smile: .7, brows: [.3 + up * .3, .3], yaw: -.15, gaze: [-.2, .05], arms: [mixPose(REST, { raise: .2, fwd: 1.35, bend: 1.25, wristZ: .2 }, up), REST] }));
      const P = props(); P.kb.visible = true; P.kb.position.set(-.38, 1.03, .42); P.kb.rotation.set(-Math.PI / 2, .3, 0);
      S.props.mugCS.position.y = 1.0; S.props.mars.parent.position.y = 1.0;
      const h = handPos(S.hosts.RC, 0); P.ruler.visible = up > 0; P.ruler.position.set(h.x, h.y - .06, h.z + .05); P.ruler.rotation.set(0, 0, .12 - up * .1); P.ruler.scale.setScalar(Math.max(.01, up));
    });
    K3.draw(ctx);
    pop9(ctx, 'POUNDS', 300, 420, 82, t, LINES[3].s + .05, { fill: '#ffffff', bg: '#e0392f', rot: -.05 });
    pop9(ctx, 'METRIC', 790, 420, 82, t, tM, { fill: '#1B3A5C', bg: '#3ABFBF', rot: .05 });
    pop9(ctx, '≠', 545, 415, 120, t, tM + .25, { fill: '#ffe14d' });
  } },
]);

// ---------- sound ----------
sfx('riser', 0, .45); sfx('static', .05, .35);
sfx('pop', at(0, '1999'), .6);
sfx('thud', tBreak, 1); sfx('static', tBreak, .8); sfx('whoosh', tBreak + .05, .6);
sfx('stamp', at(0, '$125') + .08, .9); sfx('pop_low', at(0, 'spacecraft') + .2, .8);
sfx('pop_low', at(1, 'Did'), .5); sfx('boing', at(1, 'couch') + .05, .5);
sfx('sparkle', SHOTS[4].start + .15, .5);
sfx('whoosh', at(2, 'team') - .1, .4); sfx('thud', at(2, 'pounds'), 1.1); sfx('stamp', at(2, 'pounds') + .02, .6);
sfx('pop', LINES[3].s + .05, .6); sfx('pop', at(3, 'metric'), .8); sfx('ding', at(3, 'metric') + .25, .6);
music('tense', 0, SHOTS[3].start, { g: .9 });
music('playful', SHOTS[3].start, VO_END + .2, { prog: 'major' });
music('button', VO_END + .25, VO_END + 1);
