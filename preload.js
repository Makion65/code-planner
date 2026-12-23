const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    loadState: () => ipcRenderer.invoke('load-state'),
    saveState: (data) => ipcRenderer.invoke('save-state', data),
    loadBackupState: () => ipcRenderer.invoke('load-backup-state'),
    quarantineState: () => ipcRenderer.invoke('quarantine-state'),
    exportJSON: () => ipcRenderer.invoke('export-json'),
    saveTextFile: (payload) => ipcRenderer.invoke('save-text-file', payload)
});
