use once_cell::sync::Lazy;
use rand::Rng;
use serde::Serialize;
use std::sync::{Arc, Mutex};
use std::{thread, time::Duration};
use tauri::ipc::Channel;
use tauri::Manager;
use tokio::sync::watch;

pub mod app_state;
pub mod buffer_state;
pub mod config;
pub mod databento_client;
pub mod mock_client;
pub mod proto_utils;

use app_state::{AppState, AppStateInner};
use config::AppConfig;

use buffer_state::BufferState;
use databento_client::SubscriptionAck;

/// Global application configuration loaded once at startup
/// This is initialized lazily on first access and fails fast if configuration is invalid
static APP_CONFIG: Lazy<AppConfig> = Lazy::new(|| {
    AppConfig::load().unwrap_or_else(|e| {
        eprintln!("FATAL: Failed to load configuration: {}", e);
        eprintln!("The application will now exit.");
        std::process::exit(1);
    })
});

/// Get a reference to the global application configuration
pub fn get_config() -> &'static AppConfig {
    &APP_CONFIG
}

#[derive(Clone, Serialize)]
struct RandomPayload {
    row: usize,
    val: u32,
}

static SUBSCRIPTION_SENDER: Lazy<Mutex<Option<watch::Sender<Vec<String>>>>> =
    Lazy::new(|| Mutex::new(None));

fn set_subscription_sender(sender: watch::Sender<Vec<String>>) {
    if let Ok(mut guard) = SUBSCRIPTION_SENDER.lock() {
        *guard = Some(sender);
    }
}

fn with_subscription_sender<F, R>(f: F) -> Option<R>
where
    F: FnOnce(&watch::Sender<Vec<String>>) -> R,
{
    SUBSCRIPTION_SENDER
        .lock()
        .ok()
        .and_then(|guard| guard.as_ref().map(f))
}

#[tauri::command]
fn get_app_config() -> Result<AppConfig, String> {
    Ok(get_config().clone())
}

#[tauri::command]
fn get_default_tickers() -> Vec<String> {
    get_config().ui.default_tickers.clone()
}

#[tauri::command]
fn get_default_websocket_url() -> String {
    get_config().websocket.default_url.clone()
}

#[tauri::command]
fn get_app_state(state: tauri::State<'_, AppState>) -> Result<AppStateInner, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    Ok(state.clone())
}

#[tauri::command]
fn update_url(state: tauri::State<'_, AppState>, url: String) -> Result<(), String> {
    let mut state = state.lock().map_err(|e| e.to_string())?;
    state.url = url;
    Ok(())
}

#[tauri::command]
fn set_streaming_state(state: tauri::State<'_, AppState>, is_streaming: bool) -> Result<(), String> {
    let mut state = state.lock().map_err(|e| e.to_string())?;
    state.is_streaming = is_streaming;
    Ok(())
}

#[tauri::command]
fn set_unsupported_tickers(state: tauri::State<'_, AppState>, tickers: Vec<String>) -> Result<(), String> {
    let mut state = state.lock().map_err(|e| e.to_string())?;
    state.unsupported_tickers = tickers;
    Ok(())
}

#[tauri::command]
fn update_subscriptions(tickers: Vec<String>) -> Result<(), String> {
    let normalized: Vec<String> = tickers
        .into_iter()
        .map(|t| t.trim().to_uppercase())
        .filter(|t| !t.is_empty())
        .collect();

    with_subscription_sender(|sender| sender.send(normalized.clone()))
        .ok_or_else(|| "No active connection".to_string())?
        .map_err(|e| e.to_string())
}

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn get_records() -> Vec<serde_json::Value> {
    let records_json = r#"[
  {
    "230517143221027": "CA-2018-156720",
    "230517143221030": "JM-15580",
    "230517143221032": "Bagged Rubber Bands",
    "230517143221023": "Office Supplies",
    "230517143221034": "Fasteners",
    "230517143221037": "West",
    "230517143221024": "Loveland",
    "230517143221029": "2018-12-30",
    "230517143221042": "3",
    "230517143221040": "3.024",
    "230517143221041": "-0.605"
  }
]"#;
    serde_json::from_str(records_json).unwrap()
}

#[tauri::command]
fn start_random_updates(channel: Channel<RandomPayload>) {
    thread::spawn(move || {
        let mut rng = rand::thread_rng();
        loop {
            let row = rng.gen_range(0..20); // 20 records
            let val = rng.gen_range(0..1000);
            if channel.send(RandomPayload { row, val }).is_err() {
                break;
            }
            thread::sleep(Duration::from_millis(100));
        }
    });
}

#[tauri::command]
async fn start_databento(
    data_channel: Channel<Vec<Vec<u8>>>,
    ack_channel: Channel<SubscriptionAck>,
    url: String,
    initial_tickers: Vec<String>,
) {
    let buffer = Arc::new(BufferState::new());
    let buf_for_net = buffer.clone();
    let buf_for_ui = buffer.clone();

    let (sub_tx, sub_rx) = watch::channel(initial_tickers);
    set_subscription_sender(sub_tx.clone());

    // Spawn Network Thread
    if url.starts_with("ws://") || url.starts_with("wss://") {
        println!("Using Mock Client for {}", url);
        tokio::spawn(mock_client::connect_and_stream(
            url,
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
        ));
    } else {
        println!("Using Databento Client");
        tokio::spawn(databento_client::connect_and_stream(
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
        ));
    }

    // Spawn UI Throttler Thread using configured update interval
    let config = get_config();
    let update_interval_ms = config.ui.update_interval_ms;
    
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_millis(update_interval_ms));
        loop {
            interval.tick().await;
            let batch = buf_for_ui.drain();
            if !batch.is_empty() {
                if data_channel.send(batch).is_err() {
                    break; // Channel closed
                }
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Force configuration to load at startup (fail fast)
    let config = get_config();
    println!("{}", "=".repeat(60));
    println!("Application Configuration Loaded");
    println!("{}", "=".repeat(60));
    println!("Environment: {}", config.app.environment);
    println!("Debug Mode: {}", config.is_debug());
    println!("UI Update Interval: {}ms", config.ui.update_interval_ms);
    println!("Default Tickers: {:?}", config.ui.default_tickers);
    println!("WebSocket URL: {}", config.websocket.default_url);
    println!("Log Level: {}", config.logging.level);
    println!("{}", "=".repeat(60));

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // Initialize app state
            app.manage(std::sync::Mutex::new(AppStateInner::default()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            get_records,
            start_random_updates,
            start_databento,
            update_subscriptions,
            get_app_config,
            get_default_tickers,
            get_default_websocket_url,
            get_app_state,
            update_url,
            set_streaming_state,
            set_unsupported_tickers
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
