const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('skylight', {
  onEvent: fn => ipcRenderer.on('event', (_, event) => fn(event)),
  onStopped: fn => ipcRenderer.on('stopped', (_, reason) => fn(reason)),
})
