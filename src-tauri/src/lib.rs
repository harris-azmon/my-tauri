use rand::Rng;
use serde::Serialize;
use std::sync::Arc;
use std::{thread, time::Duration};
use tauri::ipc::Channel;

pub mod buffer_state;
pub mod mlink_client;
pub mod proto_utils;

use buffer_state::BufferState;

#[derive(Clone, Serialize)]
struct RandomPayload {
    row: usize,
    val: u32,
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
async fn start_mlink(channel: Channel<Vec<Vec<u8>>>, url: String) {
    let buffer = Arc::new(BufferState::new());
    let buf_for_net = buffer.clone();
    let buf_for_ui = buffer.clone();

    // Spawn Network Thread
    // Note: In a real app we would want to manage the lifecycle of this connection
    // and allow passing the URL.
    tokio::spawn(async move {
        // Using a demo URL or the one provided in spec.
        // Real MLink auth requires session, but we'll stick to the structure.
        mlink_client::connect_and_listen(url, buf_for_net).await;
    });

    // Spawn UI Throttler Thread (33ms = ~30 FPS)
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_millis(33));
        loop {
            interval.tick().await;
            let batch = buf_for_ui.drain();
            if !batch.is_empty() {
                if channel.send(batch).is_err() {
                    break; // Channel closed
                }
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            get_records,
            start_random_updates,
            start_mlink
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
