import { app, BrowserWindow, ipcMain, dialog, shell, globalShortcut, Menu } from 'electron';
import { join, resolve } from 'path';
import { readFile, writeFile, readdir, stat, appendFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = join(__dirname, '../dist');
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? join(process.env.DIST, '../public')
  : process.env.DIST;

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin
const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

function createWindow() {
  const mainWindow = new BrowserWindow({
    icon: join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js'),
      // Enable HTTPS support and mixed content
      allowRunningInsecureContent: true, // Allow HTTP content in HTTPS context
      webSecurity: false, // Allow local file access and mixed content
    },
    width: 1600,
    height: 1000,
    minWidth: 1200,
    minHeight: 800,
    titleBarStyle: 'default',
    show: false,
    resizable: true,
    maximizable: true,
    fullscreenable: true,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    // Start in windowed fullscreen mode (maximized) by default
    mainWindow.maximize();
  });

  // Test active push message to Renderer-process.
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.webContents.send('main-process-message', new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(join(process.env.DIST, 'index.html'));
  }

  // Register global shortcut for fullscreen toggle (F11)
  globalShortcut.register('F11', () => {
    if (mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
    } else {
      mainWindow.setFullScreen(true);
    }
  });

  return mainWindow;
}

// Create application menu
function createMenu(mainWindow) {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Exit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Fullscreen',
          accelerator: 'F11',
          click: () => {
            if (mainWindow.isFullScreen()) {
              mainWindow.setFullScreen(false);
            } else {
              mainWindow.setFullScreen(true);
            }
          }
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            mainWindow.reload();
          }
        },
        {
          label: 'Toggle Developer Tools',
          accelerator: 'F12',
          click: () => {
            mainWindow.webContents.toggleDevTools();
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.whenReady().then(() => {
  // Register protocol handlers for both HTTP and HTTPS
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient('http', process.execPath, [resolve(process.argv[1])]);
      app.setAsDefaultProtocolClient('https', process.execPath, [resolve(process.argv[1])]);
    }
  } else {
    app.setAsDefaultProtocolClient('http');
    app.setAsDefaultProtocolClient('https');
  }

  const mainWindow = createWindow();
  createMenu(mainWindow);
});

app.on('activate', () => {
  const allWindows = BrowserWindow.getAllWindows();
  if (allWindows.length) {
    allWindows[0].focus();
  } else {
    const mainWindow = createWindow();
    createMenu(mainWindow);
  }
});

// IPC handlers for file operations
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  return result.filePaths[0] || null;
});

ipcMain.handle('select-files', async (event, options = {}) => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: options.filters || []
  });
  return result.filePaths;
});

ipcMain.handle('read-file', async (event, filePath) => {
  try {
    // Resolve the path relative to the application directory
    const resolvedPath = join(process.cwd(), filePath);
    console.log('Reading file:', resolvedPath);
    const content = await readFile(resolvedPath, 'utf-8');
    console.log('File read successfully, content length:', content.length);
    return { success: true, content };
  } catch (error) {
    console.error('Error reading file:', filePath, error.message);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-file', async (event, filePath, content) => {
  try {
    await writeFile(filePath, content, 'utf-8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('append-to-log-file', async (event, filePath, content) => {
  try {
    // Ensure logs directory exists
    const logsDir = join(process.cwd(), 'logs');
    if (!existsSync(logsDir)) {
      await mkdir(logsDir, { recursive: true });
    }
    
    // Resolve the full path
    const fullPath = join(process.cwd(), filePath);
    
    // Append content to the log file
    await appendFile(fullPath, content, 'utf-8');
    return { success: true };
  } catch (error) {
    console.error('Error appending to log file:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-directory', async (event, dirPath) => {
  try {
    const files = await readdir(dirPath);
    const fileStats = await Promise.all(
      files.map(async (file) => {
        const filePath = join(dirPath, file);
        const stats = await stat(filePath);
        return {
          name: file,
          path: filePath,
          isDirectory: stats.isDirectory(),
          size: stats.size,
          modified: stats.mtime
        };
      })
    );
    return { success: true, files: fileStats };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('file-exists', async (event, filePath) => {
  return existsSync(filePath);
});

ipcMain.handle('open-external', async (event, url) => {
  await shell.openExternal(url);
});

ipcMain.handle('show-message-box', async (event, options) => {
  return await dialog.showMessageBox(options);
});

ipcMain.handle('show-error-box', async (event, title, content) => {
  dialog.showErrorBox(title, content);
});

// Test HTTPS connection
ipcMain.handle('test-https-connection', async (event, url) => {
  try {
    const https = require('https');
    const { URL } = require('url');
    
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      timeout: 5000,
      rejectUnauthorized: false // Allow self-signed certificates
    };

    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            success: true,
            status: res.statusCode,
            headers: res.headers,
            data: data
          });
        });
      });

      req.on('error', (error) => {
        reject({
          success: false,
          error: error.message
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject({
          success: false,
          error: 'Request timeout'
        });
      });

      req.end();
    });
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
});

// Test HTTP connection
ipcMain.handle('test-http-connection', async (event, url) => {
  try {
    const http = require('http');
    const { URL } = require('url');
    
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 80,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      timeout: 5000
    };

    return new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            success: true,
            status: res.statusCode,
            headers: res.headers,
            data: data
          });
        });
      });

      req.on('error', (error) => {
        reject({
          success: false,
          error: error.message
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject({
          success: false,
          error: 'Request timeout'
        });
      });

      req.end();
    });
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}); 