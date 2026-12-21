// Hands: ml5 handPose tracking, palm normals, gestures, debug overlay, and a mouse stand-in ('m').
// All positions are SCREEN px using a cover fit, which matches how the shader samples the video.
// Globals exposed: preloadHands, setupHands, getHands, gestures, drawHandDebug, handsKeyPressed, video.
(() => {
  const SMOOTH = 0.5;               // per-frame lerp toward new keypoints/normal: lower = smoother but laggier
  const OPEN_RANGE = [0.5, 1.0];    // mean tip-to-palm / hand size: fist .. open
  const PINCH_RANGE = [0.4, 0.15];  // thumb-index / hand size: apart .. touching
  // MediaPipe keypoint indices: 0 wrist, 5 index_mcp, 9 middle_mcp, 17 pinky_mcp
  const TIPS = [4, 8, 12, 16, 20];  // thumb, index, middle, ring, pinky tips

  let model, raw = [];              // latest ml5 results
  const tracked = [null, null];     // per slot: { k: 21 smoothed {x,y} screen px, n: smoothed unit normal }
  let mouseMode = false, fakeMode = 0, fakePoint = false, mouseDown = false; // fakeMode: 0 one hand, 1 two facing, 2 two palms up

  const d = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
  const norm3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
  const step = (a, b, x) => { const t = constrain((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  window.video = null;
  window.preloadHands = () => { model = ml5.handPose({ maxHands: 2, flipped: true }); };
  window.setupHands = () => {
    window.video = createCapture(VIDEO, { flipped: true }); // mirrors the texture; ml5 flipped mirrors keypoints
    video.hide();
    model.detectStart(video, (r) => (raw = r));
    drawingContext.canvas.addEventListener('pointerdown', () => (mouseDown = true)); // GUI clicks never reach the canvas
    addEventListener('pointerup', () => (mouseDown = false));
  };

  // ml5 result -> { k: screen px, n: unit palm normal out of the palm (x right, y down, z away from camera) }
  function live(h) {
    // video is cover-fit into the camera frame (decor.js FRAME; full screen when decor is off), same as magic.frag
    const F = window.FRAME || { x: 0, y: 0, w: width, h: height };
    const vw = video.width, vh = video.height, s = Math.max(F.w / vw, F.h / vh);
    const [w, i, p] = [0, 5, 17].map((j) => h.keypoints3D[j]);
    const a = [i.x - w.x, i.y - w.y, i.z - w.z], b = [p.x - w.x, p.y - w.y, p.z - w.z];
    // ml5 1.5.1 (tfjs runtime) flips the input image itself, so 2D, 3D and handedness all live in the mirrored frame and
    // labels match the user's real hands. There a right palm facing the camera gives cross(index-wrist, pinky-wrist) = +z
    // (away), hence -1 for 'Right'. Derived from the ml5 source, not seen on a live camera: P.flipNormal is the calibration knob.
    const sign = (h.handedness === 'Right' ? -1 : 1) * (P.flipNormal ? -1 : 1);
    return {
      k: h.keypoints.map((q) => ({ x: (q.x - vw / 2) * s + F.x + F.w / 2, y: (q.y - vh / 2) * s + F.y + F.h / 2 })),
      n: norm3([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]).map((c) => c * sign),
    };
  }

  // Mouse stand-in. Open hand layout in hand sizes: wrist at origin, +y toward fingers, +x toward thumb.
  const OPEN = [[0, 0], [.25, .2], [.45, .4], [.6, .6], [.72, .8], [.3, .95], [.35, 1.35], [.38, 1.6], [.4, 1.8],
    [0, 1], [0, 1.45], [0, 1.72], [0, 1.95], [-.27, .95], [-.32, 1.35], [-.35, 1.6], [-.37, 1.8],
    [-.5, .85], [-.6, 1.15], [-.65, 1.33], [-.7, 1.5]];
  const PC = [0, 5, 17].reduce((c, j) => [c[0] + OPEN[j][0] / 3, c[1] + OPEN[j][1] / 3], [0, 0]); // palm centroid

  // mir = 1: thumb toward screen right (left hand); -1 mirrors it. Palm lands on (cx, mouseY).
  function fake(cx, mir, nx, ny) {
    const S = 0.2 * height;
    const sx = fakeMode === 1 ? 0.4 : 1; // ponytail: edge-on palms faked by squashing the hand sideways, no real 3D pose
    const L = OPEN.map((q) => [...q]);
    const fist = keyIsDown(88); // x
    if (fist || fakePoint) {
      for (const m of fist ? [5, 9, 13, 17] : [9, 13, 17]) // fold pip, dip, tip down over the palm
        [0.25, 0.1, -0.15].forEach((dy, j) => (L[m + 1 + j] = [L[m][0], L[m][1] + dy]));
      L.splice(2, 3, [.35, .4], [.2, .5], [-.05, .55]); // thumb tucked across, clear of the index tip (no false pinch)
      if (!fist) [0.4, 0.65, 0.85].forEach((dx, j) => (L[6 + j] = [L[5][0] + dx, L[5][1]])); // index straight, toward the other hand
    }
    if (mouseDown) { L[4] = [...L[8]]; L[3] = [(L[3][0] + L[7][0]) / 2, (L[3][1] + L[7][1]) / 2]; } // thumb tip onto index tip
    return {
      k: L.map(([x, y]) => ({ x: cx + (x - PC[0]) * S * sx * mir, y: mouseY - (y - PC[1]) * S })),
      n: norm3([nx * mir, ny, 0.3]),
    };
  }

  function fakeHands() {
    if (fakeMode === 0) return [fake(mouseX, mouseX > width / 2 ? -1 : 1, 0, -1)]; // palm up
    const x0 = Math.min(mouseX, width - mouseX), [nx, ny] = fakeMode === 1 ? [0.9, -0.3] : [0, -1];
    return [fake(x0, 1, nx, ny), fake(width - x0, -1, nx, ny)];
  }

  function makeHand({ k: sk, n }) {
    const k = sk.map((p) => ({ x: p.x, y: p.y })); // copy so callers can't corrupt the smoothing state
    const palm = { x: (k[0].x + k[5].x + k[17].x) / 3, y: (k[0].y + k[5].y + k[17].y) / 3 };
    const size = Math.max(d(k[0], k[9]), 1e-3);
    const tips = TIPS.map((i) => k[i]);
    const spread = tips.reduce((s, t) => s + d(t, palm), 0) / 5;
    return {
      k, n: [...n], palm, size, tips,
      open: map(spread / size, OPEN_RANGE[0], OPEN_RANGE[1], 0, 1, true),
      pinch: map(d(k[4], k[8]) / size, PINCH_RANGE[0], PINCH_RANGE[1], 0, 1, true),
      up: unit(k[9].x - k[0].x, k[9].y - k[0].y),
      point: unit(k[8].x - k[5].x, k[8].y - k[5].y),
      straight: d(k[5], k[8]) / Math.max(d(k[5], k[6]) + d(k[6], k[7]) + d(k[7], k[8]), 1e-3),
      pinchPt: { x: (k[4].x + k[8].x) / 2, y: (k[4].y + k[8].y) / 2 },
    };
  }

  window.getHands = () => {
    const src = mouseMode ? fakeHands() : raw.slice(0, 2).map(live);
    // ponytail: slots follow wrist-x order, so slot 0 jumps hands when one drops out; nearest-previous matching if that shows
    src.sort((a, b) => a.k[0].x - b.k[0].x);
    return [0, 1].flatMap((s) => {
      const h = src[s], t = tracked[s];
      if (!h) { tracked[s] = null; return []; }
      if (!t) tracked[s] = h; // snap on appear (h is built fresh every frame)
      else {
        t.k.forEach((p, i) => { p.x = lerp(p.x, h.k[i].x, SMOOTH); p.y = lerp(p.y, h.k[i].y, SMOOTH); });
        t.n = norm3(t.n.map((c, i) => lerp(c, h.n[i], SMOOTH)));
      }
      return [makeHand(tracked[s])];
    });
  };

  window.gestures = (hs) => {
    const g = { facing: 0, pointing: 0 };
    if (hs.length < 2) return g;
    const [L, R] = hs;
    // how squarely both hands aim their vector at each other along u (unit L→R); the worse of the two
    const mutual = (vL, vR, u) => Math.min(vL.x * u.x + vL.y * u.y, -(vR.x * u.x + vR.y * u.y));
    if (P.facingAction !== 'off') {
      const f = mutual({ x: L.n[0], y: L.n[1] }, { x: R.n[0], y: R.n[1] }, unit(R.palm.x - L.palm.x, R.palm.y - L.palm.y));
      g.facing = step(P.facingThreshold - 0.15, P.facingThreshold + 0.15, f);
    }
    if (P.pointAction !== 'off') {
      const [a, b] = [L.tips[1], R.tips[1]];
      const p = mutual(L.point, R.point, unit(b.x - a.x, b.y - a.y));
      g.pointing = step(P.pointThreshold - 0.1, P.pointThreshold + 0.05, p) * step(0.8, 0.92, Math.min(L.straight, R.straight));
    }
    return g;
  };

  const arrow = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    line(x1, y1, x2, y2);
    for (const s of [-1, 1]) line(x2, y2, x2 - 12 * Math.cos(a + s * 0.5), y2 - 12 * Math.sin(a + s * 0.5));
  };

  window.drawHandDebug = (hs, g) => {
    push();
    for (const h of hs) {
      noStroke();
      fill(0, 255, 0);
      h.k.forEach((p) => circle(p.x, p.y, 6));
      fill(255, 0, 255);
      h.tips.forEach((p) => circle(p.x, p.y, 10));
      const t = h.tips[1], r = 3 * h.size; // index pointing ray, brighter when straight
      stroke(255, 220, 0, 60 + 195 * h.straight);
      strokeWeight(1.5);
      line(t.x, t.y, t.x + h.point.x * r, t.y + h.point.y * r);
      stroke(0, 255, 255); // palm normal: arrow = n.xy, palm disc filled when the palm faces the camera (n.z < 0)
      strokeWeight(3);
      arrow(h.palm.x, h.palm.y, h.palm.x + h.n[0] * 1.5 * h.size, h.palm.y + h.n[1] * 1.5 * h.size);
      h.n[2] < 0 ? fill(0, 255, 255) : noFill();
      circle(h.palm.x, h.palm.y, 16);
    }
    const f2 = (v) => v.toFixed(2).padStart(5);
    const lines = [
      `${mouseMode ? `mouse: ${['1 hand', '2 facing', '2 palms up'][fakeMode]}${fakePoint ? ' +point' : ''}` : 'camera'}` +
        `  hands ${hs.length}  fps ${frameRate().toFixed(0)}`,
      ...hs.map((h, i) => `${'LR'[i]} open${f2(h.open)} pinch${f2(h.pinch)} nz${f2(h.n[2])} straight${f2(h.straight)}`),
      `facing${f2(g.facing)}  pointing${f2(g.pointing)}`,
      'm mouse  2 hands  f point  x fist  click pinch',
    ];
    noStroke();
    fill(0, 160);
    rect(0, 0, 400, lines.length * 18 + 12);
    fill(255);
    textFont('monospace');
    textSize(13);
    textAlign(LEFT, TOP);
    lines.forEach((s, i) => text(s, 10, 8 + i * 18));
    pop();
  };

  window.handsKeyPressed = (key) => {
    if (key === 'm') mouseMode = !mouseMode;
    if (key === '2') fakeMode = (fakeMode + 1) % 3;
    if (key === 'f') fakePoint = !fakePoint;
  };
})();
