# Configuration System - Quick Start

## 🚀 Quick Setup

### 1. Set Your API Key

```bash
# Copy the example env file
cp .env.example .env

# Edit .env and add your Databento API key
DATABENTO_API_KEY=your_api_key_here
```

### 2. Choose Your Environment

```bash
# Development (default)
export APP_ENV=development

# Production
export APP_ENV=production

# Staging
export APP_ENV=staging
```

### 3. Run the App

```bash
npm run tauri dev
```

The app will:
- ✅ Load `default.toml`
- ✅ Merge with `{environment}.toml`
- ✅ Override with environment variables
- ✅ Validate configuration
- ✅ **Fail fast** if invalid

---

## 📁 Configuration Files

```
src-tauri/config/
├── default.toml       # Base config (always loaded)
├── development.toml   # Dev overrides
├── staging.toml       # Staging overrides
└── production.toml    # Production overrides
```

---

## 🔧 Common Overrides

### Change UI Update Speed

```bash
# Faster updates (lower latency, more CPU)
APP__UI__UPDATE_INTERVAL_MS=16  # ~60 FPS

# Slower updates (less CPU)
APP__UI__UPDATE_INTERVAL_MS=100  # ~10 FPS
```

### Change Default Tickers

```bash
APP__UI__DEFAULT_TICKERS='["NVDA","AMD","INTC"]'
```

### Change WebSocket URL

```bash
APP__WEBSOCKET__DEFAULT_URL=ws://production-server:8765
```

### Enable File Logging

```bash
APP__LOGGING__FILE_ENABLED=true
APP__LOGGING__FILE_PATH=logs/app.log
APP__LOGGING__LEVEL=info
```

---

## 💻 Usage in Code

### Rust

```rust
use crate::get_config;

fn my_function() {
    let config = get_config();
    
    // Access settings
    let interval = config.ui.update_interval_ms;
    let tickers = &config.ui.default_tickers;
    
    // Helper methods
    let api_key = config.get_databento_api_key();
    let is_debug = config.is_debug();
}
```

### TypeScript/Frontend

```typescript
import { invoke } from '@tauri-apps/api/core';

// Get full config
const config = await invoke('get_app_config');

// Get specific values
const tickers = await invoke('get_default_tickers');
const wsUrl = await invoke('get_default_websocket_url');
```

---

## 🎯 Environment Variable Format

```bash
# Format: APP__SECTION__SUBSECTION__KEY
APP__DATABENTO__API_KEY=your_key
APP__UI__UPDATE_INTERVAL_MS=50
APP__UI__WINDOW__WIDTH=1024
APP__LOGGING__LEVEL=info
```

**Rules:**
- Prefix: `APP__`
- Separator: `__` (double underscore)
- Nested: `APP__UI__WINDOW__WIDTH` → `config.ui.window.width`

---

## ⚡ Quick Examples

### Example 1: Development with Custom Tickers

```bash
# .env
APP_ENV=development
DATABENTO_API_KEY=dev_key_123
APP__UI__DEFAULT_TICKERS='["AAPL","GOOG","MSFT"]'
```

### Example 2: Production with Logging

```bash
# .env
APP_ENV=production
DATABENTO_API_KEY=prod_key_xyz
APP__LOGGING__FILE_ENABLED=true
APP__LOGGING__FILE_PATH=/var/log/myapp.log
APP__LOGGING__LEVEL=info
```

### Example 3: Custom Everything

```bash
# .env
APP_ENV=development
DATABENTO_API_KEY=my_key
APP__UI__UPDATE_INTERVAL_MS=16
APP__UI__DEFAULT_TICKERS='["NVDA","AMD"]'
APP__WEBSOCKET__DEFAULT_URL=ws://custom-server:9000
APP__LOGGING__LEVEL=debug
```

---

## 🐛 Troubleshooting

### App Won't Start

**Check:**
1. Config files exist in `src-tauri/config/`
2. TOML syntax is valid
3. `DATABENTO_API_KEY` is set
4. Environment variables are exported

### Settings Not Changing

**Check:**
1. Using `APP__` prefix
2. Using `__` separator (double underscore)
3. Exported variables: `export APP__UI__UPDATE_INTERVAL_MS=50`
4. Restarted app after changing env vars

### Wrong Environment

**Check:**
```bash
# See what's set
echo $APP_ENV
echo $RUN_MODE

# Unset if needed
unset APP_ENV
unset RUN_MODE

# Set explicitly
export APP_ENV=development
```

---

## 📚 Full Documentation

See [CONFIG_SYSTEM.md](./CONFIG_SYSTEM.md) for complete documentation.

---

## ✅ Checklist

- [ ] Copied `.env.example` to `.env`
- [ ] Set `DATABENTO_API_KEY` in `.env`
- [ ] Chose environment (`APP_ENV`)
- [ ] Reviewed config files in `src-tauri/config/`
- [ ] Tested app starts successfully
- [ ] Verified configuration in startup logs

---

## 🎉 You're Ready!

The configuration system will:
- ✅ Load settings from files
- ✅ Merge environment-specific overrides
- ✅ Apply environment variable overrides
- ✅ Validate everything
- ✅ Fail fast if something's wrong

**Happy coding! 🚀**
