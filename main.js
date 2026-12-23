const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'code_planner_state.json');
// Dev-only logging: the app is launched with `npm run dev` (electron . --dev).
const IS_DEV = process.argv.includes('--dev');

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

// Atomic state write: write to a temp file, back up the previous state, then
// rename over the real file so a crash mid-write can't corrupt the state.
function writeStateAtomic(payload) {
    ensureDataDir();
    const tmpFile = STATE_FILE + '.tmp';
    fs.writeFileSync(tmpFile, payload, 'utf8');
    if (fs.existsSync(STATE_FILE)) {
        fs.copyFileSync(STATE_FILE, STATE_FILE + '.bak');
    }
    fs.renameSync(tmpFile, STATE_FILE);
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        title: 'Code Planner',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });
    win.loadFile('index.html');
}

// IPC: load persisted state (replaces GET /api/state)
ipcMain.handle('load-state', () => {
    if (!fs.existsSync(STATE_FILE)) return null;
    return fs.readFileSync(STATE_FILE, 'utf8');
});

// IPC: save state to disk (replaces PUT /api/state)
ipcMain.handle('save-state', (event, data) => {
    try {
        if (IS_DEV) console.log('Saving state...');
        writeStateAtomic(JSON.stringify(data, null, 2));
        if (IS_DEV) console.log('State saved successfully.');
        return { ok: true };
    } catch (err) {
        console.error('Failed to save state:', err);
        return { ok: false, message: 'Failed to save state.' };
    }
});

// IPC: return the raw text of the automatic backup (STATE_FILE + '.bak') if
// it exists, null otherwise. Same string-or-null shape as 'load-state'.
ipcMain.handle('load-backup-state', () => {
    const bakFile = STATE_FILE + '.bak';
    if (!fs.existsSync(bakFile)) return null;
    try {
        return fs.readFileSync(bakFile, 'utf8');
    } catch (err) {
        console.error('Failed to read backup state:', err);
        return null;
    }
});

// IPC: rename the (corrupt) state file aside so the next save can write a
// fresh file without destroying data the user may still want to recover.
// Called only after the user explicitly confirms "start fresh".
ipcMain.handle('quarantine-state', () => {
    try {
        if (!fs.existsSync(STATE_FILE)) return { ok: true };
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        fs.renameSync(STATE_FILE, path.join(DATA_DIR, 'code_planner_state.corrupt-' + stamp + '.json'));
        return { ok: true };
    } catch (err) {
        console.error('Failed to quarantine state file:', err);
        return { ok: false, message: 'Failed to quarantine state file.' };
    }
});

// IPC: export a backup copy via native save dialog
ipcMain.handle('export-json', async (event) => {
    try {
        const { canceled, filePath } = await dialog.showSaveDialog({
            title: 'Export Code Planner State',
            defaultPath: 'code_planner_backup.json',
            filters: [{ name: 'JSON', extensions: ['json'] }]
        });
        if (!canceled && filePath) {
            ensureDataDir();
            if (fs.existsSync(STATE_FILE)) {
                fs.copyFileSync(STATE_FILE, filePath);
            }
            return { ok: true };
        }
        return { ok: false, message: 'Canceled' };
    } catch (err) {
        console.error('Failed to export state:', err);
        return { ok: false, message: err.message };
    }
});

// IPC: save arbitrary text content via native save dialog (used to export
// the master prompt as a Markdown file). Same {ok}/{ok,message} contract
// as the 'export-json' handler above.
ipcMain.handle('save-text-file', async (event, { content, defaultName, filters } = {}) => {
    try {
        const { canceled, filePath } = await dialog.showSaveDialog({
            title: 'Save File',
            defaultPath: defaultName || 'export.md',
            filters: filters || [{ name: 'Markdown', extensions: ['md'] }]
        });
        if (!canceled && filePath) {
            fs.writeFileSync(filePath, content || '', 'utf8');
            return { ok: true };
        }
        return { ok: false, message: 'Canceled' };
    } catch (err) {
        console.error('Failed to save text file:', err);
        return { ok: false, message: err.message };
    }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
