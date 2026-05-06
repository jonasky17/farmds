const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  closeWindow: () => ipcRenderer.send('window-close'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  dashboardStorage: {
    getSnapshots: (profileId) => ipcRenderer.invoke('dashboard:getSnapshots', profileId),
    saveSnapshot: (profileId, payload) => ipcRenderer.invoke('dashboard:saveSnapshot', profileId, payload),
    updateSnapshot: (profileId, snapshotId, payload) =>
      ipcRenderer.invoke('dashboard:updateSnapshot', profileId, snapshotId, payload),
    deleteSnapshot: (profileId, snapshotId) =>
      ipcRenderer.invoke('dashboard:deleteSnapshot', profileId, snapshotId),
    importSnapshots: (profileId) => ipcRenderer.invoke('dashboard:importSnapshots', profileId),
    exportSnapshots: (profileId) => ipcRenderer.invoke('dashboard:exportSnapshots', profileId),
  },
});
