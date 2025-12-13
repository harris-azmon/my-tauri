my-tauri
=========

Overview
--------
Desktop application built with Tauri v2 (Rust backend) and a Vite + TypeScript frontend using Lit web components. The frontend lives under `src/` (non‑standard Vite root) and is served during development on port `5173`. The Rust side bundles the frontend for production and exposes commands for IPC.

Last updated: 2025-12-13

Stack
-----
- Frontend: Vite (root `src/`), TypeScript, Lit web components
- Desktop shell/backend: Tauri v2 (Rust) under `src-tauri/`
- Testing: Vitest
- Data/IPC: Tauri `#[tauri::command]` functions (see Rust code); optional Protocol Buffers with TS codegen to `src/generated/`
- Package manager: pnpm (recommended; `pnpm-lock.yaml` present). npm also works.

Entry points
------------
- Frontend HTML: `src/index.html`
- Frontend TS entry: `src/main.ts`
- Tauri config: `src-tauri/tauri.conf.json`
- Rust entry: `src-tauri/src/main.rs` (delegates to `my_tauri_lib::run()` in the library crate)

Requirements
------------
- Node.js 18+ (LTS recommended)
- pnpm 9+ (or npm)
- Rust toolchain (stable) with Cargo
- Platform prerequisites for Tauri:
  - macOS: Xcode Command Line Tools
  - Windows: MSVC toolchain + WebView2 runtime
  - Linux: WebKitGTK/GTK dev packages
- Optional (only if you modify `.proto` files): `protoc` on PATH and `protoc-gen-ts_proto` (installed via devDeps)

Setup
-----
1) Install Node dependencies
- pnpm: `pnpm install`
- npm: `npm install`

2) Rust dependencies are managed by Cargo automatically on first build.

Development & Run
-----------------
Tauri dev mode launches the Vite dev server (port `5173`, strict) and runs the desktop shell.

- Start dev app: `pnpm tauri dev` (or `npx tauri dev`)

If port `5173` is busy, the dev server will fail and Tauri will exit. Free the port or change the configured port in both `vite.config.js` and `src-tauri/tauri.conf.json`.

Build (production bundle)
-------------------------
- Build desktop app: `pnpm tauri build`
- Vite build output goes to `dist/` as configured by `vite.config.js` and `tauri.conf.json`.

Scripts
-------
Defined in `package.json`:

- `pnpm tauri` — Run the Tauri CLI (e.g., `pnpm tauri dev`, `pnpm tauri build`)
- `pnpm test` — Run Vitest in watch mode
- `pnpm vitest run` — Run Vitest once (CI-style)
- `pnpm run proto:gen` — Generate TypeScript types from `proto/*.proto` into `src/generated/` using `ts-proto`

Environment variables
---------------------
- `TAURI_DEV_HOST` — If set, Vite HMR uses `ws://<host>:1421` (see `vite.config.js`). Useful for remote dev.
- `TAURI_ENV_DEBUG` — When truthy, Vite build enables sourcemaps and disables minification (see `vite.config.js`).
- `TAURI_ENV_PLATFORM` — Used by Vite build target selection (`windows` => Chrome target, else Safari).
- `VITE_*` — Any `VITE_` prefixed vars are exposed to the frontend via `import.meta.env`.

Ports
-----
- Vite dev server: `5173` (strict). Must match `build.devUrl` in `src-tauri/tauri.conf.json`.
- HMR web socket: `1421` when `TAURI_DEV_HOST` is set.

Testing
-------
- Run watcher: `pnpm test`
- Run once: `pnpm vitest run`

Notes:
- Current tests do not require a DOM environment. If you add Lit DOM tests, configure jsdom in a local `vitest.config.ts` or per-file, and install `jsdom`.
- Example test: `src/components/market-grid.test.ts`.

Protobuf workflow (optional)
----------------------------
- Proto sources: `proto/*.proto`
- Generate TS types: `pnpm run proto:gen`
- Generated output: `src/generated/`

Only run codegen when `.proto` files change or when you update `ts-proto`.

Project structure
-----------------
High-level layout:

```
my-tauri/
├─ src/                    # Vite root (frontend)
│  ├─ index.html           # Frontend HTML
│  ├─ main.ts              # Frontend entry; imports Lit components
│  ├─ styles.css
│  └─ components/          # Lit-based components and tests
│     ├─ app-*.ts          # App-level containers
│     ├─ *.ts              # UI/feature components
│     └─ *.test.ts         # Vitest tests co-located
├─ src-tauri/              # Tauri v2 (Rust backend)
│  ├─ src/
│  │  ├─ main.rs           # Tauri entry; calls into lib
│  │  ├─ app_state.rs      # App state helpers
│  │  ├─ buffer_state.rs   # Shared buffer for batching
│  │  ├─ config.rs         # App configuration
│  │  └─ databento_client.rs  # Data client (e.g., WebSocket)
│  └─ tauri.conf.json      # Tauri build/app configuration
├─ proto/                  # .proto definitions (optional)
├─ dist/                   # Vite build output (generated)
├─ vite.config.js          # Vite configuration (root = src, outDir = dist)
├─ package.json            # Scripts and dependencies
├─ pnpm-lock.yaml          # pnpm lockfile
└─ tsconfig.json
```

Troubleshooting
---------------
- Tauri quits immediately on dev start: ensure port `5173` is free and `pnpm vite dev` runs cleanly.
- IPC serialization errors: confirm Rust structs implement `Serialize/Deserialize` and frontend types match (regenerate TS after `.proto` changes if using protobuf).
- Linux startup crashes: ensure WebKitGTK packages are installed.

Recommended IDE setup
---------------------
- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

License
-------
TODO: Add a `LICENSE` file and document the license here.

Additional notes / TODOs
------------------------
- TODO: Document available `#[tauri::command]` IPC endpoints and their TypeScript signatures.
- TODO: Provide details for packaging/signing on each OS if distribution is planned.
