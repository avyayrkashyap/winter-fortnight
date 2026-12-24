const { contextBridge, ipcRenderer } = require('electron')

const on = channel => fn => ipcRenderer.on(channel, (_, value) => fn(value))

contextBridge.exposeInMainWorld('skylight', {
  onEvent: on('event'),
  onProblem: on('problem'),
  onApps: on('apps'),
  onSelect: on('select'),
  onShot: on('shot'),
})
