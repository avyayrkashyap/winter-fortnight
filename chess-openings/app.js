// The screens: home, explore an opening, and two kinds of practice.
import { buildBook, number } from './js/book.js';
import { createBoard, diagram } from './js/board.js';
import { Chess } from './js/chess.js';
import * as progress from './js/progress.js';
import sources from './openings/index.js';

const app = document.getElementById('app');
const $ = (sel) => app.querySelector(sel);
const START = new Chess().fen();
const book = buildBook(sources, Chess);
const lines = book.openings.flatMap((o) => o.lines);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const colour = (c) => (c === 'w' ? 'White' : 'Black');
const other = (c) => (c === 'w' ? 'b' : 'w');
const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const icon = (back) => `<svg viewBox="0 0 12 20" aria-hidden="true"><path d="${back ? 'M10 2 2 10l8 8' : 'M2 2l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- real games: games/<opening>.json, made by games.mjs. The app still works without them.

const ERAS = ['1952–79', '1980–99', '2000–14', '2015–now'];
const games = {};
const asked = new Set();
function loadGames(o, then) {
  if (asked.has(o.id)) return;
  asked.add(o.id);
  fetch(`games/${o.id}.json`).then((r) => r.json()).then((g) => { Object.assign(games, g); then?.(); }).catch(() => asked.delete(o.id));
}
const count = (row) => (row ? row[0] + row[1] + row[2] + row[3] : 0);
const played = (step) => count(games[step.before]?.m[step.san]);
const share = (step) => { const all = count(games[step.before]?.t); return all >= 20 ? Math.round((100 * played(step)) / all) : null; };
const percent = (n) => (n < 1 ? 'under 1%' : `${n}%`);

// best known answers first, mistakes last
const ranked = (o, fen) => [...book.replies(o, fen)].sort((a, b) => !!a.bad - !!b.bad || played(b) - played(a));

// ---------- squares named in a text light up on the board

const squaresIn = (text) => [...new Set(text.match(/(?<![A-Za-z0-9])[a-h][1-8](?![0-9])/g) ?? [])];

// ---------- frame shared by the playing screens

function paper(name) {
  document.body.dataset.paper = name;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
}

function frame({ title, back, right = '', bar, tabs }) {
  app.className = 'play';
  app.innerHTML = `
    <header class="top"><a class="back" href="${back}" aria-label="Back">${icon(true)}</a><h1>${title}</h1><div id="right">${right}</div></header>
    <div id="board" role="group" aria-label="Chess board. Arrow keys move between squares, Enter picks up or places a piece."></div>
    <ol id="strip" aria-label="Moves"></ol>
    <section id="panel" aria-live="polite"></section>
    <nav id="bar" class="${tabs ? 'tabs' : ''}">${bar}</nav>`;
}
function panel(html) { $('#panel').innerHTML = html; $('#panel').scrollTop = 0; }

// ---------- home

function home() {
  paper('pink');
  app.className = 'page';
  const due = lines.filter(progress.due).length;
  const wall = (side) => book.openings.filter((o) => o.side === side).map((o) => `
    <a href="#${o.id}">${diagram(o.lines[0].steps[o.thumb - 1].fen, o.side, '')}
      <strong>${o.name}</strong><span>${o.lines.filter(progress.learned).length} of ${plural(o.lines.length, 'line')} learned</span></a>`).join('');
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  app.innerHTML = `
    <h1>Chess openings</h1>
    <p>See what each opening is trying to do. Then step through it and tap any move for its idea, its defences and its history.</p>
    ${due ? `<a class="btn" href="#review">Review ${plural(due, 'line')} due today</a>` : ''}
    <h2>You play White</h2><div class="wall">${wall('w')}</div>
    <h2>You play Black</h2><div class="wall">${wall('b')}</div>
    ${!installed && matchMedia('(pointer: coarse)').matches ? '<p class="small">To keep this as an app, open your browser’s Share or menu button and choose Add to Home Screen.</p>' : ''}
    <p class="small">Game statistics come from lichess.org master games since 1952.</p>`;
}

// ---------- explore: one move at a time, with its idea, its defences and its history

const PRINCIPLE = { goal: 'What you want', target: 'What you aim at', how: 'How the moves get you there', price: 'What it costs you', they: 'What they want' };
const places = {}; // where you were in each opening
let tab = 'idea';

function explore(o) {
  const at = (places[o.id] ??= { path: [], point: 'goal' });
  let note = '';
  frame({
    title: o.name, back: '#', tabs: true, right: `<a class="btn" href="#${o.id}/practise">Practise</a>`,
    bar: `<button class="step" id="prev" aria-label="Previous move">${icon(true)}</button>
      ${[['idea', 'Idea'], ['defence', 'Defence'], ['history', 'History']].map(([id, name]) => `<button data-tab="${id}">${name}</button>`).join('')}
      <button class="step" id="next" aria-label="Next move">${icon(false)}</button>`,
  });
  const board = createBoard($('#board'), (m) => {
    const known = m && book.replies(o, at.path.at(-1)?.fen ?? START).find((s) => s.san === m.san);
    if (known) return go([...at.path, known]);
    const masters = m && share({ before: m.before, san: m.san });
    note = !m ? 'That piece cannot move there.' : `${m.san} is legal, but it is not covered here.${masters ? ` Masters play it in ${percent(masters)} of games.` : ''}`;
    render();
  });
  const go = (path) => { at.path = path; note = ''; render(); };
  const following = () => ranked(o, at.path.at(-1)?.fen ?? START);
  const inOpening = (s) => !!o.next.get(s.before)?.includes(s);
  // forward follows this opening's own line, or the answer when you are on a side road
  const ahead = () => o.next.get(at.path.at(-1)?.fen ?? START)?.[0] ?? following().find((s) => s.answer);

  $('#prev').onclick = () => at.path.length && go(at.path.slice(0, -1));
  $('#next').onclick = () => { const s = ahead(); if (s) go([...at.path, s]); };
  for (const b of app.querySelectorAll('[data-tab]')) b.onclick = () => { tab = b.dataset.tab; render(); };
  $('#strip').onclick = (e) => { const b = e.target.closest('button'); if (b) go(at.path.slice(0, +b.dataset.i)); };
  $('#panel').onclick = (e) => {
    const b = e.target.closest('[data-reply], [data-point], [data-line]');
    if (!b) return;
    if (b.dataset.reply) go([...at.path, following().find((s) => s.san === b.dataset.reply)]);
    if (b.dataset.point) { at.point = b.dataset.point; render(true); }
    if (b.dataset.line) { const l = o.lines[b.dataset.line]; tab = 'idea'; go(l.steps.slice(0, branch(o, l))); }
  };
  swipe($('#panel'), (d) => $(d > 0 ? '#prev' : '#next').click());

  function render(keepScroll) {
    paper({ idea: 'pink', defence: 'white', history: 'yellow' }[tab]);
    const { path } = at, step = path.at(-1), scroll = $('#panel').scrollTop;
    for (const b of app.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    $('#prev').disabled = !path.length;
    $('#next').disabled = !ahead();
    $('#strip').innerHTML = `<li><button data-i="0"${path.length ? '' : ' aria-current="step"'}>Overview</button></li>`
      + path.map((s, i) => `<li><button data-i="${i + 1}"${i === path.length - 1 ? ' aria-current="step"' : ''}>${i % 2 ? '' : number(i)}${s.san}</button></li>`).join('');
    const now = $('#strip [aria-current]').parentElement;
    $('#strip').scrollLeft = now.offsetLeft - $('#strip').offsetLeft - $('#strip').clientWidth / 2 + now.offsetWidth / 2;
    if (step) showStep(step, path); else showOverview();
    if (keepScroll) $('#panel').scrollTop = scroll;
  }

  function showOverview() {
    const them = colour(other(o.side)), view = o.lines[0].steps[(o.view ?? o.thumb) - 1];
    const marks = { rings: [], arrows: [] };
    if (tab === 'idea') {
      marks.rings = squaresIn(o.principle[at.point]);
      if (at.point === 'target') { // skip your own pieces, and show which of them already hit the target
        const now = new Chess(view.fen);
        marks.rings = marks.rings.filter((sq) => now.get(sq)?.color !== o.side);
        marks.arrows = marks.rings.flatMap((sq) => now.attackers(sq, o.side).map((from) => ({ from, to: sq, kind: 'main' })));
      }
      panel(`<h2>What the ${o.name} is trying to do</h2>
        <div class="list">${Object.entries(PRINCIPLE).map(([key, name]) => `<button class="pick" data-point="${key}" aria-pressed="${at.point === key}"><em>${name}</em><span>${o.principle[key]}</span></button>`).join('')}</div>
        <h3>Your plans later on</h3><ul class="plans">${o.plans.map((p) => `<li>${p}</li>`).join('')}</ul>
        <h3>Watch out for</h3><p>${o.watch}</p>`);
    } else if (tab === 'defence') {
      panel(`<h2>How ${them} can play against it</h2>
        <div class="list">${o.lines.map((l, i) => `<button class="pick" data-line="${i}"><b>${l.name}</b><span>${l.steps.slice(0, branch(o, l)).map((s, n) => (n % 2 ? '' : number(n)) + s.san).join(' ')}</span></button>`).join('')}</div>
        <p>Tap one to go to the move where it starts. On every move, this tab shows how to answer it.</p>`);
    } else panel(`<h2>Where the ${o.name} comes from</h2><p>${o.history}</p><p>Step through the moves to see when each one came into fashion.</p>`);
    board.show({ fen: view.fen, side: o.side, movable: null, ...marks });
  }

  function showStep(step, path) {
    const i = path.length - 1, name = number(i) + step.san, them = colour(other(step.color)), yours = step.color === o.side;
    const answers = following(), marks = { rings: [], arrows: [] };
    const warn = note ? `<p class="miss">${note}</p>` : '';
    const stage = [...path].reverse().map((s) => book.story(s.fen)).find(Boolean);
    const head = `<div class="head"><h2>${name}</h2><span class="stage">${step.bad ? 'A mistake' : stage?.name ?? ''}</span></div>`;

    if (tab === 'idea') {
      const hits = new Chess(step.fen);
      marks.rings = squaresIn(step.why).filter((sq) => sq !== step.to);
      marks.arrows = marks.rings.filter((sq) => hits.attackers(sq, step.color).includes(step.to)).map((sq) => ({ from: step.to, to: sq, kind: 'main' }));
      const end = o.ends.get(step.fen), side = !o.next.has(step.fen) && !end, best = side && answers.find((s) => s.answer), also = side && book.elsewhere(o, step.fen);
      panel(`${head}${warn}<p>${step.why}</p>
        ${best ? `<button class="pick" data-reply="${best.san}"><em>Good answer</em><b>${number(i + 1)}${best.san}</b></button>` : ''}
        ${also ? `<a class="btn quiet" href="#${also.id}">Learn the ${also.name}</a>` : ''}
        ${end ? `<h3>What to do from here</h3><p>${end.end}</p>` : ''}`);
    } else if (tab === 'defence') {
      marks.arrows = answers.map((s, n) => ({ from: s.from, to: s.to, kind: s.bad ? 'bad' : inOpening(s) || (!n && !answers.some(inOpening)) ? 'main' : 'other' })).reverse();
      const top = Object.entries(games[step.fen]?.m ?? {}).map(([san]) => ({ san, before: step.fen })).filter((s) => share(s) >= 10).slice(0, 3);
      panel(`<h2>${yours ? `How ${them} can answer ${name}` : `How to answer ${name}`}</h2>${warn}
        ${answers.length ? `<div class="list">${answers.map((s, n) => reply(s, n, i + 1)).join('')}</div>`
          : `<p>This line ends here.${top.length ? ` Masters usually go on with ${top.map((s) => `${number(i + 1)}${s.san} (${percent(share(s))})`).join(', ')}.` : ''}</p>`}`);
    } else {
      panel(`${head}${warn}${stage ? `<p>${stage.text}</p>` : ''}${chart(step, name)}${results(step)}`);
    }
    board.show({ fen: step.fen, side: o.side, last: step, movable: other(step.color), ...marks });
  }

  function reply(s, n, i) {
    const tag = s.bad ? 'Mistake' : inOpening(s) ? (s.color === o.side ? 'Your move' : 'In this opening') : s.answer ? 'Good answer' : !n && played(s) ? 'Most played' : 'Also played';
    const pc = share(s);
    return `<button class="pick${s.bad ? ' bad' : ''}" data-reply="${s.san}"><span class="head"><b>${number(i)}${s.san}</b><em>${tag}</em></span><span>${s.why}</span>
      ${pc === null ? '' : `<span class="share">Played in ${percent(pc)} of master games</span>`}</button>`;
  }

  // how often masters chose this move, by period
  function chart(step, name) {
    const from = games[step.before], row = from?.m[step.san];
    if (!row) return from ? `<p>${name} is rare in master games.</p>` : '';
    return `<table class="bars"><caption>Masters who played ${name} here</caption>${ERAS.map((era, i) => {
      const pc = from.t[i] >= 10 ? Math.round((100 * row[i]) / from.t[i]) : null;
      return `<tr><th scope="row">${era}</th><td><div>${pc === null ? 'too few games' : `<i style="width: ${pc * 0.72}%"></i>${percent(pc)}`}</div></td></tr>`;
    }).join('')}</table>`;
  }

  function results(step) {
    const row = games[step.before]?.m[step.san], all = count(row);
    const list = (games[step.fen]?.g ?? []).filter(Boolean).map(([w, b, year]) => `<li>${w.split(',')[0]} against ${b.split(',')[0]}, ${year}</li>`);
    const pc = (n) => `${Math.round((100 * n) / all)}%`;
    return (all >= 20 ? `<p>Out of ${all.toLocaleString('en')} master games, White won ${pc(row[4])}, Black won ${pc(row[6])} and ${pc(row[5])} were drawn.</p>` : '')
      + (list.length ? `<h3>Top games that reached this position</h3><ul class="plans">${list.join('')}</ul>` : '');
  }

  loadGames(o, () => location.hash.slice(1) === o.id && render(true));
  render();
}

// how many moves of a line until it does something no earlier line did
function branch(o, l) {
  const n = o.lines.indexOf(l);
  if (!n) return o.thumb;
  const before = new Set(o.lines.slice(0, n).flatMap((x) => x.steps));
  return l.steps.findIndex((s) => !before.has(s)) + 1;
}

function swipe(el, act) {
  let from;
  el.addEventListener('touchstart', (e) => { from = e.touches[0]; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - from.clientX, dy = e.changedTouches[0].clientY - from.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 40) act(dx);
  });
}

// ---------- practice menu

function practise(o) {
  paper('pink');
  app.className = 'page';
  const fresh = o.lines.filter((l) => !progress.seen(l)).length, due = o.lines.filter(progress.due).length;
  const state = (l) => (!progress.seen(l) ? 'New' : progress.due(l) ? 'Due today' : `Learned, back in ${plural(progress.daysLeft(l), 'day')}`);
  const what = [due && `${due} due`, fresh && `${fresh} new`].filter(Boolean).join(', ');
  app.innerHTML = `
    <p><a href="#${o.id}">Back to the ${o.name}</a></p>
    <h1>Practise</h1>
    <div class="list">
      <a class="pick" href="#${o.id}/play"><b>Play your moves</b><span>You see each new line once, then play it from memory.</span><em>${what || 'Nothing due. Play it again for fun.'}</em></a>
      <a class="pick" href="#${o.id}/defend"><b>Find the defence</b><span>Switch sides. You get a position and find how ${colour(other(o.side))} should answer.</span><em>8 positions</em></a>
    </div>
    <h2>One line at a time</h2>
    <div class="list">${o.lines.map((l, i) => `<a class="pick" href="#${o.id}/play/${i}"><b>${l.name}</b><em>${state(l)}</em></a>`).join('')}</div>`;
}

const NEW_PER_SESSION = 3; // big openings are fed in small portions
function portion(o) {
  const due = o.lines.filter(progress.due), fresh = o.lines.filter((l) => !progress.seen(l)).slice(0, NEW_PER_SESSION);
  return due.length + fresh.length ? [...due, ...fresh] : o.lines;
}

// ---------- practice 1: play your own moves, first guided, then from memory

function playLines(title, chosen, back) {
  const queue = chosen.flatMap((l) => (progress.seen(l) ? [{ line: l }] : [{ line: l, guided: true }, { line: l }]));
  let at = 0, ply, tries, missed, note;
  paper('pink');
  frame({ title, back, right: '<span class="stage"></span>', bar: '<button class="btn quiet" id="show">Show me the move</button><button class="btn" id="go" hidden></button>' });
  const board = createBoard($('#board'), attempt);
  $('#show').onclick = () => { missed.add(ply); tries = 2; note = ''; render(); };

  const start = () => { ply = 0; missed = new Set(); $('#right .stage').textContent = `${at + 1} of ${queue.length}`; turn(); };
  const line = () => queue[at].line;

  function turn() {
    tries = 0; note = '';
    const step = line().steps[ply];
    render();
    if (!step) return finish();
    if (step.color !== line().opening.side) timer = setTimeout(() => { ply++; turn(); }, ply ? 900 : 500);
  }

  function attempt(m) {
    const want = line().steps[ply];
    if (!m) note = 'That piece cannot move there.';
    else if (m.san === want.san) { ply++; return turn(); }
    else {
      tries++;
      navigator.vibrate?.(40);
      if (!queue[at].guided) missed.add(ply);
      note = queue[at].guided || tries > 1 ? `Not ${m.san}. Follow the arrow.` : `${m.san} is legal, but this line plays something else. Try the marked piece.`;
    }
    render();
  }

  function render() {
    const l = line(), side = l.opening.side, step = l.steps[ply], last = l.steps[ply - 1], yours = step?.color === side;
    const arrow = yours && (queue[at].guided || tries > 1);
    board.show({ fen: last?.fen ?? START, side, last, movable: yours ? side : null, hint: yours && !arrow && tries === 1 ? step.from : null, arrows: arrow ? [{ from: step.from, to: step.to, kind: 'main' }] : [] });
    $('#show').hidden = !yours || arrow;
    $('#go').hidden = true;
    if (!step) return;
    const before = last ? `<p><b>${number(ply - 1)}${last.san}</b> ${last.why}</p>` : '';
    const warn = note ? `<p class="miss">${note}</p>` : '';
    panel(!yours ? `<h2>${colour(step.color)} is moving</h2>${before}`
      : arrow ? `<h2>Play ${number(ply)}${step.san}</h2>${warn}<p>${step.why}</p>`
      : `<h2>Your move</h2>${warn || (last ? before : `<p>${l.opening.name}. You are ${colour(side)}. How do you start?</p>`)}`);
  }

  function finish() {
    const { line: l, guided } = queue[at], clean = !missed.size;
    if (!guided) { progress.finished(l, clean); if (!clean) queue.push({ line: l }); }
    const more = queue[at + 1], days = progress.seen(l) && progress.daysLeft(l);
    panel(`<h2>${guided ? 'That is the whole line' : clean ? 'From memory, no misses' : `You missed ${plural(missed.size, 'move')}`}</h2>
      <p class="stage">${l.opening.name}: ${l.name}</p>
      ${[...missed].map((i) => `<p><b>${number(i)}${l.steps[i].san}</b> ${l.steps[i].why}</p>`).join('')}
      ${!clean && !guided ? '<p>This line comes back at the end of the session.</p>' : ''}
      <h3>What to do from here</h3><p>${l.end}</p>
      ${!guided && clean ? `<p>Next review ${days === 1 ? 'tomorrow' : `in ${days} days`}.</p>` : ''}`);
    $('#go').hidden = false;
    $('#go').textContent = !more ? 'Finish' : more.line !== l ? 'Next line' : guided ? 'Play it from memory' : 'Try it again';
    $('#go').onclick = () => { if (!more) return (location.hash = back); at++; start(); };
  }
  start();
}

// ---------- practice 2: switch sides and find a good answer to each of your own moves

// texts are written to the player of the opening, so when you switch sides "you" becomes a colour
const outside = (text, side) => text.replace(/\b(your|you)\b/gi, (w) => colour(side) + (/r$/i.test(w) ? '’s' : ''));

function defend(o) {
  const side = other(o.side), good = (step) => ranked(o, step.fen).filter((s) => !s.bad);
  const steps = [...new Map(o.lines.flatMap((l) => l.steps.map((s, i) => [s.fen, { step: s, i }]))).values()].filter(({ step }) => step.color === o.side && good(step).length);
  const queue = shuffle(steps).slice(0, 8), total = queue.length;
  let at = 0, tries = 0, done = false, note = '', found = 0;
  paper('white');
  frame({ title: 'Find the defence', back: `#${o.id}/practise`, right: '<span class="stage"></span>', bar: '<button class="btn quiet" id="show">Show me</button><button class="btn" id="go" hidden></button>' });
  const board = createBoard($('#board'), attempt);
  $('#show').onclick = () => { tries = 2; note = ''; render(); };
  $('#go').onclick = () => { if (++at >= queue.length) return (location.hash = `${o.id}/practise`); tries = 0; done = false; note = ''; render(); };

  function attempt(m) {
    const { step } = queue[at], known = m && book.replies(o, step.fen).find((s) => s.san === m.san);
    if (!m) note = 'That piece cannot move there.';
    else if (known && !known.bad) {
      if (!tries) found++; else if (queue.filter((q) => q.step === step).length < 2) queue.push(queue[at]);
      done = known;
      note = '';
    } else {
      const engine = games[step.fen]?.e ?? {}, best = Object.values(engine)[0];
      if (!known && m.san in engine && Math.abs(engine[m.san] - best) <= 40) note = `${m.san} is fine too, but look for one of the main answers.`;
      else { tries++; navigator.vibrate?.(40); note = known ? `${m.san} is a well-known mistake. ${outside(known.why, o.side)}` : `${m.san} is legal, but it is not one of the good answers.`; }
    }
    render();
  }

  function render() {
    const { step, i } = queue[at], answers = good(step), main = answers[0], name = number(i) + step.san;
    $('#right .stage').textContent = at < total ? `${at + 1} of ${total}` : 'Again';
    $('#show').hidden = done || tries > 1;
    $('#go').hidden = !done;
    $('#go').textContent = at + 1 < queue.length ? 'Next position' : 'Finish';
    const shown = done || step, arrow = !done && tries > 1;
    board.show({ fen: shown.fen, side, last: shown, movable: done ? null : side, hint: !done && tries === 1 ? main.from : null, arrows: arrow ? [{ from: main.from, to: main.to, kind: 'main' }] : [],
      rings: done ? [] : squaresIn(step.why).filter((sq) => sq !== step.to) });
    const rest = answers.filter((s) => s !== done);
    panel(done ? `<h2>${number(i + 1)}${done.san} works</h2><p>${outside(done.why, o.side)}</p>
        ${rest.length ? `<h3>Other answers</h3>${rest.map((s) => `<p><b>${number(i + 1)}${s.san}</b> ${outside(s.why, o.side)}</p>`).join('')}` : ''}
        ${at + 1 === queue.length ? `<p>You found ${found} of ${total} at the first try.</p>` : ''}`
      : `<h2>${colour(o.side)} played ${name}</h2>${note ? `<p class="miss">${note}</p>` : ''}
        <p>${arrow ? `Play ${number(i + 1)}${main.san}. ${outside(main.why, o.side)}` : `You are ${colour(side)} now. Find a good answer.`}</p>`);
  }
  loadGames(o);
  render();
}

// ---------- which screen to show

let timer;
function route() {
  clearTimeout(timer);
  const [id, mode, n] = location.hash.slice(1).split('/'), o = book.openings.find((x) => x.id === id);
  const due = lines.filter(progress.due);
  scrollTo(0, 0);
  if (id === 'review' && due.length) playLines('Review', shuffle(due), '#');
  else if (!o) home();
  else if (mode === 'practise') practise(o);
  else if (mode === 'play') playLines(o.name, o.lines[n] ? [o.lines[n]] : portion(o), `#${id}/practise`);
  else if (mode === 'defend') defend(o);
  else explore(o);
}
addEventListener('hashchange', route);
route();

// ---------- offline: save everything this page loaded, then the game data

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(({ active }) => {
    const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith('http'));
    active.postMessage([location.href.split('#')[0], ...loaded, ...book.openings.map((o) => new URL(`games/${o.id}.json`, location.href).href)]);
  }).catch(() => {}); // plain http on a local network has no offline mode
}
