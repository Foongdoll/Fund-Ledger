const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ledger', {
    read: (name) => ipcRenderer.invoke('ledger:read', name),
    write: (name, data) => ipcRenderer.invoke('ledger:write', name, data),
    appendLine: (name, line) => ipcRenderer.invoke('ledger:appendLine', name, line),
    deleteByDate: (date) => ipcRenderer.invoke('ledger:deleteByDate', date),
    deleteEntry: (id) => ipcRenderer.invoke('ledger:deleteEntry', id),
    refreshEntries: () => ipcRenderer.invoke('ledger:refreshEntries'),
    window: (action) => ipcRenderer.send('ledger:window', action),
});
