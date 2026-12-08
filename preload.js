/* Pont minimal et sûr entre l'interface et le système (sauvegarde de fichiers, session chiffrée). */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pro', {
  desktop: true,
  store: { get: k => ipcRenderer.invoke('store:get', k), set: (k, v) => ipcRenderer.invoke('store:set', k, v), remove: k => ipcRenderer.invoke('store:remove', k) },
  saveFile: o => ipcRenderer.invoke('file:save', o)
});
