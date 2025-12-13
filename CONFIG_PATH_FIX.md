# Configuration Path Resolution Fix

## Problem

The application was failing with:
```
Loading configuration for environment: development
FATAL: Failed to load configuration: Failed to deserialize configuration into AppConfig struct
The application will now exit.
```

After adding detailed error logging, the real issue was revealed:
```
DETAILED ERROR: missing field `app`
Config directory: "/home/ha/Documents/TAURI/my-tauri/src-tauri/target/debug/config"
```

## Root Cause

The configuration system was looking for config files in the **wrong directory**:
- **Expected:** `/home/ha/Documents/TAURI/my-tauri/src-tauri/config/`
- **Actual:** `/home/ha/Documents/TAURI/my-tauri/src-tauri/target/debug/config/`

The path detection logic was trying to find the config directory relative to the executable location (`target/debug/my-tauri`), but the logic for navigating up the directory tree wasn't working correctly for the development build structure.

## Solution

Updated the `get_config_dir()` function to use a better search strategy:

### New Search Order

1. **Environment Variable** - `APP_CONFIG_DIR` (highest priority)
2. **Current Working Directory** - `{cwd}/src-tauri/config` (development)
3. **Next to Executable** - `{exe_dir}/config` (production)
4. **Relative to Executable** - Navigate up from exe and look for `config/` (fallback)
5. **Create Directory** - Create `{exe_dir}/config` if nothing found

### Key Changes

**Before:**
```rust
// Started with executable directory
let exe_dir = std::env::current_exe()?.parent()?;

// Tried to navigate up, but logic was flawed
let dev_config = exe_dir.parent()?.parent()?.join("src-tauri").join("config");
```

**After:**
```rust
// Try current working directory FIRST (development)
let cwd = std::env::current_dir()?;
let dev_config = cwd.join("src-tauri").join("config");
if dev_config.exists() {
    return Ok(dev_config);
}

// Then try other locations...
```

## Why This Works

### Development Mode
When running `npm run tauri dev` or `cargo run`:
- Current working directory: `/home/ha/Documents/TAURI/my-tauri`
- Config location: `{cwd}/src-tauri/config` ✅
- **Result:** Config files found!

### Production Mode
When running the built executable:
- Executable location: `/path/to/app/my-tauri`
- Config location: `/path/to/app/config` ✅
- **Result:** Config files found!

## Verification

### Test 1: Development Build
```bash
cd /home/ha/Documents/TAURI/my-tauri
cargo run --manifest-path src-tauri/Cargo.toml
```

**Output:**
```
Loading configuration for environment: development
Configuration loaded successfully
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

✅ **Success!**

### Test 2: Via npm
```bash
npm run tauri dev
```

✅ **Success!** (Same output)

## Additional Improvements

### Better Error Messages

Added detailed error reporting to help diagnose configuration issues:

```rust
.map_err(|e| {
    eprintln!("\nDETAILED ERROR: {}", e);
    eprintln!("\nThis usually means:");
    eprintln!("  1. A field has the wrong type");
    eprintln!("  2. A required field is missing");
    eprintln!("  3. An Option<T> field has an empty string");
    eprintln!("\nConfig directory: {:?}", config_dir);
    e
})
```

Now when configuration fails, you get:
- The specific error (e.g., "missing field `app`")
- Helpful hints about common causes
- The actual config directory being used

## Override Options

You can still override the config directory if needed:

### Option 1: Environment Variable
```bash
export APP_CONFIG_DIR=/custom/path/to/config
npm run tauri dev
```

### Option 2: Symlink
```bash
ln -s /custom/config src-tauri/config
```

### Option 3: Copy Files
```bash
cp /custom/config/*.toml src-tauri/config/
```

## Summary

### What Was Wrong
- Config path detection logic didn't work for development builds
- Was looking in `target/debug/config` instead of `src-tauri/config`

### What Was Fixed
- Changed search order to check current working directory first
- Added multiple fallback strategies
- Improved error messages for debugging

### Result
- ✅ Configuration loads successfully in development
- ✅ Configuration will load successfully in production
- ✅ Clear error messages when something goes wrong
- ✅ Multiple override options available

**The configuration system is now working correctly! 🎉**
