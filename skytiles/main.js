const { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell, systemPreferences, Tray } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const fs = require('node:fs')
const path = require('node:path')
const { startSwitcher, wasStopped } = require('./switcher.js')

const NAME = app.name // "productName" in package.json, which also names the folder for its settings. Written out in tutorial.html and about.html.
const VERSION = app.getVersion()

if (!app.requestSingleInstanceLock()) app.exit() // every copy would answer Option+Tab

let listener, switcher, tray, quitting
const reported = new Set()

function report(problem) {
  if (reported.has(problem)) return
  reported.add(problem)
  console.error(problem)
  show(problem)
}

// The box stops everything until it is closed, so it waits for the switcher, which would cover it.
function show(problem) {
  if (switcher?.isOpen()) return setTimeout(show, 200, problem)
  app.focus({ steal: true }) // or the box could open behind other windows
  dialog.showErrorBox('Option+Tab has a problem', problem)
  stepBack()
}

// Without a window of its own, this app would stay in front and typing would go nowhere. Hiding hands over to the app before it.
function stepBack() {
  if (Object.keys(pages).length) return
  app.hide()
  setTimeout(() => app.show(), 200) // doesn't come to the front, but lets the switcher appear again
}

// Settings: hide everything behind the window in use, the tutorial's step and whether it is done, and the version whose news was read.
const settingsFile = path.join(app.getPath('userData'), 'settings.json')
const settings = { hideOthers: false, step: 0, taught: false, read: VERSION }
try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile, 'utf8'))) } catch {}

function set(change) {
  Object.assign(settings, change)
  try { fs.writeFileSync(settingsFile, JSON.stringify(settings)) } catch (err) { report(`Couldn't save your settings. ${err.message}`) }
  if ('hideOthers' in change) switcher?.hideOthers(settings.hideOthers)
  drawMenu()
  tellTutorial()
}

function drawMenu() {
  const news = settings.read !== VERSION
  const image = nativeImage.createFromBuffer(fs.readFileSync(path.join(__dirname, news ? 'menu-new.png' : 'menu.png')), { scaleFactor: 2 })
  image.setTemplateImage(true) // macOS makes it black or white, to suit the menu bar
  tray ??= new Tray(image)
  tray.setImage(image)
  tray.setToolTip(news ? `${NAME}: there's something new` : NAME)
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Focus on One Window', type: 'checkbox', checked: settings.hideOthers, click: i => set({ hideOthers: i.checked }) },
    // Until this is an app of its own, macOS would open Electron instead.
    { label: 'Open at Login', type: 'checkbox', enabled: app.isPackaged, checked: app.isPackaged && app.getLoginItemSettings().openAtLogin,
      click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'Tutorial', click: openTutorial },
    { label: "What's New", badge: news ? { content: 'New' } : undefined, click: () => { openPage('news', 520, 472); set({ read: VERSION }) } },
    { label: `About ${NAME}`, click: () => openPage('about', 300, 320) },
    { type: 'separator' },
    { label: `Quit ${NAME}`, role: 'quit' },
  ]))
}

const pages = {} // name -> its open window

function openPage(name, width, height, options) {
  if (pages[name]) {
    pages[name].show()
  } else {
    const page = pages[name] = new BrowserWindow({
      width, height, show: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
      titleBarStyle: 'hidden', trafficLightPosition: { x: 18, y: 18 },
      webPreferences: { preload: path.join(__dirname, 'preload.js') }, ...options,
    })
    page.on('closed', () => { delete pages[name]; if (!quitting) stepBack() })
    page.once('ready-to-show', () => page.show())
    page.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' } })
    page.loadFile(path.join(__dirname, `${name}.html`), { search: VERSION })
  }
  return pages[name]
}

// Tutorial: also the first start. It asks for each permission at the step that needs it, and ticks a step off once the person did it.
const allowed = () => systemPreferences.isTrustedAccessibilityClient(false)
const did = new Set() // 'switch', 'space': done since this step opened

function openTutorial() {
  if (pages.tutorial) return openPage('tutorial')
  const page = openPage('tutorial', 800, 500, { alwaysOnTop: true }) // so it stays in sight while they try things
  page.on('focus', tellTutorial) // they may be back from System Settings
  page.webContents.on('did-finish-load', tellTutorial)
  // Closing it halfway is fine, but not before the app can work. When macOS reopens the app, the tutorial carries on.
  page.on('close', () => { if (!quitting && allowed()) set({ taught: true, step: 0 }) })
}

function tellTutorial() {
  pages.tutorial?.webContents.send('tutorial', {
    step: settings.step, hideOthers: settings.hideOthers, did: [...did],
    allowed: allowed(), pictures: systemPreferences.getMediaAccessStatus('screen') === 'granted',
  })
}

const settingsPane = name => shell.openExternal(`x-apple.systempreferences:com.apple.preference.security?Privacy_${name}`)
const ACTIONS = {
  step(step) { did.clear(); set({ step }) },
  allow() { systemPreferences.isTrustedAccessibilityClient(true); settingsPane('Accessibility') }, // true: puts the app in that list
  pictures() { switcher?.askForPictures(); settingsPane('ScreenCapture') },
  finish(hideOthers) { set({ hideOthers }); pages.tutorial?.close() },
}
ipcMain.on('tutorial', (_, action, value) => ACTIONS[action](value))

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

async function start() {
  if (!allowed()) return setTimeout(start, 500) // macOS doesn't say when that changes
  startListener()
  switcher = await startSwitcher({ onProblem: report, onDid: what => { did.add(what); tellTutorial() }, hideOthers: settings.hideOthers })
  tellTutorial()
}

app.whenReady().then(() => {
  app.setActivationPolicy('accessory') // in the menu bar, not in the Dock
  app.dock.setIcon(path.join(__dirname, 'icon.png')) // error boxes show it too
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'fileMenu' }])) // for Cmd+W and Cmd+Q
  drawMenu()
  if (!allowed()) settings.step = settings.taught ? 1 : Math.min(settings.step, 1)
  if (!allowed() || !settings.taught) openTutorial()
  start()
})

// Opening the app again: a way in when the menu bar is too full to show the icon.
app.on('activate', openTutorial)
app.on('second-instance', openTutorial)
app.on('window-all-closed', () => {})
app.on('before-quit', () => { quitting = true })
app.on('will-quit', () => {
  listener?.kill()
  switcher?.stop()
})
