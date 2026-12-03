# Mythfall — Desktop & Steam Export

The `src/data/` and `src/engine/` modules are pure TypeScript with zero browser DOM dependencies, and `vite.config.ts` compiles with `base: './'` so `dist/index.html` loads cleanly over `file://` without a local HTTP server.

## Option A: Electron + electron-builder (Steamworks via `steamworks.js`)
1. Build the web bundle:
   ```bash
   npm run build
   ```
2. Install Electron / packager in a desktop packaging step (kept out of web dependencies):
   ```bash
   npm install -D electron electron-builder
   ```
3. Point Electron's `main` entry to `platforms/desktop/electron-main.mjs` and package `dist/` for Windows, macOS, and Linux.
4. For Steam achievements, cloud saves, and overlay, initialize `steamworks.js` in `electron-main.mjs` and expose save/achievement IPC bridges via a `preload.mjs` script.

## Option B: Tauri
1. Build `dist/` via `npm run build`.
2. Point `tauri.conf.json` `frontendDist` to `../../dist`.
3. Use `steamworks-rs` in Rust for native Steamworks SDK integration with minimal binary size.
