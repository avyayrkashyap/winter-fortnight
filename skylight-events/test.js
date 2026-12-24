// npm test: checks SkyLight still delivers window events. Worth running after a macOS update.
const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const assert = require('node:assert')
const wait = ms => new Promise(done => setTimeout(done, ms))

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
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
  // 815 and 816 are left out: they need the window's Space to be the one on screen.
  for (const want of [1325, 806, 807, 1326]) assert(mine.some(e => e.id === want), `event ${want} never arrived`)
  assert(mine.every(e => e.app), 'an event is missing its app name')
  console.log(`ok, ${mine.length} events for the test window:`, mine.map(e => e.id).join(' '))
  app.exit(0)
}).catch(err => { console.error(err.message); app.exit(1) })
