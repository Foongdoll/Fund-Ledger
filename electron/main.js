const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const readline = require('readline');

const ENTRIES_FILE = 'entries.jsonl';
const FX_FILE = 'fxrates.json';
const NOTES_FILE = 'notes.json';

let mainWindow = null;
let entryCache = [];
let entryCacheReady = false;

function dataDir() {
    return path.join(app.getPath('userData'), 'data');
}

function ensureDataDir() {
    const dir = dataDir();
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
}

function dataPath(name) {
    return path.join(ensureDataDir(), name);
}

async function loadEntries() {
    if (entryCacheReady) {
        return entryCache;
    }
    const filePath = dataPath(ENTRIES_FILE);
    if (!fs.existsSync(filePath)) {
        entryCache = [];
        entryCacheReady = true;
        return entryCache;
    }
    return new Promise((resolve, reject) => {
        const entries = [];
        const stream = fs.createReadStream(filePath, { encoding: 'utf-8' });
        const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
        rl.on('line', (line) => {
            const trimmed = line.trim();
            if (!trimmed) return;
            try {
                const parsed = JSON.parse(trimmed);
                entries.push(parsed);
            } catch (err) {
                rl.close();
                stream.destroy(err);
            }
        });
        rl.on('close', () => {
            entryCache = entries;
            entryCacheReady = true;
            resolve(entryCache);
        });
        stream.on('error', (err) => {
            entryCache = [];
            entryCacheReady = false;
            reject(err);
        });
    });
}

async function overwriteEntries(entries) {
    const targetPath = dataPath(ENTRIES_FILE);
    const tmpPath = `${targetPath}.tmp`;
    const serialized = entries.map((entry) => JSON.stringify(entry)).join(os.EOL);
    fs.writeFileSync(tmpPath, serialized ? `${serialized}${os.EOL}` : '', 'utf-8');
    fs.renameSync(tmpPath, targetPath);
    entryCache = entries;
    entryCacheReady = true;
}

async function appendEntryLine(line) {
    const targetPath = dataPath(ENTRIES_FILE);
    const appendLine = line.endsWith(os.EOL) ? line : `${line}${os.EOL}`;
    fs.appendFileSync(targetPath, appendLine, 'utf-8');
    try {
        const parsed = JSON.parse(line);
        entryCache.push(parsed);
        entryCacheReady = true;
    } catch (_err) {
        entryCacheReady = false;
    }
}

function readJsonFile(name, fallback) {
    const filePath = dataPath(name);
    if (!fs.existsSync(filePath)) {
        return fallback;
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) {
        return fallback;
    }
    return JSON.parse(raw);
}

function writeJsonFile(name, data) {
    const filePath = dataPath(name);
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
}

function createWindow() {
    const isMac = process.platform === 'darwin';
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 1024,
        minHeight: 720,
        titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
        frame: isMac ? true : false,
        backgroundColor: '#0f172a',
        show: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            nativeWindowOpen: true,
        },
    });

    if (isMac) {
        mainWindow.setTrafficLightPosition({ x: 16, y: 10 });
    } else {
        mainWindow.setMenuBarVisibility(false);
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
    });

    mainWindow.loadURL('http://localhost:3000');
    // const startURL = process.env.ELECTRON_START_URL;
    // if (startURL) {
    //     mainWindow.loadURL(startURL);
    // } else {

    // mainWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
    // }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    ensureDataDir();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

ipcMain.handle('ledger:read', async (_evt, name) => {
    try {
        ensureDataDir();
        if (name === ENTRIES_FILE) {
            const entries = await loadEntries();
            return entries;
        }
        if (name === FX_FILE) {
            return readJsonFile(name, []);
        }
        if (name === NOTES_FILE) {
            return readJsonFile(name, {});
        }
        return readJsonFile(name, null);
    } catch (error) {
        dialog.showErrorBox('Read error', String(error));
        return null;
    }
});

ipcMain.handle('ledger:write', async (_evt, name, data) => {
    try {
        ensureDataDir();
        if (name === FX_FILE || name === NOTES_FILE) {
            writeJsonFile(name, data);
            return true;
        }
        if (name === ENTRIES_FILE && Array.isArray(data)) {
            await overwriteEntries(data);
            return true;
        }
        writeJsonFile(name, data);
        return true;
    } catch (error) {
        dialog.showErrorBox('Write error', String(error));
        return false;
    }
});

ipcMain.handle('ledger:appendLine', async (_evt, name, line) => {
    try {
        ensureDataDir();
        if (name !== ENTRIES_FILE) {
            throw new Error('appendLine only supported for entries.jsonl');
        }
        await loadEntries();
        await appendEntryLine(line);
        return true;
    } catch (error) {
        dialog.showErrorBox('Append error', String(error));
        return false;
    }
});

ipcMain.handle('ledger:deleteByDate', async (_evt, date) => {
    try {
        ensureDataDir();
        const entries = await loadEntries();
        const nextEntries = entries.filter((entry) => entry.date !== date);
        await overwriteEntries(nextEntries);
        const notes = readJsonFile(NOTES_FILE, {});
        if (Object.prototype.hasOwnProperty.call(notes, date)) {
            delete notes[date];
            writeJsonFile(NOTES_FILE, notes);
        }
        return true;
    } catch (error) {
        dialog.showErrorBox('Delete error', String(error));
        return false;
    }
});

ipcMain.handle('ledger:deleteEntry', async (_evt, id) => {
    try {
        ensureDataDir();
        const entries = await loadEntries();
        const nextEntries = entries.filter((entry) => entry.id !== id);
        if (nextEntries.length === entries.length) {
            return false;
        }
        await overwriteEntries(nextEntries);
        return true;
    } catch (error) {
        dialog.showErrorBox('Delete error', String(error));
        return false;
    }
});

ipcMain.handle('ledger:refreshEntries', async () => {
    entryCacheReady = false;
    await loadEntries();
    return true;
});

ipcMain.on('ledger:window', (event, action) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return;
    if (action === 'min') {
        win.minimize();
        return;
    }
    if (action === 'max') {
        win.maximize();
        return;
    }
    if (action === 'toggleMax') {
        if (win.isMaximized()) {
            win.unmaximize();
        } else {
            win.maximize();
        }
        return;
    }
    if (action === 'close') {
        win.close();
    }
});
