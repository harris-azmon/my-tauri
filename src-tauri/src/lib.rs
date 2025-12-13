use once_cell::sync::Lazy;
use rand::Rng;
use serde::Serialize;
use std::sync::{Arc, Mutex};
use std::{thread, time::Duration};
use tauri::ipc::Channel;
use tokio::sync::watch;

pub mod buffer_state;
pub mod databento_client;
pub mod mock_client;
pub mod proto_utils;

use buffer_state::BufferState;
use databento_client::SubscriptionAck;

#[derive(Clone, Serialize)]
struct RandomPayload {
    row: usize,
    val: u32,
}

static SUBSCRIPTION_SENDER: Lazy<Mutex<Option<watch::Sender<Vec<String>>>>> =
    Lazy::new(|| Mutex::new(None));

static SHUTDOWN_SENDER: Lazy<Mutex<Option<watch::Sender<bool>>>> = Lazy::new(|| Mutex::new(None));

fn set_subscription_sender(sender: watch::Sender<Vec<String>>) {
    if let Ok(mut guard) = SUBSCRIPTION_SENDER.lock() {
        *guard = Some(sender);
    }
}

fn set_shutdown_sender(sender: watch::Sender<bool>) {
    if let Ok(mut guard) = SHUTDOWN_SENDER.lock() {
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

#[tauri::command]
fn stop_databento() -> Result<(), String> {
    // Signal shutdown to all background tasks
    if let Ok(mut guard) = SHUTDOWN_SENDER.lock() {
        if let Some(sender) = guard.take() {
            let _ = sender.send(true);
        }
    }

    // Clear subscription sender
    if let Ok(mut guard) = SUBSCRIPTION_SENDER.lock() {
        *guard = None;
    }

    Ok(())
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
    app_handle: tauri::AppHandle,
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

    let (shutdown_tx, shutdown_rx) = watch::channel(false);
    set_shutdown_sender(shutdown_tx);

    let app_data_dir = app_handle.path().app_data_dir().unwrap();
    let db_path = app_data_dir.join("instruments.db");

    // Spawn Network Thread
    if url.starts_with("ws://") || url.starts_with("wss://") {
        println!("Using Mock Client for {}", url);
        tokio::spawn(mock_client::connect_and_stream(
            app_handle,
            url,
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
            shutdown_rx.clone(),
            db_path,
        ));
    } else {
        println!("Using Databento Client");
        tokio::spawn(databento_client::connect_and_stream(
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
            db_path,
        ));
    }

    // Spawn UI Throttler Thread (33ms = ~30 FPS)
    let mut shutdown_rx_throttler = shutdown_rx.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_millis(33));
        loop {
            tokio::select! {
                _ = interval.tick() => {
                    let batch = buf_for_ui.drain();
                    if !batch.is_empty() {
                        if data_channel.send(batch).is_err() {
                            break; // Channel closed
                        }
                    }
                }
                _ = shutdown_rx_throttler.changed() => {
                    if *shutdown_rx_throttler.borrow() {
                        println!("Shutdown signal received, stopping UI throttler");
                        break;
                    }
                }
            }
        }
    });
}

use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
async fn search_symbols(
    query: String,
    app_handle: tauri::AppHandle,
) -> Result<Vec<String>, String> {
    // We can use the plugin-sql from backend or just open our own connection.
    // Since we are invalidating the requirement to use plugin on frontend for *writing* (we write in backend),
    // but we use plugin on backend for *migrations*.
    // For reading (autocomplete), we can use plugin on frontend OR this command.
    // The user said "use the db for the autocomplete".
    // I can implement this command using sqlx.

    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;
    let db_path = app_data_dir.join("instruments.db");

    let path_str = db_path.to_str().unwrap();
    let conn_str = format!("sqlite:{}?mode=rwc", path_str);
    let pool = sqlx::sqlite::SqlitePool::connect(&conn_str)
        .await
        .map_err(|e| e.to_string())?;

    let rows = if query.trim().is_empty() {
        sqlx::query_as("SELECT symbol FROM instrument_defs LIMIT 50")
            .fetch_all(&pool)
            .await
            .map_err(|e| e.to_string())?
    } else {
        let pattern = format!("%{}%", query.to_uppercase());
        sqlx::query_as("SELECT symbol FROM instrument_defs WHERE symbol LIKE ? LIMIT 10")
            .bind(pattern)
            .fetch_all(&pool)
            .await
            .map_err(|e| e.to_string())?
    };

    Ok(rows.into_iter().map(|(s,)| s).collect())
}

#[tauri::command]
async fn clear_instruments(app_handle: tauri::AppHandle) -> Result<(), String> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;
    let db_path = app_data_dir.join("instruments.db");
    let conn_str = format!("sqlite:{}?mode=rwc", db_path.to_str().unwrap());

    let pool = sqlx::sqlite::SqlitePool::connect(&conn_str)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query("DELETE FROM instrument_defs")
        .execute(&pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![Migration {
        version: 1,
        description: "create_instrument_defs",
        sql: "CREATE TABLE IF NOT EXISTS instrument_defs (
                instrument_id INTEGER PRIMARY KEY,
                symbol TEXT NOT NULL,
                definition_blob BLOB
            );",
        kind: MigrationKind::Up,
    }];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:instruments.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            greet,
            get_records,
            start_random_updates,
            start_databento,
            stop_databento,
            update_subscriptions,
            search_symbols,
            clear_instruments
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
