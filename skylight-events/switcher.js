// Option+Tab: a row of apps and Spaces, and under it the windows of the selected one.
// A Space is a group of windows the person dragged together. They always appear together, side by side.
const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require('electron')
const { spawn } = require('node:child_process')
const { createInterface } = require('node:readline')
const fs = require('node:fs')
const path = require('node:path')

// The overlay never takes keyboard focus. Instead these keys are claimed system-wide, and only while it is open.
const OPEN_KEYS = { 'Alt+Left': 'left', 'Alt+Right': 'right', 'Alt+Up': 'up', 'Alt+Down': 'down', 'Alt+Escape': 'escape' }
const QUICK_TAP = 120 // ms. Released sooner than this, it switches without showing the overlay.
const LAND = 260 // ms for windows to glide from the overlay to their real place, as in overlay.html
const GAP = 8 // points between the windows of a Space, as in macOS's own tiling
const LAYOUTS = [2, 3, '1+2', 4] // halves, thirds, a half and two quarters, quarters. In the order of the icons in overlay.html.
const SETTLE = 700 // ms for Stage Manager to finish moving windows before they are photographed

// Pure: takes { row, at, win, zone } and a key, returns the new selection. A Space is selected as a whole:
// down goes to its layouts, not its windows.
function move(s, key) {
  const step = (i, by, n) => (i + by + n) % n
  const windows = s.row[s.at].windows.length
  const below = s.row[s.at].pids ? 'layouts' : 'windows'
  const along = by => ({ ...s, zone: 'row', win: 0, at: step(s.at, by, s.row.length) })
  if (key === 'tab') return along(1)
  if (key === 'back') return along(-1)
  if (key === 'down') return windows ? { ...s, zone: below } : s
  if (key === 'up') return { ...s, zone: 'row', win: 0 }
  if (s.zone === 'layouts') return s // left and right change the Space itself: see press
  const by = key === 'right' ? 1 : -1
  return s.zone === 'row' ? along(by) : { ...s, win: step(s.win, by, windows) }
}

// Pure: puts a window in the Space at index `to` (spaces.length makes a new one), or in none if `to` is null.
// A window is in one Space at most, and a Space with no windows left is gone. A Space is { windows, layout, fresh }.
// The layout is only there if the person chose one, and is forgotten when a window comes or goes.
// Fresh means made but not used yet.
function put(spaces, { id, pid }, to) {
  const member = spaces.flatMap(s => s.windows).find(w => w.id === id && w.pid === pid) ?? { id, pid }
  const next = spaces.map(s => s.windows.filter(w => w.id !== id))
  if (to !== null) next[to] = [...(next[to] ?? []), member]
  return next
    .map((windows, i) => !spaces[i] ? { windows, fresh: true }
      : windows.length === spaces[i].windows.length ? spaces[i] : { windows, fresh: spaces[i].fresh })
    .filter(s => s.windows.length)
}

// Pure: the places of a layout in an area: columns, two by two, or a half with two quarters beside it.
// ponytail: always columns, also on a display that stands upright. Swap the two if anyone uses one.
function places(layout, area) {
  if (layout === '1+2') return [places(2, area)[0], places(4, area)[1], places(4, area)[3]]
  const { x, y, width, height } = area
  const columns = layout === 4 ? 2 : layout, rows = layout / columns
  const w = Math.floor((width - GAP * (columns + 1)) / columns), h = Math.floor((height - GAP * (rows + 1)) / rows)
  return Array.from({ length: layout }, (_, i) => (
    { x: x + GAP + (i % columns) * (w + GAP), y: y + GAP + Math.floor(i / columns) * (h + GAP), width: w, height: h }))
}

const latestFirst = (x, y) => (y.used ?? 0) - (x.used ?? 0)

// Pure: the apps, and each Space that still has an open window, the one used last first. A fresh Space waits at the end,
// by the plus it was made with, and leaves its apps where they were. A window in a Space shows
// only there, so an app with no other windows leaves the row until one is taken out again. While a window is full screen
// it can't be beside the others, so it counts as out of its Space. `areaOf` gives the usable part of a window's display.
function rowOf(apps, spaces, areaOf) {
  const open = new Map(apps.flatMap(a => a.windows).map(w => [w.id, w]))
  const groups = spaces.map((s, space) => {
    const windows = s.windows.map(m => [m, open.get(m.id)]).filter(([m, w]) => w?.pid === m.pid && !w.fullscreen).map(([, w]) => w)
    if (!windows.length) return null
    const front = windows.indexOf([...windows].sort(latestFirst)[0]) // the one that gets focus
    const layout = s.layout ?? Math.min(windows.length, 4) // one window has the display to itself
    const area = areaOf(windows[front])
    const at = places(layout, area)
    // With more windows than places, the rest go behind the first ones.
    const frames = windows.map((_, i) => at[i % at.length])
    return { space, fresh: s.fresh, pids: [...new Set(windows.map(w => w.pid))], windows, front, layout, area, frames }
  }).filter(Boolean)
  const grouped = new Set(groups.flatMap(s => s.windows))

  // macOS gives the apps in order of use, and an app's place counts for the window used last. Its other windows can be
  // elsewhere in the row. They come before the first app that was last used before they were, or at the end if unknown.
  const rank = new Map()
  const waiting = new Set(groups.filter(s => s.fresh).flatMap(s => s.windows))
  apps.forEach((a, i) => a.windows.filter(w => !waiting.has(w)).sort(latestFirst).forEach((w, j) => {
    const older = apps.findIndex((b, k) => k > i && Math.max(0, ...b.windows.map(v => v.used ?? 0)) < (w.used ?? 0))
    rank.set(w, !j ? i : older < 0 ? apps.length : older - .5)
  }))
  const rankOf = e => e.fresh ? apps.length + 1 : e.windows.length ? Math.min(...e.windows.map(w => rank.get(w))) : apps.findIndex(a => a.pid === e.pid)
  return apps
    .map(a => ({ ...a, windows: a.windows.filter(w => !grouped.has(w)) }))
    .filter((a, i) => a.windows.length || !apps[i].windows.length)
    .concat(groups)
    .sort((x, y) => rankOf(x) - rankOf(y))
}

// A helper that ends this way was stopped along with the app, for example by Ctrl-C. Otherwise something went wrong.
const wasStopped = signal => ['SIGINT', 'SIGTERM', 'SIGHUP'].includes(signal)

async function startSwitcher({ onProblem }) {
  const overlay = new BrowserWindow({
    type: 'panel', show: false, frame: false, transparent: true, hasShadow: false, roundedCorners: false, focusable: false,
    resizable: false, skipTaskbar: true, hiddenInMissionControl: true, enableLargerThanScreen: true,
    vibrancy: 'fullscreen-ui', visualEffectState: 'active', // macOS blurs the desktop behind the overlay
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  })
  overlay.setAlwaysOnTop(true, 'screen-saver')
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true })
  await overlay.loadFile(path.join(__dirname, 'overlay.html'))
  const draw = (channel, value) => { if (!overlay.isDestroyed()) overlay.webContents.send(channel, value) }

  let state = null // the selection while open
  let queued = null // keys pressed before the app list arrived; null when closed
  let dragging = false, letGo = false // letting go of Option during a drag waits for the drop
  let showTimer, settleTimer, landTimer, backdropId
  let stageTimers = [], stagedAt = 0
  let apps = [] // from the latest list
  let frontId // the front window in the latest list
  const lastUsed = new Map() // window id -> when it was last seen in front

  // Window ids last until the window closes, so Spaces survive a restart of this app but not of the Mac.
  // ponytail: ids of closed windows are never cleaned out; they match nothing and take a few bytes each.
  const spacesFile = path.join(app.getPath('userData'), 'spaces.json')
  let spaces = []
  try { spaces = JSON.parse(fs.readFileSync(spacesFile, 'utf8')).map(s => Array.isArray(s) ? { windows: s } : s) } catch {} // a list: from before layouts
  const save = () => { // at once: two saves at the same time could mix up the file
    try { fs.writeFileSync(spacesFile, JSON.stringify(spaces)) } catch (err) { onProblem(`Couldn't save your Spaces. ${err.message}`) }
  }
  const areaOf = w => screen.getDisplayMatching({ x: Math.round(w.x), y: Math.round(w.y), width: Math.round(w.width), height: Math.round(w.height) }).workArea
  const rowNow = () => rowOf(apps, spaces, areaOf)

  const helper = spawn(path.join(__dirname, 'windows'))
  const ask = command => { if (helper.stdin.writable) helper.stdin.write(command + '\n') }
  const askGroups = () => ask(['groups', ...spaces.map(s => s.windows.map(w => w.id).join(','))].join(' '))
  let problem = ''
  helper.stderr.on('data', text => { problem += text })
  helper.stdin.on('error', () => {})
  helper.on('error', err => { problem = err.message })
  helper.on('close', (_, signal) => {
    if (wasStopped(signal)) return
    close()
    globalShortcut.unregisterAll()
    onProblem(`Option+Tab stopped working. ${problem.trim()} Restart the app to try again.`)
  })

  function select(next) {
    state = next
    draw('select', state)
  }

  function use(space) {
    if (!space.fresh) return
    delete space.fresh
    save()
  }

  function setLayout(layout) {
    const entry = state?.row[state.at]
    if (!entry?.pids || !LAYOUTS.includes(layout)) return
    spaces[entry.space].layout = layout
    save()
    select({ ...state, row: rowNow() })
  }

  const area4 = f => [f.x, f.y, f.width, f.height].join(',')
  const arrange = (area, moves) => ask(['arrange', area4(area), ...moves.map(([id, f]) => `${id},${area4(f)}`)].join(' '))

  // Puts a Space's real windows in their places, and remembers where each was, for when it is taken out.
  function layOut({ space, windows, area, frames }) {
    for (const w of windows) spaces[space].windows.find(m => m.id === w.id).was ??= { x: w.x, y: w.y, width: w.width, height: w.height }
    save()
    arrange(area, windows.map((w, i) => [w.id, frames[i]]))
  }

  function press(key) {
    if (state?.zone === 'layouts' && (key === 'left' || key === 'right')) {
      setLayout(LAYOUTS.at((LAYOUTS.indexOf(state.row[state.at].layout) + (key === 'right' ? 1 : -1)) % LAYOUTS.length))
    } else if (state) {
      select(move(state, key))
    } else if (queued) {
      queued.push(key)
    } else {
      hide() // it may still be on its way out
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
    const { bounds } = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
    overlay.setBounds(bounds)
    overlay.webContents.setZoomFactor(Math.min(bounds.width / 1440, bounds.height / 900)) // the size it was designed at
    overlay.setIgnoreMouseEvents(false)
    overlay.showInactive()
    ask(`mouse ${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`)
  }

  function finish() {
    clearTimeout(showTimer)
    for (const shortcut of Object.keys(OPEN_KEYS)) globalShortcut.unregister(shortcut)
    ask('mouse')
    state = queued = null
    dragging = letGo = false
  }

  function hide() {
    clearTimeout(landTimer)
    draw('select', null)
    if (overlay.isDestroyed()) return
    overlay.hide()
    overlay.setOpacity(1)
  }

  function close() {
    finish()
    hide()
  }

  // Once the pictures cover the real windows, fading the overlay only takes away the blur.
  function fade(opacity) {
    if (opacity <= 0 || overlay.isDestroyed()) return hide()
    overlay.setOpacity(opacity)
    landTimer = setTimeout(fade, 16, opacity - .2)
  }

  function onList(list) {
    // This app has no windows to switch to. If it is in front, after a click on its Dock icon, the next app is the one to go to.
    const ours = list[0]?.pid === process.pid
    apps = list.filter(a => a.pid !== process.pid)
    const front = apps[0]?.windows.find(w => w.onScreen)
    if (front) {
      // A Space is used as a whole. Opening it gives each of its apps a turn in front, so they all move up in macOS's order.
      const space = spaces.find(s => s.windows.some(w => w.id === front.id))
      for (const w of space?.windows ?? []) lastUsed.set(w.id, Date.now() - 1)
      lastUsed.set(front.id, Date.now())
      if (space && frontId && front.id !== frontId) use(space) // switched to some other way than Option+Tab
    }
    frontId = front?.id
    draw('apps', apps)
    for (const a of apps) {
      delete a.icon // the overlay has it now
      for (const w of a.windows) Object.assign(w, { pid: a.pid, app: a.name, used: lastUsed.get(w.id) })
      a.windows.sort(latestFirst)
    }
    if (queued && !state && apps.length) {
      const row = rowNow()
      const at = ours ? row.length - 1 : Math.max(0, row.findIndex(e => e.windows.includes(front))) // the first one, unless it is in a fresh Space
      select(queued.reduce(move, { row, at, win: 0, zone: 'row' }))
    }
    // Parked windows can only be photographed tiny or not at all, so they keep the picture from when they were on stage.
    const visible = apps.flatMap(a => a.windows).filter(w => !w.parked && (state || w.onScreen))
    if (visible.length) ask('shoot ' + visible.map(w => w.id).join(' '))
  }

  // With Stage Manager off, the helper hides everything behind the focused window. Now, and again as
  // things settle: an event can arrive a moment before the change it is about.
  function stage() {
    stageTimers.forEach(clearTimeout)
    stageTimers = [30, 150].map(ms => setTimeout(ask, ms, 'stage'))
    if (Date.now() - stagedAt < 30) return // events come in bursts
    stagedAt = Date.now()
    ask('stage')
  }

  // Clicks reach the overlay by way of the helper, because a real one would bring this app to the front.
  function onMouse({ mouse: type, x, y }) {
    if (!state || overlay.isDestroyed()) return
    const { x: left, y: top } = overlay.getBounds()
    overlay.webContents.sendInputEvent({ type, x: Math.round(x - left), y: Math.round(y - top), button: 'left', clickCount: 1 })
  }

  function onReleased() {
    if (!state) return
    if (dragging) { letGo = true; return }
    const entry = state.row[state.at]
    const win = entry.windows[entry.front ?? state.win]
    finish()
    ask(`focus ${win?.pid ?? entry.pid} ${win?.id ?? 0}`)
    if (entry.pids) {
      use(spaces[entry.space])
      layOut(entry)
    }
    ask('stage') // now, while the overlay still covers the desktop
    // The switch has happened underneath. A full screen or parked window has no place here to glide to.
    if (!win || win.fullscreen || win.parked || !overlay.isVisible()) return hide()
    overlay.setIgnoreMouseEvents(true)
    const going = entry.pids ? entry.windows.map((w, i) => [w.id, entry.frames[i]]) : [[win.id, win]]
    draw('land', { going, bounds: overlay.getBounds() })
    landTimer = setTimeout(fade, LAND, .8)
  }

  ipcMain.on('pick', (_, { at, win }) => {
    if (state) select({ ...state, at, win: win ?? 0, zone: win === undefined ? 'row' : 'windows' })
  })
  ipcMain.on('arrange', (_, name) => setLayout(LAYOUTS.find(l => String(l) === name)))
  ipcMain.on('drag', (_, on) => {
    dragging = on
    if (!on && letGo) { letGo = false; onReleased() }
  })
  ipcMain.on('drop', (_, { id, to }) => {
    const win = apps.flatMap(a => a.windows).find(w => w.id === id)
    if (!state || !win || (to !== null && win.fullscreen)) return
    const left = spaces.find(s => s.windows.some(w => w.id === id))
    const { was } = left?.windows.find(w => w.id === id && w.pid === win.pid) ?? {}
    spaces = put(spaces, win, to === 'new' ? spaces.length : to)
    save()
    if (was && to === null) {
      arrange(was, [[id, was]]) // exactly, even if that is partly off the display
      Object.assign(win, was)
    }
    askGroups()
    stage()
    // Stay on the same app or Space, which may have moved along the row. If it is gone, follow the window.
    const before = state.row[state.at]
    const row = rowNow()
    // The rest of the Space it left move up to the next layout. If they were never laid out, that waits until it is opened.
    const rest = left?.windows.filter(m => m.id !== id && m.was).map(m => m.id)
    const smaller = rest?.length && row.find(e => e.pids && e.windows.some(w => rest.includes(w.id)))
    if (smaller) layOut(smaller)
    const same = row.findIndex(e => before.pid ? e.pid === before.pid
      : e.pids && e.windows.some(w => w.id !== id && before.windows.some(b => b.id === w.id)))
    if (same >= 0) return select({ ...state, row, at: same, win: Math.min(state.win, Math.max(0, row[same].windows.length - 1)) })
    const at = row.findIndex(e => e.windows.some(w => w.id === id))
    select({ row, at, win: row[at].windows.findIndex(w => w.id === id), zone: 'row' })
  })

  createInterface({ input: helper.stdout }).on('line', line => {
    const m = JSON.parse(line)
    if (m.list) onList(m.list)
    else if (m.shot) draw('shot', m)
    else if (m.mouse) onMouse(m)
    else if (m.released) onReleased()
    else {
      const missing = [!m.accessibility && 'Accessibility', !m.screenRecording && 'Screen Recording'].filter(Boolean)
      if (missing.length) onProblem(`Option+Tab needs ${missing.join(' and ')} access. Allow the app you started this from, such as Terminal, in System Settings > Privacy & Security. Then restart.`)
      backdropId = m.backdrop
      askGroups()
      ask('list') // the first list is slow, so get it done before the first Option+Tab
      stage()
    }
  })

  const taken = [['Alt+Tab', 'tab'], ['Alt+Shift+Tab', 'back']].filter(([shortcut, key]) => !globalShortcut.register(shortcut, () => press(key)))
  if (taken.length) onProblem('Another app is already using Option+Tab. Quit it, then restart this app.')

  const overlayId = Number(overlay.getMediaSourceId().split(':')[1])
  return {
    // Each event from the listener means another window may be the focused one.
    onEvent(e) {
      if (e.window && (e.window === overlayId || e.window === backdropId)) return
      stage()
      // These say when a window may have come on stage: created, on screen, Space or app switched.
      if (![1325, 815, 1401, 1508].includes(e.id)) return
      clearTimeout(settleTimer)
      settleTimer = setTimeout(() => { if (!queued) ask('list') }, SETTLE)
    },
    stop: () => helper.kill(),
  }
}

module.exports = { startSwitcher, wasStopped, move, put, places, rowOf }
