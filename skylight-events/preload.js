const { contextBridge, ipcRenderer } = require('electron')

const on = channel => fn => ipcRenderer.on(channel, (_, value) => fn(value))

contextBridge.exposeInMainWorld('skylight', {
  onApps: on('apps'),
  onSelect: on('select'),
  onShot: on('shot'),
  onLand: on('land'),
  pick: (at, win) => ipcRenderer.send('pick', { at, win }),
  arrange: layout => ipcRenderer.send('arrange', layout), // of the selected Space: the name of a layout
  drag: on => ipcRenderer.send('drag', on),
  drop: (id, to) => ipcRenderer.send('drop', { id, to }), // to: a Space's number, 'new', or null for no Space

  onTutorial: on('tutorial'),
  tutorial: (action, value) => ipcRenderer.send('tutorial', action, value), // see main.js
})
