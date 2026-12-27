// Reads the files in openings/ and checks them. No screen code here: games.mjs uses it too.
// Format is explained in README.md. Anything wrong throws an error that names the file, line and move.

const PRINCIPLE = ['goal', 'target', 'how', 'price', 'they'];
const push = (map, key, value) => (map.has(key) ? map.get(key).push(value) : map.set(key, [value]));
// two openings can describe the same answer: keep it once, with the better text
function add(map, key, step) {
  const known = map.get(key)?.find((s) => s.san === step.san);
  if (!known) return push(map, key, step);
  if (known.answer && !step.answer) known.why = step.why;
  known.answer ||= step.answer;
}

export function buildBook(sources, Chess) {
  const side = new Map(); // position -> other answers to it. Shared by all openings, so each is written once
  const stories = new Map(); // position -> { name, text }

  const openings = sources.map((src) => {
    const next = new Map(); // position -> moves this opening's lines play from it
    const ends = new Map(); // position -> the line that stops there
    const fail = (line, what) => { throw Error(`openings/${src.id}.js, "${line}": ${what}`); };
    for (const key of PRINCIPLE) if (!src.principle?.[key]) fail('principle', `${key} is missing`);

    const lines = src.lines.map((l) => {
      const game = new Chess(), steps = [];
      const play = (g, token) => {
        const san = token.replace('?', '');
        let m;
        try { m = g.move(san); } catch { fail(l.name, `${san} is not legal after ${g.history().join(' ')}`); }
        if (m.san !== san) fail(l.name, `write ${m.san}, not ${san}`);
        return { san, from: m.from, to: m.to, color: m.color, piece: m.piece, captured: m.captured, before: m.before, fen: m.after, bad: token.endsWith('?') };
      };
      const advance = (token, why) => {
        const m = play(game, token);
        const known = next.get(m.before)?.find((s) => s.san === m.san);
        const step = known ?? m;
        if (!known) push(next, m.before, step);
        step.why ||= why;
        step.bad ||= m.bad;
        if (!step.why) fail(l.name, `${m.san} has no reason`);
        if (step.color === src.side && next.get(m.before).length > 1) fail(l.name, `two different moves for you in one position: ${next.get(m.before).map((s) => s.san)}`);
        steps.push(step);
      };
      for (const token of (l.from ?? '').split(' ').filter(Boolean)) advance(token);
      for (const row of l.moves.trim().split('\n').map((r) => r.trim())) {
        const fen = game.fen();
        if (row.startsWith('@')) {
          const [, name, text] = row.match(/^@ ([^:]+): (.+)$/) ?? fail(l.name, `history should look like "@ Name: text", not "${row}"`);
          stories.set(fen, { name, text });
        } else if (row.startsWith('>')) {
          const [, reply, answer, why] = row.match(/^> (\S+)(?: \/ (\S+))? (.+)$/) ?? fail(l.name, `an answer should look like "> Nf6 / d3 text", not "${row}"`);
          const g = new Chess(fen), step = { ...play(g, reply), why };
          add(side, fen, step);
          if (answer) add(side, step.fen, { ...play(g, answer), why: `A good answer to ${step.san}.`, answer: true });
        } else {
          const [, token, why] = row.match(/^(\S+)\s*(.*)$/);
          advance(token, why);
        }
      }
      const line = { ...l, id: `${src.id}/${l.name}`, steps };
      ends.set(game.fen(), line);
      return line;
    });
    for (const key of ['thumb', 'view']) if (!lines[0].steps[(src[key] ?? src.thumb) - 1]) fail(key, `the first line has only ${lines[0].steps.length} moves`);
    const opening = { ...src, lines, next, ends };
    for (const l of lines) l.opening = opening;
    return opening;
  });

  return {
    openings,
    story: (fen) => stories.get(fen),
    // every answer the app knows in a position: this opening's own moves first, then the others
    replies(opening, fen) {
      const own = opening.next.get(fen) ?? [];
      return [...own, ...(side.get(fen) ?? []).filter((s) => !own.some((o) => o.san === s.san))];
    },
    // another opening that has this position in its lines
    elsewhere: (opening, fen) => openings.find((o) => o !== opening && (o.next.has(fen) || o.ends.has(fen))),
  };
}

export const number = (i) => `${(i >> 1) + 1}${i % 2 ? '...' : '.'}`;
