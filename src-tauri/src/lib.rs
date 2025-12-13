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

static SHUTDOWN_SENDER: Lazy<Mutex<Option<watch::Sender<bool>>>> =
    Lazy::new(|| Mutex::new(None));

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

    // Spawn Network Thread
    if url.starts_with("ws://") || url.starts_with("wss://") {
        println!("Using Mock Client for {}", url);
        tokio::spawn(mock_client::connect_and_stream(
            url,
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
            shutdown_rx.clone(),
        ));
    } else {
        println!("Using Databento Client");
        tokio::spawn(databento_client::connect_and_stream(
            buf_for_net,
            ack_channel,
            sub_rx.clone(),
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            get_records,
            start_random_updates,
            start_databento,
            stop_databento,
            update_subscriptions
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
