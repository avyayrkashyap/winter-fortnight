const { app, BrowserWindow, dialog } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')
const { startSwitcher, wasStopped } = require('./switcher.js')

let listener, switcher
const reported = new Set()

function report(problem) {
  if (reported.has(problem)) return
  reported.add(problem)
  console.error(problem)
  show(problem)
}

// The box stops everything until it is closed, so it waits for the switcher, which would cover it.
function show(problem) {
  if (BrowserWindow.getAllWindows().some(w => w.isVisible())) return setTimeout(show, 200, problem)
  app.focus({ steal: true }) // or the box could open behind other windows
  dialog.showErrorBox('Option+Tab has a problem', problem)
}

function startListener() {
  listener = spawn(path.join(__dirname, 'listener'))
  let problem = ''
  listener.stderr.on('data', text => { problem += text })
  listener.on('error', err => { problem = err.message })
  listener.on('close', (_, signal) => {
    if (!wasStopped(signal)) report(`It no longer notices when windows change. ${problem.trim()} Restart the app to try again.`)
  })
  createInterface({ input: listener.stdout }).on('line', line => switcher?.onEvent(JSON.parse(line)))
}

app.whenReady().then(async () => {
  app.dock.setIcon(path.join(__dirname, 'icon.png'))
  startListener()
  switcher = await startSwitcher({ onProblem: report })
})

app.on('will-quit', () => {
  listener?.kill()
  switcher?.stop()
})
