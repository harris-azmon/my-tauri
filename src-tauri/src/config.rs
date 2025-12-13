use anyhow::{Context, Result};
use config::{Config, Environment, File};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Application configuration loaded at startup
/// This struct represents the entire configuration tree
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    /// Application-level settings
    pub app: AppSettings,
    
    /// Databento API configuration
    pub databento: DatabentoConfig,
    
    /// WebSocket server configuration
    pub websocket: WebSocketConfig,
    
    /// UI/Frontend configuration
    pub ui: UiConfig,
    
    /// Logging configuration
    pub logging: LoggingConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    /// Application name
    pub name: String,
    
    /// Application version
    pub version: String,
    
    /// Environment (development, staging, production)
    pub environment: String,
    
    /// Enable debug mode
    pub debug: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabentoConfig {
    /// Databento API key (can be overridden by DATABENTO_API_KEY env var)
    pub api_key: Option<String>,
    
    /// Dataset to use (e.g., "GLBX.MDP3")
    pub dataset: String,
    
    /// Default schema (e.g., "mbp-1", "trades")
    pub schema: String,
    
    /// Connection timeout in seconds
    pub timeout_secs: u64,
    
    /// Enable automatic reconnection
    pub auto_reconnect: bool,
    
    /// Maximum reconnection attempts
    pub max_reconnect_attempts: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WebSocketConfig {
    /// Default WebSocket URL for mock server
    pub default_url: String,
    
    /// WebSocket connection timeout in seconds
    pub timeout_secs: u64,
    
    /// Enable TLS/SSL
    pub use_tls: bool,
    
    /// Ping interval in seconds
    pub ping_interval_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UiConfig {
    /// UI update throttle interval in milliseconds
    pub update_interval_ms: u64,
    
    /// Maximum number of records to display
    pub max_display_records: usize,
    
    /// Default tickers to subscribe on startup
    pub default_tickers: Vec<String>,
    
    /// Window configuration
    pub window: WindowConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowConfig {
    /// Window width
    pub width: u32,
    
    /// Window height
    pub height: u32,
    
    /// Window is resizable
    pub resizable: bool,
    
    /// Window title
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoggingConfig {
    /// Log level (trace, debug, info, warn, error)
    pub level: String,
    
    /// Enable file logging
    pub file_enabled: bool,
    
    /// Log file path
    pub file_path: Option<String>,
    
    /// Enable console logging
    pub console_enabled: bool,
}

impl AppConfig {
    /// Load configuration with layered approach:
    /// 1. Start with default.toml (or default.json)
    /// 2. Merge with environment-specific file (e.g., production.toml)
    /// 3. Override with environment variables (prefix: APP__)
    ///
    /// Environment variables use double underscore as separator:
    /// - APP__DATABENTO__API_KEY maps to databento.api_key
    /// - APP__UI__UPDATE_INTERVAL_MS maps to ui.update_interval_ms
    pub fn load() -> Result<Self> {
        Self::load_with_env(None)
    }

    /// Load configuration with explicit environment override
    pub fn load_with_env(env_override: Option<&str>) -> Result<Self> {
        // Determine the run mode (development, production, etc.)
        let run_mode = env_override
            .map(String::from)
            .or_else(|| std::env::var("APP_ENV").ok())
            .or_else(|| std::env::var("RUN_MODE").ok())
            .unwrap_or_else(|| "development".to_string());

        println!("Loading configuration for environment: {}", run_mode);

        // Get the config directory path
        let config_dir = Self::get_config_dir()?;
        
        let builder = Config::builder()
            // Layer 1: Start with default configuration
            .add_source(
                File::from(config_dir.join("default"))
                    .required(false) // Don't fail if default doesn't exist
            )
            // Layer 2: Add environment-specific configuration
            .add_source(
                File::from(config_dir.join(&run_mode))
                    .required(false) // Don't fail if env-specific file doesn't exist
            )
            // Layer 3: Add environment variables with APP__ prefix
            // Use __ as separator for nested values
            .add_source(
                Environment::with_prefix("APP")
                    .separator("__")
                    .try_parsing(true) // Try to parse values as their target type
            );

        let config = builder
            .build()
            .context("Failed to build configuration")?;

        // Deserialize into our strongly-typed struct
        // This will FAIL FAST if types don't match
        let app_config: AppConfig = config
            .try_deserialize()
            .map_err(|e| {
                eprintln!("\nDETAILED ERROR: {}", e);
                eprintln!("\nThis usually means:");
                eprintln!("  1. A field has the wrong type (e.g., string instead of number)");
                eprintln!("  2. A required field is missing");
                eprintln!("  3. An Option<T> field has an empty string instead of being omitted");
                eprintln!("\nConfig directory: {:?}", config_dir);
                e
            })
            .context("Failed to deserialize configuration into AppConfig struct")?;

        // Validate the configuration
        app_config.validate()?;

        println!("Configuration loaded successfully");
        Ok(app_config)
    }

    /// Get the configuration directory path
    fn get_config_dir() -> Result<PathBuf> {
        // Try to get config dir from environment variable first
        if let Ok(config_path) = std::env::var("APP_CONFIG_DIR") {
            return Ok(PathBuf::from(config_path));
        }

        // Try to find config directory relative to current working directory first (development)
        let cwd = std::env::current_dir()
            .context("Failed to get current working directory")?;
        
        let dev_config = cwd.join("src-tauri").join("config");
        if dev_config.exists() {
            return Ok(dev_config);
        }

        // Try relative to executable (production or when run from different directory)
        let exe_dir = std::env::current_exe()
            .context("Failed to get executable path")?
            .parent()
            .context("Failed to get executable directory")?
            .to_path_buf();

        // Check if config is next to executable
        let prod_config = exe_dir.join("config");
        if prod_config.exists() {
            return Ok(prod_config);
        }

        // Try to find it relative to the executable's parent directories (development build)
        let dev_from_exe = exe_dir
            .parent()
            .and_then(|p| p.parent())
            .and_then(|p| p.parent())
            .map(|p| p.join("config"));
        
        if let Some(dev_path) = dev_from_exe {
            if dev_path.exists() {
                return Ok(dev_path);
            }
        }

        // If nothing exists, create config directory next to executable
        std::fs::create_dir_all(&prod_config)
            .context("Failed to create config directory")?;

        Ok(prod_config)
    }

    /// Validate the configuration
    fn validate(&self) -> Result<()> {
        // Validate Databento config
        if self.databento.timeout_secs == 0 {
            anyhow::bail!("databento.timeout_secs must be greater than 0");
        }

        if self.databento.max_reconnect_attempts == 0 {
            anyhow::bail!("databento.max_reconnect_attempts must be greater than 0");
        }

        // Validate WebSocket config
        if self.websocket.timeout_secs == 0 {
            anyhow::bail!("websocket.timeout_secs must be greater than 0");
        }

        // Validate UI config
        if self.ui.update_interval_ms == 0 {
            anyhow::bail!("ui.update_interval_ms must be greater than 0");
        }

        if self.ui.window.width == 0 || self.ui.window.height == 0 {
            anyhow::bail!("window dimensions must be greater than 0");
        }

        // Validate logging config
        let valid_log_levels = ["trace", "debug", "info", "warn", "error"];
        if !valid_log_levels.contains(&self.logging.level.to_lowercase().as_str()) {
            anyhow::bail!(
                "logging.level must be one of: {}",
                valid_log_levels.join(", ")
            );
        }

        Ok(())
    }

    /// Get the Databento API key, preferring environment variable
    pub fn get_databento_api_key(&self) -> Option<String> {
        std::env::var("DATABENTO_API_KEY")
            .ok()
            .or_else(|| self.databento.api_key.clone())
    }

    /// Check if running in debug mode
    pub fn is_debug(&self) -> bool {
        self.app.debug || self.app.environment == "development"
    }

    /// Check if running in production
    pub fn is_production(&self) -> bool {
        self.app.environment == "production"
    }
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            app: AppSettings {
                name: "my-tauri".to_string(),
                version: "0.1.0".to_string(),
                environment: "development".to_string(),
                debug: true,
            },
            databento: DatabentoConfig {
                api_key: None,
                dataset: "GLBX.MDP3".to_string(),
                schema: "mbp-1".to_string(),
                timeout_secs: 30,
                auto_reconnect: true,
                max_reconnect_attempts: 5,
            },
            websocket: WebSocketConfig {
                default_url: "ws://localhost:8765".to_string(),
                timeout_secs: 30,
                use_tls: false,
                ping_interval_secs: 30,
            },
            ui: UiConfig {
                update_interval_ms: 33, // ~30 FPS
                max_display_records: 1000,
                default_tickers: vec![
                    "AAPL".to_string(),
                    "GOOG".to_string(),
                    "MSFT".to_string(),
                    "TSLA".to_string(),
                    "AMZN".to_string(),
                ],
                window: WindowConfig {
                    width: 800,
                    height: 600,
                    resizable: false,
                    title: "Market Data".to_string(),
                },
            },
            logging: LoggingConfig {
                level: "info".to_string(),
                file_enabled: false,
                file_path: None,
                console_enabled: true,
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_config_is_valid() {
        let config = AppConfig::default();
        assert!(config.validate().is_ok());
    }

    #[test]
    fn test_config_validation_fails_on_zero_timeout() {
        let mut config = AppConfig::default();
        config.databento.timeout_secs = 0;
        assert!(config.validate().is_err());
    }

    #[test]
    fn test_config_validation_fails_on_invalid_log_level() {
        let mut config = AppConfig::default();
        config.logging.level = "invalid".to_string();
        assert!(config.validate().is_err());
    }

    #[test]
    fn test_is_debug() {
        let mut config = AppConfig::default();
        assert!(config.is_debug());

        config.app.debug = false;
        config.app.environment = "production".to_string();
        assert!(!config.is_debug());
    }

    #[test]
    fn test_is_production() {
        let mut config = AppConfig::default();
        assert!(!config.is_production());

        config.app.environment = "production".to_string();
        assert!(config.is_production());
    }
}
