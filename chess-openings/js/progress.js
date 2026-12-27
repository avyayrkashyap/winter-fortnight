// Which lines are learned and when they come back. Saved on this device only.
// Each clean run from memory moves a line one gap further away, a miss sends it back.

const GAPS = [0, 1, 3, 7, 16, 35, 90]; // days
const KEY = 'chess-openings';

export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

export function grade(rec, clean, day) {
  if (!clean) return { box: 0, due: day };
  if (rec && rec.due > day) return rec; // extra practice before it is due changes nothing
  const box = Math.min((rec?.box ?? 0) + 1, GAPS.length - 1);
  return { box, due: day + GAPS[box] };
}
{
  const a = grade(undefined, true, 10), b = grade(a, true, 11), c = grade(b, false, 12);
  console.assert(a.due === 11 && b.due === 14 && grade(b, true, 12) === b && c.due === 12 && grade(c, true, 12).due === 13, 'review schedule is broken');
}

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}

export const seen = (line) => !!saved[line.id];
export const learned = (line) => saved[line.id]?.box > 0;
export const due = (line) => seen(line) && saved[line.id].due <= today();
export const daysLeft = (line) => saved[line.id].due - today();
export function finished(line, clean) {
  saved[line.id] = grade(saved[line.id], clean, today());
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
}
