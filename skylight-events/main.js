const { app, BrowserWindow } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')

let listener

function startListener(contents) {
  listener?.kill()
  const child = listener = spawn(path.join(__dirname, 'listener'))
  const send = (channel, value) => {
    if (child === listener && !contents.isDestroyed()) contents.send(channel, value)
  }
  let problem = ''
  child.stderr.on('data', text => { problem += text })
  child.on('error', err => send('stopped', err.message))
  child.on('close', code => send('stopped', problem.trim() || `The listener exited with code ${code}.`))
  createInterface({ input: child.stdout }).on('line', line => send('event', JSON.parse(line)))
}

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 940,
    height: 640,
    minWidth: 620,
    minHeight: 360,
    titleBarStyle: 'hiddenInset',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  })
  win.webContents.on('did-finish-load', () => startListener(win.webContents))
  win.loadFile(path.join(__dirname, 'index.html'))
})

app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => listener?.kill())
