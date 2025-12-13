# Configuration Files

This directory contains the application configuration files.

## Files

### Active Configuration Files

- **`default.toml`** - Base configuration loaded for all environments
- **`development.toml`** - Overrides for development environment (default)
- **`staging.toml`** - Overrides for staging environment
- **`production.toml`** - Overrides for production environment

### Example/Template Files

- **`default.example.toml`** - Comprehensive example with all options documented

## How It Works

### Configuration Loading Order

The configuration system merges multiple sources in this order (last wins):

```
1. default.toml          (Base configuration)
   ↓
2. {environment}.toml    (Environment-specific overrides)
   ↓
3. Environment Variables (Runtime overrides with APP__ prefix)
```

### Selecting Environment

Set the environment using either:

```bash
# Option 1: APP_ENV
export APP_ENV=production

# Option 2: RUN_MODE
export RUN_MODE=production

# Default: development (if neither is set)
```

### Environment Variable Overrides

Any configuration value can be overridden using environment variables:

```bash
# Format: APP__SECTION__SUBSECTION__KEY=value
APP__DATABENTO__API_KEY=your_key_here
APP__UI__UPDATE_INTERVAL_MS=50
APP__UI__WINDOW__WIDTH=1024
APP__LOGGING__LEVEL=info
```

**Note:** Use double underscore (`__`) as separator for nested values.

## Quick Start

### 1. First Time Setup

If `default.toml` doesn't exist, copy the example:

```bash
cp default.example.toml default.toml
```

### 2. Set Your API Key

**NEVER** put your API key in the config files! Use environment variables:

```bash
# In your .env file or shell
export DATABENTO_API_KEY=your_api_key_here
```

### 3. Customize Settings (Optional)

Edit `default.toml` or environment-specific files to customize:

- UI update speed
- Default tickers
- Window size
- Logging level
- Timeouts

### 4. Run the Application

```bash
# Development (default)
npm run tauri dev

# Production
APP_ENV=production npm run tauri dev
```

## Configuration Structure

```toml
[app]
name = "my-tauri"
version = "0.1.0"
environment = "development"
debug = true

[databento]
# Omit api_key - use DATABENTO_API_KEY env var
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

## Common Scenarios

### Development Setup

**File:** `development.toml`

```toml
[app]
debug = true

[ui]
update_interval_ms = 33  # Fast updates

[logging]
level = "debug"
file_enabled = false
```

**Environment:**
```bash
export APP_ENV=development
export DATABENTO_API_KEY=dev_key_123
```

### Production Setup

**File:** `production.toml`

```toml
[app]
debug = false

[ui]
update_interval_ms = 50  # Efficient

[logging]
level = "info"
file_enabled = true
file_path = "logs/app.log"
```

**Environment:**
```bash
export APP_ENV=production
export DATABENTO_API_KEY=prod_key_xyz
```

### Custom Tickers

Override default tickers without editing files:

```bash
export APP__UI__DEFAULT_TICKERS='["NVDA","AMD","INTC"]'
```

## Validation

The application validates configuration at startup and will **fail fast** if:

- Required fields are missing
- Types don't match (e.g., string for a number)
- Values are invalid (e.g., timeout = 0)
- Log level is not valid

**This is intentional!** Better to fail at startup than discover errors in production.

## Security Best Practices

### ✅ DO

- Use environment variables for API keys
- Keep `.env` in `.gitignore`
- Use `default.example.toml` as template
- Enable TLS in production
- Enable file logging for audit trails

### ❌ DON'T

- Commit API keys to version control
- Put secrets in config files
- Disable validation
- Use debug mode in production
- Ignore startup errors

## Troubleshooting

### Configuration Not Loading

**Error:** `Failed to load configuration`

**Solutions:**
1. Check that `default.toml` exists
2. Verify TOML syntax is valid
3. Check file permissions
4. Look for typos in field names

### Type Mismatch Errors

**Error:** `Failed to deserialize configuration`

**Solutions:**
1. Check types match struct definitions
2. Numbers should not be quoted: `timeout_secs = 30` not `"30"`
3. Booleans are lowercase: `debug = true` not `"True"`
4. For `Option<T>` fields, omit the key or use env vars

### Environment Variables Not Working

**Problem:** Env vars not overriding config

**Solutions:**
1. Use `APP__` prefix (double underscore)
2. Use `__` as separator: `APP__UI__UPDATE_INTERVAL_MS`
3. Export the variable: `export APP__UI__UPDATE_INTERVAL_MS=50`
4. Restart application after setting env vars

## More Information

For complete documentation, see:

- `../CONFIG_SYSTEM.md` - Complete technical documentation
- `../CONFIG_QUICK_START.md` - Quick start guide
- `../CONFIG_EXAMPLES.md` - Real-world examples
- `../.env.example` - Environment variable template

## Support

If you encounter issues:

1. Check the startup logs for configuration details
2. Verify your TOML syntax
3. Review the example files
4. Check environment variables are exported
5. Ensure API key is set

**The configuration system is designed to fail fast and provide clear error messages!**
