# Configuration Quick Reference

## 🚀 Quick Start

```bash
# 1. Configuration files are already set up!
# 2. (Optional) Set API key
export DATABENTO_API_KEY=your_key_here

# 3. Run the app
npm run tauri dev
```

## 📁 File Locations

```
src-tauri/config/
├── default.toml          # Base config (always loaded)
├── development.toml      # Dev overrides (default)
├── staging.toml          # Staging overrides
├── production.toml       # Production overrides
├── default.example.toml  # Template with all options
└── README.md             # Config directory docs
```

## 🔧 Environment Selection

```bash
# Development (default)
npm run tauri dev

# Production
APP_ENV=production npm run tauri dev

# Staging
APP_ENV=staging npm run tauri dev
```

## 🌍 Environment Variables

### Format
```bash
APP__SECTION__SUBSECTION__KEY=value
```

### Examples
```bash
# API Key (recommended)
export DATABENTO_API_KEY=your_key_here

# UI Settings
export APP__UI__UPDATE_INTERVAL_MS=50
export APP__UI__DEFAULT_TICKERS='["NVDA","AMD"]'

# Window Settings
export APP__UI__WINDOW__WIDTH=1024
export APP__UI__WINDOW__HEIGHT=768

# Logging
export APP__LOGGING__LEVEL=info
export APP__LOGGING__FILE_ENABLED=true
export APP__LOGGING__FILE_PATH=logs/app.log
```

## 📝 Configuration Structure

### Minimal Working Config

```toml
[app]
name = "my-tauri"
version = "0.1.0"
environment = "development"
debug = true

[databento]
dataset = "GLBX.MDP3"
schema = "mbp-1"
timeout_secs = 30
auto_reconnect = true
max_reconnect_attempts = 5

[websocket]
default_url = "ws://localhost:8765"
timeout_secs = 30
use_tls = false
ping_interval_secs = 30

[ui]
update_interval_ms = 33
max_display_records = 1000
default_tickers = ["AAPL", "GOOG", "MSFT"]

[ui.window]
width = 800
height = 600
resizable = false
title = "Market Data"

[logging]
level = "debug"
file_enabled = false
console_enabled = true
```

## ✅ Do's and ❌ Don'ts

### ✅ DO

```toml
# Numbers without quotes
update_interval_ms = 33

# Booleans without quotes
debug = true

# Strings in arrays with quotes
default_tickers = ["AAPL", "GOOG"]

# Omit optional fields
[databento]
# api_key not set - will use env var

# Use env vars for secrets
```

```bash
export DATABENTO_API_KEY=secret_key
```

### ❌ DON'T

```toml
# ❌ Quoted numbers
update_interval_ms = "33"

# ❌ Quoted booleans
debug = "true"

# ❌ Unquoted strings in arrays
default_tickers = [AAPL, GOOG]

# ❌ Empty strings for Option fields
api_key = ""
file_path = ""

# ❌ Secrets in config files
api_key = "secret_key_here"
```

## 🎯 Common Tasks

### Change UI Update Speed

**Via Config:**
```toml
[ui]
update_interval_ms = 16  # ~60 FPS
```

**Via Env Var:**
```bash
export APP__UI__UPDATE_INTERVAL_MS=16
```

### Change Default Tickers

**Via Config:**
```toml
[ui]
default_tickers = ["NVDA", "AMD", "INTC"]
```

**Via Env Var:**
```bash
export APP__UI__DEFAULT_TICKERS='["NVDA","AMD","INTC"]'
```

### Enable File Logging

**Via Config:**
```toml
[logging]
level = "info"
file_enabled = true
file_path = "logs/app.log"
```

**Via Env Var:**
```bash
export APP__LOGGING__FILE_ENABLED=true
export APP__LOGGING__FILE_PATH=logs/app.log
```

### Change Window Size

**Via Config:**
```toml
[ui.window]
width = 1024
height = 768
```

**Via Env Var:**
```bash
export APP__UI__WINDOW__WIDTH=1024
export APP__UI__WINDOW__HEIGHT=768
```

## 🐛 Troubleshooting

### Error: "Failed to deserialize configuration"

**Cause:** Wrong data types or empty strings for Option fields

**Fix:**
```toml
# ❌ Wrong
update_interval_ms = "33"
api_key = ""

# ✅ Correct
update_interval_ms = 33
# api_key omitted
```

### Error: "Failed to load configuration"

**Cause:** Missing `default.toml`

**Fix:**
```bash
cd src-tauri/config
cp default.example.toml default.toml
```

### Error: Validation failed

**Cause:** Invalid values (e.g., timeout = 0)

**Fix:**
```toml
# ❌ Wrong
timeout_secs = 0

# ✅ Correct
timeout_secs = 30
```

## 📊 Valid Values

### Log Levels
```
trace, debug, info, warn, error
```

### Environments
```
development, staging, production
```

### Booleans
```
true, false
```

### Numbers
```
Any positive integer (no quotes)
```

## 🔍 Debugging

### View Loaded Configuration

The app prints config on startup:

```
============================================================
Application Configuration Loaded
============================================================
Environment: development
Debug Mode: true
UI Update Interval: 33ms
Default Tickers: ["AAPL", "GOOG", "MSFT"]
WebSocket URL: ws://localhost:8765
Log Level: debug
============================================================
```

### Check Environment Variables

```bash
env | grep APP__
```

### Validate TOML Syntax

```bash
cat src-tauri/config/default.toml
```

### Run Tests

```bash
cargo test --lib config
```

## 📚 Documentation

- **Quick Start:** `CONFIG_QUICK_START.md`
- **Examples:** `CONFIG_EXAMPLES.md`
- **Complete Docs:** `CONFIG_SYSTEM.md`
- **Troubleshooting:** `CONFIG_TROUBLESHOOTING.md`
- **Architecture:** `CONFIG_ARCHITECTURE.md`
- **Fix Summary:** `CONFIG_FIX_SUMMARY.md`

## 🎓 Key Concepts

### Layered Merging
```
default.toml → {env}.toml → Environment Variables
```

### Type Safety
```rust
// ✅ Type-safe access
let interval = config.ui.update_interval_ms;

// ❌ No magic strings
let interval = config.get("ui.update_interval_ms");
```

### Fail Fast
```
Invalid config = App exits at startup
Better than runtime errors!
```

### Single Load
```
Configuration loaded once at startup
Zero runtime overhead
```

## 💡 Pro Tips

1. **Use environment variables for secrets**
2. **Start with the example file**
3. **Test with different environments**
4. **Check startup logs**
5. **Validate TOML syntax**
6. **Keep .env in .gitignore**
7. **Document your changes**

## 🆘 Need Help?

1. Check startup logs
2. Review `CONFIG_TROUBLESHOOTING.md`
3. Verify TOML syntax
4. Check environment variables
5. Start with minimal config

**The configuration system is designed to fail fast with clear error messages!**
