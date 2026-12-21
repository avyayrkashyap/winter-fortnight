// Hexed Hands. Run: python3 -m http.server 8000, open http://localhost:8000 in Chrome/Safari (loadShader needs http; camera needs a real browser)
// Control panel shows on localhost or with ?dev in the URL.
// Pipeline: hands.js (tracking + gestures) → magic.js (particles → heat layer) → magic.frag (color, bloom, core, nova, webcam composite)
// Keys: n nova · h hide panel · d debug · m mouse mode (2 / f / x / click: see hands.js)

let sh, fx;

function preload() {
  preloadHands();
  sh = loadShader('magic.vert?' + Date.now(), 'magic.frag?' + Date.now()); // cache-bust, see index.html
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1); // shader px == canvas px, and 4x fewer fragments on retina
  fx = createGraphics(width, height, WEBGL);
  fx.noStroke();
  setupHands();
  initMagic();
  initControls(() => triggerNova());
}

function draw() {
  const dt = Math.min(deltaTime / 1000, 0.05);
  const hs = getHands();
  const g = gestures(hs);
  stepMagic(hs, g, dt);

  const vw = video.width || width, vh = video.height || height, s = Math.max(width / vw, height / vh);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const [o0, o1] = orbs;
  fx.shader(sh); // must precede setUniform
  sh.setUniform('u_video', video);
  sh.setUniform('u_magic', layer);
  sh.setUniform('u_resolution', [width, height]);
  sh.setUniform('u_videoScale', [width / (vw * s), height / (vh * s)]);
  sh.setUniform('u_floor', Math.min(Math.floor(0.5 / (1 - P.trail)) + 1, 255) / 255); // alpha that 8-bit fading can never remove
  sh.setUniform('u_time', T);
  sh.setUniform('u_showVideo', P.showVideo ? 1 : 0);
  sh.setUniform('u_videoDim', P.videoDim);
  sh.setUniform('u_core', rgb(P.core));
  sh.setUniform('u_glow', rgb(P.glow));
  sh.setUniform('u_edge', rgb(P.edge));
  const hp = HAND_PALETTES[P.handColor] || HAND_PALETTES.magenta;
  sh.setUniform('u_hCore', rgb(hp[0]));
  sh.setUniform('u_hGlow', rgb(hp[1]));
  sh.setUniform('u_hEdge', rgb(hp[2]));
  sh.setUniform('u_intensity', P.intensity);
  sh.setUniform('u_hue', P.hue + hueOffset);
  sh.setUniform('u_bloom', P.bloom);
  sh.setUniform('u_bloomRadius', P.bloomRadius);
  sh.setUniform('u_orb', [o0.x, o0.y, o0.r * (1 + o0.blast), o0.e, o1.x, o1.y, o1.r * (1 + o1.blast), o1.e]);
  sh.setUniform('u_coreSize', P.coreSize);
  sh.setUniform('u_coreGlow', P.coreGlow);
  sh.setUniform('u_nova', [nova.x, nova.y, T - nova.t0, nova.s]);
  sh.setUniform('u_novaSpeed', P.novaSpeed);
  sh.setUniform('u_novaWidth', P.novaWidth);
  sh.setUniform('u_novaFlash', P.novaFlash);
  fx.rect(-width / 2, -height / 2, width, height);
  image(fx, 0, 0);
  if (P.debug) drawHandDebug(hs, g);
}

function keyPressed() {
  if (document.activeElement?.tagName === 'INPUT') return; // typing in the panel
  if (key === 'n') triggerNova();
  else if (key === 'h') gui?.show(gui._hidden); // no panel outside dev
  else if (key === 'd') { P.debug = !P.debug; gui?.controllersRecursive().forEach((c) => c.updateDisplay()); }
  else handsKeyPressed(key);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  fx?.resizeCanvas(windowWidth, windowHeight); // can fire before setup finishes
  layer?.resizeCanvas(windowWidth, windowHeight);
}
