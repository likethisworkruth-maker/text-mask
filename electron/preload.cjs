const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  toggleAlwaysOnTop: (flag) => ipcRenderer.invoke('toggle-always-on-top', flag),
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  minimize: () => ipcRenderer.send('window-minimize'),
  hide: () => ipcRenderer.send('window-hide'),
  close: () => ipcRenderer.send('window-close'),
  readUserDict: () => ipcRenderer.invoke('read-user-dict'),
  writeUserDict: (dictionary) => ipcRenderer.invoke('write-user-dict', dictionary),
  kuromojiTokenize: (text) => ipcRenderer.invoke('kuromoji-tokenize', text),
  setDebugMode: (flag) => ipcRenderer.invoke('set-debug-mode', flag)
});
