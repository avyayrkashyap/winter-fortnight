// Option+Tab: a row of apps, and under it the windows of the selected app.
const { BrowserWindow, globalShortcut, screen } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const path = require('node:path')

// The overlay never takes keyboard focus. Instead these keys are claimed system-wide, and only while it is open.
const OPEN_KEYS = { 'Alt+Left': 'left', 'Alt+Right': 'right', 'Alt+Up': 'up', 'Alt+Down': 'down', 'Alt+Escape': 'escape' }
const QUICK_TAP = 120 // ms. Released sooner than this, it switches without showing the overlay.
// SkyLight events after which another window may be the focused one:
// closed, reordered, on screen, off screen, created, destroyed, Space switched, app switched
const REFOCUS = [804, 808, 815, 816, 1325, 1326, 1401, 1508]
const SETTLE = 700 // ms for Stage Manager to finish moving windows before they are photographed

// Pure: takes { apps, app, win, zone } and a key, returns the new selection.
function move(s, key) {
  const step = (i, by, n) => (i + by + n) % n
  const windows = s.apps[s.app].windows.length
  const toApp = by => ({ ...s, zone: 'apps', win: 0, app: step(s.app, by, s.apps.length) })
  if (key === 'tab') return toApp(1)
  if (key === 'back') return toApp(-1)
  if (key === 'down') return windows ? { ...s, zone: 'windows' } : s
  if (key === 'up') return { ...s, zone: 'apps', win: 0 }
  const by = key === 'right' ? 1 : -1
  return s.zone === 'apps' ? toApp(by) : { ...s, win: step(s.win, by, windows) }
}

async function startSwitcher({ onProblem }) {
  const overlay = new BrowserWindow({
    type: 'panel', show: false, frame: false, transparent: true, hasShadow: false, focusable: false,
    resizable: false, skipTaskbar: true, hiddenInMissionControl: true, enableLargerThanScreen: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  })
  overlay.setAlwaysOnTop(true, 'screen-saver')
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
  overlay.setIgnoreMouseEvents(true)
  await overlay.loadFile(path.join(__dirname, 'overlay.html'))
  const draw = (channel, value) => { if (!overlay.isDestroyed()) overlay.webContents.send(channel, value) }

  let state = null // the selection while open
  let queued = null // keys pressed before the app list arrived; null when closed
  let showTimer, settleTimer, stageTimer, backdropId
  const lastUsed = new Map() // window id -> when it was last seen in front

  const helper = spawn(path.join(__dirname, 'windows'))
  const ask = command => { if (helper.stdin.writable) helper.stdin.write(command + '\n') }
  let problem = ''
  helper.stderr.on('data', text => { problem += text })
  helper.stdin.on('error', () => {})
  helper.on('error', err => { problem = err.message })
  helper.on('close', () => {
    close()
    globalShortcut.unregisterAll()
    onProblem(`Option+Tab stopped working. ${problem.trim()} Restart the app to try again.`)
  })

  function press(key) {
    if (state) {
      state = move(state, key)
      draw('select', state)
    } else if (queued) {
      queued.push(key)
    } else {
      queued = [key]
      for (const [shortcut, name] of Object.entries(OPEN_KEYS)) {
        globalShortcut.register(shortcut, () => name === 'escape' ? close() : press(name))
      }
      // Answered in order, so "released" can't arrive before the list it applies to.
      ask('list')
      ask('release')
      showTimer = setTimeout(show, QUICK_TAP)
    }
  }

  function show() {
    if (!state) { if (queued) showTimer = setTimeout(show, 10); return }
    overlay.setBounds(screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).bounds)
    overlay.showInactive()
  }

  function close() {
    clearTimeout(showTimer)
    for (const shortcut of Object.keys(OPEN_KEYS)) globalShortcut.unregister(shortcut)
    if (!overlay.isDestroyed()) overlay.hide()
    draw('select', null)
    state = queued = null
  }

  function onList(apps) {
    const front = apps[0]?.windows.find(w => w.onScreen)
    if (front) lastUsed.set(front.id, Date.now())
    for (const a of apps) a.windows.sort((x, y) => (lastUsed.get(y.id) ?? 0) - (lastUsed.get(x.id) ?? 0))
    draw('apps', apps)
    if (queued && !state && apps.length) {
      state = queued.reduce(move, { apps, app: 0, win: 0, zone: 'apps' })
      draw('select', state)
    }
    // Parked windows can only be photographed tiny or not at all, so they keep the picture from when they were on stage.
    const visible = apps.flatMap(a => a.windows).filter(w => !w.parked && (state || w.onScreen))
    if (visible.length) ask('shoot ' + visible.map(w => w.id).join(' '))
  }

  // With Stage Manager off, the helper hides everything behind the focused window. Once now, once when things settle.
  function stage() {
    if (!stageTimer) ask('stage')
    clearTimeout(stageTimer)
    stageTimer = setTimeout(() => { stageTimer = null; ask('stage') }, 150)
  }

  function onReleased() {
    if (!state) return
    const app = state.apps[state.app]
    const win = app.windows[state.win]
    close()
    ask(`focus ${app.pid} ${win?.id ?? 0}`)
  }

  createInterface({ input: helper.stdout }).on('line', line => {
    const m = JSON.parse(line)
    if (m.list) onList(m.list)
    else if (m.shot) draw('shot', m)
    else if (m.released) onReleased()
    else {
      const missing = [!m.accessibility && 'Accessibility', !m.screenRecording && 'Screen Recording'].filter(Boolean)
      if (missing.length) onProblem(`Option+Tab needs ${missing.join(' and ')} access. Allow the app you started this from, such as Terminal, in System Settings > Privacy & Security. Then restart.`)
      backdropId = m.backdrop
      stage()
      ask('list') // the first list is slow, so get it done before the first Option+Tab
    }
  })

  const taken = [['Alt+Tab', 'tab'], ['Alt+Shift+Tab', 'back']].filter(([shortcut, key]) => !globalShortcut.register(shortcut, () => press(key)))
  if (taken.length) onProblem('Another app is already using Option+Tab. Quit it, then restart this app.')

  const overlayId = Number(overlay.getMediaSourceId().split(':')[1])
  return {
    isOurs: windowId => windowId === overlayId || windowId === backdropId,
    // SkyLight events say when a window may have come on stage: created, on screen, Space or app switched.
    onEvent(e) {
      if (REFOCUS.includes(e.id)) stage()
      if (![1325, 815, 1401, 1508].includes(e.id)) return
      clearTimeout(settleTimer)
      settleTimer = setTimeout(() => { if (!queued) ask('list') }, SETTLE)
    },
    stop: () => helper.kill(),
  }
}

module.exports = { startSwitcher, move }
