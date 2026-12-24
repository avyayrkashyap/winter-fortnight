const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')
const { startSwitcher } = require('./switcher.js')

let log, listener, switcher
const problems = []

function tellLog(channel, value) {
  if (log && !log.isDestroyed()) log.webContents.send(channel, value)
}

function report(problem) {
  problems.push(problem)
  tellLog('problem', problem)
}

function openLog() {
  log = new BrowserWindow({
    width: 940,
    height: 640,
    minWidth: 620,
    minHeight: 360,
    titleBarStyle: 'hiddenInset',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  })
  log.on('closed', () => { log = null })
  log.webContents.on('did-finish-load', () => problems.forEach(p => tellLog('problem', p)))
  log.loadFile(path.join(__dirname, 'index.html'))
}

function startListener() {
  listener = spawn(path.join(__dirname, 'listener'))
  let problem = ''
  listener.stderr.on('data', text => { problem += text })
  listener.on('error', err => { problem = err.message })
  listener.on('close', () => report(`Not receiving events. ${problem.trim()} Restart the app to try again.`))
  createInterface({ input: listener.stdout }).on('line', line => {
    const e = JSON.parse(line)
    if (e.window && switcher?.isOurs(e.window)) return // our own overlay and backdrop
    switcher?.onEvent(e)
    tellLog('event', e)
  })
}

app.whenReady().then(async () => {
  openLog()
  startListener()
  switcher = await startSwitcher({ onProblem: report })
})

// Closing the log keeps Option+Tab running. The Dock icon opens the log again.
app.on('window-all-closed', () => {})
app.on('activate', () => { if (app.isReady() && !log) openLog() })
app.on('will-quit', () => {
  listener?.kill()
  switcher?.stop()
})
