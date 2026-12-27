// The board: 64 buttons, playable by tap, drag or keyboard, plus the small printed diagrams.
import { Chess } from './chess.js';

const PIECES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

export function diagram(fen, side, label) {
  let out = '';
  new Chess(fen).board().forEach((rank, y) => rank.forEach((pc, x) => {
    const [cx, cy] = side === 'w' ? [x * 45, y * 45] : [(7 - x) * 45, (7 - y) * 45];
    if ((x + y) % 2) out += `<rect x="${cx}" y="${cy}" width="45" height="45" fill="url(#hatch)"/>`;
    // a white disc behind pieces on hatched squares keeps their outline readable
    if (pc && (x + y) % 2) out += `<circle cx="${cx + 22.5}" cy="${cy + 23.5}" r="17.5" fill="#fff"/>`;
    if (pc) out += `<use href="#${pc.type}" class="${pc.color}" x="${cx + 1}" y="${cy + 1}" width="43" height="43"/>`;
  }));
  return `<svg class="diagram" viewBox="0 0 360 360" role="img" aria-label="${label}">${out}</svg>`;
}

// onMove(move) gets a legal move from chess.js, or null when the piece cannot go there
export function createBoard(el, onMove) {
  let game = new Chess(), now = {}, files = [], ranks = [], sel = null, dropped = false;
  const square = (sq) => el.querySelector(`[data-sq=${sq}]`);
  const own = (sq) => !!now.movable && game.get(sq)?.color === now.movable;

  function lay(side) {
    files = [...'abcdefgh']; ranks = [...'87654321'];
    if (side === 'b') { files.reverse(); ranks.reverse(); }
    el.innerHTML = ranks.map((r, y) => files.map((f, x) =>
      `<button class="sq${(x + y) % 2 ? ' dark' : ''}" data-sq="${f}${r}" tabindex="${x + y ? -1 : 0}"></button>`).join('')).join('')
      + '<svg class="marks" viewBox="0 0 8 8" aria-hidden="true"></svg>';
  }

  // state: { fen, side, last: step, movable: 'w' | 'b' | null, hint: square, rings: [square], arrows: [{ from, to, kind }] }
  function show(state) {
    if (state.side !== now.side) lay(state.side);
    const slide = state.last && state.last !== now.last && state.last.before === now.fen && !dropped;
    dropped = false;
    now = state;
    game = new Chess(state.fen);
    sel = null;
    draw();
    if (slide) animate(state.last);
  }

  function draw() {
    const targets = new Map(sel ? game.moves({ square: sel, verbose: true }).map((m) => [m.to, m.captured]) : []);
    for (const s of el.querySelectorAll('.sq')) {
      const sq = s.dataset.sq, pc = game.get(sq);
      const on = { own: own(sq), last: now.last && (sq === now.last.from || sq === now.last.to), sel: sq === sel || sq === now.hint, dot: targets.has(sq), full: targets.get(sq) };
      for (const c in on) s.classList.toggle(c, !!on[c]);
      s.setAttribute('aria-label', sq + (pc ? `, ${pc.color === 'w' ? 'white' : 'black'} ${PIECES[pc.type]}` : ''));
      s.innerHTML = (pc ? `<svg class="${pc.color}"><use href="#${pc.type}"/></svg>` : '')
        + (sq[1] === ranks[7] ? `<i class="f">${sq[0]}</i>` : '') + (sq[0] === files[0] ? `<i class="r">${sq[1]}</i>` : '');
    }
    el.querySelector('.marks').innerHTML = (now.rings ?? []).map(ring).join('') + (now.arrows ?? []).map(arrow).join('');
  }

  const at = (sq) => [files.indexOf(sq[0]) + 0.5, ranks.indexOf(sq[1]) + 0.5];
  const ring = (sq) => { const [x, y] = at(sq); return `<circle class="ring" cx="${x}" cy="${y}" r=".42"/>`; };
  function arrow({ from, to, kind }) {
    const [x1, y1] = at(from), [x2, y2] = at(to), len = Math.hypot(x2 - x1, y2 - y1);
    const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    return `<path class="${kind}" transform="translate(${x1} ${y1}) rotate(${turn})" d="M.3 -.08H${len - 0.42}V-.24L${len - 0.04} 0L${len - 0.42} .24V.08H.3z"/>`;
  }

  function animate(step) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = square(step.from).getBoundingClientRect(), s = square(step.to), b = s.getBoundingClientRect();
    s.style.zIndex = 4;
    s.querySelector('svg').animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' })
      .finished.finally(() => (s.style.zIndex = ''));
  }

  function attempt(from, to) {
    sel = null;
    let m = null;
    try { m = new Chess(now.fen).move({ from, to, promotion: 'q' }); } catch {}
    draw();
    onMove(m);
  }

  el.addEventListener('click', (e) => {
    const sq = e.target.closest('.sq')?.dataset.sq;
    if (!sq) return;
    if (own(sq)) { sel = sq; draw(); } else if (sel) attempt(sel, sq);
  });

  el.addEventListener('pointerdown', (e) => {
    const s = e.target.closest('.sq');
    if (!s || e.button || !own(s.dataset.sq)) return;
    const from = s.dataset.sq, finger = e.pointerType === 'touch';
    let moved = false;
    const move = (ev) => {
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) { moved = true; sel = from; draw(); s.classList.add('drag'); }
      // under a finger the piece grows and floats above it, so you can see where it goes
      s.querySelector('svg').style.transform = `translate(${dx}px, ${dy - (finger ? 34 : 0)}px) scale(${finger ? 1.5 : 1})`;
    };
    const stop = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
      s.classList.remove('drag');
    };
    const up = (ev) => {
      stop();
      if (!moved) return;
      const to = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.sq')?.dataset.sq;
      if (to && to !== from && !own(to)) { dropped = true; attempt(from, to); dropped = false; } else { sel = null; draw(); }
    };
    const cancel = () => { stop(); sel = null; draw(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  });

  el.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const sq = e.target.dataset.sq;
    if (!step || !sq) return;
    e.preventDefault();
    const to = square((files[files.indexOf(sq[0]) + step[0]] ?? sq[0]) + (ranks[ranks.indexOf(sq[1]) + step[1]] ?? sq[1]));
    e.target.tabIndex = -1; to.tabIndex = 0; to.focus();
  });

  return { show };
}
