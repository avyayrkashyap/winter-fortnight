// decor.js: the page frame. Lays out the camera frame (window.FRAME: used by hands.js, sketch.js, magic.frag),
// draws a thin gilt double frame with corner flourishes and a crescent keystone (SVG, rebuilt on resize),
// a sparse star field around it, the hint, and the hand-color picker badge on the frame's bottom edge.
// Exposes initDecor() (after initControls) and updateDecor(hands) (each frame).
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const GOLD = '#e9c97b';
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  let seed = 1;
  const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

  // real camera size (p5 reports a 300x150 placeholder until the stream starts)
  const camAspect = () => { const v = window.video?.elt; return v?.videoWidth ? v.videoWidth / v.videoHeight : 0; };

  // camera frame: below the title, above the picker badge, roughly the camera's shape
  function layout() {
    const W = innerWidth, H = innerHeight;
    if (P.decor === false) { window.FRAME = { x: 0, y: 0, w: W, h: H, r: 0 }; return; }
    const vm = Math.min(W, H) / 100;
    const top = $('title').getBoundingClientRect().bottom + Math.max(5 * vm, 30); // room for the crescent keystone
    const bottom = H - Math.max(7 * vm, 44);
    const side = Math.max(8 * vm, 20);
    let w = W - 2 * side, h = bottom - top;
    const a = camAspect() || (W < H ? 3 / 4 : 4 / 3); // until the camera reports its size; phones' front cameras are portrait
    const fa = Math.min(Math.max(w / h, a * 0.6), a * 1.25); // portrait screens crop the camera's sides rather than shrink
    if (w / h > fa) w = h * fa; else h = w / fa;
    const F = (window.FRAME = { x: (W - w) / 2, y: top + (bottom - top - h) * 0.3, w, h, r: Math.max(6, vm) });
    Object.assign($('frame').style, { left: `${F.x}px`, top: `${F.y}px`, width: `${F.w}px`, height: `${F.h}px`, borderRadius: `${F.r}px` });
    Object.assign($('hint').style, { top: `${F.y + Math.max(18, 3 * vm)}px` });
    Object.assign($('palette').style, { top: `${F.y + F.h}px` });
  }

  // corner flourish, drawn for the top-left corner (frame corner at 0,0) and mirrored to the others
  function corner(g, o, L) {
    const s = { fill: 'none', stroke: GOLD, 'stroke-linecap': 'round' };
    el('path', { ...s, d: `M${-o},${L} L${-o},${-o} L${L},${-o}`, 'stroke-width': 1.4 }, g);           // bracket along both edges
    el('path', { ...s, d: `M${-o},${L * 0.45} Q${-o * 2.4},${-o * 2.4} ${L * 0.45},${-o}`, 'stroke-width': 1 }, g); // sweep tying the arms
    el('path', { d: `M${-o},${-o - 5} l5,5 l-5,5 l-5,-5 Z`, fill: GOLD }, g);                            // diamond on the corner
    el('circle', { cx: -o, cy: L + 4, r: 1.6, fill: GOLD }, g);
    el('circle', { cx: L + 4, cy: -o, r: 1.6, fill: GOLD }, g);
  }

  function buildOrnaments() {
    const W = innerWidth, H = innerHeight, F = window.FRAME, vm = Math.min(W, H) / 100;
    seed = 7;
    const svg = el('svg', { id: 'ornaments', viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' });
    const old = $('ornaments');
    if (old) old.replaceWith(svg); else $('frame').after(svg);
    if (P.decor === false) return;
    const glow = el('filter', { id: 'gilt', x: '-20%', y: '-20%', width: '140%', height: '140%' }, el('defs', {}, svg));
    el('feGaussianBlur', { stdDeviation: 1.6, result: 'b' }, glow);
    const m = el('feMerge', {}, glow);
    el('feMergeNode', { in: 'b' }, m);
    el('feMergeNode', { in: 'SourceGraphic' }, m);

    // sparse stars around the frame
    const stars = el('g', {}, svg);
    for (let i = 0; i < 90; i++) {
      const x = rand(0, W), y = rand(0, H);
      if (x > F.x - 24 && x < F.x + F.w + 24 && y > F.y - 24 && y < F.y + F.h + 24) continue;
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: rand(0.4, 1.1).toFixed(2), fill: rand() < 0.75 ? '#ffffff' : GOLD, opacity: rand(0.25, 0.8).toFixed(2) }, stars);
    }

    const g = el('g', { filter: 'url(#gilt)' }, svg);
    const o = Math.max(9, 1.4 * vm), L = Math.max(36, 7 * vm);
    for (const [cx, cy, sx, sy] of [[F.x, F.y, 1, 1], [F.x + F.w, F.y, -1, 1], [F.x, F.y + F.h, 1, -1], [F.x + F.w, F.y + F.h, -1, -1]]) {
      corner(el('g', { transform: `translate(${cx},${cy}) scale(${sx},${sy})` }, g), o, L);
    }
    // crescent keystone on the top edge, with fine rules running out from it
    const kx = F.x + F.w / 2, ky = F.y - o, R = Math.max(7, 1.3 * vm), rule = Math.min(F.w * 0.18, 140);
    el('path', { d: `M${kx + R * 0.35},${ky - R} A${R},${R} 0 1 0 ${kx + R * 0.35},${ky + R} A${R * 1.25},${R * 1.25} 0 0 1 ${kx + R * 0.35},${ky - R} Z`, fill: GOLD }, g);
    for (const d of [-1, 1]) {
      el('path', { d: `M${kx + d * (R + 8)},${ky} L${kx + d * (R + 8 + rule)},${ky}`, stroke: GOLD, 'stroke-width': 1, 'stroke-linecap': 'round', opacity: 0.8 }, g);
      el('circle', { cx: kx + d * (R + 14 + rule), cy: ky, r: 1.6, fill: GOLD }, g);
    }
  }

  // hand color picker: P.handColor, kept in sync with the dev panel
  function picker() {
    const nav = $('palette');
    const btns = Object.entries(HAND_PALETTES).map(([name, [core, glow, edge]]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = name[0].toUpperCase() + name.slice(1);
      b.setAttribute('aria-label', b.title);
      b.style.setProperty('--core', core); b.style.setProperty('--glow', glow); b.style.setProperty('--edge', edge);
      b.onclick = () => { set(name); if (!DEV) localStorage.setItem('hexed-hand-color', name); };
      nav.appendChild(b);
      return [name, b];
    });
    const label = nav.appendChild(nav.querySelector('span')); // name of the chosen color, after the dots
    const mark = () => {
      btns.forEach(([n, b]) => b.setAttribute('aria-pressed', n === P.handColor));
      label.textContent = P.handColor[0].toUpperCase() + P.handColor.slice(1);
    };
    const set = (name) => { // in dev, go through the panel so it shows + autosaves
      const c = gui?.controllersRecursive().find((c) => c.property === 'handColor');
      if (c) c.setValue(name); else P.handColor = name;
      mark();
    };
    if (!DEV) { const s = localStorage.getItem('hexed-hand-color'); if (s in HAND_PALETTES) P.handColor = s; }
    gui?.onChange((e) => { if (e.property === 'handColor') mark(); if (e.property === 'decor') relayout(); });
    mark();
  }

  function relayout() {
    $('decor').classList.toggle('off', P.decor === false);
    layout();
    buildOrnaments();
  }

  let seen = false, firstSeen = 0, aspect = 0;
  window.updateDecor = (hs) => {
    const a = camAspect();
    if (a !== aspect) { aspect = a; relayout(); } // camera size arrives after load
    if (seen) {
      if (performance.now() - firstSeen > 12000) $('hint').classList.add('faded');
      return;
    }
    if (!hs.length) return;
    seen = true; firstSeen = performance.now();
    $('hint').textContent = 'Pinch, face your palms together, or point your fingertips at each other';
  };

  window.initDecor = () => {
    picker();
    relayout();
    document.fonts.ready.then(relayout); // the title's height changes once its font loads
    let t;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(relayout, 150); });
  };
})();
