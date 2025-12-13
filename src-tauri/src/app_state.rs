use std::sync::Mutex;
use serde::Serialize;

/// Application state managed by Tauri
/// This replaces the frontend coordinator pattern
#[derive(Clone, Serialize)]
pub struct AppStateInner {
    pub url: String,
    pub is_streaming: bool,
    pub subscribed_tickers: Vec<String>,
    pub unsupported_tickers: Vec<String>,
}

/// Type alias for the managed state
/// Use this in commands: State<'_, AppState>
pub type AppState = Mutex<AppStateInner>;

impl Default for AppStateInner {
    fn default() -> Self {
        Self {
            url: "ws://localhost:8765".to_string(),
            is_streaming: false,
            subscribed_tickers: vec![
                "AAPL".to_string(),
                "GOOG".to_string(),
                "MSFT".to_string(),
                "TSLA".to_string(),
                "AMZN".to_string(),
            ],
            unsupported_tickers: vec![],
        }
    }
}

impl AppStateInner {
    pub fn new() -> Self {
        Self::default()
    }
}
