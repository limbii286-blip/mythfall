import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Minimal Electron shell for wrapping Mythfall's `dist/` build as a Steam desktop app.
 * Gameplay (`src/engine`) and content (`src/data`) remain completely platform-agnostic.
 *
 * Steamworks integration hook (when ready for Steam):
 *   import steamworks from 'steamworks.js';
 *   const client = steamworks.init(APP_ID);
 */
function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
    backgroundColor: '#090b16',
    autoHideMenuBar: true,
    title: 'Mythfall',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const indexPath = path.resolve(__dirname, '../../dist/index.html');
  win.loadFile(indexPath);
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
