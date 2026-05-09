const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  closeWindow: () => ipcRenderer.send('window-close'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  maximizeWindow: () => ipcRenderer.send('window-maximize'),
  dashboardStorage: {
    getSnapshots: (profileId) => ipcRenderer.invoke('dashboard:getSnapshots', profileId),
    saveSnapshot: (profileId, payload) => ipcRenderer.invoke('dashboard:saveSnapshot', profileId, payload),
    saveMortalityEntry: (profileId, payload) =>
      ipcRenderer.invoke('dashboard:saveMortalityEntry', profileId, payload),
    updateSnapshot: (profileId, snapshotId, payload) =>
      ipcRenderer.invoke('dashboard:updateSnapshot', profileId, snapshotId, payload),
    deleteSnapshot: (profileId, snapshotId) =>
      ipcRenderer.invoke('dashboard:deleteSnapshot', profileId, snapshotId),
    clearSnapshots: (profileId) => ipcRenderer.invoke('dashboard:clearSnapshots', profileId),
    importSnapshots: (profileId) => ipcRenderer.invoke('dashboard:importSnapshots', profileId),
    exportSnapshots: (profileId) => ipcRenderer.invoke('dashboard:exportSnapshots', profileId),
    captureRegion: (rect) => ipcRenderer.invoke('dashboard:captureRegion', rect),
    saveImageReport: (base64Png) => ipcRenderer.invoke('dashboard:saveImageReport', base64Png),
    saveImageReportBundle: (files, suggestedName) =>
      ipcRenderer.invoke('dashboard:saveImageReportBundle', files, suggestedName),
    generateImageReportBundleOffscreen: (options) =>
      ipcRenderer.invoke('dashboard:generateImageReportBundleOffscreen', options),
  },
});
