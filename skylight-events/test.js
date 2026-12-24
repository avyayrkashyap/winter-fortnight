// npm test: checks the Option+Tab keys, and that SkyLight still delivers window events. Worth running after a macOS update.
const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const assert = require('node:assert')
const { move } = require('./switcher.js')
const wait = ms => new Promise(done => setTimeout(done, ms))

function checkKeys() {
  const apps = [{ windows: [1] }, { windows: [1, 2, 3] }, { windows: [] }]
  const after = keys => {
    const { app, win, zone } = keys.split(' ').reduce(move, { apps, app: 0, win: 0, zone: 'apps' })
    return `${zone} ${app} ${win}`
  }
  assert.equal(after('tab'), 'apps 1 0')
  assert.equal(after('back'), 'apps 2 0')
  assert.equal(after('tab right right'), 'apps 0 0')
  assert.equal(after('tab down right'), 'windows 1 1')
  assert.equal(after('tab down left'), 'windows 1 2')
  assert.equal(after('tab down right up'), 'apps 1 0')
  assert.equal(after('tab down right tab'), 'apps 2 0')
  assert.equal(after('tab tab down'), 'apps 2 0') // no windows to enter
}

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  checkKeys()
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
