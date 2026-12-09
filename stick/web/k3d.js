// ---------- 3D layer (three.js r170, MIT) for A Cause for Common Sense ----------
// A 3D shot renders into an offscreen WebGL canvas and is drawn onto the 2D frame with K3.draw(ctx),
// so captions, pop text, sfx and music cues from kit.js keep working. Everything is built lazily,
// so 2D-only reels never create a WebGL context. Software WebGL (SwiftShader) in the cloud container.
// Look: vinyl-toy hosts, soft key light, strong rim lights, background set rendered at 1/4 size and
// blurred (a cheap depth of field), so the hosts pop off the set.
const K3 = (() => {
  const T = window.THREE;
  const K = {};
  let R = null, ENV = null;
  K.renderer = () => {
    if (R) return R;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    R = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.setPixelRatio(1); R.setSize(W, H, false);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
    R.outputColorSpace = T.SRGBColorSpace;
    K.canvas = c;
    return R;
  };
  K.env = () => { if (ENV) return ENV; const pm = new T.PMREMGenerator(K.renderer()); ENV = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; pm.dispose(); return ENV; };
  K.draw = (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(K.canvas, 0, 0); ctx.restore(); };

  // ---------- materials and builders ----------
  const C = c => new T.Color(c);
  K.C = C;
  K.vinyl = (col, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: C(col), roughness: .42, clearcoat: .3, clearcoatRoughness: .35 }, o));
  K.cloth = (col, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: C(col), roughness: .82, sheen: 1, sheenRoughness: .55, sheenColor: C(col).lerp(C('#ffffff'), .4) }, o));
  K.std = (col, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: C(col), roughness: .6 }, o));
  K.metal = (col, r = .3) => new T.MeshStandardMaterial({ color: C(col), metalness: 1, roughness: r });
  K.glow = (col, k = 1) => new T.MeshBasicMaterial({ color: C(col).multiplyScalar(k), toneMapped: false });
  function M(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; if (parent) parent.add(m); return m; }
  function G(parent, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; }
  K.M = M; K.G = G;
  const sph = (r, a = 40, b = 28) => new T.SphereGeometry(r, a, b);
  const cap = (r, len, s = 10) => new T.CapsuleGeometry(r, len, 6, s * 2);
  const rbox = (w, h, d, r = .03) => new T.RoundedBoxGeometry(w, h, d, 3, r);
  K.rbox = rbox; K.sph = sph; K.cap = cap;
  // a rod between two points (glasses temples, mic arms, stands)
  function rod(a, b, r, mat, parent) { const A = new T.Vector3(...a), B = new T.Vector3(...b); const len = A.distanceTo(B); const m = M(new T.CylinderGeometry(r, r, len, 10), mat, 0, 0, 0, parent); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; }
  K.rod = rod;
  function extrude(pts, depth, mat, parent, bevel = .006) { const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], p[1])); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 }); return M(g, mat, 0, 0, 0, parent); }
  K.extrude = extrude;
  // canvas texture with Poppins text (signs, labels, weights)
  K.textTex = (str, o = {}) => {
    const w = o.w || 1024, h = o.h || 256, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    g.font = `${o.weight || 800} ${o.size || 150}px Poppins`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.blur || 30; }
    if (o.stroke) { g.lineWidth = o.lw || 14; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(str, w / 2, h / 2 + (o.dy || 0)); }
    g.fillStyle = o.fill || '#fff'; g.fillText(str, w / 2, h / 2 + (o.dy || 0));
    if (o.glow) { g.shadowBlur = (o.blur || 30) / 2; g.fillText(str, w / 2, h / 2 + (o.dy || 0)); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  // procedural canvas texture
  K.canvasTex = (w, h, fn, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };


  // outfit painted onto the torso lathe: u = angle around (front at .5), v = profile index / (n-1)
  K.paintOutfit = (o, PROF) => {
    const w = 1024, h = 1024, n = PROF.length;
    const rAt = y => { for (let j = 0; j < n - 1; j++) { const [r0, y0] = PROF[j], [r1, y1] = PROF[j + 1]; if (y <= y1) return lerp(r0, r1, inv(y0, y1, y)); } return 0; };
    const vAt = y => { for (let j = 0; j < n - 1; j++) { const y0 = PROF[j][1], y1 = PROF[j + 1][1]; if (y <= y1) return (j + inv(y0, y1, y)) / (n - 1); } return 1; };
    const UV = (x, y) => { const r = Math.max(.01, rAt(y)); return [(.5 + Math.asin(clamp(x / r, -1, 1)) / TAU) * w, (1 - vAt(y)) * h]; };
    // polygon in body coords, edges subdivided so they follow the mapping
    const poly = (g, pts, fill, stroke, lw) => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (let k = 0; k < 12; k++) { const t = k / 12; const [u, v] = UV(lerp(p[0], q[0], t), lerp(p[1], q[1], t)); if (i === 0 && k === 0) g.moveTo(u, v); else g.lineTo(u, v); } }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 4; g.lineJoin = 'round'; g.stroke(); } };
    const dot = (g, x, y, rad, col) => { const [u, v] = UV(x, y); g.fillStyle = col; g.beginPath(); g.ellipse(u, v, rad * w * 1.2, rad * h * 1.6, 0, 0, TAU); g.fill(); };
    return K.canvasTex(w, h, g => {
      g.fillStyle = o.top; g.fillRect(0, 0, w, h);
      const r = rng(5); g.globalAlpha = .05; for (let i = 0; i < 260; i++) { g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 2, 6 + r() * 14); } g.globalAlpha = 1;
      if (o.tie) {
        const dark = C(o.top).multiplyScalar(.62).getStyle();
        poly(g, [[-.075, .76], [.075, .76], [.155, .74], [0, .4], [-.155, .74]], '#f4f4f2');
        poly(g, [[-.07, .755], [0, .7], [-.03, .655], [-.12, .735]], '#ffffff', '#d8d8d2', 3);
        poly(g, [[.07, .755], [0, .7], [.03, .655], [.12, .735]], '#ffffff', '#d8d8d2', 3);
        poly(g, [[-.032, .7], [.032, .7], [.024, .655], [-.024, .655]], C(o.tie).multiplyScalar(.85).getStyle());
        poly(g, [[-.024, .655], [.024, .655], [.05, .45], [0, .405], [-.05, .45]], o.tie);
        g.globalAlpha = .25; poly(g, [[.0, .655], [.024, .655], [.05, .45], [0, .405]], '#000'); g.globalAlpha = 1;
        poly(g, [[-.155, .74], [-.21, .72], [-.17, .6], [-.13, .63], [-.075, .5], [0, .4], [-.02, .46]], dark);
        poly(g, [[.155, .74], [.21, .72], [.17, .6], [.13, .63], [.075, .5], [0, .4], [.02, .46]], dark);
        dot(g, 0, .34, .006, '#0d1a2b'); dot(g, 0, .22, .006, '#0d1a2b');
        poly(g, [[.13, .56], [.22, .56], [.2, .52], [.14, .52]], '#3ABFBF');
        poly(g, [[.12, .52], [.235, .52], [.235, .505], [.12, .505]], dark);
      } else {
        poly(g, [[-.16, .76], [-.12, .69], [-.06, .64], [0, .625], [.06, .64], [.12, .69], [.16, .76]], o.skin);
        poly(g, [[-.16, .76], [-.12, .69], [-.06, .64], [0, .625], [.06, .64], [.12, .69], [.16, .76], [.185, .745], [.135, .67], [.065, .615], [0, .6], [-.065, .615], [-.135, .67], [-.185, .745]], C(o.top).multiplyScalar(.78).getStyle());
        g.globalAlpha = .08; for (let x = 0; x < w; x += 9) { g.fillStyle = '#000'; g.fillRect(x, 0, 3, h); } g.globalAlpha = 1;
      }
    });
  };

  // ---------- hosts ----------
  // o: { skin, top, hair, style:'short'|'pony', glasses, tie, earrings, lashes, blush, iris, necklace }
  K.host = (o) => {
    const root = G(), P = { root, o };
    const skin = K.vinyl(o.skin, { roughness: .5, clearcoat: .12, sheen: .35, sheenRoughness: .5, sheenColor: C('#ffb0a0') });
    const skinDk = K.vinyl(C(o.skin).lerp(C('#a0403a'), .18).getStyle(), { roughness: .5, clearcoat: .12 });
    const top = K.cloth(o.top);
    const hairM = K.vinyl(o.hair, { roughness: .62, clearcoat: .12, clearcoatRoughness: .6 });
    const spine = P.spine = G(root);
    const PROF = [[0, -.06], [.24, -.05], [.29, .06], [.32, .28], [.335, .46], [.325, .58], [.29, .66], [.2, .725], [.08, .755], [0, .76]];
    const prof = PROF.map(([r, y]) => new T.Vector2(r, y));
    const outfit = K.paintOutfit(o, PROF);
    const torsoM = K.cloth('#ffffff', { map: outfit, sheenColor: C('#ffffff').multiplyScalar(.45) });
    const torso = M(new T.LatheGeometry(prof, 64, Math.PI), torsoM, 0, 0, 0, spine); torso.scale.z = .74; P.torso = torso;
    M(new T.CylinderGeometry(.085, .095, .16, 24), skin, 0, .78, 0, spine);
    // head
    const head = P.head = G(spine, 0, .8, 0);
    const HC = new T.Vector3(0, .37, 0), HR = .4;
    M(sph(HR, 64, 48), skin, HC.x, HC.y, HC.z, head).scale.set(1, 1.02, .97);
    const onFace = (obj, x, y, lift = 0) => { const dy = y - HC.y, dz = Math.sqrt(Math.max(0, HR * HR - x * x - dy * dy)); const n = new T.Vector3(x, dy, dz).normalize(); obj.position.copy(HC).addScaledVector(n, HR + lift); obj.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); return obj; };
    // eyes
    const whiteM = K.vinyl('#ffffff', { roughness: .2, clearcoat: .8 }), irisM = K.vinyl(o.iris || '#2a1a12', { roughness: .15, clearcoat: 1 });
    const hlM = new T.MeshBasicMaterial({ color: '#ffffff' });
    P.eyes = [-1, 1].map(side => {
      const g = onFace(G(head), side * .148, .43, -.034);
      const w = M(sph(.088, 32, 24), whiteM, 0, 0, 0, g); w.scale.set(1, 1.18, .62);
      const iris = M(sph(.054, 24, 18), irisM, 0, -.006, .034, g); iris.scale.set(1, 1.12, .45);
      const hl = M(sph(.015, 12, 8), hlM, -.02, .024, .06, g, false);
      if (o.lashes) {
        const lm = K.std('#1d1418', { roughness: .5 });
        const arc = M(new T.TorusGeometry(.092, .01, 8, 28, Math.PI * .92), lm, 0, .004, .028, g); arc.rotation.z = .04 * Math.PI; arc.scale.y = 1.16;
        [0, 1].forEach(k => { const l = M(cap(.009, .045, 4), lm, side * (.08 + k * .018), .085 - k * .03, .02, g); l.rotation.z = -side * (.75 + k * .35); });
      }
      return { g, w, iris, hl, side };
    });
    // brows
    const browM = K.vinyl(o.brow || o.hair, { roughness: .6 });
    P.brows = [-1, 1].map(side => { const g = onFace(G(head), side * .15, .575, .004); const b = M(cap(.022, .1, 6), browM, 0, 0, 0, g); b.rotation.z = Math.PI / 2; const inner = G(g); inner.add(b); return { g, inner, b, side, base: g.position.clone() }; });
    // nose, ears
    onFace(M(sph(.05, 24, 16), skinDk, 0, 0, 0, head), 0, .31, -.022).scale.set(1, .85, .9);
    [-1, 1].forEach(side => M(sph(.075, 20, 14), skin, side * .395, .37, -.02, head).scale.set(.45, 1, .75));
    if (o.blush) { const bm = new T.MeshStandardMaterial({ color: C(o.blush), roughness: .7, transparent: true, opacity: .5 }); [-1, 1].forEach(side => onFace(M(sph(.06, 20, 12), bm, 0, 0, 0, head, false), side * .23, .29, -.045).scale.set(1, .7, .4)); }
    // mouth: D shape that opens with the voice, a smile line when shut
    const mouth = P.mouth = onFace(G(head), 0, .195, -.006);
    const ms = new T.Shape(); ms.moveTo(-1, 0); ms.quadraticCurveTo(0, -.18, 1, 0); ms.absellipse(0, 0, 1, 1, 0, Math.PI, true);
    const mGeo = new T.ExtrudeGeometry(ms, { depth: .4, bevelEnabled: true, bevelSize: .12, bevelThickness: .25, bevelSegments: 3, curveSegments: 24 }); mGeo.translate(0, 0, -.4);
    const mouthM = K.vinyl('#3a0c12', { roughness: .6, clearcoat: .2 });
    P.mouthD = M(mGeo, mouthM, 0, .01, 0, mouth, false);
    P.teeth = M(rbox(1.5, .3, .3, .1), K.vinyl('#fbfbf6', { roughness: .3 }), 0, -.05, .05, P.mouthD, false);
    P.tongue = M(sph(.55, 16, 10), K.vinyl('#c4505a', { roughness: .5 }), 0, -.8, -.25, P.mouthD, false); P.tongue.scale.set(1, .5, .5);
    P.smile = M(new T.TorusGeometry(.062, .011, 8, 24, Math.PI * .62), mouthM, 0, .045, 0, mouth, false); P.smile.rotation.z = Math.PI + .19 * Math.PI;
    // hair
    // hair: a volume set up and back from the head, so the face pokes out in front (soft natural hairline)
    if (o.style === 'pony') {
      const vol = M(sph(.44, 64, 48), hairM, 0, .45, -.1, head); vol.scale.set(1.0, 1.0, 1.0);
      const bang = M(sph(.2, 40, 24), hairM, -.12, .69, .2, head); bang.scale.set(1.45, .45, .85); bang.rotation.set(-.55, .15, .45);
      const pony = P.pony = G(head, .26, .58, -.26);
      const tie = M(new T.TorusGeometry(.085, .032, 10, 24), K.vinyl(o.ponyTie || '#f2b52a', { roughness: .3 }), 0, 0, 0, pony); tie.rotation.set(.3, .9, .5);
      const bz = new T.CubicBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(.2, -.15, .02), new T.Vector3(.16, -.5, .22), new T.Vector3(.05, -.78, .36));
      const rad = u => (.07 + .075 * Math.sin(Math.PI * Math.min(1, u * 1.2 + .14))) * (u > .86 ? lerp(1, .35, (u - .86) / .14) : 1);
      const tg = new T.TubeGeometry(bz, 48, 1, 20, false), tp = tg.attributes.position, ctr = new T.Vector3(), v3 = new T.Vector3();
      for (let i = 0; i <= 48; i++) { const u = i / 48; bz.getPointAt(u, ctr); for (let j = 0; j <= 20; j++) { const idx = i * 21 + j; v3.fromBufferAttribute(tp, idx).sub(ctr).multiplyScalar(rad(u)).add(ctr); tp.setXYZ(idx, v3.x, v3.y, v3.z); } }
      tg.computeVertexNormals(); M(tg, hairM, 0, 0, 0, pony);
      M(sph(rad(0) * 1.02, 20, 14), hairM, 0, 0, 0, pony); const endP = bz.getPointAt(1); M(sph(rad(1), 12, 8), hairM, endP.x, endP.y, endP.z, pony);
    } else {
      const vol = M(sph(.43, 64, 48), hairM, 0, .445, -.1, head); vol.scale.set(.965, 1, 1);
      const sw = M(sph(.2, 40, 24), hairM, .06, .7, .14, head); sw.scale.set(1.5, .5, 1.0); sw.rotation.set(-.5, .1, -.22);
    }
    if (o.glasses) {
      const gm = K.vinyl(o.glasses, { roughness: .25, clearcoat: .8 });
      [-1, 1].forEach(side => { const r = onFace(M(new T.TorusGeometry(.102, .014, 10, 40), gm, 0, 0, 0, head), side * .148, .43, .045); r.scale.y = 1.08; });
      rod([-.06, .445, .43], [.06, .445, .43], .011, gm, head);
      [-1, 1].forEach(side => rod([side * .255, .45, .32], [side * .41, .43, -.02], .008, gm, head));
    }
    if (o.earrings) { const em = K.metal(o.earrings, .25); [-1, 1].forEach(side => { const e = M(new T.TorusGeometry(.035, .009, 10, 24), em, side * .41, .25, .02, head); e.rotation.y = Math.PI / 2; }); }
    // outfit details
    if (o.necklace) {
      const nm = K.metal(o.necklace, .25);
      const n = M(new T.TorusGeometry(.175, .008, 8, 48), nm, 0, .7, .02, spine); n.rotation.x = Math.PI / 2 - .45; n.scale.y = .8;
      M(sph(.028, 16, 12), nm, 0, .63, .2, spine);
    }
    // arms: shoulder (ZXY: fwd swing, then raise sideways), elbow bends forward
    P.arms = [-1, 1].map(side => {
      const sh = G(spine, side * .285, .6, 0); sh.rotation.order = 'ZXY';
      M(sph(.078, 20, 14), top, 0, 0, 0, sh);
      M(cap(.076, .26), top, 0, -.17, 0, sh);
      const el = G(sh, 0, -.34, 0);
      M(cap(.067, .22), top, 0, -.14, 0, el);
      const wr = G(el, 0, -.3, 0); wr.rotation.order = 'YXZ';
      const hand = M(sph(.088, 24, 16), skin, 0, -.055, 0, wr); hand.scale.set(.95, 1.08, .78);
      const th = M(cap(.03, .05, 6), skin, -side * .07, -.03, .035, wr); th.rotation.z = -side * .6;
      if (o.tie) { const cuff = M(new T.CylinderGeometry(.07, .07, .035, 20), K.cloth('#f4f4f2'), 0, -.29, 0, el); }
      return { sh, el, wr, side };
    });
    // pose: called every frame
    P.pose = (s) => {
      const open = clamp(s.open || 0), blink = clamp(s.blink || 0);
      spine.rotation.set(s.leanX || 0, s.turn || 0, s.leanZ || 0);
      spine.scale.y = 1 + .008 * Math.sin((s.t || 0) * 2.3);
      head.rotation.set((s.nod || 0) - .05, s.yaw || 0, s.roll || 0, 'YXZ');
      const gx = s.gaze ? s.gaze[0] : 0, gy = s.gaze ? s.gaze[1] : 0;
      P.eyes.forEach(e => { e.g.scale.y = lerp(1, .07, blink); e.iris.position.x = gx * .022; e.iris.position.y = -.006 + gy * .02; e.hl.position.x = -.02 + gx * .022; e.hl.position.y = .024 + gy * .02; });
      const br = s.brows || [0, 0], ang = s.browAng || 0;
      P.brows.forEach((b, i) => { b.g.position.copy(b.base); b.g.position.y += (br[i] || 0) * .05; b.inner.rotation.z = -b.side * ang * .35 + b.side * (br[i] || 0) * .15; });
      const sm = s.smile == null ? .5 : s.smile;
      if (open < .1) { P.mouthD.visible = false; P.smile.visible = true; P.smile.scale.set(.75 + .45 * sm, .5 + .9 * sm, 1); }
      else { P.mouthD.visible = true; P.smile.visible = false; P.mouthD.scale.set(.075 * (1 + .15 * sm - .2 * open), .02 + .085 * open, .045); P.teeth.visible = open > .3; }
      P.arms.forEach((a, i) => { const q = (s.arms && s.arms[i]) || {}; a.sh.rotation.set(-(q.fwd || 0), q.twist || 0, a.side * (q.raise == null ? .12 : q.raise)); a.el.rotation.set(-(q.bend || .15), 0, 0); a.wr.rotation.set(q.wrist || 0, q.wristY || 0, q.wristZ || 0); });
      if (P.pony) { P.pony.rotation.z = Math.sin((s.t || 0) * 2.4) * .05 - (s.roll || 0) * .5; P.pony.rotation.x = .04 * Math.sin((s.t || 0) * 1.7); }
    };
    P.pose({});
    return P;
  };

  // ---------- studio: background set (blurred) + foreground desk and hosts ----------
  let BLUR = null;
  function blurKit() {
    if (BLUR) return BLUR;
    const w = W / 4, h = H / 4, opt = { type: T.HalfFloatType, depthBuffer: true };
    const a = new T.WebGLRenderTarget(w, h, opt), b = new T.WebGLRenderTarget(w, h, opt);
    const mat = new T.ShaderMaterial({
      uniforms: { tex: { value: null }, dir: { value: new T.Vector2() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec4 c = texture2D(tex, vUv) * .227027; c += (texture2D(tex, vUv + dir * 1.3846) + texture2D(tex, vUv - dir * 1.3846)) * .3162162; c += (texture2D(tex, vUv + dir * 3.2308) + texture2D(tex, vUv - dir * 3.2308)) * .0702703; gl_FragColor = c; }',
      depthTest: false, depthWrite: false
    });
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat); const qs = new T.Scene(); qs.add(q);
    const show = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: a.texture, depthTest: false, depthWrite: false })); const ss = new T.Scene(); ss.add(show);
    const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    BLUR = { a, b, mat, qs, ss, oc, w, h };
    return BLUR;
  }
  // render bg (blurred by `blur` px at quarter size) then fg on top
  K.renderLayers = (bg, fg, cam, blur = 1.4) => {
    const r = K.renderer(), B = blurKit();
    r.setRenderTarget(B.a); r.setClearColor(0x000000, 1); r.clear(); r.render(bg, cam);
    for (let k = 0; k < 2; k++) {
      B.mat.uniforms.tex.value = B.a.texture; B.mat.uniforms.dir.value.set(blur / B.w, 0); r.setRenderTarget(B.b); r.render(B.qs, B.oc);
      B.mat.uniforms.tex.value = B.b.texture; B.mat.uniforms.dir.value.set(0, blur / B.h); r.setRenderTarget(B.a); r.render(B.qs, B.oc);
    }
    r.setRenderTarget(null); r.autoClear = false; r.clear(); r.render(B.ss, B.oc); r.clearDepth(); r.render(fg, cam); r.autoClear = true;
  };

  const HOSTS = {
    CS: { skin: '#e9b48f', top: '#1B3A5C', hair: '#2b2230', style: 'short', glasses: '#14161c', tie: '#e0392f', iris: '#3a2415' },
    RC: { skin: '#c98a62', top: '#3ABFBF', hair: '#4a2a18', style: 'pony', earrings: '#f2c230', lashes: true, blush: '#e0707a', necklace: '#f2c230', tie: null, ponyTie: '#f2b52a', iris: '#2a1a12' },
  };
  K.HOSTS = HOSTS;

  let STUDIO = null;
  K.studio = () => {
    if (STUDIO) return STUDIO;
    K.renderer();
    const env = K.env();
    // ---- background set ----
    const bg = new T.Scene(); bg.environment = env; bg.environmentIntensity = .35; bg.background = C('#0b1524');
    bg.add(new T.HemisphereLight(0x9fc4ff, 0x2a1a10, .5));
    const wall = M(new T.PlaneGeometry(14, 7), K.std('#16304d', { roughness: .9 }), 0, 2.5, -3.2, bg, false);
    // wood slat panel behind CS
    const slatM = K.std('#a06c44', { roughness: .7 });
    for (let i = 0; i < 10; i++) M(new T.BoxGeometry(.1, 3.1, .08), slatM, -1.95 + i * .16, 1.75, -3.1, bg, false);
    const frame = M(rbox(.62, .78, .05, .02), K.std('#f4f1ea', { roughness: .5 }), -1.15, 2.25, -3.0, bg, false);
    const poster = new T.Mesh(new T.PlaneGeometry(.5, .66), new T.MeshBasicMaterial({ map: K.textTex('?', { w: 256, h: 340, size: 260, weight: 900, bg: '#f2c230', fill: '#1B3A5C' }), toneMapped: true })); poster.position.set(-1.15, 2.25, -2.97); bg.add(poster);
    // shelves behind RC with books, a plant and a trophy
    const shelfM = K.std('#e3cfae', { roughness: .6 }), R0 = rng(7), bookCols = ['#e0392f', '#f2c230', '#3ABFBF', '#f4f1ea', '#ef8a3c', '#6b4fa3', '#2f6f9f'];
    [1.25, 1.95, 2.65].forEach((y, k) => {
      M(new T.BoxGeometry(1.7, .06, .45), shelfM, 1.2, y, -2.95, bg, false);
      let x = .45;
      while (x < 1.95) { const bw = .06 + R0() * .07, bh = .3 + R0() * .2; if (R0() < .2) { x += .22; continue; } const bk = M(new T.BoxGeometry(bw, bh, .3), K.std(bookCols[Math.floor(R0() * bookCols.length)], { roughness: .7 }), x, y + .03 + bh / 2, -2.92, bg, false); if (R0() < .12) bk.rotation.z = .25; x += bw + .012; }
    });
    const potM = K.std('#f4f1ea', { roughness: .5 }), leafM = K.std('#3f8f4f', { roughness: .6 });
    const plant = (px, py, pz, s) => { M(new T.CylinderGeometry(.28 * s, .22 * s, .45 * s, 24), potM, px, py + .22 * s, pz, bg, false); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = (.1 + (i % 4) * .06) * s; const l = M(sph(.2 * s, 16, 10), leafM, px + Math.cos(a) * r, py + (.6 + i * .08) * s, pz + Math.sin(a) * r * .6, bg, false); l.scale.set(.5, 1.3, .25); l.rotation.set(Math.sin(a) * .5, a, Math.cos(a) * .6); } };
    plant(-2.2, 0, -2.4, 1.1); plant(1.65, 2.68, -2.95, .45);
    // neon sign
    const neon = new T.Mesh(new T.PlaneGeometry(2.4, .6), new T.MeshBasicMaterial({ map: K.textTex('COMMON SENSE', { w: 1600, h: 400, size: 230, weight: 800, fill: '#c8fff8', glow: '#3ABFBF', blur: 40 }), transparent: true, toneMapped: false, color: C('#ffffff').multiplyScalar(2.2) }));
    neon.position.set(0, 3.45, -3.05); bg.add(neon);
    // string lights (bokeh when blurred)
    const bulbM = K.glow('#ffcf8a', 3.4), wireM = K.std('#111', { roughness: .8 });
    for (let i = 0; i <= 16; i++) { const u = i / 16, x = lerp(-2.4, 2.4, u), y = 4.05 - Math.sin(u * Math.PI) * .32; M(sph(.055, 12, 8), bulbM, x, y, -2.85, bg, false); }
    const lampM = K.glow('#ffd59a', 1.6); M(new T.CylinderGeometry(.2, .3, .38, 24, 1, true), lampM, 2.25, 2.1, -2.5, bg, false);
    [[-1.6, 3, '#ffb36b', 7], [1.4, 3, '#56e0d6', 6], [0, 4.5, '#ffd9a8', 6], [2.25, 2.0, '#ffcf8a', 4]].forEach(([x, y, c, k]) => { const p = new T.PointLight(c, k, 7, 1.6); p.position.set(x, y, -2.2); bg.add(p); });

    // ---- foreground: desk, props, hosts ----
    const fg = new T.Scene(); fg.environment = env; fg.environmentIntensity = .45;
    fg.add(new T.HemisphereLight(0xcfe2ff, 0x3a2618, .55));
    const key = new T.DirectionalLight(0xfff1e0, 2.6); key.position.set(-2.5, 4.5, 5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1.5, near: .5, far: 15 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4;
    fg.add(key);
    const rimT = new T.DirectionalLight(0x56e8dc, 3.2); rimT.position.set(4, 3, -4); fg.add(rimT);
    const rimW = new T.DirectionalLight(0xffa860, 2.4); rimW.position.set(-4, 2.5, -4); fg.add(rimW);
    const fill = new T.DirectionalLight(0xbcd4ff, .6); fill.position.set(3, 1.5, 4); fg.add(fill);
    // desk
    const wood = K.canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#a87448'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${60 + r() * 40},${30 + r() * 20},10,${.08 + r() * .14})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 4); g.stroke(); } });
    const topM = new T.MeshPhysicalMaterial({ map: wood, roughness: .38, clearcoat: .6, clearcoatRoughness: .2 });
    M(rbox(4.6, .1, 1.25, .04), topM, 0, .95, .15, fg);
    M(rbox(4.4, .85, .12, .04), K.std('#14273f', { roughness: .55, metalness: .1 }), 0, .5, .7, fg);
    M(new T.BoxGeometry(4.3, .035, .02), K.glow('#3ABFBF', 2.5), 0, .86, .765, fg, false);
    const emb = K.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3ABFBF'; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill(); g.fillStyle = '#1B3A5C'; g.beginPath(); g.arc(256, 256, 222, 0, TAU); g.fill(); g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(256, 215, 105, Math.PI * .8, Math.PI * 2.2); g.lineTo(300, 330); g.lineTo(212, 330); g.closePath(); g.fill(); g.fillStyle = '#c9d3dd'; g.fillRect(212, 340, 88, 22); g.fillRect(222, 368, 68, 20); g.strokeStyle = '#f2c230'; g.lineWidth = 12; g.lineCap = 'round'; [[-1, -.2], [-.75, -.85], [0, -1.15], [.75, -.85], [1, -.2]].forEach(([dx, dy]) => { g.beginPath(); g.moveTo(256 + dx * 140, 215 + dy * 140); g.lineTo(256 + dx * 175, 215 + dy * 175); g.stroke(); }); });
    const em = new T.Mesh(new T.CircleGeometry(.3, 48), new T.MeshStandardMaterial({ map: emb, roughness: .35, emissive: C('#ffffff'), emissiveMap: emb, emissiveIntensity: .35 })); em.position.set(0, .45, .767); fg.add(em);
    // props: mugs, papers, mics, mini Mars
    const mugM = K.vinyl('#f4f1ea', { roughness: .3 });
    const mug = (x, z, col) => { const g = G(fg, x, 1.0, z); M(new T.CylinderGeometry(.075, .068, .17, 24), K.vinyl(col, { roughness: .3 }), 0, .085, 0, g); const hnd = M(new T.TorusGeometry(.045, .013, 8, 20), K.vinyl(col, { roughness: .3 }), .085, .09, 0, g); hnd.rotation.y = Math.PI / 2 - .3; M(new T.CylinderGeometry(.064, .064, .01, 20), K.std('#3b2416', { roughness: .2 }), 0, .158, 0, g); return g; };
    STUDIO_PROPS = { mugCS: mug(-1.45, .35, '#f4f1ea'), mugRC: mug(1.5, .3, '#f2c230') };
    const paper = K.std('#fbfaf6', { roughness: .8 });
    [[-1.0, .45, .15], [-1.02, .47, -.1]].forEach(([x, z, r]) => { const p = M(new T.BoxGeometry(.42, .012, .55), paper, x, 1.008, z, fg); p.rotation.y = r; });
    const mic = (x, z, rot) => { const g = G(fg, x, 1.0, z); g.rotation.y = rot; const dark = K.std('#1a1c22', { roughness: .35, metalness: .6 }); M(new T.CylinderGeometry(.09, .11, .03, 24), dark, 0, .015, 0, g); rod([0, .02, 0], [0, .32, 0], .014, dark, g); rod([0, .32, 0], [0, .42, .16], .014, dark, g); const head = M(cap(.055, .12, 10), K.metal('#5d6470', .45), 0, .47, .2, g); head.rotation.x = .55; return g; };
    mic(-1.3, .45, .55); mic(1.32, .45, -.55);
    const marsTex = K.marsTexture();
    const globe = G(fg, 0, 1.0, .3); M(new T.CylinderGeometry(.08, .11, .04, 24), K.metal('#c9a24a', .3), 0, .02, 0, globe); rod([0, .04, 0], [0, .16, 0], .015, K.metal('#c9a24a', .3), globe);
    const mars = M(sph(.16, 48, 32), new T.MeshStandardMaterial({ map: marsTex, roughness: .85 }), 0, .32, 0, globe); STUDIO_PROPS.mars = mars;
    // hosts
    const cs = K.host(HOSTS.CS), rc = K.host(HOSTS.RC);
    cs.root.position.set(-.62, .52, -.25); cs.root.rotation.y = .28; fg.add(cs.root);
    rc.root.position.set(.62, .52, -.25); rc.root.rotation.y = -.28; fg.add(rc.root);
    STUDIO = { bg, fg, hosts: { CS: cs, RC: rc }, props: STUDIO_PROPS, key };
    return STUDIO;
  };
  let STUDIO_PROPS = {};

  // ---------- Mars texture (procedural) ----------
  function noise3(seed) {
    const hs = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(seed, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    return (x, y, z) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
      const L = (a, b, t) => a + (b - a) * t;
      return L(L(L(hs(xi, yi, zi), hs(xi + 1, yi, zi), u), L(hs(xi, yi + 1, zi), hs(xi + 1, yi + 1, zi), u), v),
               L(L(hs(xi, yi, zi + 1), hs(xi + 1, yi, zi + 1), u), L(hs(xi, yi + 1, zi + 1), hs(xi + 1, yi + 1, zi + 1), u), v), w);
    };
  }
  const MARS = {};
  // returns { map, bump } for a w x w/2 equirectangular Mars
  K.mars = (w = 1024) => {
    if (MARS[w]) return MARS[w];
    const h = w / 2, n1 = noise3(3), n2 = noise3(11);
    const fbm = (n, x, y, z, oct) => { let s = 0, a = .5, f = 1, t = 0; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f, z * f); t += a; a *= .5; f *= 2.03; } return s / t; };
    const cm = document.createElement('canvas'); cm.width = w; cm.height = h; const gm = cm.getContext('2d'); const im = gm.createImageData(w, h);
    const cb = document.createElement('canvas'); cb.width = w; cb.height = h; const gb = cb.getContext('2d'); const ib = gb.createImageData(w, h);
    const oct = w >= 2048 ? 5 : 4, dark = [92, 42, 26], mid = [168, 82, 46], light = [214, 138, 86];
    for (let y = 0; y < h; y++) {
      const lat = (.5 - (y + .5) / h) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let x = 0; x < w; x++) {
        const lon = (x + .5) / w * TAU, px = cl * Math.cos(lon), pz = cl * Math.sin(lon), py = sl;
        const big = fbm(n1, px * 1.6 + 7, py * 1.6, pz * 1.6, 3);
        const det = fbm(n2, px * 7, py * 7, pz * 7, oct);
        const ridge = 1 - Math.abs(fbm(n2, px * 3 + 3, py * 3, pz * 3, 3) * 2 - 1);
        let k = clamp((big - .38) / .3); k = k * k * (3 - 2 * k);
        const sh = .82 + .36 * det;
        let r = lerp(dark[0], k < .5 ? mid[0] : light[0], k < .5 ? k * 2 : 1) , g = 0, b = 0;
        const c0 = k < .5 ? dark : mid, c1 = k < .5 ? mid : light, kk = k < .5 ? k * 2 : (k - .5) * 2;
        r = lerp(c0[0], c1[0], kk) * sh; g = lerp(c0[1], c1[1], kk) * sh; b = lerp(c0[2], c1[2], kk) * sh;
        const pole = clamp((Math.abs(lat) - 1.3 + det * .25) / .12);
        r = lerp(r, 245, pole); g = lerp(g, 238, pole); b = lerp(b, 232, pole);
        const i = (y * w + x) * 4; im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = 255;
        const hv = clamp(det * .7 + ridge * ridge * .45 - .1) * 255; ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = hv; ib.data[i + 3] = 255;
      }
    }
    gm.putImageData(im, 0, 0); gb.putImageData(ib, 0, 0);
    const map = new T.CanvasTexture(cm); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const bump = new T.CanvasTexture(cb); bump.anisotropy = 8;
    return MARS[w] = { map, bump };
  };
  K.marsTexture = (w = 512) => K.mars(w).map;

  // ---------- space: starfield, Mars with atmosphere, the orbiter, re-entry fire ----------
  const ptsShader = {
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; uniform float scale; varying float vA; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = min(1000., size * scale / -mv.z); gl_Position = projectionMatrix * mv; vA = alpha; vC = color; }',
    fragmentShader: 'varying float vA; varying vec3 vC; uniform float hard; void main(){ float d = length(gl_PointCoord - .5) * 2.; float f = clamp(1. - d, 0., 1.); f = mix(f * f, smoothstep(0., .35, f), hard); gl_FragColor = vec4(vC * f * vA, 1.); }'
  };
  function particles(n, hard = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('size', new T.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('alpha', new T.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.ShaderMaterial(Object.assign({ uniforms: { scale: { value: 1000 }, hard: { value: hard } }, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, depthWrite: false, transparent: true }, ptsShader));
    const p = new T.Points(g, m); p.frustumCulled = false; p.n = n;
    p.setP = (i, x, y, z, size, a, r, gg, b) => { g.attributes.position.array.set([x, y, z], i * 3); g.attributes.size.array[i] = size; g.attributes.alpha.array[i] = a; g.attributes.color.array.set([r, gg, b], i * 3); };
    p.commit = () => { ['position', 'size', 'alpha', 'color'].forEach(k => g.attributes[k].needsUpdate = true); };
    return p;
  }
  K.particles = particles;
  let SPACE = null;
  K.space = () => {
    if (SPACE) return SPACE;
    K.renderer();
    const sc = new T.Scene(); sc.background = C('#020309'); sc.environment = K.env(); sc.environmentIntensity = .5;
    // stars
    const N = 3000, sp = new Float32Array(N * 3), scol = new Float32Array(N * 3), r = rng(9);
    for (let i = 0; i < N; i++) { const u = r() * 2 - 1, th = r() * TAU, s2 = Math.sqrt(1 - u * u), R2 = 600; sp.set([R2 * s2 * Math.cos(th), R2 * u, R2 * s2 * Math.sin(th)], i * 3); const b = .25 + Math.pow(r(), 4) * 1.6, tn = r(); scol.set(tn < .15 ? [b * .8, b * .9, b * 1.25] : tn < .3 ? [b * 1.25, b * 1.05, b * .8] : [b, b, b], i * 3); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(scol, 3));
    const stars = new T.Points(sg, new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false })); sc.add(stars);
    // nebula wisps
    const neb = K.canvasTex(512, 512, (g, w, h) => { const c = g.createRadialGradient(256, 256, 0, 256, 256, 256); c.addColorStop(0, 'rgba(255,255,255,.55)'); c.addColorStop(.4, 'rgba(255,255,255,.18)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, w, h); });
    [[-200, 160, -420, '#6a3fa0', 420], [260, 60, -450, '#1f6f8a', 380], [60, 300, -380, '#8a3f6a', 300]].forEach(([x, y, z, c, s3]) => { const m = new T.Sprite(new T.SpriteMaterial({ map: neb, color: C(c), blending: T.AdditiveBlending, depthWrite: false, opacity: .55, toneMapped: false })); m.position.set(x, y, z); m.scale.set(s3, s3 * .6, 1); sc.add(m); });
    // sun
    const sun = new T.DirectionalLight(0xfff3e0, 3.2); sun.position.set(30, 25, 20); sc.add(sun); sc.add(new T.AmbientLight(0x404a66, .25));
    const sunGlow = new T.Sprite(new T.SpriteMaterial({ map: neb, color: C('#fff2d0').multiplyScalar(1.5), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); sunGlow.position.set(300, 250, 200); sunGlow.scale.set(80, 80, 1); sc.add(sunGlow);
    // Mars + atmosphere
    const marsR = 40, mars = G(sc);
    const MT = K.mars(2048); const marsMesh = M(sph(marsR, 192, 128), new T.MeshStandardMaterial({ map: MT.map, bumpMap: MT.bump, bumpScale: 2.5, roughness: .95 }), 0, 0, 0, mars, false); marsMesh.rotation.set(.35, 0, .2);
    const atmoV = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
    const halo = new T.Mesh(sph(marsR * 1.06, 128, 64), new T.ShaderMaterial({ uniforms: { c: { value: C('#ff9a60') }, k: { value: 1.6 } }, vertexShader: atmoV,
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = clamp(-dot(vN, vV) / .33, 0., 1.); f = pow(f, 2.2) * k; gl_FragColor = vec4(c * f, f); }',
      blending: T.AdditiveBlending, side: T.BackSide, transparent: true, depthWrite: false }));
    mars.add(halo);
    const haze = new T.Mesh(sph(marsR * 1.004, 128, 64), new T.ShaderMaterial({ uniforms: { c: { value: C('#ff8a4a') }, k: { value: .55 } }, vertexShader: atmoV,
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - clamp(dot(vN, vV), 0., 1.), 4.) * k; gl_FragColor = vec4(c * f, f); }',
      blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
    mars.add(haze);
    // the orbiter (original simplified model): foil bus, one solar wing, dish, thrusters
    const craft = G(sc), body = G(craft);
    const foil = K.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d9a43a'; g.fillRect(0, 0, w, h); const rr = rng(4); for (let i = 0; i < 700; i++) { const x = rr() * w, y = rr() * h, s3 = 8 + rr() * 40; g.fillStyle = `hsla(${36 + rr() * 14},${60 + rr() * 30}%,${35 + rr() * 40}%,.55)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s3, y + rr() * s3 * .6); g.lineTo(x + rr() * s3 * .4, y + s3); g.closePath(); g.fill(); } });
    const busM = new T.MeshStandardMaterial({ map: foil, metalness: .85, roughness: .32, emissive: C('#ff4a10'), emissiveIntensity: 0 });
    M(rbox(1.2, 1.1, 1.0, .03), busM, 0, 0, 0, body);
    M(rbox(.5, .15, .5, .02), K.std('#cfd3d8', { metalness: .6, roughness: .35 }), 0, .62, 0, body);
    const nozzle = M(new T.CylinderGeometry(.12, .26, .4, 24, 1, true), K.std('#5a5f66', { metalness: .9, roughness: .3, side: T.DoubleSide }), -.78, 0, 0, body); nozzle.rotation.z = Math.PI / 2;
    [[.4, -.6, .35], [.4, -.6, -.35], [-.4, -.6, .35], [-.4, -.6, -.35]].forEach(([x, y, z]) => M(new T.CylinderGeometry(.03, .07, .14, 12), K.std('#777', { metalness: .9, roughness: .3 }), x, y, z, body));
    const dishPts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; dishPts.push(new T.Vector2(.62 * u, .22 * u * u)); }
    const dish = G(body, -.2, .7, .1); rod([0, 0, 0], [0, .35, 0], .03, K.std('#cfd3d8', { metalness: .6, roughness: .35 }), dish);
    const dm = M(new T.LatheGeometry(dishPts, 40), K.std('#f2f2ee', { roughness: .4, side: T.DoubleSide }), 0, .35, 0, dish); dm.rotation.z = .6;
    const cells = K.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#0c1f4a'; g.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { const gr = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64); gr.addColorStop(0, '#1d3f8f'); gr.addColorStop(1, '#0e2458'); g.fillStyle = gr; g.fillRect(x * 64 + 4, y * 64 + 4, 56, 56); } g.strokeStyle = '#c9ced6'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    const wing = G(craft, 0, 0, -.5);
    const panelM = new T.MeshStandardMaterial({ map: cells, metalness: .55, roughness: .22, emissive: C('#ff4a10'), emissiveIntensity: 0 });
    rod([0, 0, 0], [0, 0, -.6], .035, K.std('#cfd3d8', { metalness: .7, roughness: .3 }), wing);
    [0, 1, 2].forEach(k => M(new T.BoxGeometry(1.15, .03, 1.0), panelM, 0, 0, -1.15 - k * 1.04, wing));
    // fire
    const fire = particles(520), sparks = particles(90, 1), glow = particles(4);
    craft.add(fire); craft.add(sparks); craft.add(glow);
    const debris = []; for (let i = 0; i < 7; i++) debris.push(M(rbox(.18 + r() * .15, .05, .14 + r() * .12, .01), i < 4 ? panelM : busM, 0, 0, 0, sc));
    const fr = rng(31), FP = []; for (let i = 0; i < fire.n; i++) FP.push([fr(), .35 + fr() * .5, fr() * 2 - 1, fr() * 2 - 1, fr(), fr()]);
    const SPK = []; for (let i = 0; i < sparks.n; i++) SPK.push([fr(), .5 + fr() * .8, fr() * 2 - 1, fr() * 2 - 1, fr()]);
    // st: { t, heat 0..1, breakAt (s, or null), flow: direction the fire streams (craft local) }
    function update(st) {
      const t = st.t, heat = st.heat || 0, flow = new T.Vector3(...(st.flow || [-1, 0, 0])).normalize();
      busM.emissiveIntensity = heat * (1.2 + .4 * Math.sin(t * 40)); panelM.emissiveIntensity = heat * .6;
      // shake
      const [sx, sy] = shake(t, heat * .03, 2.2, 5); body.position.set(sx, sy, 0);
      // wing breaks off and tumbles away along the flow
      const bt = st.breakAt == null ? -1e9 : t - st.breakAt;
      if (bt > 0) { const d = bt * bt * 6 + bt * 2; wing.position.set(flow.x * d, flow.y * d - bt * .8, -.5 + flow.z * d - bt * 1.2); wing.rotation.set(bt * 2.5, bt * 1.4, -bt * 3.2); panelM.emissiveIntensity = heat * 1.4; }
      else { wing.position.set(0, 0, -.5); wing.rotation.set(0, 0, 0); }
      debris.forEach((m, i) => { const b = bt - i * .05; m.visible = b > 0; if (b > 0) { const d = b * 5 + b * b * 4; m.position.set(craft.position.x + flow.x * d + Math.sin(i * 3) * b * 1.5, craft.position.y + flow.y * d + Math.cos(i * 2) * b * 1.2, craft.position.z + flow.z * d - .5 - b * (i % 3)); m.rotation.set(b * 7 + i, b * 5, b * 9); } });
      // plasma: particles born at the leading face, swept back along the flow
      const lead = flow.clone().multiplyScalar(-.75);
      for (let i = 0; i < fire.n; i++) {
        const [ph, life, a, b, c2, d2] = FP[i]; const u = ((t / life) + ph) % 1;
        const len = u * (2.5 + 5 * heat) * (1 + c2 * .5);
        const spread = (.45 + u * 1.3) * (1 + d2 * .3);
        const x = lead.x + flow.x * len + a * spread * .6 + Math.sin(t * 9 + i) * .05;
        const y = lead.y + flow.y * len + b * spread * .7 + Math.sin(t * 7 + i * 1.7) * .08 * u;
        const z = lead.z + flow.z * len + (c2 - .5) * spread * 1.1;
        const k = heat * Math.pow(1 - u, 1.4) * (.6 + .4 * Math.sin(t * 30 + i));
        const col = u < .15 ? [1, .92, .75] : u < .45 ? [1, .55, .18] : [.85, .22, .06];
        fire.setP(i, x, y, z, (.35 + u * 1.6) * (.7 + c2 * .6), k * .55, col[0] * 1.6, col[1] * 1.6, col[2] * 1.6);
      }
      fire.commit();
      for (let i = 0; i < sparks.n; i++) {
        const [ph, life, a, b, c2] = SPK[i]; const u = ((t / life) + ph) % 1; const len = u * (6 + 6 * c2) * heat;
        sparks.setP(i, lead.x + flow.x * len + a * (.4 + u * 2), lead.y + flow.y * len + b * (.4 + u * 1.5), lead.z + flow.z * len + (c2 - .5) * 2, .07 + c2 * .06, heat * (1 - u), 1.6, 1.2, .6);
      }
      sparks.commit();
      const fl = .85 + .15 * Math.sin(t * 37) * Math.sin(t * 23);
      glow.setP(0, lead.x * 1.3, lead.y * 1.3, lead.z * 1.3, 2.6, heat * fl, 1.5, 1.35, 1.1);
      glow.setP(1, lead.x * 1.1, lead.y * 1.1, lead.z * 1.1, 6, heat * .55 * fl, 1.2, .55, .2);
      glow.setP(2, lead.x * .5 + flow.x * 1.5, lead.y * .5 + flow.y * 1.5, lead.z * .5 + flow.z * 1.5, 9, heat * .3 * fl, 1, .35, .1);
      glow.setP(3, 0, 0, 0, 0, 0, 0, 0, 0);
      glow.commit();
    }
    const render = (cam) => { const r2 = K.renderer(); [fire, sparks, glow, SPACE.path].forEach(p => p.material.uniforms.scale.value = H / (2 * Math.tan(cam.fov * Math.PI / 360))); r2.setRenderTarget(null); r2.render(sc, cam); };
    const path = particles(60, 1); sc.add(path); path.visible = false;
    // dotted course from the craft to a point; k = how much of it is drawn (0..1)
    const course = (from, to, k, t, cam) => { path.visible = k > 0; const A = new T.Vector3(...from).add(new T.Vector3(.2, .3, -1)), B = new T.Vector3(...to), Cc = A.clone().lerp(B, .5).add(new T.Vector3(0, B.distanceTo(A) * .03, 0)); const q = new T.QuadraticBezierCurve3(A, Cc, B); for (let i = 0; i < path.n; i++) { const u = i / (path.n - 1); const p2 = q.getPoint(u); const on = u <= k ? 1 : 0; const pulse = .6 + .4 * Math.sin(t * 6 - u * 20); const dd = cam ? cam.position.distanceTo(p2) : 10; path.setP(i, p2.x, p2.y, p2.z, dd * .014, on * pulse, .9, 1.4, 1.5); } path.commit(); };
    SPACE = { sc, craft, body, wing, mars, marsMesh, update, render, stars, sun, course, path };
    return SPACE;
  };

  // ---------- camera ----------
  K.camera = (fov = 28) => { const c = new T.PerspectiveCamera(fov, W / H, .05, 400); return c; };
  // place camera: pos, target, handheld amount
  K.aim = (cam, pos, tgt, t = 0, hand = 0, roll = 0) => {
    const [sx, sy] = shake(t, hand, .35, 1.7);
    cam.position.set(pos[0] + sx * .01, pos[1] + sy * .01, pos[2]);
    cam.lookAt(tgt[0] + sx * .006, tgt[1] + sy * .006, tgt[2]);
    if (roll) cam.rotateZ(roll);
    cam.updateMatrixWorld();
  };
  return K;
})();
