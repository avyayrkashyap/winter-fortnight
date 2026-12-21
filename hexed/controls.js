// Every knob for Hexed Hands. Each row: [key, default, ...lil-gui args, tooltip]. P is built from this table.
// The panel is dev-only (localhost or ?dev in the URL; ?prod on localhost previews the published page).
// The published page runs on these defaults. In dev, settings autosave to localStorage; 'h' hides the panel.
const QS = new URLSearchParams(location.search);
const DEV = (['localhost', '127.0.0.1'].includes(location.hostname) || QS.has('dev')) && !QS.has('prod');

// hand embers / hand sparks / spark lines palettes: [core, glow, edge], same light pattern as magenta
const HAND_PALETTES = {
  magenta: ['#ff5252', '#8d1111', '#a3134a'],
  yellow: ['#ffe14d', '#8a5a00', '#a36b00'],
  green: ['#5cff7a', '#0f6e22', '#138a4a'],
  blue: ['#52a8ff', '#11318d', '#1347a3'],
  purple: ['#c25cff', '#4a118d', '#7313a3'],
};

const SPEC = [
  ['Modes', true, [
    ['idle', 'hand sparks', ['hand sparks', 'ball', 'nothing'], 'What a hand does when it is not pinching and palms are not facing. ball = always a ball at the anchor (see Ball)'],
    ['pinchRadius', 0.3, 0, 1.5, 0.01, 'Pinch: a ball forms on the pinch point. Radius × hand size (0 = off)'],
    ['pinchLift', 0, -1, 2, 0.01, 'Raise the pinch ball above the pinch point, × hand size'],
    ['facingAction', 'merge + bridge', ['merge + bridge', 'merge', 'bridge', 'off'], 'Palms facing each other: a ball forms between the hands and/or threads stream palm to palm'],
    ['facingThreshold', 0.35, 0, 1, 0.01, 'How squarely palms must face each other'],
    ['mergeGrow', 0.35, 0, 1, 0.01, 'Ball between the hands: radius × distance between palms'],
    ['bridgeDensity', 0.6, 0, 1, 0.01, 'Threads streaming between palms'],
    ['bridgeWaviness', 0.5, 0, 2, 0.01, 'How much those threads arc'],
    ['pointAction', 'arc', ['arc', 'arc + nova', 'nova', 'off'], 'Index fingers pointing at each other: spark lines connect the fingertips'],
    ['pointThreshold', 0.8, 0.3, 1, 0.01, 'How exactly the fingers must point at each other'],
    ['arcJitter', 0.31, 0, 1, 0.01, 'Crackle of the spark lines'],
    ['arcStrands', 3, 1, 8, 1, 'Number of spark lines'],
  ]],
  ['Shoot', true, [
    ['openAction', 'shoot', ['shoot', 'nova', 'off'], 'Fist → open quickly: shoot a glow ball the way your palm faces (along your fingers if the palm faces the camera) until the frame edge absorbs it, or fire a nova'],
    ['shotSpeed', 1400, 200, 4000, 10, 'Flight speed (px/s)'],
    ['shotSize', 0.35, 0.05, 1.5, 0.01, 'Ball radius, × hand size'],
    ['shotAbsorb', 0.6, 0.1, 2, 0.01, 'Seconds the edge takes to swallow the ball'],
    ['shotSpread', 0.5, 0, 1.5, 0.01, 'How far the glow runs along the edge on impact'],
    ['shotSparks', 80, 0, 400, 1, 'Sparks that skid along the edge on impact'],
  ]],
  ['Hand embers', true, [
    ['handColor', 'magenta', Object.keys(HAND_PALETTES), 'Color of the hand embers, hand sparks and spark lines (the ball keeps the Look colors)'],
    ['thumb', true, 'Embers on the thumb'],
    ['index', true, 'Embers on the index finger'],
    ['middle', true, 'Embers on the middle finger'],
    ['ring', true, 'Embers on the ring finger'],
    ['pinky', true, 'Embers on the pinky'],
    ['emberJoints', 'tips + knuckles', ['tips', 'tips + knuckles', 'all joints'], 'Which joints of the chosen fingers glow'],
    ['emberGlow', 0, 0, 3, 0.01, 'Ember brightness'],
    ['emberSize', 21.5, 1, 40, 0.5, 'Ember size (px)'],
    ['emberDefinition', 0.35, 0, 1, 0.01, '0 = soft haze, 1 = crisp hot point with a thin halo'],
    ['flicker', 0.11, 0, 1, 0.01, 'How much the embers flicker'],
    ['flickerSpeed', 0, 0, 5, 0.01, 'How fast they flicker'],
    ['emberJitter', 2.7, 0, 10, 0.1, 'Embers crackle around their joint (px)'],
    ['palmGlow', 0, 0, 3, 0.01, 'Glow in the middle of the palm (0 = off)'],
    ['palmGlowSize', 0.21, 0.05, 1, 0.01, 'Palm glow size, × hand size'],
    ['palmPulse', 0.15, 0, 1, 0.01, 'Palm glow breathing'],
  ]],
  ['Hand sparks', true, [
    ['handSparkRate', 44, 0, 300, 1, 'Sparks per second per hand'],
    ['handFrom', 'along fingers', ['embers', 'fingertips', 'along fingers', 'palm', 'whole hand'], 'Where sparks are emitted (respects the finger toggles)'],
    ['handDirection', 'out from palm', ['random', 'up', 'out from palm', 'along fingers'], 'Which way they fly off'],
    ['handSpread', 61, 0, 180, 1, 'Spread around that direction (degrees); ignored for random'],
    ['handSparkSpeed', 48, 0, 300, 1, 'Launch speed (px/s)'],
    ['handBurst', 0.68, 0, 1, 0.01, '0 = steady stream, 1 = all sparks come in bursts'],
    ['handBurstRate', 6.6, 0.2, 20, 0.1, 'Bursts per second'],
    ['handMotion', 4.09, 0, 5, 0.01, 'Extra sparks while the hand moves'],
    ['handInherit', 0.3, 0, 1, 0.01, 'Sparks carry the hand\'s motion (flung off when you swipe)'],
    ['handShape', 'cross', ['dot', 'star', 'cross', 'streak', 'soft'], 'Spark shape'],
    ['handSize', 3.4, 0.3, 8, 0.1, 'Spark size (px)'],
    ['handSizeVar', 0.13, 0, 1, 0.01, 'Size randomness'],
    ['handDefinition', 0.44, 0, 1, 0.01, '0 = soft glowing blur, 1 = crisp shape with no halo'],
    ['handStreak', 0, 0, 0.3, 0.005, 'streak shape: length, in seconds of travel'],
    ['handLife', 1.73, 0.05, 5, 0.01, 'Seconds'],
    ['handLifeVar', 0.5, 0, 1, 0.01, 'Lifetime randomness'],
    ['handFade', 'flash', ['linear', 'flash', 'late'], 'flash = bright pop then fade, late = full bright then quick fade'],
    ['handBright', 1, 0, 3, 0.01, 'Brightness (hotter = whiter)'],
    ['handGravity', -25, -300, 300, 1, '+ falls, − rises (px/s²)'],
    ['handDrag', 2, 0, 8, 0.01, 'How quickly they slow down'],
    ['handWander', 60, 0, 600, 1, 'Random drift, like floating embers (px/s²)'],
    ['handTwinkle', 0.6, 0, 1, 0.01, 'Flicker amount'],
    ['handMax', 1040, 50, 4000, 10, 'Cap on live hand sparks'],
  ]],
  ['Ball', false, [
    ['anchor', 'palm normal', ['palm normal', 'above palm', 'palm', 'pinch point', 'index tip', 'fingertips'],
      'idle = ball only: where the ball sits. palm normal = floats off the palm in the direction it faces. above palm = always screen-up.'],
    ['hover', 0.9, 0, 3, 0.01, 'idle = ball only: distance from the anchor, × hand size'],
    ['offsetX', 0, -2, 2, 0.01, 'idle = ball only: nudge sideways, × hand size'],
    ['offsetY', 0, -2, 2, 0.01, 'idle = ball only: nudge up/down, × hand size'],
    ['follow', 0.6, 0, 0.97, 0.01, 'How lazily threads trail a moving hand. 0 = rigid'],
    ['emitFrom', 'fingertips', ['fingertips', 'palm', 'center', 'shell'], 'Where newborn particles start before being pulled into the ball'],
    ['gather', 0.8, 0, 3, 0.01, 'Seconds a newborn particle takes to reach the ball'],
    ['life', 3, 0.3, 10, 0.1, 'Particle lifetime (s). Shorter = more threads streaming from the source'],
  ]],
  ['Containment', false, [
    ['radius', 0.41, 0.05, 2, 0.01, 'idle = ball only: ball radius, × hand size'],
    ['shell', 0.7, 0, 1, 0.01, '0 = filled ball, 1 = hollow shell of threads'],
    ['containment', 0.87, 0, 1, 0.01, 'How tightly the ball holds. Lower = wobblier and particles escape as wisps'],
    ['leak', 1.51, 0, 3, 0.01, 'Escape chance per particle per second (scaled by 1 − containment)'],
    ['wispRise', 80, -200, 400, 1, 'Escaped wisps accelerate upward (px/s²); negative falls'],
    ['wispLife', 4, 0.2, 5, 0.1, 'Seconds an escaped wisp lasts'],
  ]],
  ['Inside animation', false, [
    ['count', 1760, 50, 3000, 10, 'Number of particles in the ball'],
    ['orbitSpeed', 3.11, 0, 8, 0.01, 'Orbit speed (rad/s)'],
    ['chaos', 0.5, 0, 1, 0.01, '0 = tidy rings around one axis, 1 = tangled ball of yarn'],
    ['axisTilt', 0.05, -1.57, 1.57, 0.01, 'Tilt of the shared orbit axis (matters when chaos is low)'],
    ['turbulence', 0.08, 0, 1, 0.01, 'Noise wobble, × radius'],
    ['turbSpeed', 2.96, 0, 5, 0.01, 'Wobble speed'],
    ['pulse', 0.08, 0, 0.5, 0.01, 'Breathing amount, × radius'],
    ['pulseSpeed', 1, 0, 10, 0.1, 'Breathing speed'],
    ['trail', 0.85, 0, 0.98, 0.01, 'Thread length: how much of the last frame stays on screen'],
    ['lineWidth', 1.2, 0.3, 5, 0.1, 'Thread thickness (px)'],
    ['depthFade', 0.45, 0, 1, 0.01, 'Back half of the ball drawn dimmer, for a 3D feel'],
    ['stir', 2.39, 0, 3, 0.01, 'Wiggling fingers near the ball spins it faster'],
  ]],
  ['Look', true, [
    ['intensity', 2.42, 0, 4, 0.01, 'Overall brightness'],
    ['core', '#ff5252', 'Hottest color (dense center)'],
    ['glow', '#8d1111', 'Mid color'],
    ['edge', '#a3134a', 'Faintest color (thin threads, outer halo)'],
    ['hue', 0, -3.14, 3.14, 0.01, 'Rotate all colors'],
    ['coreSize', 0.49, 0, 1.5, 0.01, 'White-hot core size, × radius'],
    ['coreGlow', 1.36, 0, 3, 0.01, 'Core + halo brightness'],
    ['bloom', 2.08, 0, 3, 0.01, 'Glow around threads and sparks'],
    ['bloomRadius', 28, 1, 60, 1, 'Glow spread (px)'],
    ['videoDim', 0.3, 0, 1, 0.01, 'Darken the webcam around the magic'],
    ['showVideo', true, 'Off = black background, to judge the effect alone'],
    ['decor', true, 'Camera frame, title and color picker (the published look). Off = full-screen camera'],
    ['renderScale', 0.6, 0.3, 1, 0.05, 'Render resolution, × screen pixels. Lower = faster (and faster hand tracking), softer'],
  ]],
  ['Nova', false, [
    ['novaTrigger', 'off', ['pinch release', 'off'], 'Releasing a pinch fires a nova (fist → open can too: Shoot → openAction; n key always works)'],
    ['novaStrength', 1, 0, 3, 0.01, 'Ring + flash brightness'],
    ['novaSpeed', 900, 100, 3000, 10, 'Ring expansion (px/s)'],
    ['novaWidth', 30, 2, 200, 1, 'Ring thickness (px)'],
    ['novaFlash', 1, 0, 3, 0.01, 'Center flash brightness'],
    ['novaExpand', 0.8, 0, 3, 0.01, 'Ball blows out by this × radius, then containment pulls it back'],
    ['novaSparks', 120, 0, 600, 1, 'Sparks thrown out by a nova'],
  ]],
  ['Sparks', false, [
    ['sparkRate', 237, 0, 400, 1, 'Sparks per second per ball'],
    ['sparkFrom', 'core', ['shell', 'core', 'fingertips'], 'Where sparks are born'],
    ['sparkSpeed', 348, 0, 600, 1, 'Launch speed (px/s)'],
    ['sparkLife', 0.8, 0.1, 4, 0.01, 'Seconds'],
    ['sparkSize', 3.8, 0.5, 6, 0.1, 'px; above ~1.2 they get star glints'],
    ['sparkGravity', -30, -300, 300, 1, '+ falls, − rises (px/s²)'],
    ['sparkDrag', 1.5, 0, 6, 0.01, 'How quickly sparks slow down'],
    ['twinkle', 0.6, 0, 1, 0.01, 'Flicker amount'],
  ]],
  ['Gestures', false, [
    ['pinchCondense', 0.16, 0, 1, 0.01, 'idle = ball only: pinching shrinks the ball into a dense hot core'],
    ['fistDim', 1, 0, 1, 0.01, 'idle = ball only: 1 = closing your fist puts the ball out'],
    ['spreadToSize', 0.73, 0, 1, 0.01, 'idle = ball only: spreading fingers grows the ball'],
    ['heightTo', 'intensity', ['intensity', 'size', 'speed', 'hue', 'off'], 'Raising your hand changes…'],
    ['heightAmount', 0.49, -1, 1, 0.01, 'How much (negative inverts)'],
    ['xTo', 'off', ['intensity', 'size', 'speed', 'hue', 'off'], 'Moving your hand left/right changes…'],
    ['xAmount', 0.5, -1, 1, 0.01, 'How much (negative inverts)'],
    ['flipNormal', false, 'Turn on if the debug palm arrows (d) point out the back of your hand'],
    ['debug', false, 'Hand points, palm arrows, gesture readout (d)'],
  ]],
];

const P = {};
SPEC.forEach(([, , rows]) => rows.forEach(([key, def]) => (P[key] = def)));

let gui;
function initControls(fireNova) {
  if (!DEV) return; // published page: no panel, no saved settings, just the defaults above
  gui = new lil.GUI({ title: 'Hexed Hands  (h hides)' });
  for (const [title, open, rows] of SPEC) {
    const f = gui.addFolder(title);
    if (!open) f.close();
    for (const [key, def, ...rest] of rows) {
      const tip = rest.pop();
      const c = typeof def === 'string' && def[0] === '#' ? f.addColor(P, key) : f.add(P, key, ...rest);
      c.domElement.title = tip;
    }
  }
  const KEY = 'hexed-preset';
  const actions = {
    'nova (n)': () => fireNova(),
    'copy preset': () => navigator.clipboard.writeText(JSON.stringify(gui.save())),
    'paste preset': () => { const s = prompt('Paste preset JSON'); if (s) gui.load(JSON.parse(s)); },
    'reset all': () => gui.reset(),
  };
  const a = gui.addFolder('Actions');
  Object.keys(actions).forEach((k) => a.add(actions, k));
  try { const s = localStorage.getItem(KEY); if (s) gui.load(JSON.parse(s)); } catch {}
  gui.onChange(() => localStorage.setItem(KEY, JSON.stringify(gui.save()))); // onChange also fires on reset/paste
}
