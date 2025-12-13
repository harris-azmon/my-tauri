# Configuration System - Examples

## Real-World Scenarios

### Scenario 1: Local Development

**Goal:** Fast feedback, verbose logging, mock data

```bash
# .env
APP_ENV=development
DATABENTO_API_KEY=dev_key_123
APP__UI__UPDATE_INTERVAL_MS=16  # 60 FPS for smooth dev experience
APP__LOGGING__LEVEL=debug
```

**Result:**
- Uses `development.toml` overrides
- Fast UI updates (16ms)
- Debug logging enabled
- Short timeouts for quick feedback

---

### Scenario 2: Production Deployment

**Goal:** Stable, efficient, production-ready

```bash
# .env (on production server)
APP_ENV=production
DATABENTO_API_KEY=prod_key_xyz_from_secrets_manager
APP__LOGGING__FILE_ENABLED=true
APP__LOGGING__FILE_PATH=/var/log/myapp/app.log
APP__LOGGING__LEVEL=warn
APP__UI__UPDATE_INTERVAL_MS=100  # Reduce CPU usage
```

**Result:**
- Uses `production.toml` overrides
- Slower UI updates (100ms) for efficiency
- File logging enabled
- Only warnings and errors logged
- Longer timeouts for stability

---

### Scenario 3: Staging Environment

**Goal:** Production-like testing

```bash
# .env (on staging server)
APP_ENV=staging
DATABENTO_API_KEY=staging_key_abc
APP__WEBSOCKET__DEFAULT_URL=wss://staging-ws.example.com
APP__LOGGING__FILE_ENABLED=true
APP__LOGGING__FILE_PATH=/var/log/staging/app.log
APP__LOGGING__LEVEL=info
```

**Result:**
- Uses `staging.toml` overrides
- Production-like settings
- Separate WebSocket server
- Info-level logging

---

### Scenario 4: Testing with Different Tickers

**Goal:** Test with specific stock symbols

```bash
# .env
APP_ENV=development
DATABENTO_API_KEY=dev_key_123
APP__UI__DEFAULT_TICKERS='["NVDA","AMD","INTC","TSM"]'
```

**Result:**
- Development environment
- Custom ticker list for semiconductor stocks

---

### Scenario 5: Performance Testing

**Goal:** Stress test with high-frequency updates

```bash
# .env
APP_ENV=development
DATABENTO_API_KEY=dev_key_123
APP__UI__UPDATE_INTERVAL_MS=1  # Maximum speed
APP__UI__MAX_DISPLAY_RECORDS=10000
APP__LOGGING__LEVEL=error  # Reduce logging overhead
```

**Result:**
- Ultra-fast updates (1ms)
- Large record buffer
- Minimal logging

---

### Scenario 6: Multi-Environment Setup

**Directory Structure:**
```
.env.development
.env.staging
.env.production
```

**Load specific environment:**
```bash
# Development
ln -sf .env.development .env
npm run tauri dev

# Staging
ln -sf .env.staging .env
npm run tauri build

# Production
ln -sf .env.production .env
npm run tauri build
```

---

## Code Examples

### Example 1: Using Config in Rust

```rust
use crate::get_config;

fn setup_websocket_client() {
    let config = get_config();
    
    // Type-safe access
    let url = &config.websocket.default_url;
    let timeout = config.websocket.timeout_secs;
    let use_tls = config.websocket.use_tls;
    
    println!("Connecting to {} (timeout: {}s, TLS: {})", 
             url, timeout, use_tls);
    
    // Use the values...
}

fn get_api_credentials() -> Option<String> {
    let config = get_config();
    
    // Helper method checks env var first, then config
    config.get_databento_api_key()
}

fn should_enable_debug_features() -> bool {
    let config = get_config();
    
    // Helper methods for common checks
    config.is_debug() || config.app.environment == "staging"
}
```

### Example 2: Conditional Logic Based on Environment

```rust
use crate::get_config;

fn initialize_logging() {
    let config = get_config();
    
    match config.app.environment.as_str() {
        "production" => {
            // Production: file logging, warn level
            setup_file_logger(&config.logging.file_path.as_ref().unwrap());
            set_log_level("warn");
        }
        "staging" => {
            // Staging: file + console, info level
            setup_file_logger(&config.logging.file_path.as_ref().unwrap());
            setup_console_logger();
            set_log_level("info");
        }
        _ => {
            // Development: console only, debug level
            setup_console_logger();
            set_log_level("debug");
        }
    }
}

fn get_reconnect_strategy() -> ReconnectStrategy {
    let config = get_config();
    
    if config.databento.auto_reconnect {
        ReconnectStrategy::Exponential {
            max_attempts: config.databento.max_reconnect_attempts,
            base_delay_ms: 1000,
        }
    } else {
        ReconnectStrategy::None
    }
}
```

### Example 3: Using Config in Frontend

```typescript
import { invoke } from '@tauri-apps/api/core';

// Get full configuration
async function loadAppConfig() {
  try {
    const config = await invoke('get_app_config');
    console.log('App Config:', config);
    
    // Use config values
    document.title = config.ui.window.title;
    
    return config;
  } catch (error) {
    console.error('Failed to load config:', error);
  }
}

// Get specific values
async function initializeApp() {
  const tickers = await invoke('get_default_tickers');
  const wsUrl = await invoke('get_default_websocket_url');
  
  console.log('Default tickers:', tickers);
  console.log('WebSocket URL:', wsUrl);
  
  // Initialize with these values
  subscribeToTickers(tickers);
  connectWebSocket(wsUrl);
}

// Use in component
class MarketGrid extends LitElement {
  async connectedCallback() {
    super.connectedCallback();
    
    // Load default tickers from config
    this.subscribedTickers = await invoke('get_default_tickers');
    this.url = await invoke('get_default_websocket_url');
  }
}
```

---

## Advanced Scenarios

### Scenario 7: Docker Deployment

**Dockerfile:**
```dockerfile
FROM rust:latest

# Copy config files
COPY src-tauri/config /app/config

# Set environment
ENV APP_ENV=production
ENV APP__LOGGING__FILE_PATH=/var/log/app/app.log

# API key from Docker secrets
ENV DATABENTO_API_KEY_FILE=/run/secrets/databento_key

WORKDIR /app
CMD ["./my-tauri"]
```

**docker-compose.yml:**
```yaml
version: '3.8'
services:
  app:
    build: .
    environment:
      - APP_ENV=production
      - APP__UI__UPDATE_INTERVAL_MS=100
      - APP__WEBSOCKET__DEFAULT_URL=wss://prod-ws.example.com
    secrets:
      - databento_key
    volumes:
      - ./logs:/var/log/app

secrets:
  databento_key:
    external: true
```

---

### Scenario 8: Kubernetes Deployment

**ConfigMap:**
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  APP_ENV: "production"
  APP__UI__UPDATE_INTERVAL_MS: "100"
  APP__WEBSOCKET__DEFAULT_URL: "wss://prod-ws.example.com"
  APP__LOGGING__FILE_ENABLED: "true"
  APP__LOGGING__FILE_PATH: "/var/log/app.log"
```

**Secret:**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: app-secrets
type: Opaque
data:
  DATABENTO_API_KEY: <base64-encoded-key>
```

**Deployment:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-tauri-app
spec:
  template:
    spec:
      containers:
      - name: app
        image: my-tauri:latest
        envFrom:
        - configMapRef:
            name: app-config
        - secretRef:
            name: app-secrets
```

---

### Scenario 9: CI/CD Pipeline

**GitHub Actions:**
```yaml
name: Build and Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Run tests with dev config
        env:
          APP_ENV: development
          DATABENTO_API_KEY: ${{ secrets.DATABENTO_API_KEY_DEV }}
        run: cargo test
      
      - name: Run tests with prod config
        env:
          APP_ENV: production
          DATABENTO_API_KEY: ${{ secrets.DATABENTO_API_KEY_PROD }}
          APP__LOGGING__LEVEL: error
        run: cargo test --release

  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build production
        env:
          APP_ENV: production
        run: npm run tauri build
```

---

### Scenario 10: Feature Flags via Config

**Add to config struct:**
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeatureFlags {
    pub enable_experimental_ui: bool,
    pub enable_advanced_analytics: bool,
    pub enable_real_time_alerts: bool,
}

// In AppConfig
pub struct AppConfig {
    // ... existing fields
    pub features: FeatureFlags,
}
```

**In config file:**
```toml
[features]
enable_experimental_ui = false
enable_advanced_analytics = true
enable_real_time_alerts = false
```

**Override via env var:**
```bash
APP__FEATURES__ENABLE_EXPERIMENTAL_UI=true
```

**Use in code:**
```rust
fn render_ui() {
    let config = get_config();
    
    if config.features.enable_experimental_ui {
        render_new_ui();
    } else {
        render_stable_ui();
    }
}
```

---

## Testing Examples

### Unit Test with Custom Config

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_with_custom_config() {
        // Set env var for test
        std::env::set_var("APP__UI__UPDATE_INTERVAL_MS", "50");
        
        let config = AppConfig::load().unwrap();
        assert_eq!(config.ui.update_interval_ms, 50);
        
        // Clean up
        std::env::remove_var("APP__UI__UPDATE_INTERVAL_MS");
    }

    #[test]
    fn test_production_config() {
        let config = AppConfig::load_with_env(Some("production")).unwrap();
        assert_eq!(config.app.environment, "production");
        assert!(!config.app.debug);
    }
}
```

### Integration Test

```rust
#[tokio::test]
async fn test_databento_connection_with_config() {
    // Load test config
    std::env::set_var("APP_ENV", "development");
    std::env::set_var("DATABENTO_API_KEY", "test_key");
    
    let config = get_config();
    
    // Test connection with config values
    let timeout = config.databento.timeout_secs;
    assert_eq!(timeout, 15); // From development.toml
    
    // Clean up
    std::env::remove_var("APP_ENV");
    std::env::remove_var("DATABENTO_API_KEY");
}
```

---

## Summary

The configuration system supports:

✅ **Multiple Environments** - dev, staging, production  
✅ **Type Safety** - Compile-time checking  
✅ **Layered Merging** - Files + env vars  
✅ **Environment Variables** - Full override capability  
✅ **Validation** - Fail fast on errors  
✅ **Docker/K8s Ready** - Container-friendly  
✅ **CI/CD Integration** - Pipeline-ready  
✅ **Feature Flags** - Easy A/B testing  

**Choose the scenario that fits your needs and adapt! 🚀**
