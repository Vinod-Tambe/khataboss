# Khataboss offline Windows desktop

This project ships as a **Tauri v2** desktop app with a **bundled Express (Node.js) backend** — not NestJS. The customer double-clicks the installer; no terminal, Node.js install, or source tree is required on their PC (except **PostgreSQL**, see below).

## Customer experience

1. Install from the NSIS installer.
2. Ensure **PostgreSQL** is installed and reachable with the credentials in the bundled backend `.env` (configured at build time).
3. Launch **Khataboss** from the Start menu or desktop shortcut.
4. Tauri starts `node index.js` from bundled resources (hidden window).
5. Rust waits for **TCP port** then **`GET http://127.0.0.1:9000/health`** (includes DB connectivity).
6. Main window is shown; React shows a boot screen until the frontend health poll succeeds.
7. Full app works offline against local PostgreSQL.
8. Closing the app stops the backend process.

Startup log: `%LOCALAPPDATA%\Khataboss\backend-startup.log`

## Architecture

| Layer | Technology | Notes |
|--------|------------|--------|
| UI | React (CRA) | `appConfig.js` → `http://localhost:9000/api/v1` in desktop/dev |
| Shell | Tauri v2 (Rust) | `backend_launcher.rs` spawns backend, health wait, shutdown |
| API | Express | `Backend/index.js` → `server.js` |
| DB | PostgreSQL + Prisma | Master + tenant schemas; migrations in repo |

### Backend packaging (not a single Node exe)

- **`prepare:desktop`** copies `Backend/` (no dev `node_modules`), runs `npm ci --omit=dev`, `prisma generate` (master + main).
- **Portable Node**: copy `node.exe` into `bundle-resources/node/win-x64/` via `NODE_PORTABLE_DIR`.
- Tauri **`bundle.resources`** installs `backend/` and `node/` next to the app.
- Runtime: bundled `node.exe index.js` with `APP_HOST=127.0.0.1`, `APP_PORT=9000`.

Alternative sidecar/pkg executables were not used to avoid breaking Prisma native engines and existing scripts.

### PostgreSQL (not inside the EXE)

PostgreSQL is **not** bundled in the installer. Customers must:

- Install PostgreSQL for Windows (or use an existing server on the LAN).
- Create databases/users per your deployment guide.
- Set `DATABASE_*` URLs in **`Backend/.env` before `npm run tauri:build`** so the copied bundle contains correct connection strings.

The app does **not** run destructive migrations on startup; `/health` only runs `checkDbConnection()` (SELECT 1). Tenant setup/migrations remain in existing admin/owner flows.

## Health API

```
GET http://127.0.0.1:9000/health
```

Success (200):

```json
{ "status": true, "message": "Backend is running" }
```

Failure (503): database or connection error message.

## Build (release)

```bash
cd Backend && npm ci
# Edit Backend/.env (APP_PORT=9000, PostgreSQL URLs, secrets)

cd ../Frontend
# Copy desktop.build.env.example → desktop.build.env and set NODE_PORTABLE_DIR
npm run tauri:build
# Or: npm run tauri:build:release (same command; uses desktop.build.env)
```

### Output location

After a successful build:

- **Installer**: `Frontend/src-tauri/target/release/bundle/nsis/Khataboss_*_x64-setup.exe` (exact name includes version).
- **Portable exe**: `Frontend/src-tauri/target/release/Khataboss.exe`

## Frontend API config

Single source: `Frontend/src/config/appConfig.js`

- `isTauriDesktop` → local API origins on port **9000**.
- Health polling: `Frontend/src/utils/desktopRuntime.js` + `DesktopBootGate.jsx`.

## Dev

```bash
# Terminal 1: Backend on 9000
cd Backend && npm run dev

# Terminal 2: Tauri + React
cd Frontend && npm run tauri:dev
```

Dev can use system Node and `../../Backend` when bundle folder is absent.

## Testing checklist

| # | Scenario | How |
|---|----------|-----|
| 1 | Fresh Windows VM | No Node.js; only PostgreSQL + installed app |
| 2 | Auto backend | Task Manager: `node.exe` child after launch |
| 3 | PostgreSQL | `/health` 200; login works |
| 4 | Health endpoint | Browser or curl `127.0.0.1:9000/health` |
| 5 | UI | Boot screen then main app |
| 6 | APIs | Smoke-test owner/admin flows |
| 7 | Offline | Disable network; retest |
| 8 | Shutdown | Close app; `node.exe` gone |
| 9 | Restart | Second launch succeeds |
| 10 | Port in use | Second instance blocked with error message |

Run full checklist on your build machine before shipping.

## Modified / new files (desktop work)

See git history for the full list. Key areas:

- `Backend/server.js` — `GET /health`
- `Frontend/src-tauri/` — launcher, `tauri.conf.json`, bundle script
- `Frontend/src/config/appConfig.js`, `utils/desktopRuntime.js`, `components/desktop/DesktopBootGate.jsx`
