const { app, BrowserWindow, screen, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

// 1. File Logger Implementation
let logPath = '';
const writeLog = (type, message, error = null) => {
  try {
    if (!logPath) {
      logPath = path.join(app.getPath('userData'), 'app.log');
    }
    const dir = path.dirname(logPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const timestamp = new Date().toISOString();
    let logText = `[${timestamp}] [${type}] ${message}\n`;
    if (error) {
      logText += `${error.stack || error}\n`;
    }
    fs.appendFileSync(logPath, logText, 'utf8');
  } catch (e) {
    // Defer writing if userData path is not accessible yet
  }
};

// Global Exception handlers to catch startup crashes
process.on('uncaughtException', (err) => {
  writeLog('CRASH_EXCEPTION', 'Uncaught Exception occurred', err);
  app.quit();
});

process.on('unhandledRejection', (reason, promise) => {
  writeLog('CRASH_REJECTION', `Unhandled Rejection: ${reason}`);
});

// Hook stdout/stderr
const originalLog = console.log;
console.log = (...args) => {
  originalLog(...args);
  writeLog('INFO', args.join(' '));
};

const originalError = console.error;
console.error = (...args) => {
  originalError(...args);
  writeLog('ERROR', args.join(' '));
};

console.log('App process booted. Initializing configurations...');

let mainWindow = null;
let tray = null;
let isQuitting = false;

// Defer path lookup to avoid early initialization errors
let userDictPath = '';
const getUserDictPath = () => {
  if (!userDictPath) {
    userDictPath = path.join(app.getPath('userData'), 'user_dict.json');
  }
  return userDictPath;
};

const ensureUserDataDir = () => {
  const dict = getUserDictPath();
  const dir = path.dirname(dict);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Simple base64 red/blue icon to avoid missing icon files crash
const trayIconBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAP0lEQVQ4T2NkoBAwUqifgWoG4jWD8DqD8BqD8BqD8BqD8BqD8BqD8BqD8DqD8BpWcQA4nGEGkhmI1wzEawbpDgAAu2oDF+w2/GIAAAAASUVORK5CYII=';

function createWindow() {
  ensureUserDataDir();

  // Get screen size and calculate bottom-right coordinates
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workArea;

  const winWidth = 380;
  const winHeight = 650;
  const x = width - winWidth - 16;
  const y = height - winHeight - 16;

  console.log(`Creating window at x:${x}, y:${y}, w:${winWidth}, h:${winHeight}`);

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x: x,
    y: y,
    icon: path.join(__dirname, '../public/favicon.png'),
    frame: false,             // Frameless for custom header
    transparent: false,       // Temporarily false to guarantee visibility
    backgroundColor: '#090d16', // Solid dark color matching global.css
    alwaysOnTop: true,        // Pin to top by default
    skipTaskbar: false,       // Show in taskbar for easier selection
    resizable: true,          // Allow window resizing
    minWidth: 320,            // Restrict min dimensions for layout sanity
    minHeight: 450,
    show: false,              // Start hidden and show when ready-to-show
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    console.log('Window ready-to-show event fired. Showing window.');
    mainWindow.show();
    mainWindow.focus();
  });

  // Check if running in development mode
  const isDev = process.env.ELECTRON_DEV === 'true' || !app.isPackaged;
  console.log(`Running in environment: ${isDev ? 'Development' : 'Production (Packaged)'}`);
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    const htmlPath = path.join(__dirname, '../dist/index.html');
    console.log(`Loading index.html from path: ${htmlPath}`);
    if (!fs.existsSync(htmlPath)) {
      console.error(`Index.html NOT found at: ${htmlPath}`);
    }
    mainWindow.loadFile(htmlPath);
  }
  
  // Handle window close (minimize to tray instead of quitting)
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      console.log('Window close intercepted. Hiding window to system tray.');
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    console.log('Window closed.');
    mainWindow = null;
  });
}

function createTray() {
  console.log('Creating system tray icon...');
  let iconPath = path.join(__dirname, '../public/favicon.png');
  if (!fs.existsSync(iconPath)) {
    iconPath = path.join(__dirname, 'public/favicon.png');
  }
  const icon = fs.existsSync(iconPath) 
    ? nativeImage.createFromPath(iconPath) 
    : nativeImage.createFromDataURL(trayIconBase64);
  tray = new Tray(icon);
  tray.setToolTip('テキストマスク');

  const contextMenu = Menu.buildFromTemplate([
    { 
      label: '表示 / Show', 
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      } 
    },
    { 
      label: '非表示 / Hide', 
      click: () => {
        if (mainWindow) {
          mainWindow.hide();
        }
      } 
    },
    { type: 'separator' },
    { 
      label: '終了 / Exit', 
      click: () => {
        console.log('Exiting application via system tray context menu.');
        isQuitting = true;
        app.quit();
      } 
    }
  ]);

  tray.setContextMenu(contextMenu);

  // Toggle show/hide on double click
  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
  console.log('System tray initialized.');
}

// Single Instance Lock to prevent multiple apps running at once
const additionalData = { myKey: 'text-mask' };
const gotTheLock = app.requestSingleInstanceLock(additionalData);

if (!gotTheLock) {
  console.log('Another instance is already running. Exiting...');
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory, additionalData) => {
    console.log('Second instance boot attempt detected. Restoring current window.');
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    console.log('App ready. Setting up window and tray.');
    createWindow();
    createTray();

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    console.log('All windows closed. Exiting...');
    app.quit();
  }
});

// IPC Handler - Always on Top Toggle
ipcMain.handle('toggle-always-on-top', (event, flag) => {
  console.log(`IPC: Setting alwaysOnTop to ${flag}`);
  if (mainWindow) {
    mainWindow.setAlwaysOnTop(flag, 'screen-saver');
    return mainWindow.isAlwaysOnTop();
  }
  return false;
});

ipcMain.handle('get-always-on-top', () => {
  if (mainWindow) {
    return mainWindow.isAlwaysOnTop();
  }
  return false;
});

ipcMain.handle('set-debug-mode', (event, flag) => {
  console.log(`IPC: Setting debugMode to ${flag}`);
  if (mainWindow) {
    if (flag) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else {
      mainWindow.webContents.closeDevTools();
    }
    return true;
  }
  return false;
});

// IPC Handler - Window controls (since it's frameless)
ipcMain.on('window-minimize', () => {
  console.log('IPC: Minimizing window');
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-hide', () => {
  console.log('IPC: Hiding window');
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('window-close', () => {
  console.log('IPC: Closing (hiding) window');
  if (mainWindow) mainWindow.hide();
});

// IPC Handler - User Dictionary file operations (Local AppData Storage)
ipcMain.handle('read-user-dict', async () => {
  const dict = getUserDictPath();
  console.log(`IPC: Reading dictionary file from ${dict}`);
  ensureUserDataDir();
  try {
    if (fs.existsSync(dict)) {
      const data = fs.readFileSync(dict, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading user dictionary file:', err);
  }
  return [];
});

ipcMain.handle('write-user-dict', async (event, dictionary) => {
  const dict = getUserDictPath();
  console.log(`IPC: Writing dictionary file to ${dict}`);
  ensureUserDataDir();
  try {
    fs.writeFileSync(dict, JSON.stringify(dictionary, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing user dictionary file:', err);
    return false;
  }
});

// Kuromoji Tokenizer setup for Electron Main Process
const kuromoji = require('kuromoji');
let tokenizer = null;

const getTokenizer = () => {
  return new Promise((resolve, reject) => {
    if (tokenizer) return resolve(tokenizer);

    const dictPath = path.join(__dirname, '..', 'public', 'dict');
    const prodDictPath = path.join(__dirname, '..', 'dist', 'dict');
    const actualDictPath = fs.existsSync(prodDictPath) ? prodDictPath : dictPath;

    console.log('Building Kuromoji tokenizer in main process with dict path:', actualDictPath);
    kuromoji.builder({ dicPath: actualDictPath }).build((err, _tokenizer) => {
      if (err) {
        console.error('Failed to build kuromoji tokenizer in main process:', err);
        return reject(err);
      }
      tokenizer = _tokenizer;
      resolve(tokenizer);
    });
  });
};

ipcMain.handle('kuromoji-tokenize', async (event, text) => {
  try {
    const t = await getTokenizer();
    return t.tokenize(text);
  } catch (err) {
    console.error('Kuromoji main process tokenization failed:', err);
    return [];
  }
});
