import { contextBridge, ipcRenderer } from 'electron';

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  selectFiles: (options) => ipcRenderer.invoke('select-files', options),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
  appendToLogFile: (filePath, content) => ipcRenderer.invoke('append-to-log-file', filePath, content),
  readDirectory: (dirPath) => ipcRenderer.invoke('read-directory', dirPath),
  fileExists: (filePath) => ipcRenderer.invoke('file-exists', filePath),
  
  // UI operations
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),
  showErrorBox: (title, content) => ipcRenderer.invoke('show-error-box', title, content),
  
  // Connection testing
  testHttpsConnection: (url) => ipcRenderer.invoke('test-https-connection', url),
  testHttpConnection: (url) => ipcRenderer.invoke('test-http-connection', url),
  
  // Listen for messages from main process
  onMainProcessMessage: (callback) => ipcRenderer.on('main-process-message', callback),
  
  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
}); 