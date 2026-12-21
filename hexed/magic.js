// magic.js: the particle ball. Simulates on the CPU and draws only "heat" (alpha) into `layer`;
// magic.frag turns heat into color + bloom + core + nova ring and composites it over the webcam.
// Ball = particles on great-circle orbits around a center (pseudo-3D); with trails they read as glowing threads.
const TAU = Math.PI * 2;
let layer, lctx, T = 0, hueOffset = 0, wasPointing = false;
const parts = [], sparks = [], strands = [];
const orbs = [0, 1].map(() => ({ x: 0, y: 0, r: 1, e: 0, blast: 0, spin: 0, speed: 1, hand: null }));
const nova = { x: 0, y: 0, t0: -99, s: 0 };
const mem = [{}, {}]; // per hand slot: gesture edge state

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const unit3 = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const randUnit = () => { const z = rnd(-1, 1), a = rnd(0, TAU), s = Math.sqrt(1 - z * z); return [s * Math.cos(a), s * Math.sin(a), z]; };

// hand embers + hand sparks
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]; // keypoints base → tip
const FINGER_KEYS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const hsparks = [];
let emberDot, emberDotDef = -1, softDot;

// white radial sprite; def 0 = broad haze, 1 = solid hot core with a thin halo
function makeDot(def) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,255,0,1)');
  gr.addColorStop(0.02 + 0.18 * def, 'rgba(0,255,0,1)');
  gr.addColorStop(0.35, `rgba(0,255,0,${0.55 - 0.45 * def})`);
  gr.addColorStop(1, 'rgba(0,255,0,0)');
  c.fillStyle = gr;
  c.fillRect(0, 0, 64, 64);
  return cv;
}

function initMagic() {
  layer = createGraphics(width, height);
  layer.pixelDensity(P.renderScale); // same backing scale as the shader canvas (sketch.js)
  lctx = layer.drawingContext;
  softDot = makeDot(0);
}

const enabledFingers = () => FINGERS.filter((_, i) => P[FINGER_KEYS[i]]);
function emberPoints() {
  const pts = [];
  enabledFingers().forEach((f) => {
    if (P.emberJoints === 'tips') pts.push(f[3]);
    else if (P.emberJoints === 'tips + knuckles') pts.push(f[3], f[2], f[0]);
    else pts.push(...f);
  });
  if (P.emberJoints === 'all joints') pts.push(0);
  return pts;
}

// where a hand spark is born; dir = bone angle when born on a finger bone
function handEmit(h, pts) {
  const fs = enabledFingers(), pick = (a) => a[(Math.random() * a.length) | 0];
  if (P.handFrom === 'palm') {
    const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.3 * h.size;
    return { x: h.palm.x + Math.cos(a) * r, y: h.palm.y + Math.sin(a) * r, dir: null };
  }
  if (P.handFrom === 'whole hand') return { ...h.k[(Math.random() * 21) | 0], dir: null };
  if (!fs.length) return null;
  if (P.handFrom === 'fingertips' || P.handFrom === 'along fingers') {
    const f = pick(fs), s = P.handFrom === 'fingertips' ? 2 : (Math.random() * 3) | 0, t = P.handFrom === 'fingertips' ? 1 : Math.random();
    const A = h.k[f[s]], B = h.k[f[s + 1]];
    return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, dir: Math.atan2(B.y - A.y, B.x - A.x) };
  }
  return pts.length ? { ...h.k[pick(pts)], dir: null } : null; // 'embers'
}

function handSparks(h, i, s, dt) {
  const mm = mem[i], pts = emberPoints();
  // hand velocity (px/s), smoothed, for motion emission + inherit
  if (mm.pp) { mm.vx += ((h.palm.x - mm.pp.x) / dt - mm.vx) * 0.3; mm.vy += ((h.palm.y - mm.pp.y) / dt - mm.vy) * 0.3; }
  else { mm.vx = 0; mm.vy = 0; }
  mm.pp = { ...h.palm };

  const rate = P.handSparkRate * s * (1 + P.handMotion * Math.hypot(mm.vx, mm.vy) / h.size);
  let n = rate * (1 - P.handBurst) * dt;
  n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  if (P.handBurst > 0 && Math.random() < P.handBurstRate * dt) n += Math.round((rate * P.handBurst) / P.handBurstRate);
  const spread = (P.handSpread * Math.PI) / 180;
  for (; n > 0 && hsparks.length < P.handMax; n--) {
    const e = handEmit(h, pts);
    if (!e) return;
    const out = Math.atan2(e.y - h.palm.y, e.x - h.palm.x);
    let ang = P.handDirection === 'up' ? -Math.PI / 2 : P.handDirection === 'out from palm' ? out : P.handDirection === 'along fingers' ? e.dir ?? out : rnd(0, TAU);
    if (P.handDirection !== 'random') ang += rnd(-spread, spread);
    const sp = P.handSparkSpeed * rnd(0.2, 1);
    addHandSpark(e.x + rnd(-2, 2), e.y + rnd(-2, 2), Math.cos(ang) * sp + mm.vx * P.handInherit, Math.sin(ang) * sp + mm.vy * P.handInherit);
  }
}

// hand sparks are drawn in the green channel → hand palette (see magic.frag)
function addHandSpark(x, y, vx, vy) {
  if (hsparks.length >= P.handMax) return;
  hsparks.push({
    x, y, vx, vy, t: 0, seed: Math.random(),
    life: Math.max(0.05, P.handLife * (1 + P.handLifeVar * rnd(-1, 1))),
    size: Math.max(0.3, P.handSize * (1 + P.handSizeVar * rnd(-1, 1))),
  });
}

function drawHandSparks(dt) {
  const drag = Math.exp(-P.handDrag * dt), z = P.handStreak, def = P.handDefinition;
  const rects = [[], [], [], []], lines = [[], [], [], []], halos = [];
  for (let i = hsparks.length - 1; i >= 0; i--) {
    const s = hsparks[i];
    s.t += dt;
    if (s.t > s.life) { hsparks[i] = hsparks[hsparks.length - 1]; hsparks.pop(); continue; }
    s.vx = s.vx * drag + rnd(-1, 1) * P.handWander * dt;
    s.vy = s.vy * drag + (P.handGravity + rnd(-1, 1) * P.handWander) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    const x = s.t / s.life;
    let a = P.handFade === 'flash' ? Math.min(1, (1 - x) * (0.6 + 2.5 * Math.exp(-x * 10))) : P.handFade === 'late' ? (x < 0.7 ? 1 : (1 - x) / 0.3) : 1 - x;
    a = clamp01(a * (1 - P.handTwinkle * (0.5 + 0.5 * Math.sin(T * 25 + s.seed * 60))) * P.handBright);
    if (a < 0.01) continue;
    const soft = P.handShape === 'soft';
    if (soft || def < 1) halos.push(s, a * (soft ? 1 : 1 - def));
    const sharp = a * def;
    if (soft || sharp < 0.01) continue;
    const b = Math.min(3, (sharp * 4) | 0), r = s.size * 2.5;
    if (P.handShape === 'streak') lines[b].push(s.x - s.vx * z, s.y - s.vy * z, s.x, s.y);
    else {
      if (P.handShape !== 'cross') rects[b].push(s);
      if (P.handShape !== 'dot') lines[b].push(s.x - r, s.y, s.x + r, s.y, s.x, s.y - r, s.x, s.y + r);
    }
  }
  for (let j = 0; j < halos.length; j += 2) {
    const s = halos[j], r = s.size * 3;
    lctx.globalAlpha = halos[j + 1];
    lctx.drawImage(softDot, s.x - r, s.y - r, 2 * r, 2 * r);
  }
  lctx.globalAlpha = 1;
  lctx.lineWidth = P.handShape === 'streak' ? P.handSize : 1;
  for (let b = 0; b < 4; b++) {
    const al = (b + 0.5) / 4;
    if (rects[b].length) {
      lctx.fillStyle = `rgba(0,255,0,${al})`;
      lctx.beginPath();
      rects[b].forEach((s) => lctx.rect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size));
      lctx.fill();
    }
    if (lines[b].length) {
      const L = lines[b];
      lctx.strokeStyle = `rgba(0,255,0,${al * (P.handShape === 'streak' ? 1 : 0.6)})`;
      lctx.beginPath();
      for (let k = 0; k < L.length; k += 4) { lctx.moveTo(L[k], L[k + 1]); lctx.lineTo(L[k + 2], L[k + 3]); }
      lctx.stroke();
    }
  }
}

function spawn(p) {
  p.seed = Math.random(); p.ra = randUnit(); p.ru = randUnit(); p.rr = Math.cbrt(Math.random());
  p.phase = rnd(0, TAU); p.spd = rnd(0.6, 1.4) * (Math.random() < 0.5 * P.chaos ? -1 : 1);
  p.age = 0; p.life = P.life * rnd(0.6, 1.4); p.tip = (Math.random() * 5) | 0; p.wisp = 0; p.px = null; p.cx = null;
}

function anchorOf(h) {
  let x = h.palm.x, y = h.palm.y, dx = 0, dy = 0;
  if (P.anchor === 'palm normal') { dx = h.n[0]; dy = h.n[1]; }
  else if (P.anchor === 'above palm') dy = -1;
  else if (P.anchor === 'pinch point') ({ x, y } = h.pinchPt);
  else if (P.anchor === 'index tip') { ({ x, y } = h.tips[1]); dx = h.point.x; dy = h.point.y; }
  else if (P.anchor === 'fingertips') {
    x = h.tips.reduce((s, t) => s + t.x, 0) / 5; y = h.tips.reduce((s, t) => s + t.y, 0) / 5;
    dx = h.up.x; dy = h.up.y;
  }
  return { x: x + (dx * P.hover + P.offsetX) * h.size, y: y + (dy * P.hover + P.offsetY) * h.size };
}

// hand height / x position → intensity, size, speed or hue
function mapped(h) {
  const out = { intensity: 1, size: 1, speed: 1, hue: 0 };
  [[P.heightTo, P.heightAmount, 1 - h.palm.y / height], [P.xTo, P.xAmount, h.palm.x / width]].forEach(([t, a, v]) => {
    if (t === 'off') return;
    const d = a * (v - 0.5) * 2;
    if (t === 'hue') out.hue += d * Math.PI; else out[t] *= Math.max(0, 1 + d);
  });
  return out;
}

function triggerNova(x, y) {
  if (x === undefined) { // key / button: at the first live ball, else screen center
    const o = orbs.find((o) => o.e > 0.05);
    x = o ? o.x : width / 2; y = o ? o.y : height / 2;
  }
  Object.assign(nova, { x, y, t0: T, s: P.novaStrength });
  orbs.forEach((o) => { if (Math.hypot(o.x - x, o.y - y) < o.r * 3 + 60) o.blast += P.novaExpand; });
  for (let i = 0; i < P.novaSparks; i++) addSpark(x, y, rnd(0, TAU), P.sparkSpeed * rnd(2, 5) + 100);
}

function addSpark(x, y, ang, sp) {
  if (sparks.length > 2500) return;
  sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: P.sparkLife * rnd(0.5, 1.5), size: P.sparkSize * rnd(0.5, 1.5), seed: Math.random() });
}

// --- shot: fist → open launches the hand's ball the way the palm faces; the camera frame's edge absorbs it
const absorbs = [];
function shoot(o, h) {
  const F = window.FRAME || { x: 0, y: 0, w: width, h: height };
  let dx = h.n[0], dy = h.n[1];
  if (Math.hypot(dx, dy) < 0.35) { dx = h.up.x; dy = h.up.y; } // palm faces the camera: go along the fingers
  const l = Math.hypot(dx, dy) || 1;
  dx /= l; dy /= l;
  const x0 = Math.min(Math.max(h.palm.x, F.x), F.x + F.w), y0 = Math.min(Math.max(h.palm.y, F.y), F.y + F.h);
  const tx = dx > 0 ? (F.x + F.w - x0) / dx : dx < 0 ? (F.x - x0) / dx : Infinity;
  const ty = dy > 0 ? (F.y + F.h - y0) / dy : dy < 0 ? (F.y - y0) / dy : Infinity;
  o.shot = { x0, y0, dx, dy, dist: Math.min(tx, ty), d: 0, t: 0, fly: true, nx: tx < ty ? Math.sign(dx) : 0, ny: tx < ty ? 0 : Math.sign(dy), r: P.shotSize * h.size };
  Object.assign(o, { x: x0, y: y0, r: o.shot.r, e: Math.max(o.e, 1), blast: 0 });
}

function stepShot(o, dt) {
  const s = o.shot;
  s.t += dt;
  if (s.fly) {
    s.d = Math.min(s.dist, s.d + P.shotSpeed * dt);
    o.x = s.x0 + s.dx * s.d; o.y = s.y0 + s.dy * s.d;
    o.e = 1; o.r = s.r;
    if (Math.random() < dt * 60) addSpark(o.x, o.y, Math.atan2(-s.dy, -s.dx) + rnd(-0.5, 0.5), P.sparkSpeed * rnd(0.2, 0.6)); // wake
    if (s.d >= s.dist) { // impact: glow runs along the wall, sparks skid along it
      s.fly = false; s.t = 0;
      const tx = -s.ny, ty = s.nx;
      absorbs.push({ x: o.x - s.nx * 4, y: o.y - s.ny * 4, tx, ty, t: 0 });
      for (let n = 0; n < P.shotSparks; n++) {
        const side = Math.random() < 0.5 ? 1 : -1, sp = P.sparkSpeed * rnd(0.8, 3);
        addSpark(o.x, o.y, Math.atan2(ty * side - s.ny * 0.3, tx * side - s.nx * 0.3) + rnd(-0.25, 0.25), sp);
      }
    }
  } else { // the edge swallows it
    const k = Math.min(1, s.t / P.shotAbsorb);
    o.r = s.r * (1 - k * k); o.e = 1 - k;
    if (k >= 1) { o.shot = null; o.e = 0; }
  }
}

function drawAbsorbs(dt) {
  const F = window.FRAME || { w: width, h: height };
  for (let i = absorbs.length - 1; i >= 0; i--) {
    const a = absorbs[i];
    a.t += dt;
    const k = a.t / Math.max(0.2, P.shotAbsorb * 1.5);
    if (k >= 1) { absorbs.splice(i, 1); continue; }
    const half = (0.1 + 0.9 * Math.sqrt(k)) * P.shotSpread * Math.min(F.w, F.h) * 0.5, al = (1 - k) * (1 - k);
    for (const [wid, f] of [[6, 0.35], [1.5, 1]]) {
      lctx.strokeStyle = `rgba(255,0,0,${al * f})`;
      lctx.lineWidth = wid;
      lctx.beginPath();
      lctx.moveTo(a.x - a.tx * half, a.y - a.ty * half);
      lctx.lineTo(a.x + a.tx * half, a.y + a.ty * half);
      lctx.stroke();
    }
  }
}

function stepMagic(hs, g, dt) {
  T += dt;
  const merged = hs.length === 2 && P.facingAction.includes('merge') ? g.facing : 0;
  const idleBall = P.idle === 'ball';
  hueOffset = 0;

  // --- balls. idle = ball: always on at the anchor (old behavior). Otherwise a ball only forms
  // on a pinch (at the pinch point) or between the hands when the palms face each other.
  orbs.forEach((o, i) => {
    const h = hs[i];
    o.hand = h || null;
    if (o.shot) { stepShot(o, dt); return; } // a shot ball ignores its hand until the edge swallows it
    let te = 0;
    if (h) {
      const m = mapped(h);
      if (i === 0) hueOffset = m.hue;
      let tx, ty, r;
      if (idleBall) {
        ({ x: tx, y: ty } = anchorOf(h));
        r = P.radius * h.size * Math.max(0.1, 1 + P.spreadToSize * (h.open - 0.6) * 1.5) * (1 - P.pinchCondense * h.pinch * 0.8);
        te = 1 - P.fistDim * (1 - sstep(0.1, 0.6, h.open));
      } else {
        tx = h.pinchPt.x; ty = h.pinchPt.y - P.pinchLift * h.size;
        r = P.pinchRadius * h.size * (0.4 + 0.6 * h.pinch);
        te = P.pinchRadius > 0 ? sstep(0.2, 0.8, h.pinch) : 0;
      }
      r *= m.size; te *= m.intensity;
      if (merged > 0) {
        const [A, B] = [hs[0].palm, hs[1].palm];
        if (i === 0) {
          tx += ((A.x + B.x) / 2 - tx) * merged; ty += ((A.y + B.y) / 2 - ty) * merged;
          r += (Math.max(idleBall ? r : 0, P.mergeGrow * Math.hypot(A.x - B.x, A.y - B.y)) - r) * merged;
          te += (Math.max(te, m.intensity) - te) * merged;
        } else te *= 1 - merged;
      }
      if (o.e < 0.02) { o.x = tx; o.y = ty; o.r = r; } // appear in place, don't fly in from the old spot
      const k = 1 - Math.pow(P.follow * 0.5, dt * 60);
      o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
      o.r += (r - o.r) * Math.min(1, dt * 8);
      o.speed = m.speed;
      // stir: fingertip motion relative to the palm, near a ball, spins it
      const mm = mem[i], rel = { x: h.tips[1].x - h.palm.x, y: h.tips[1].y - h.palm.y };
      if (mm.rel) {
        const v = Math.hypot(rel.x - mm.rel.x, rel.y - mm.rel.y) / dt / h.size;
        orbs.forEach((q) => { if (q.e > 0.05 && Math.hypot(h.tips[1].x - q.x, h.tips[1].y - q.y) < q.r * 2) q.spin = Math.max(q.spin, Math.min(4, P.stir * v * 0.3)); });
      }
      mm.rel = rel;
      // fist → open quickly: shoot (or nova); pinch release: nova
      if (h.open < 0.25) mm.fistAt = T;
      const at = o.e > 0.1 ? o : h.palm; // no ball → burst from the palm
      if (h.open > 0.75 && T - (mm.fistAt ?? -9) < 0.6) {
        mm.fistAt = -9;
        if (P.openAction === 'shoot') { if (g.facing < 0.3) shoot(o, h); } // palms facing: the ball between the hands wins
        else if (P.openAction === 'nova') triggerNova(at.x, at.y);
      }
      if (h.pinch > 0.8) mm.pinched = true;
      else if (h.pinch < 0.3 && mm.pinched) { mm.pinched = false; if (P.novaTrigger === 'pinch release') triggerNova(at.x, at.y); }
    } else mem[i] = {};
    o.e += (te - o.e) * Math.min(1, dt * 5);
    o.blast *= Math.exp(-dt * (1 + 4 * P.containment)); // containment pulls a blown-out ball back
    o.spin *= Math.exp(-dt * 1.5);
  });
  if (P.pointAction.includes('nova') && g.pointing > 0.5 && !wasPointing) {
    const [A, B] = [hs[0].tips[1], hs[1].tips[1]];
    triggerNova((A.x + B.x) / 2, (A.y + B.y) / 2);
  }
  wasPointing = g.pointing > 0.5;

  // --- trails: fade last frame instead of clearing
  lctx.globalCompositeOperation = 'destination-out';
  lctx.fillStyle = `rgba(0,0,0,${1 - P.trail})`;
  lctx.fillRect(0, 0, layer.width, layer.height);
  lctx.globalCompositeOperation = 'lighter';
  const segs = [[], [], [], []]; // line segments bucketed by brightness: 4 stroke calls instead of thousands
  const seg = (a, x0, y0, x1, y1) => { if (a > 0.01) segs[Math.min(3, (a * 4) | 0)].push(x0, y0, x1, y1); };

  drawAbsorbs(dt);

  // --- idle hands: flickering embers on the joints, a glow in the palm, sparks drifting off.
  // Fades out as that hand's ball forms (pinch / palms facing).
  if (P.idle === 'hand sparks') {
    const keep = (1 - P.trail) * 1.5; // trails accumulate a still ember to ~1/(1-trail); cancel that out
    if (emberDotDef !== P.emberDefinition) { emberDot = makeDot(P.emberDefinition); emberDotDef = P.emberDefinition; }
    const ft = T * P.flickerSpeed, pts = emberPoints();
    hs.forEach((h, i) => {
      const s = 1 - clamp01(Math.max(merged, orbs[i].e));
      if (s < 0.02) { mem[i].pp = null; return; }
      pts.forEach((k, j) => {
        const p = h.k[k];
        const fl = 1 - P.flicker * (0.5 + 0.5 * Math.sin(ft * (9 + j * 1.7) + j * 2.3 + i * 5) * Math.sin(ft * 4.1 + j * 0.7));
        const r = P.emberSize * (0.6 + 0.4 * fl), jx = rnd(-1, 1) * P.emberJitter, jy = rnd(-1, 1) * P.emberJitter;
        lctx.globalAlpha = clamp01(P.emberGlow * s * fl * keep);
        lctx.drawImage(emberDot, p.x + jx - r, p.y + jy - r, 2 * r, 2 * r);
      });
      if (P.palmGlow > 0) {
        const r = P.palmGlowSize * h.size;
        lctx.globalAlpha = clamp01(P.palmGlow * s * keep * (1 - P.palmPulse * (0.5 + 0.5 * Math.sin(T * 3 + i))));
        lctx.drawImage(softDot, h.palm.x - r, h.palm.y - r, 2 * r, 2 * r);
      }
      lctx.globalAlpha = 1;
      handSparks(h, i, s, dt);
    });
  }
  drawHandSparks(dt); // always: sparks already in flight finish when a ball forms

  // --- ball particles
  while (parts.length < P.count) { const p = {}; spawn(p); parts.push(p); }
  parts.length = Math.min(parts.length, P.count);
  const two = hs.length === 2 && merged < 0.5;
  const G = unit3(Math.sin(P.axisTilt), Math.cos(P.axisTilt), 0.25);
  const ch = P.chaos, ts = T * P.turbSpeed;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], o = orbs[two ? i & 1 : 0];
    p.age += dt;
    if (p.age > p.life && !p.wisp) spawn(p);
    if (p.cx === null) { p.cx = o.x; p.cy = o.y; }
    const kc = 1 - Math.pow(Math.min(0.98, P.follow * (0.6 + 0.6 * p.seed)), dt * 60);
    p.cx += (o.x - p.cx) * kc; p.cy += (o.y - p.cy) * kc;
    p.phase += dt * P.orbitSpeed * p.spd * o.speed * (1 + o.spin);
    // orbit plane: axis blends shared axis G → this particle's random axis by chaos
    const ax = unit3(G[0] + (p.ra[0] - G[0]) * ch, G[1] + (p.ra[1] - G[1]) * ch, G[2] + (p.ra[2] - G[2]) * ch);
    const u = unit3(ax[1] * p.ru[2] - ax[2] * p.ru[1], ax[2] * p.ru[0] - ax[0] * p.ru[2], ax[0] * p.ru[1] - ax[1] * p.ru[0]);
    const w = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
    const c = Math.cos(p.phase), s = Math.sin(p.phase);
    const vx = u[0] * c + w[0] * s, vy = u[1] * c + w[1] * s, vz = u[2] * c + w[2] * s;
    const R = o.r * (p.rr + (1 - p.rr) * P.shell) * (1 + P.pulse * Math.sin(T * P.pulseSpeed + p.seed * 2)) * (1 + o.blast);
    const wob = (P.turbulence + (1 - P.containment) * 0.35) * o.r;
    let x = p.cx + vx * R + wob * Math.sin(p.seed * 91 + ts * 1.7) * Math.sin(p.seed * 37 + ts * 1.13);
    let y = p.cy + vy * R + wob * Math.sin(p.seed * 53 + ts * 1.31) * Math.cos(p.seed * 17 + ts * 0.87);
    let a = o.e * (1 - P.depthFade * (0.5 - 0.5 * vz)) * sstep(0, 0.25, p.age) * sstep(p.life, p.life - 0.4, p.age);
    // newborn: travel from the source (fingertip / palm / center) into the orbit along a bent path
    if (p.age < P.gather && P.emitFrom !== 'shell') {
      const h = hs[two ? i & 1 : i % hs.length];
      const src = !h || P.emitFrom === 'center' ? { x: p.cx, y: p.cy } : P.emitFrom === 'palm' ? h.palm : h.tips[p.tip];
      const k = sstep(0, P.gather, p.age), bend = Math.sin(k * Math.PI) * (p.seed - 0.5) * 0.8;
      const mx = x - src.x, my = y - src.y;
      x = src.x + mx * k - my * bend; y = src.y + my * k + mx * bend;
      a = o.e * (0.4 + 0.6 * k);
    }
    // escaped wisps
    if (p.wisp > 0) {
      p.wvy -= P.wispRise * dt; p.wvx += Math.sin(T * 3 + p.seed * 20) * 40 * dt;
      p.wx += p.wvx * dt; p.wy += p.wvy * dt;
      x = p.wx; y = p.wy; a *= p.wisp;
      p.wisp -= dt / P.wispLife;
      if (p.wisp <= 0) { spawn(p); continue; }
    } else if (Math.random() < P.leak * (1 - P.containment) * dt) {
      p.wisp = 1; p.wx = x; p.wy = y; p.wvx = (x - p.cx) * 1.5; p.wvy = (y - p.cy) * 1.5;
    }
    if (p.px !== null) seg(a, p.px, p.py, x, y);
    p.px = x; p.py = y;
  }

  // --- palms facing: threads streaming palm to palm
  const nb = hs.length === 2 && P.facingAction.includes('bridge') ? Math.round(P.bridgeDensity * 300 * g.facing) : 0;
  while (strands.length < nb) strands.push({ s: Math.random(), v: rnd(0.3, 0.9) * (Math.random() < 0.5 ? -1 : 1), ph: rnd(0, TAU), amp: rnd(-1, 1), px: null });
  strands.length = nb;
  if (nb) {
    const A = hs[0].palm, B = hs[1].palm, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
    for (const st of strands) {
      st.s += st.v * dt;
      if (st.s > 1 || st.s < 0) { st.s = (st.s + 1) % 1; st.px = null; }
      const env = Math.sin(st.s * Math.PI);
      const off = env * L * 0.25 * P.bridgeWaviness * st.amp * Math.sin(st.ph + T * 2 + st.s * 6);
      const x = A.x + dx * st.s - (dy / L) * off, y = A.y + dy * st.s + (dx / L) * off;
      if (st.px !== null) seg(env * g.facing * 0.9, st.px, st.py, x, y);
      st.px = x; st.py = y;
    }
  }

  lctx.lineWidth = P.lineWidth;
  lctx.lineCap = 'round';
  segs.forEach((arr, b) => {
    if (!arr.length) return;
    lctx.strokeStyle = `rgba(255,0,0,${((b + 0.5) / 4) * 0.6})`;
    lctx.beginPath();
    for (let j = 0; j < arr.length; j += 4) { lctx.moveTo(arr[j], arr[j + 1]); lctx.lineTo(arr[j + 2], arr[j + 3]); }
    lctx.stroke();
  });

  // --- index fingers pointing at each other: crackling arc
  if (g.pointing > 0.05 && P.pointAction.includes('arc')) {
    const A = hs[0].tips[1], B = hs[1].tips[1], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
    lctx.strokeStyle = `rgba(0,255,0,${0.7 * g.pointing})`;
    lctx.lineWidth = P.lineWidth * 1.5;
    lctx.beginPath();
    for (let n = 0; n < P.arcStrands; n++) {
      lctx.moveTo(A.x, A.y);
      for (let j = 1; j < 14; j++) {
        const t = j / 14, jit = rnd(-1, 1) * P.arcJitter * L * 0.12 * Math.sin(t * Math.PI);
        lctx.lineTo(A.x + dx * t - (dy / L) * jit, A.y + dy * t + (dx / L) * jit);
      }
      lctx.lineTo(B.x, B.y);
    }
    lctx.stroke();
    // spark lines shed hand sparks (hand palette), at the tips and along the lines
    const shed = (x, y, sp) => { const a = rnd(0, TAU); addHandSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp); };
    if (Math.random() < g.pointing * dt * 40) [A, B].forEach((q) => shed(q.x, q.y, P.handSparkSpeed * rnd(1, 3)));
    const want = g.pointing * dt * 60;
    for (let n = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0); n > 0; n--) {
      const t = Math.random();
      shed(A.x + dx * t, A.y + dy * t, P.handSparkSpeed * rnd(0.3, 1.5));
    }
  }

  // --- sparks
  orbs.forEach((o) => {
    if (o.e < 0.05) return;
    const want = P.sparkRate * o.e * dt;
    for (let n = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0); n > 0; n--) {
      const ang = rnd(0, TAU), sp = P.sparkSpeed * rnd(0.3, 1.2);
      if (P.sparkFrom === 'core') addSpark(o.x, o.y, ang, sp);
      else if (P.sparkFrom === 'fingertips' && o.hand) { const t = o.hand.tips[(Math.random() * 5) | 0]; addSpark(t.x, t.y, ang, sp); }
      else addSpark(o.x + Math.cos(ang) * o.r, o.y + Math.sin(ang) * o.r, ang, sp);
    }
  });
  const dots = [[], [], [], []], drag = Math.exp(-P.sparkDrag * dt);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.t += dt;
    if (s.t > s.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
    s.vx *= drag; s.vy = s.vy * drag + P.sparkGravity * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    const a = (1 - s.t / s.life) * (1 - P.twinkle * (0.5 + 0.5 * Math.sin(T * 25 + s.seed * 60)));
    if (a > 0.01) dots[Math.min(3, (a * 4) | 0)].push(s);
  }
  dots.forEach((arr, b) => {
    if (!arr.length) return;
    const al = (b + 0.5) / 4;
    lctx.fillStyle = `rgba(255,0,0,${al})`;
    lctx.beginPath();
    arr.forEach((s) => lctx.rect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size));
    lctx.fill();
    lctx.strokeStyle = `rgba(255,0,0,${al * 0.6})`; // four-point star glints
    lctx.lineWidth = 1;
    lctx.beginPath();
    arr.forEach((s) => {
      if (s.size < 1.2) return;
      const l = s.size * 2.5;
      lctx.moveTo(s.x - l, s.y); lctx.lineTo(s.x + l, s.y); lctx.moveTo(s.x, s.y - l); lctx.lineTo(s.x, s.y + l);
    });
    lctx.stroke();
  });
}
