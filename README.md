# Code Planner

**Code Planner Assistant** — an Electron desktop app for planning software projects and packaging that plan into prompts for AI coding assistants.

Plan your architecture, break work into tactical tasks, keep contextual prompts and code snippets at hand, and generate a **master prompt** you can copy straight into your IDE or LLM of choice.

## Features

- **Four-column planning dashboard**
  - **Architectural Plans** — map out your application logic flow
  - **Tactical Tasks** — a to-do list with a live completion progress bar
  - **Contextual Prompts** — keep prompts you need handy per plan
  - **Code Snippets** — store reference snippets with the project
- **Master Prompt generation** — compile your plans, tasks, and context into a single payload you can view or export as Markdown
- **Environment context** — record your local path, IDE, LLM engine, and target model, with a one-click "Copy Env Prompt"
- **Multiple plans** — create, duplicate, and delete plans; switch between them
- **Crash-safe persistence** — state is written atomically to `data/code_planner_state.json` with an automatic `.bak` backup, plus quarantine-and-recover handling if the state file is ever corrupted
- **Backup & export** — export your full state as JSON via the native save dialog
- **Dark theme UI** built with Tailwind and Lucide icons (bundled locally, no CDN needed)

## Getting Started

### Prereqs

- [Node.js](https://nodejs.org/) (18+ recommended)

### Run from source

```bash
git clone https://github.com/Makion65/code-planner.git
cd code-planner
npm install
npm start
```

Or on Windows, double-click `CodePlanLaunch.bat`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Launch the Electron app |
| `npm run dev` | Launch with dev logging enabled |
| `npm run server` | Run the Express fallback server (serves the UI + state API on port 3000) |
| `npm run dist:win` | Build a Windows NSIS installer with electron-builder (output in `dist/`) |

## How It Works

- The Electron app persists everything to a local JSON file in `data/` using atomic writes (temp file → backup → rename), so a crash mid-save can't corrupt your plan.
- The renderer never touches Node APIs directly — all disk access goes through a small, isolated set of IPC handlers (`preload.js`).
- A plain-Express mode (`npm run server`) is included as a browser-based fallback with the same state persistence.

## Project Structure

```
├── main.js            # Electron main process: window + IPC state handlers
├── preload.js         # Context-isolated bridge between UI and main process
├── index.html         # The entire UI (Tailwind + Lucide, vendored locally)
├── server.js          # Optional Express server mode (port 3000)
├── vendor/            # Bundled tailwind.js and lucide.js
├── CodePlanLaunch.bat # Windows quick-launch script
└── data/              # Local state (gitignored)
```

## License

Private/personal project — no license granted. Feel free to fork and adapt for your own use.