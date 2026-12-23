const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'code_planner_state.json');

// No CORS: the frontend is served from this same origin (static middleware
// below), so cross-origin access is unnecessary and would let any page on
// the network read/write planner state.
app.use(express.json({ limit: '5mb' }));

// Ensure the data directory exists before any write.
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

// GET /api/state -> returns the persisted JSON blob (404 if none yet).
app.get('/api/state', (req, res) => {
    if (!fs.existsSync(STATE_FILE)) {
        return res.status(404).json({ ok: false, message: 'No state saved yet.' });
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    res.type('application/json').send(raw);
});

// PUT /api/state -> accepts the JSON blob and writes it to disk.
app.put('/api/state', (req, res) => {
    try {
        ensureDataDir();
        // Write the raw body so we preserve the exact structure the client sent.
        const payload = JSON.stringify(req.body, null, 2);
        writeStateAtomic(payload);
        res.json({ ok: true });
    } catch (err) {
        console.error('Failed to save state:', err);
        res.status(500).json({ ok: false, message: 'Failed to save state.' });
    }
});

// Serve the frontend as static content so the app runs from one port.
app.use(express.static(__dirname));

// Bind to the loopback interface only: the state API must not be reachable
// from other machines on the LAN.
app.listen(PORT, '127.0.0.1', () => {
    console.log(`Code Planner backend running at http://localhost:${PORT}`);
    console.log(`State file: ${STATE_FILE}`);
});