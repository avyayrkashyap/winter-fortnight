const $ = id => document.getElementById(id)
const el = (tag, props, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

const icons = new Map() // pid -> image, sent once per app
const shots = new Map() // window id -> latest picture. Kept in memory only.
let selection = null

function render() {
  $('panel').hidden = !selection
  if (!selection) return
  const { apps, app, win, zone } = selection
  const current = apps[app]

  $('apps').replaceChildren(...apps.map((a, i) =>
    el('div', { className: `app${i === app ? ' picked' : ''}${a.windows.length ? '' : ' bare'}` },
      el('img', { src: icons.get(a.pid) ?? '', alt: a.name }))))
  $('name').textContent = current.name

  $('windows').replaceChildren(...current.windows.map((w, i) => {
    const shot = shots.get(w.id)
    const picture = shot
      ? el('img', { className: 'shot', src: shot, alt: '' })
      : el('img', { className: 'icon', src: icons.get(current.pid) ?? '', alt: '' })
    const state = i !== win ? '' : zone === 'windows' ? ' picked' : ' next'
    return el('figure', { className: `window${state}` },
      el('div', { className: 'picture' }, picture), el('figcaption', {}, w.title || current.name))
  }))
  if (!current.windows.length) $('windows').append(el('p', { id: 'none' }, `${current.name} has no open windows.`))
  $('windows').children[win]?.scrollIntoView({ inline: 'center' })
}

window.skylight.onApps(apps => {
  for (const a of apps) if (a.icon) icons.set(a.pid, a.icon)
  const open = new Set(apps.flatMap(a => a.windows.map(w => w.id)))
  for (const id of shots.keys()) if (!open.has(id)) shots.delete(id)
})
window.skylight.onSelect(next => { selection = next; render() })
window.skylight.onShot(({ shot, image }) => { shots.set(shot, image); if (selection) render() })
