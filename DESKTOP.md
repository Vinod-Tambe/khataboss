# Khataboss desktop (Tauri EXE)

When the customer **double-clicks Khataboss.exe**, the app automatically:

1. Starts the Node backend (`node index.js`) in the background (no terminal window).
2. Waits until `GET http://127.0.0.1:9000/health` returns `{ "status": true }` (includes PostgreSQL).
3. Shows the main window, then the UI boot screen until the frontend health poll succeeds.
4. Stops the backend when the app is closed.

If startup fails, a **Windows error message** appears and details are written to:

`%LOCALAPPDATA%\Khataboss\backend-startup.log`

## Build the installer (once, on your PC)

```bash
cd Backend && npm ci
# Configure Backend/.env (PostgreSQL, APP_PORT=9000)

cd ../Frontend
# Option A — one config file (recommended):
copy desktop.build.env.example desktop.build.env
# Edit desktop.build.env → NODE_PORTABLE_DIR, REQUIRE_NODE_BUNDLE=1
npm run tauri:build

# Option B — shell env (overrides desktop.build.env):
set NODE_PORTABLE_DIR=C:\path\to\node-v20-win-x64
set REQUIRE_NODE_BUNDLE=1
npm run tauri:build
```

`beforeBuildCommand` runs `prepare:desktop` automatically. It creates `bundle-resources/node/` (Tauri requires this path) and copies `node.exe` when `NODE_PORTABLE_DIR` is set.

**Important:** Customers need **PostgreSQL** installed and configured via the `.env` copied into the bundle (edit `Backend/.env` before `tauri:build`).

## Test before shipping

1. PostgreSQL running locally.
2. `Backend/.env` correct.
3. `npm run tauri:build` → run the generated `.exe` from `src-tauri/target/release/` or the NSIS installer.
4. Login should work without opening a terminal.

## Dev

```bash
cd Frontend
npm run tauri:dev
```

Uses Node from PATH and `../../Backend` if the bundle folder is missing.
