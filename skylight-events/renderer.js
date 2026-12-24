// `guess: true` means the meaning comes from other open-source tools, not from a test on this Mac.
const GROUPS = [
  { group: 'window', title: 'Windows', events: [
    { id: 1325, name: 'Created' },
    { id: 806, name: 'Moved' },
    { id: 807, name: 'Resized' },
    { id: 815, name: 'Came on screen', note: 'Also fires for every window that appears when you switch Spaces.' },
    { id: 816, name: 'Left the screen', note: 'Also fires for every window that disappears when you switch Spaces.' },
    { id: 804, name: 'Closed' },
    { id: 1326, name: 'Destroyed' },
    { id: 808, name: 'Reordered', guess: true },
    { id: 811, name: 'Level changed', guess: true },
    { id: 1322, name: 'Title changed', guess: true },
  ] },
  { group: 'space', title: 'Spaces', events: [
    { id: 1401, name: 'Space switched', guess: true },
    { id: 1327, name: 'Space created', guess: true },
    { id: 1328, name: 'Space destroyed', guess: true },
    { id: 1204, name: 'Mission Control opened', guess: true },
  ] },
  { group: 'app', title: 'Apps', events: [{ id: 1508, name: 'App switched', guess: true }] },
  // Off at first: event 125 alone can arrive 60 times a second.
  { group: 'other', title: 'Undocumented', events: [
    { id: 'other', name: 'Unknown events', off: true, note: 'Some of these arrive 60 times a second.' },
  ] },
]
const MAX_ROWS = 1000
const LISTENING = 'Listening. Move a window, switch apps or swipe to another Space, and it shows up here.'

const $ = id => document.getElementById(id)
const el = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const kinds = {}
for (const { group, title, events } of GROUPS) {
  const set = el('fieldset', { className: group }, el('legend', {}, title))
  for (const { id, name, guess, off, note = '' } of events) {
    const box = el('input', { type: 'checkbox', checked: !off, id: `show-${id}`, onchange: refilter })
    const output = el('output', {}, '0')
    const label = el('label', { className: 'unseen', title: guess ? `Event ${id}. Unconfirmed meaning, taken from other open-source tools.` : note },
      box, name + (guess ? ' ?' : ''), output)
    set.append(label)
    kinds[id] = { group, name, guess, box, output, label, count: 0 }
  }
  $('kinds').append(set)
}

let paused = false
// Newest rows. A repeat within a second bumps the row's count, so a window drag is one row
// even when another window is moving at the same time.
let recent = []

function refilter() {
  const query = $('search').value.trim().toLowerCase()
  for (const row of $('log').rows) row.hidden = !matches(row, query)
  updateEmpty()
}
function updateEmpty() {
  const rows = [...$('log').rows]
  $('empty').hidden = rows.some(row => !row.hidden)
  $('empty').textContent = rows.some(row => kinds[row.dataset.kind].box.checked) ? 'No events match this filter.' : LISTENING
}
const matches = (row, query) => kinds[row.dataset.kind].box.checked && row.dataset.text.includes(query)

const clock = ms => {
  const d = new Date(ms)
  return d.toLocaleTimeString('en-GB') + '.' + String(d.getMilliseconds()).padStart(3, '0')
}

window.skylight.onEvent(e => {
  if (paused) return
  const key = kinds[e.id] ? e.id : 'other'
  const kind = kinds[key]
  kind.output.value = ++kind.count
  kind.label.classList.remove('unseen')

  const name = key === 'other' ? `Unknown, ${e.bytes} bytes` : kind.name + (kind.guess ? ' ?' : '')
  const where = [e.window && `Window ${e.window}`, e.space && `Space ${e.space}`].filter(Boolean).join(', ')
  const text = [name, e.app, where, e.id].join(' ').toLowerCase()

  const repeat = recent.find(r => r.row.dataset.text === text && e.time - r.time < 1000)
  if (repeat) {
    repeat.time = e.time
    repeat.row.cells[1].textContent = `${name} ×${++repeat.times}`
    return
  }
  const row = el('tr', { className: kind.group },
    ...[clock(e.time), name, e.app ?? '', where, e.id].map(v => el('td', { title: v }, String(v))))
  row.dataset.kind = key
  row.dataset.text = text
  row.hidden = !matches(row, $('search').value.trim().toLowerCase())
  $('log').prepend(row)
  if ($('log').rows.length > MAX_ROWS) $('log').lastChild.remove()
  if (!row.hidden) $('empty').hidden = true
  recent = [{ row, time: e.time, times: 1 }, ...recent].slice(0, 20)
})

window.skylight.onStopped(reason => {
  $('stopped').textContent = `Not receiving events. ${reason} Restart the app to try again.`
  $('stopped').hidden = false
})

$('search').oninput = refilter
updateEmpty()
$('pause').onclick = () => {
  paused = !paused
  $('pause').textContent = paused ? 'Resume' : 'Pause'
}
$('clear').onclick = () => {
  $('log').replaceChildren()
  recent = []
  for (const kind of Object.values(kinds)) {
    kind.output.value = kind.count = 0
    kind.label.classList.add('unseen')
  }
  updateEmpty()
}
