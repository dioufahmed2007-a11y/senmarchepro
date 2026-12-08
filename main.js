/* SenMarché Pro — processus principal (Electron). Fenêtre isolée : pas d'accès Node depuis l'interface. */
const { app, BrowserWindow, shell, ipcMain, dialog, safeStorage, Menu } = require('electron');
const path = require('path'), fs = require('fs');

if (!app.requestSingleInstanceLock()) app.quit();
let win;

/* Stockage de la session de connexion, chiffré par le système (Windows DPAPI / Keychain / libsecret) */
const storeFile = () => path.join(app.getPath('userData'), 'secure-store.json');
const readStore = () => { try { return JSON.parse(fs.readFileSync(storeFile(), 'utf8')); } catch (e) { return {}; } };
const enc = v => safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(String(v)).toString('base64') : Buffer.from(String(v)).toString('base64');
const dec = v => safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(v, 'base64')) : Buffer.from(v, 'base64').toString('utf8');
ipcMain.handle('store:get', (_, k) => { const v = readStore()[k]; if (!v) return null; try { return dec(v); } catch (e) { return null; } });
ipcMain.handle('store:set', (_, k, val) => { const o = readStore(); o[k] = enc(val); fs.writeFileSync(storeFile(), JSON.stringify(o)); return true; });
ipcMain.handle('store:remove', (_, k) => { const o = readStore(); delete o[k]; fs.writeFileSync(storeFile(), JSON.stringify(o)); return true; });
ipcMain.handle('file:save', async (_, { name, data, filters }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: name, filters });
  if (r.canceled) return null; fs.writeFileSync(r.filePath, Buffer.from(data)); return r.filePath;
});

function createWindow() {
  win = new BrowserWindow({
    width: 1380, height: 860, minWidth: 980, minHeight: 640, backgroundColor: '#0F1015', title: 'SenMarché Pro', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
}
app.whenReady().then(() => { Menu.setApplicationMenu(null); createWindow(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
