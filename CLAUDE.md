# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Tauri v2 application combining Rust backend with vanilla JavaScript frontend. The app uses the VTable library from VisActor for data visualization and includes a demonstration table showing sales data.

## Build Commands

### Development
- `pnpm tauri dev` - Start development server with hot reload (Vite on port 5173, HMR on port 1421)
- `pnpm install` - Install JavaScript dependencies

### Building
- `pnpm tauri build` - Create production build and bundle for all platforms
- `cargo build` (in src-tauri/) - Build Rust backend only

### Rust-specific
- `cargo check` (in src-tauri/) - Check Rust code without building
- `cargo test` (in src-tauri/) - Run Rust tests
- `cargo clippy` (in src-tauri/) - Run Rust linter

## Architecture

### Frontend (src/)
- **Build tool**: Vite with custom configuration for Tauri
- **Entry point**: [src/index.html](src/index.html) -> [src/main.js](src/main.js)
- **Data visualization**: VTable (ListTable) for rendering tabular data
- **Tauri API access**: `window.__TAURI__.core` for invoking Rust commands

### Backend (src-tauri/)
- **Framework**: Tauri v2
- **Entry point**: [src-tauri/src/main.rs](src-tauri/src/main.rs) -> [src-tauri/src/lib.rs](src-tauri/src/lib.rs)
- **Library name**: `my_tauri_lib` (note the underscore, configured to avoid Windows naming conflicts)
- **Crate types**: staticlib, cdylib, rlib (for maximum compatibility)
- **Plugins**: tauri-plugin-opener (for opening files/URLs)
- **Commands**: Registered via `tauri::generate_handler![]` macro
- **Capabilities**: Defined in [src-tauri/capabilities/default.json](src-tauri/capabilities/default.json)

### Key Configuration Files
- [tauri.conf.json](src-tauri/tauri.conf.json): Tauri app configuration (window size, bundle settings, identifier: com.ha.my-tauri)
- [vite.config.js](vite.config.js): Frontend build configuration with Tauri-specific settings
- [Cargo.toml](src-tauri/Cargo.toml): Rust dependencies and build configuration
- [pnpm-workspace.yaml](pnpm-workspace.yaml): Workspace config ignoring esbuild built deps

## Adding Tauri Commands

1. Define command function in [src-tauri/src/lib.rs](src-tauri/src/lib.rs) with `#[tauri::command]` attribute
2. Register in `.invoke_handler(tauri::generate_handler![command_name])`
3. Call from frontend: `await invoke("command_name", { args })`

Example: The `greet` command demonstrates the full flow.

## Permissions System

Tauri v2 uses a capability-based permissions system. Modify [src-tauri/capabilities/default.json](src-tauri/capabilities/default.json) to grant permissions to windows. Current permissions include core defaults and opener plugin.

## Frontend Build Details

- **Vite root**: Set to `src/` directory (source files live in src/)
- **Build output**: `dist/` directory (configured via outDir in vite.config.js)
- **Dev server**: Vite runs on port 5173 via beforeDevCommand
- **Production build**: Vite builds to dist/ via beforeBuildCommand
- **Target browsers**: Chrome 105+ (Windows), Safari 13+ (macOS/Linux)
- **Minification**: Enabled in production, disabled for debug builds
- **Source maps**: Generated for debug builds only
- **Env variables**: Exposed via `import.meta.env` (prefix: VITE_ or TAURI_ENV_*)
- **Watch**: Configured to ignore src-tauri directory changes

## Mobile Support

The Rust library includes mobile entry point via `#[cfg_attr(mobile, tauri::mobile_entry_point)]`.

## Windows-specific

The main.rs includes `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]` to prevent console window in release builds.
