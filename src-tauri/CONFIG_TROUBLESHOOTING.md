# Configuration Troubleshooting Guide

## Common Errors and Solutions

### Error: "Failed to deserialize configuration into AppConfig struct"

This error occurs when the configuration file structure doesn't match the expected Rust struct.

#### Cause 1: Empty Strings for Option Fields

**Problem:**
```toml
[databento]
api_key = ""  # ❌ Wrong for Option<String>

[logging]
file_path = ""  # ❌ Wrong for Option<String>
```

**Solution:**
```toml
[databento]
# Omit the field entirely for None
# api_key is not set here

[logging]
# Only set file_path if file_enabled = true
# file_path = "logs/app.log"
```

Or use environment variables:
```bash
export DATABENTO_API_KEY=your_key_here
export APP__LOGGING__FILE_PATH=logs/app.log
```

#### Cause 2: Wrong Data Types

**Problem:**
```toml
[ui]
update_interval_ms = "33"  # ❌ String instead of number
debug = "true"             # ❌ String instead of boolean
```

**Solution:**
```toml
[ui]
update_interval_ms = 33    # ✅ Number (no quotes)
debug = true               # ✅ Boolean (no quotes)
```

#### Cause 3: Missing Required Fields

**Problem:**
```toml
[app]
name = "my-tauri"
# Missing: version, environment, debug
```

**Solution:**
```toml
[app]
name = "my-tauri"
version = "0.1.0"
environment = "development"
debug = true
```

#### Cause 4: Invalid TOML Syntax

**Problem:**
```toml
[ui]
default_tickers = [AAPL, GOOG]  # ❌ Missing quotes
```

**Solution:**
```toml
[ui]
default_tickers = ["AAPL", "GOOG"]  # ✅ Strings in quotes
```

### Error: "Failed to load configuration"

This error occurs when the configuration file cannot be found or read.

#### Cause 1: Missing default.toml

**Problem:**
```
config/
└── default.example.toml  # Only example exists
```

**Solution:**
```bash
cd src-tauri/config
cp default.example.toml default.toml
```

#### Cause 2: Wrong File Location

**Problem:**
Configuration files in wrong directory.

**Solution:**
Ensure files are in `src-tauri/config/`:
```
src-tauri/
└── config/
    ├── default.toml
    ├── development.toml
    ├── staging.toml
    └── production.toml
```

#### Cause 3: File Permissions

**Problem:**
Configuration files not readable.

**Solution:**
```bash
chmod 644 src-tauri/config/*.toml
```

### Error: Validation Failures

#### "databento.timeout_secs must be greater than 0"

**Problem:**
```toml
[databento]
timeout_secs = 0  # ❌ Invalid
```

**Solution:**
```toml
[databento]
timeout_secs = 30  # ✅ Any positive number
```

#### "Invalid log level"

**Problem:**
```toml
[logging]
level = "verbose"  # ❌ Not a valid level
```

**Solution:**
```toml
[logging]
level = "debug"  # ✅ Valid: trace, debug, info, warn, error
```

#### "window dimensions must be greater than 0"

**Problem:**
```toml
[ui.window]
width = 0   # ❌ Invalid
height = 0  # ❌ Invalid
```

**Solution:**
```toml
[ui.window]
width = 800   # ✅ Positive number
height = 600  # ✅ Positive number
```

## Quick Fixes

### Fix 1: Use the Default Template

If you're getting deserialization errors, start fresh:

```bash
cd src-tauri/config
rm default.toml
cp default.example.toml default.toml
```

### Fix 2: Validate TOML Syntax

Use an online TOML validator or:

```bash
# Install toml-cli
cargo install toml-cli

# Validate your config
toml get default.toml
```

### Fix 3: Check Environment Variables

List all APP__ environment variables:

```bash
env | grep APP__
```

Unset problematic ones:

```bash
unset APP__DATABENTO__API_KEY
unset APP__UI__UPDATE_INTERVAL_MS
```

### Fix 4: Enable Debug Logging

See what configuration is being loaded:

```bash
# The app prints config on startup
npm run tauri dev 2>&1 | grep -A 10 "Configuration"
```

## Configuration File Templates

### Minimal Working Configuration

**default.toml:**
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

### Development Configuration

**development.toml:**
```toml
[app]
environment = "development"
debug = true

[ui]
update_interval_ms = 33

[logging]
level = "debug"
file_enabled = false
console_enabled = true
```

### Production Configuration

**production.toml:**
```toml
[app]
environment = "production"
debug = false

[ui]
update_interval_ms = 50

[logging]
level = "info"
file_enabled = true
file_path = "logs/app.log"
console_enabled = true
```

## Debugging Steps

### Step 1: Verify File Exists

```bash
ls -la src-tauri/config/default.toml
```

Expected: File exists and is readable.

### Step 2: Check TOML Syntax

```bash
cat src-tauri/config/default.toml
```

Look for:
- Missing quotes around strings
- Missing commas in arrays
- Incorrect boolean values
- Empty strings for Option fields

### Step 3: Test Configuration Loading

```bash
cd src-tauri
cargo test config::tests::test_default_config_is_valid -- --nocapture
```

Expected: Test passes.

### Step 4: Check Environment Variables

```bash
env | grep -E "(APP_ENV|RUN_MODE|APP__)"
```

Unset any that might be causing issues.

### Step 5: Run with Verbose Output

```bash
RUST_BACKTRACE=1 npm run tauri dev
```

This will show the full error stack trace.

## Field Reference

### Required Fields (Cannot be omitted)

```toml
[app]
name = "string"
version = "string"
environment = "string"
debug = boolean

[databento]
dataset = "string"
schema = "string"
timeout_secs = number
auto_reconnect = boolean
max_reconnect_attempts = number

[websocket]
default_url = "string"
timeout_secs = number
use_tls = boolean
ping_interval_secs = number

[ui]
update_interval_ms = number
max_display_records = number
default_tickers = ["array", "of", "strings"]

[ui.window]
width = number
height = number
resizable = boolean
title = "string"

[logging]
level = "string"
file_enabled = boolean
console_enabled = boolean
```

### Optional Fields (Can be omitted)

```toml
[databento]
# api_key = "string"  # Use env var instead

[logging]
# file_path = "string"  # Only if file_enabled = true
```

## Getting Help

If you're still having issues:

1. **Check the logs** - The app prints configuration details on startup
2. **Verify TOML syntax** - Use an online validator
3. **Start with minimal config** - Use the template above
4. **Check environment variables** - They override file settings
5. **Review the examples** - See `CONFIG_EXAMPLES.md`

## Prevention

### Best Practices

1. **Use the template** - Start with `default.example.toml`
2. **Validate before running** - Check TOML syntax
3. **Test incrementally** - Add settings one at a time
4. **Use version control** - Track config changes
5. **Document changes** - Add comments explaining why

### Checklist Before Running

- [ ] `default.toml` exists in `src-tauri/config/`
- [ ] All required fields are present
- [ ] No empty strings for Option fields
- [ ] Numbers are not quoted
- [ ] Booleans are lowercase (true/false)
- [ ] Arrays use proper syntax: `["item1", "item2"]`
- [ ] DATABENTO_API_KEY is set (if needed)
- [ ] File permissions are correct (644)

## Summary

Most configuration errors are caused by:

1. ❌ Empty strings for Option fields → Omit the field
2. ❌ Wrong data types → Remove quotes from numbers/booleans
3. ❌ Missing required fields → Add all required fields
4. ❌ Invalid TOML syntax → Validate syntax
5. ❌ Missing files → Copy from example

**The configuration system is designed to fail fast with clear error messages!**
