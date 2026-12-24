// npm test: checks the Option+Tab keys and Spaces, and that SkyLight still delivers window events. Worth running after a macOS update.
const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const assert = require('node:assert')
const { move, put, rowOf } = require('./switcher.js')
const wait = ms => new Promise(done => setTimeout(done, ms))

function checkKeys() {
  const row = [{ windows: [1] }, { windows: [1, 2, 3] }, { windows: [] }]
  const after = keys => {
    const { at, win, zone } = keys.split(' ').reduce(move, { row, at: 0, win: 0, zone: 'row' })
    return `${zone} ${at} ${win}`
  }
  assert.equal(after('tab'), 'row 1 0')
  assert.equal(after('back'), 'row 2 0')
  assert.equal(after('tab right right'), 'row 0 0')
  assert.equal(after('tab down right'), 'windows 1 1')
  assert.equal(after('tab down left'), 'windows 1 2')
  assert.equal(after('tab down right up'), 'row 1 0')
  assert.equal(after('tab down right tab'), 'row 2 0')
  assert.equal(after('tab tab down'), 'row 2 0') // no windows to enter
}

function checkSpaces() {
  const w = (id, pid) => ({ id, pid })
  const ids = spaces => spaces.map(s => s.map(m => m.id).join(',')).join(' | ')
  let spaces = put([], w(1, 10), 0)
  spaces = put(spaces, w(2, 20), 0)
  spaces = put(spaces, w(3, 10), spaces.length)
  assert.equal(ids(spaces), '1,2 | 3')
  assert.equal(ids(put(spaces, w(2, 20), 1)), '1 | 3,2') // moves, because a window is in one Space at most
  assert.equal(ids(put(spaces, w(3, 10), 0)), '1,2,3') // the emptied Space is gone
  assert.equal(ids(put(spaces, w(1, 10), null)), '2 | 3')

  // Window 2 has closed, and id 3 now belongs to another app: neither shows up.
  const apps = [{ pid: 10, windows: [w(1, 10)] }, { pid: 30, windows: [w(3, 30)] }]
  const row = rowOf(apps, spaces)
  assert.equal(row.length, 3)
  assert.deepEqual(row[2], { space: 0, pids: [10], windows: [w(1, 10)] })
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
