### Project Development Guidelines (my-tauri)

This document captures project-specific knowledge to streamline development, testing, and debugging for this Tauri + Vite + Lit application with a Rust backend and optional protobuf codegen.

#### Stack Overview
- Frontend: Vite (root `src/`), Lit web components, TypeScript.
- Desktop shell/backend: Tauri v2 (Rust) in `src-tauri/`.
- Testing: Vitest.
- Data/IPC: Tauri `#[tauri::command]` functions in Rust; optional Protobuf-based models generated to `src/generated/`.

---

### Build and Configuration

Prerequisites
- Node.js 18+ (LTS recommended) and pnpm 9+ or npm.
- Rust toolchain (stable), Cargo, and platform toolchains required by Tauri (Xcode CLT on macOS; MSVC + WebView2 on Windows; GTK/WebKit dev packages on Linux).
- `protoc` (Protocol Buffers compiler) only if you modify `.proto` files.

Node/Frontend
- Install dependencies:
  - pnpm: `pnpm install`
  - npm: `npm install`
- Vite is configured with a non-standard root under `src/`. Output goes to `dist/` per `vite.config.js`:
  - dev server: port `5173` (must match `src-tauri/tauri.conf.json:build.devUrl`)
  - HMR host: respects `TAURI_DEV_HOST`
  - build output: `../dist` (i.e., repo `dist/`)

Tauri (Rust)
- Config: `src-tauri/tauri.conf.json`
  - `beforeDevCommand`: `pnpm vite dev`
  - `beforeBuildCommand`: `pnpm vite build`
  - `devUrl`: `http://localhost:5173`
  - `frontendDist`: `../dist`
- Commands
  - Dev (with frontend dev server): `pnpm tauri dev` (or `npx tauri dev`)
  - Release build (bundled): `pnpm tauri build`

Protobuf code generation (optional)
- Proto sources: `proto/*.proto`
- Generated TS is emitted to `src/generated/`
- Script: `pnpm run proto:gen`
  - Uses `protoc` with `ts-proto` plugin (`protoc-gen-ts_proto` from devDeps)
  - Options disable encode/json/client stubs (see `package.json`)
- When to run:
  - After editing `.proto` files
  - After dependency updates affecting `ts-proto`

Environment/Ports
- Ensure `5173` is available for Vite dev; Tauri uses `strictPort=true` and will exit if busy.
- For remote dev HMR, set `TAURI_DEV_HOST` to your LAN/IP; `vite.config.js` configures `ws://<host>:1421` for HMR.

---

### Testing

Runner
- Vitest is configured via defaults; no custom config file present. Tests live alongside sources under `src/**.test.ts`.

Basic commands
- Run test watcher (default): `npm test` or `pnpm test`
- Single file: `pnpm vitest run src/components/market-grid.test.ts`
- Non-watch CI run: `pnpm vitest run`
- UI mode (optional): `pnpm vitest --ui`

JSDOM vs Node environment
- Current tests do not require a DOM; default environment is used. For Lit/component tests that need DOM:
  - Per-file: `/// <reference types="vitest" />` and use `test` APIs with `@vitest/browser` if needed, or
  - Global: add a `vitest.config.ts` with `test: { environment: 'jsdom' }` and install `jsdom`.
- Keep environments minimal; only enable `jsdom` for tests that need it to avoid performance pitfalls.

Example test in repo
- File: `src/components/market-grid.test.ts`
  - Minimal structure using `describe/it` without DOM requirements
  - Verified working via `npm test` (Vitest watcher) at the time of writing

Adding new tests
- Co-locate `*.test.ts` adjacent to the module under test within `src/`.
- For Lit components:
  - Prefer testing component class logic without DOM when possible.
  - For DOM rendering, use `jsdom` and render via `@lit-labs/testing` or manual `document.body.append(...)`.
  - Avoid relying on timing; prefer `await el.updateComplete` for Lit update cycles.

Running the demo test (validated)
- From project root:
  1) Install deps: `pnpm install`
  2) Run: `pnpm test`
  - Expected: Vitest starts in watch mode and reports 1 passing test in `components/market-grid.test.ts`.

Coverage (optional)
- You can enable coverage ad hoc: `pnpm vitest run --coverage` (will use built-in Istanbul provider). No repo-level config is required, but you may add `vitest.config.ts` if you need thresholds.

---

### Additional Development Notes

Code Style & Patterns
- Follow existing Lit component patterns:
  - Decorators from `lit/decorators.js` (`@customElement`, `@state`, etc.)
  - Reactive state is internal (`@state()`) and not set from outside directly.
  - Use `render()` to compose smaller custom elements; keep templates minimal and logic in class methods.
- Import ordering mirrors existing files: std libs, project modules, side-effect component imports.
- Avoid adding comments where the codebase is self-explanatory; keep comments concise when necessary.

State & Coordination
- UI subscriptions and app-wide state are coordinated via `appCoordinator` (see components like `app-ticker-subscription.ts`).
- Keep subscription/unsubscription balanced in `connectedCallback`/`disconnectedCallback`.
- Normalize inputs (e.g., tickers to uppercase) consistently; Rust backend already normalizes in `update_subscriptions`.

Rust Backend & IPC
- Commands are exposed via `#[tauri::command]` in `src-tauri/src/lib.rs` and related modules.
- Configuration is loaded once via `once_cell::sync::Lazy` with fail-fast semantics; see `APP_CONFIG` and `get_config()`.
- Ticker subscription flow uses a `tokio::sync::watch::Sender<Vec<String>>` stored in a global `Lazy<Mutex<...>>`.
  - Use `set_subscription_sender` and `with_subscription_sender` helpers to modify/observe.
- When adding commands, ensure they are registered in the Tauri builder and have clear error types mapped to `String` for IPC.

Proto Workflow
- Keep `.proto` definitions minimal and focused on UI needs; the generator is configured to omit client stubs and encoding helpers.
- Regenerate TS after changes, and ensure imports use `src/generated/*` rather than runtime `protobufjs` reflection where possible.

Third-party UI Library
- `@visactor/vtable` is used for grid rendering. If you extend tables:
  - Prefer typed configs matching `es/ts-types/table-engine.d.ts` shipped by the lib.
  - Avoid heavy reflows; batch updates when pushing large datasets from the backend.

Vite/Tauri Integration Gotchas
- The Vite root (`src/`) means HTML lives at `src/index.html` and assets are relative to that root.
- Tauri dev relies on the Vite dev server; if it fails to bind port `5173`, Tauri will exit immediately.
- On Linux, ensure WebKitGTK packages are installed; otherwise the window may crash at startup.

Troubleshooting
- Dev server starts then Tauri quits immediately: check that `5173` is free and `pnpm vite dev` starts cleanly.
- IPC calls fail with serialization errors: confirm `serde` `Serialize/Deserialize` on Rust structs and that TS types match.
- Protobuf types missing: re-run `pnpm run proto:gen`; verify `protoc` is on PATH and `protoc-gen-ts_proto` is installed in `node_modules/.bin`.

---

### Quick Start Cheatsheet
- Install: `pnpm install`
- Run dev: `pnpm tauri dev`
- Build app: `pnpm tauri build`
- Generate protobuf TS: `pnpm run proto:gen`
- Run tests (watch): `pnpm test`
- Run tests (once): `pnpm vitest run`
