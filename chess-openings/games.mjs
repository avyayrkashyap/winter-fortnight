// Builds games/<opening>.json: what real players did in every position of openings/. Data: lichess.org.
// Run `node games.mjs` after adding lines. It only asks for positions it does not have yet.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildBook } from './js/book.js';
import sources from './openings/index.js';

// same version as js/chess.js. Node cannot import from a web address, so fetch it first
const url = readFileSync(new URL('js/chess.js', import.meta.url), 'utf8').match(/https:[^']+/)[0];
const { Chess } = await import('data:text/javascript;base64,' + Buffer.from(await (await fetch(url)).text()).toString('base64'));

const ERAS = [[1952, 1979], [1980, 1999], [2000, 2014], [2015, new Date().getFullYear()]]; // the same periods as ERAS in app.js
const file = (o) => new URL(`games/${o.id}.json`, import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const count = (r) => r[0] + r[1] + r[2] + r[3];

async function get(address) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(address).catch(() => null);
    if (r?.ok || r?.status === 404) { await sleep(120); return r.ok ? r.json() : null; }
    await sleep(r?.status === 429 ? 61000 : 3000); // lichess asks for a full minute after a 429
  }
  throw Error('gave up on ' + address);
}

function san(fen, uci) {
  const g = new Chess(fen);
  const castle = g.get(uci.slice(0, 2))?.type === 'k' && { e1h1: 'e1g1', e1a1: 'e1c1', e8h8: 'e8g8', e8a8: 'e8c8' }[uci]; // lichess writes castling as king takes rook
  const u = castle || uci;
  return g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
}

async function look(fen) {
  const q = encodeURIComponent(fen), eras = [], moves = {}; // moves: san -> [games in each period, white wins, draws, black wins]
  for (const [a, b] of ERAS) eras.push(await get(`https://explorer.lichess.org/masters?fen=${q}&since=${a}&until=${b}&moves=8&topGames=1`));
  eras.forEach((e, i) => e.moves.forEach((m) => {
    const row = (moves[m.san] ??= [0, 0, 0, 0, 0, 0, 0]);
    row[i] = m.white + m.draws + m.black; row[4] += m.white; row[5] += m.draws; row[6] += m.black;
  }));
  const engine = await get(`https://lichess.org/api/cloud-eval?multiPv=5&fen=${q}`);
  return {
    t: eras.map((e) => e.white + e.draws + e.black), // games in each period
    m: Object.fromEntries(Object.entries(moves).sort((a, b) => count(b[1]) - count(a[1])).slice(0, 6)),
    g: eras.map((e) => e.topGames[0] && [e.topGames[0].white.name, e.topGames[0].black.name, e.topGames[0].year]),
    e: Object.fromEntries((engine?.pvs ?? []).map((p) => [san(fen, p.moves.split(' ')[0]), p.mate ? Math.sign(p.mate) * 9999 : p.cp])), // engine scores, from White's side
  };
}

const { openings } = buildBook(sources, Chess);
const known = {};
for (const o of openings) if (existsSync(file(o))) Object.assign(known, JSON.parse(readFileSync(file(o))));
for (const o of openings) {
  const mine = {};
  for (const fen of new Set(o.lines.flatMap((l) => l.steps.flatMap((s) => [s.before, s.fen])))) {
    if (!known[fen]) console.log(o.id, fen);
    mine[fen] = known[fen] ??= await look(fen);
  }
  writeFileSync(file(o), JSON.stringify(mine).replaceAll('},"', '},\n"') + '\n');
  console.log(o.id, Object.keys(mine).length, 'positions');
}
