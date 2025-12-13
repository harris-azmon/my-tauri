# Configuration System Documentation

## Overview

This application uses a **layered, type-safe, environment-aware configuration system** inspired by ASP.NET Core's configuration model. The system provides:

- ✅ **Layered Configuration** - Multiple sources merged with precedence
- ✅ **Type Safety** - Strongly-typed structs with compile-time checking
- ✅ **Environment Awareness** - Different configs for dev/staging/production
- ✅ **Environment Variable Injection** - Override any setting via env vars
- ✅ **Fail Fast** - Invalid configuration crashes at startup, not runtime
- ✅ **Single Load** - Configuration loaded once at startup for performance

## Architecture

### Configuration Layers (Merge Order)

The configuration system merges multiple sources in this order (last wins):

```
1. default.toml          (Base configuration)
2. {environment}.toml    (Environment-specific overrides)
3. Environment Variables (Runtime overrides with APP__ prefix)
```

**Example:**
```toml
# default.toml
[ui]
update_interval_ms = 33

# production.toml
[ui]
update_interval_ms = 50

# Environment Variable
APP__UI__UPDATE_INTERVAL_MS=100
```

**Result:** `update_interval_ms = 100` (env var wins)

### Type Safety with Serde

All configuration is deserialized into strongly-typed Rust structs:

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub app: AppSettings,
    pub databento: DatabentoConfig,
    pub websocket: WebSocketConfig,
    pub ui: UiConfig,
    pub logging: LoggingConfig,
}
```

**Benefits:**
- ❌ No magic strings like `config["Section:Key"]`
- ✅ Compile-time type checking
- ✅ IDE autocomplete
- ✅ Refactoring safety
- ✅ Validation at startup

### Fail Fast Philosophy

If configuration is invalid, the application **exits immediately** at startup:

```rust
static APP_CONFIG: Lazy<AppConfig> = Lazy::new(|| {
    AppConfig::load().unwrap_or_else(|e| {
        eprintln!("FATAL: Failed to load configuration: {}", e);
        std::process::exit(1);
    })
});
```

**Why?** Better to fail at startup than discover config errors in production.

## Configuration Files

### File Locations

Configuration files are located in `src-tauri/config/`:

```
src-tauri/config/
├── default.toml       # Base configuration (always loaded)
├── development.toml   # Development overrides
├── staging.toml       # Staging overrides
└── production.toml    # Production overrides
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

### Configuration Structure

#### App Settings
```toml
[app]
name = "my-tauri"
version = "0.1.0"
environment = "development"
debug = true
```

#### Databento Configuration
```toml
[databento]
api_key = ""  # Use DATABENTO_API_KEY env var instead
dataset = "GLBX.MDP3"
schema = "mbp-1"
timeout_secs = 30
auto_reconnect = true
max_reconnect_attempts = 5
```

#### WebSocket Configuration
```toml
[websocket]
default_url = "ws://localhost:8765"
timeout_secs = 30
use_tls = false
ping_interval_secs = 30
```

#### UI Configuration
```toml
[ui]
update_interval_ms = 33  # ~30 FPS
max_display_records = 1000
default_tickers = ["AAPL", "GOOG", "MSFT", "TSLA", "AMZN"]

[ui.window]
width = 800
height = 600
resizable = false
title = "Market Data"
```

#### Logging Configuration
```toml
[logging]
level = "debug"  # trace, debug, info, warn, error
file_enabled = false
file_path = ""
console_enabled = true
```

## Environment Variables

### Naming Convention

Environment variables use the `APP__` prefix with double underscore (`__`) as separator:

```bash
# Format: APP__SECTION__SUBSECTION__KEY
APP__DATABENTO__API_KEY=your_key_here
APP__UI__UPDATE_INTERVAL_MS=50
APP__UI__WINDOW__WIDTH=1024
APP__LOGGING__LEVEL=info
```

### Nested Values

Double underscore (`__`) maps to nested struct fields:

```bash
APP__UI__WINDOW__WIDTH=1024
```

Maps to:
```rust
config.ui.window.width = 1024
```

### Type Parsing

The config crate automatically parses values to their target types:

```bash
# String
APP__APP__NAME="My App"

# Number
APP__UI__UPDATE_INTERVAL_MS=50

# Boolean
APP__DATABENTO__AUTO_RECONNECT=true

# Array (JSON format)
APP__UI__DEFAULT_TICKERS='["AAPL","GOOG"]'
```

### Common Environment Variables

```bash
# Required for live data
DATABENTO_API_KEY=your_api_key_here

# Environment selection
APP_ENV=production

# Override specific settings
APP__UI__UPDATE_INTERVAL_MS=50
APP__WEBSOCKET__DEFAULT_URL=ws://production-server:8765
APP__LOGGING__LEVEL=info
APP__LOGGING__FILE_ENABLED=true
```

## Usage in Code

### Accessing Configuration

```rust
use crate::get_config;

fn my_function() {
    let config = get_config();
    
    // Type-safe access
    let interval = config.ui.update_interval_ms;
    let tickers = &config.ui.default_tickers;
    let is_debug = config.is_debug();
}
```

### Helper Methods

```rust
// Get Databento API key (checks env var first)
let api_key = config.get_databento_api_key();

// Check environment
if config.is_debug() {
    println!("Running in debug mode");
}

if config.is_production() {
    println!("Running in production");
}
```

### From Frontend (TypeScript)

```typescript
import { invoke } from '@tauri-apps/api/core';

// Get full configuration
const config = await invoke('get_app_config');

// Get specific values
const tickers = await invoke('get_default_tickers');
const wsUrl = await invoke('get_default_websocket_url');
```

## Validation

Configuration is validated at startup:

```rust
impl AppConfig {
    fn validate(&self) -> Result<()> {
        // Validate timeouts
        if self.databento.timeout_secs == 0 {
            anyhow::bail!("databento.timeout_secs must be greater than 0");
        }
        
        // Validate log level
        let valid_levels = ["trace", "debug", "info", "warn", "error"];
        if !valid_levels.contains(&self.logging.level.as_str()) {
            anyhow::bail!("Invalid log level: {}", self.logging.level);
        }
        
        // ... more validations
        Ok(())
    }
}
```

**Invalid config = Application won't start**

## Examples

### Example 1: Development Setup

```bash
# .env file
APP_ENV=development
DATABENTO_API_KEY=dev_key_123

# Uses: default.toml + development.toml + env vars
```

**Result:**
- Debug mode enabled
- Fast UI updates (33ms)
- Console logging only
- Short timeouts for quick feedback

### Example 2: Production Setup

```bash
# .env file
APP_ENV=production
DATABENTO_API_KEY=prod_key_xyz
APP__LOGGING__FILE_PATH=/var/log/app.log

# Uses: default.toml + production.toml + env vars
```

**Result:**
- Debug mode disabled
- Slower UI updates (50ms) for efficiency
- File + console logging
- Longer timeouts for stability

### Example 3: Override Specific Settings

```bash
# Keep development config but change update interval
APP_ENV=development
APP__UI__UPDATE_INTERVAL_MS=100
APP__UI__DEFAULT_TICKERS='["NVDA","AMD"]'
```

### Example 4: Custom Config Directory

```bash
# Use config files from custom location
APP_CONFIG_DIR=/etc/myapp/config
APP_ENV=production
```

## Best Practices

### 1. Never Commit Secrets

❌ **Don't:**
```toml
[databento]
api_key = "my_secret_key"  # DON'T DO THIS
```

✅ **Do:**
```bash
# Use environment variable
export DATABENTO_API_KEY=my_secret_key
```

### 2. Use Environment-Specific Files

```
default.toml       → Common settings
development.toml   → Dev overrides (fast, verbose)
staging.toml       → Staging overrides (production-like)
production.toml    → Prod overrides (stable, efficient)
```

### 3. Validate Early

Add validation for critical settings:

```rust
if self.databento.timeout_secs == 0 {
    anyhow::bail!("Invalid timeout");
}
```

### 4. Document Defaults

Use comments in `default.toml`:

```toml
# Update interval in milliseconds
# Lower = more responsive, higher = less CPU
update_interval_ms = 33  # ~30 FPS
```

### 5. Type Safety Over Strings

❌ **Don't:**
```rust
let interval: u64 = config.get("ui.update_interval_ms")
    .unwrap()
    .parse()
    .unwrap();
```

✅ **Do:**
```rust
let interval = config.ui.update_interval_ms;
```

## Troubleshooting

### Configuration Not Loading

**Problem:** App crashes with "Failed to load configuration"

**Solutions:**
1. Check config files exist in `src-tauri/config/`
2. Verify TOML syntax is valid
3. Check file permissions
4. Set `APP_CONFIG_DIR` if using custom location

### Type Mismatch Errors

**Problem:** "Failed to deserialize configuration"

**Solutions:**
1. Check types match struct definitions
2. Verify numbers are not quoted: `timeout_secs = 30` not `"30"`
3. Verify booleans are lowercase: `debug = true` not `"True"`
4. Arrays use TOML syntax: `tickers = ["A", "B"]`

### Environment Variables Not Working

**Problem:** Env vars not overriding config

**Solutions:**
1. Use `APP__` prefix (double underscore)
2. Use `__` as separator: `APP__UI__UPDATE_INTERVAL_MS`
3. Check variable is exported: `export APP__UI__UPDATE_INTERVAL_MS=50`
4. Restart application after setting env vars

### Wrong Environment Loaded

**Problem:** Production config loading in development

**Solutions:**
1. Check `APP_ENV` or `RUN_MODE` environment variable
2. Unset unwanted env vars: `unset APP_ENV`
3. Explicitly set: `export APP_ENV=development`

## Testing

### Unit Tests

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_config_is_valid() {
        let config = AppConfig::default();
        assert!(config.validate().is_ok());
    }

    #[test]
    fn test_config_validation() {
        let mut config = AppConfig::default();
        config.databento.timeout_secs = 0;
        assert!(config.validate().is_err());
    }
}
```

### Integration Tests

```bash
# Test with different environments
APP_ENV=development cargo test
APP_ENV=production cargo test

# Test with env var overrides
APP__UI__UPDATE_INTERVAL_MS=100 cargo test
```

## Migration Guide

### From Hardcoded Values

**Before:**
```rust
let timeout = 30;
let url = "ws://localhost:8765";
```

**After:**
```rust
let config = get_config();
let timeout = config.websocket.timeout_secs;
let url = &config.websocket.default_url;
```

### From Environment Variables Only

**Before:**
```rust
let key = std::env::var("DATABENTO_API_KEY").unwrap();
```

**After:**
```rust
let config = get_config();
let key = config.get_databento_api_key().unwrap();
```

## Performance

- ✅ **Single Load:** Configuration loaded once at startup
- ✅ **Zero Runtime Overhead:** Static reference, no locks needed
- ✅ **Memory Efficient:** Single instance shared across threads
- ✅ **Fast Access:** Direct struct field access

## Security

- ✅ Secrets via environment variables only
- ✅ No secrets in config files
- ✅ Config files in `.gitignore`
- ✅ Validation prevents injection attacks

## Summary

| Feature | Implementation |
|---------|---------------|
| **Layered Config** | default.toml → env.toml → env vars |
| **Type Safety** | Serde deserialization to structs |
| **Fail Fast** | Validation at startup, exit on error |
| **Env Vars** | `APP__` prefix with `__` separator |
| **Single Load** | Lazy static, loaded once |
| **Environments** | dev, staging, production |

**Just like ASP.NET Core, but in Rust! 🦀**
