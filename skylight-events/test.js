// npm test: checks the Option+Tab keys and Spaces, and that SkyLight still delivers window events. Worth running after a macOS update.
const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const assert = require('node:assert')
const { move, put, places, rowOf } = require('./switcher.js')
const wait = ms => new Promise(done => setTimeout(done, ms))

function checkKeys() {
  const row = [{ windows: [1] }, { windows: [1, 2, 3] }, { windows: [] }, { pids: [1], windows: [1, 2] }]
  const after = keys => {
    const { at, win, zone } = keys.split(' ').reduce(move, { row, at: 0, win: 0, zone: 'row' })
    return `${zone} ${at} ${win}`
  }
  assert.equal(after('tab'), 'row 1 0')
  assert.equal(after('back'), 'row 3 0')
  assert.equal(after('tab right right right'), 'row 0 0')
  assert.equal(after('tab down right'), 'windows 1 1')
  assert.equal(after('tab down left'), 'windows 1 2')
  assert.equal(after('tab down right up'), 'row 1 0')
  assert.equal(after('tab down right tab'), 'row 2 0')
  assert.equal(after('tab tab down'), 'row 2 0') // no windows to enter
  assert.equal(after('back down right'), 'layouts 3 0') // a Space is selected as a whole
  assert.equal(after('back down up right'), 'row 0 0')
}

function checkSpaces() {
  const w = (id, pid) => ({ id, pid })
  const ids = spaces => spaces.map(s => s.windows.map(m => m.id).join(',')).join(' | ')
  let spaces = put([], w(1, 10), 0)
  spaces = put(spaces, w(2, 20), 0)
  spaces = put(spaces, w(3, 10), spaces.length)
  assert.equal(ids(spaces), '1,2 | 3')
  assert.equal(ids(put(spaces, w(2, 20), 1)), '1 | 3,2') // moves, because a window is in one Space at most
  assert.equal(ids(put(spaces, w(3, 10), 0)), '1,2,3') // the emptied Space is gone
  assert.equal(ids(put(spaces, w(1, 10), null)), '2 | 3')
  // A Space is fresh from when it is made, also while windows come and go.
  assert.deepEqual(put(put([{ windows: [w(9, 90)] }], w(1, 10), 1), w(2, 20), 1).map(s => s.fresh), [undefined, true])
  // A chosen layout lasts until a window comes or goes, in that Space only.
  const chosen = spaces.map(s => ({ ...s, layout: 4 }))
  assert.deepEqual(put(chosen, w(5, 50), 1).map(s => s.layout), [4, undefined])
  assert.deepEqual(put(chosen, w(1, 10), 0).map(s => s.layout), [4, 4]) // it was there already

  // Window 2 has closed, and id 3 now belongs to another app: neither is in a Space any more.
  spaces.forEach(s => delete s.fresh)
  const show = row => row.map(e => `${e.pid ?? 'space'}:${e.windows.map(m => m.id)}`).join(' ')
  const apps = [{ pid: 10, windows: [w(1, 10), w(4, 10)] }, { pid: 30, windows: [w(3, 30)] }, { pid: 40, windows: [] }]
  assert.equal(show(rowOf(apps, spaces, () => ({}))), 'space:1 30:3 40: 10:4')
  // Full screen, a window can't be beside the others.
  assert.equal(show(rowOf([{ pid: 10, windows: [{ ...w(1, 10), fullscreen: true }] }], spaces, () => ({}))), '10:1')
  // An app whose only window is in a Space shows only there, and comes back when it is taken out.
  spaces = put(spaces, w(3, 30), 0)
  assert.equal(show(rowOf(apps, spaces, () => ({}))), 'space:1,3 40: 10:4')
  assert.equal(show(rowOf(apps, put(spaces, w(3, 30), null), () => ({}))), 'space:1 30:3 40: 10:4')


  // The row is in order of use, Spaces too. The first app is the front one.
  const order = (used, ...members) => show(rowOf(used.map(([pid, ...windows]) => ({ pid, windows: windows.map(([id, used]) => ({ id, pid, used })) })),
    members.map(ids => ({ windows: ids.map(id => ({ id, pid: Math.floor(id / 10) * 10 })) })), () => ({})))
  assert.equal(order([[10, [11, 9]], [20, [21, 7]], [30, [31, 5]]], [21]), '10:11 space:21 30:31') // where its app was
  assert.equal(order([[10, [11, 9]], [20, [21, 8]], [30, [31, 5]]], [21, 11]), 'space:21,11 30:31') // in front, the next app follows
  assert.equal(order([[10, [11, 9], [12, 3]], [20, [21, 8]], [30, [31, 5]], [40, [41, 2]]], [11, 21]), 'space:11,21 30:31 10:12 40:41') // its other window is older
  assert.equal(order([[10, [12, 9], [11, 6]], [20, [21, 7]], [30, [31, 5]]], [11]), '10:12 20:21 space:11 30:31')
  // A fresh Space waits at the end, whatever is in it, and the app it took a window from stays where it was.
  const fresh = rowOf([{ pid: 10, windows: [{ ...w(1, 10), used: 9 }, w(2, 10)] }, { pid: 20, windows: [w(3, 20)] }], put([], w(1, 10), 0), () => ({}))
  assert.equal(show(fresh), '10:2 20:3 space:1')
  checkLayouts()
}

function checkLayouts() {
  const area = { x: 0, y: 40, width: 1000, height: 800 }
  const show = frames => frames.map(f => [f.x, f.y, f.width, f.height].join(',')).join(' ')
  assert.equal(show(places(2, area)), '8,48,488,784 504,48,488,784')
  assert.equal(show(places(3, area)), '8,48,322,784 338,48,322,784 668,48,322,784')
  assert.equal(show(places(4, area)), '8,48,488,388 504,48,488,388 8,444,488,388 504,444,488,388')

  assert.equal(show(places('1+2', area)), '8,48,488,784 504,48,488,388 504,444,488,388')

  const windows = [1, 2, 3, 4, 5].map(id => ({ id, pid: 1, x: id, y: id, width: 9, height: 9, used: id === 2 ? 7 : id === 1 ? 5 : 0 }))
  const space = (n, layout) => rowOf([{ pid: 1, windows }], [{ windows: windows.slice(0, n), layout }], () => area).find(e => e.pids)
  assert.deepEqual([1, 2, 3, 4, 5].map(n => space(n).layout), [1, 2, 3, 4, 4]) // by the number of windows
  assert.equal(show(space(1).frames), '8,48,984,784') // alone, it has the display to itself
  assert.equal(space(3, 2).layout, 2) // unless the person chose
  assert.deepEqual(space(3, 2).frames[2], space(3, 2).frames[0]) // no place left: behind the first
  assert.deepEqual(space(4, '1+2').frames[3], space(4, '1+2').frames[0])
  assert.equal(space(3).front, 1) // the one used last gets focus
}

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  checkKeys()
  checkSpaces()
  const seen = []
  const listener = spawn(`${__dirname}/listener`)
  createInterface({ input: listener.stdout }).on('line', line => seen.push(JSON.parse(line)))
  await wait(700)
  const win = new BrowserWindow({ x: 60, y: 60, width: 200, height: 150, show: false })
  const id = Number(win.getMediaSourceId().split(':')[1])
  win.showInactive(); await wait(500)
  win.setPosition(120, 120); await wait(300)
  win.setSize(260, 200); await wait(300)
  win.destroy(); await wait(1000)
  listener.kill()
  const mine = seen.filter(e => e.window === id)
  for (const want of [1325, 806, 807]) assert(mine.some(e => e.id === want), `event ${want} never arrived`)
  // On the visible Space a closing window fades out (816); elsewhere it is destroyed straight away (1326).
  assert(mine.some(e => e.id === 816 || e.id === 1326), 'nothing arrived when the window closed')
  assert(mine.every(e => e.app), 'an event is missing its app name')
  console.log(`ok, ${mine.length} events for the test window:`, mine.map(e => e.id).join(' '))
  app.exit(0)
}).catch(err => { console.error(err.message); app.exit(1) })
