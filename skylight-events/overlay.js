const $ = id => document.getElementById(id)
const el = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const icons = new Map() // pid -> image, sent once per app
const shots = new Map() // window id -> latest picture. Kept in memory only.
let selection = null
let last = null // the place in the row that was drawn last, to tell which way the person moved
let landing = false // Option was let go, and windows are gliding to their real place
let drag = null // { win, ghost, to } while a window is being dragged

// Where a window stands, by how far it is from the front one. Values from the Paper design.
const FRONT = { x: 0, k: 1, tilt: 0, z: 9, o: 1 }
const SIDE = [
  { x: 522, k: .409, tilt: 34, z: 5, o: 1 },
  { x: 596, k: .356, tilt: 34, z: 4, o: 1 },
  { x: 596, k: .32, tilt: 34, z: 3, o: 0 },
]

// Windows after the front one wait on the right, the rest on the left. With an odd one out, the left gets it.
function place(i, front, count) {
  const after = (i - front + count) % count
  if (!after) return FRONT
  const right = Math.max(1, Math.floor((count - 1) / 2))
  const side = after <= right ? 1 : -1
  const depth = (side > 0 ? after : count - after) - 1
  const s = SIDE[Math.min(depth, SIDE.length - 1)]
  return { ...s, x: s.x * side, tilt: -s.tilt * side }
}

const SLIDE = 480 // how far windows travel when another app or Space is selected
const CENTRE = 480 // the middle of the stage, from the top

function stand(node, p) {
  const values = { x: `${p.x}px`, y: `${p.y ?? 0}px`, k: p.k, tilt: `${p.tilt}deg`, z: p.z, o: p.o }
  for (const name in values) node.style.setProperty(`--${name}`, values[name])
}

function leave(node, slide) {
  node.classList.add('leaving')
  node.style.setProperty('--x', `${parseFloat(node.style.getPropertyValue('--x')) - slide}px`)
  node.style.setProperty('--z', 1)
  node.style.setProperty('--o', 0)
  node.leaving = setTimeout(() => node.remove(), slide ? 300 : 0)
}

// Keeps the node for a key that is already there, so CSS can animate what changed.
function sync(parent, items, key, make) {
  const old = new Map([...parent.children].map(n => [n.dataset.key, n]))
  const keys = items.map(item => String(key(item)))
  for (const [k, node] of old) if (k !== undefined && !keys.includes(k)) node.remove()
  return items.map((item, i) => {
    const node = old.get(keys[i]) ?? make(item)
    node.dataset.key = keys[i]
    if (parent.children[i] !== node) parent.insertBefore(node, parent.children[i] ?? null)
    return node
  })
}

const iconOf = pid => el('img', { src: icons.get(pid) ?? '', alt: '' })

function spaceIcons(pids) {
  const more = pids.length > 3 ? [el('span', { className: 'more' }, el('i'), el('i'), el('i'))] : []
  return [...pids.slice(0, 3).map(iconOf), ...more]
}

function windowNode(w) {
  const k = Math.min(1, 680 / w.width, 440 / w.height)
  const node = el('div', { className: 'window' }, el('div', { className: 'picture' }), el('p', {}, w.title || w.app),
    el('button', { className: 'remove' }, 'Remove from Space'))
  node.dataset.id = w.id
  node.style.setProperty('--w', `${w.width * k}px`)
  node.style.setProperty('--h', `${w.height * k}px`)
  return node
}

function fillPicture(node, w) {
  const src = shots.get(w.id) ?? icons.get(w.pid) ?? ''
  const picture = node.querySelector('.picture')
  if (picture.firstChild?.src === src && src) return
  picture.replaceChildren(el('img', { className: shots.has(w.id) ? 'shot' : 'icon', src, alt: '' }))
}

function render() {
  $('switcher').hidden = !selection
  landing = false
  if (!selection) {
    endDrag()
    last = null
    $('stage').replaceChildren()
    return
  }
  const { row, at, win, zone } = selection
  const current = row[at]
  const mark = (node, entry, ...names) => {
    node.className = ['tile', ...names, entry === current && 'picked', !entry.windows.length && 'bare'].filter(Boolean).join(' ')
    node.dataset.at = row.indexOf(entry)
  }
  $('switcher').className = zone === 'windows' ? 'among-windows' : ''
  $('switcher').classList.toggle('dragging', !!drag)
  $('switcher').classList.toggle('in-space', !!current.pids)

  const apps = row.filter(e => e.pid)
  sync($('apps'), apps, a => a.pid, a => el('div', { ariaLabel: a.name }, iconOf(a.pid))).forEach((n, i) => mark(n, apps[i]))

  for (const node of $('spaces').querySelectorAll('.space')) node.remove()
  for (const s of row.filter(e => e.pids)) {
    const node = el('div', {}, ...spaceIcons(s.pids))
    mark(node, s, 'space', s.pids.length === 1 && 'one')
    node.dataset.to = s.space
    $('new').before(node)
  }

  const steps = last === null ? 0 : (at - last + row.length) % row.length
  // One step can wrap round the end of the row, and still counts as going that way.
  const slide = SLIDE * (steps === 1 ? 1 : steps === row.length - 1 ? -1 : Math.sign(steps && at - last))
  last = at

  const { windows } = current
  $('none')?.remove()
  const onStage = new Map([...$('stage').children].map(node => [Number(node.dataset.id), node]))
  for (const [id, node] of onStage) if (!node.leaving && !windows.some(w => w.id === id)) leave(node, slide)
  windows.forEach((w, i) => {
    const p = place(i, win, windows.length)
    const known = onStage.get(w.id) // still here, or on its way out: it turns around from where it is
    const node = known ?? windowNode(w)
    clearTimeout(node.leaving)
    node.leaving = null
    node.className = `window${p.k === 1 ? ' front' : p.z < 5 ? ' behind' : ''}${drag?.win.id === w.id ? ' lifted' : ''}`
    node.dataset.win = i
    fillPicture(node, w)
    if (!known) {
      stand(node, { ...p, x: p.x + slide, o: slide ? 0 : p.o })
      $('stage').append(node)
      node.offsetWidth // draw it there first, so the next line animates
    }
    stand(node, p)
  })
  if (!windows.length) {
    $('stage').append(el('p', { id: 'none' }, el('strong', {}, `${current.name} has no open windows`), 'Let go of Option to switch to it anyway.'))
  }
}

// Dragging a window onto the plus or a Space, or from a Space back onto the apps.
let pressed = null // where the button went down, until it moves far enough to be a drag

function targetAt(x, y) {
  const node = document.elementFromPoint(x, y)
  const tile = node?.closest('[data-to]')
  if (tile) return drag.win.fullscreen ? null : tile
  return selection.row[selection.at].pids ? node?.closest('#apps') : null
}

function startDrag(node, win) {
  const ghost = el('div', { id: 'ghost' }, node.querySelector('.picture').cloneNode(true))
  ghost.style.cssText = node.style.cssText
  document.body.append(ghost)
  drag = { win, ghost, target: null }
  window.skylight.drag(true)
  $('note').textContent = win.fullscreen ? `${win.title || win.app} is full screen, so it can't join a Space. Take it out of full screen first.`
    : selection.row[selection.at].pids ? 'Drop it on your apps to take it out of this Space.' : ''
  render()
}

function endDrag() {
  if (!drag) return
  drag.ghost.remove()
  drag.target?.classList.remove('over')
  drag = null
  $('note').textContent = ''
}

addEventListener('pointerdown', e => {
  if (e.button || !selection) return
  const node = e.target.closest('.window')
  pressed = { x: e.clientX, y: e.clientY, node, win: node && selection.row[selection.at].windows[node.dataset.win] }
})
addEventListener('pointermove', e => {
  if (!drag && pressed?.win && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 4) startDrag(pressed.node, pressed.win)
  if (!drag) return
  drag.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
  const target = targetAt(e.clientX, e.clientY)
  drag.target?.classList.remove('over')
  target?.classList.add('over')
  drag.target = target
  drag.ghost.classList.toggle('small', !!target)
})
addEventListener('pointerup', e => {
  const wasPressed = pressed
  pressed = null
  if (drag) {
    const target = targetAt(e.clientX, e.clientY)
    if (target) window.skylight.drop(drag.win.id, target.dataset.to === 'new' ? 'new' : target.dataset.to ? Number(target.dataset.to) : null)
    endDrag()
    window.skylight.drag(false)
    render()
  } else if (wasPressed && selection) {
    const tile = e.target.closest('.tile')
    const front = selection.row[selection.at].windows[selection.win]
    if (e.target.closest('.remove')) window.skylight.drop(front.id, null)
    else if (tile?.id === 'new') { if (front && !front.fullscreen) window.skylight.drop(front.id, 'new') }
    else if (tile) window.skylight.pick(Number(tile.dataset.at))
    else if (wasPressed.win) window.skylight.pick(selection.at, Number(wasPressed.node.dataset.win))
  }
})
addEventListener('pointercancel', () => {
  pressed = null
  if (!drag) return
  endDrag()
  window.skylight.drag(false)
  render()
})

window.skylight.onApps(apps => {
  for (const a of apps) if (a.icon) icons.set(a.pid, a.icon)
  const open = new Set(apps.flatMap(a => a.windows.map(w => w.id)))
  for (const id of shots.keys()) if (!open.has(id)) shots.delete(id)
})
window.skylight.onSelect(next => { selection = next; render() })
window.skylight.onShot(({ shot, image }) => { shots.set(shot, image); if (selection && !landing) render() })
window.skylight.onLand(({ ids, bounds }) => {
  if (!selection) return
  landing = true
  $('switcher').className = 'landing'
  const zoom = bounds.width / innerWidth // screen points per CSS pixel
  for (const w of selection.row[selection.at].windows) {
    const node = [...$('stage').children].find(n => Number(n.dataset.id) === w.id)
    if (!node) continue
    if (!ids.includes(w.id)) { node.style.setProperty('--o', 0); continue }
    stand(node, {
      x: (w.x + w.width / 2 - bounds.x) / zoom - innerWidth / 2,
      y: (w.y + w.height / 2 - bounds.y) / zoom - CENTRE,
      k: w.width / zoom / parseFloat(node.style.getPropertyValue('--w')),
      tilt: 0, z: node.style.getPropertyValue('--z'), o: 1,
    })
  }
})
