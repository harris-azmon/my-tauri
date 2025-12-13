use crate::buffer_state::SharedBufferState;
use crate::databento_client::SubscriptionAck;
use databento::dbn::InstrumentDefMsg;
use futures_util::{SinkExt, StreamExt};
use prost::Message;
use sqlx::sqlite::SqlitePool;
use std::path::PathBuf;
use tauri::{ipc::Channel, AppHandle, Emitter};
use tokio::sync::watch;
use tokio_tungstenite::{connect_async, tungstenite::protocol::Message as WsMessage};
use url::Url;

pub mod spiderrock {
    include!(concat!(env!("OUT_DIR"), "/spiderrock.rs"));
}
use spiderrock::StockBookQuote;

#[derive(Clone, serde::Serialize)]
struct SyncStats {
    received: usize,
    added: usize,
}

pub async fn connect_and_stream(
    app_handle: AppHandle,
    url_str: String,
    buffer: SharedBufferState,
    ack_channel: Channel<SubscriptionAck>,
    subscription_rx: watch::Receiver<Vec<String>>,
    mut shutdown_rx: watch::Receiver<bool>,
    db_path: PathBuf,
) {
    let url = Url::parse(&url_str).expect("Invalid WebSocket URL");

    let conn_str = format!("sqlite:{}?mode=rwc", db_path.to_str().unwrap());
    let pool = match sqlx::sqlite::SqlitePool::connect(&conn_str).await {
        Ok(p) => {
            println!("MockClient: Connected to DB at {}", conn_str);
            // Ensure table exists manually, as plugin migration might have missed or path differs?
            let schema = "CREATE TABLE IF NOT EXISTS instrument_defs (
                instrument_id INTEGER PRIMARY KEY,
                symbol TEXT NOT NULL,
                definition_blob BLOB
            );";
            if let Err(e) = sqlx::query(schema).execute(&p).await {
                eprintln!("MockClient: Failed to ensure schema: {}", e);
            }
            Some(p)
        }
        Err(e) => {
            println!(
                "MockClient: CRITICAL ERROR - Failed to connect to DB at {}: {}",
                conn_str, e
            );
            None
        }
    };
    // Share pool with frame handler? Frame handler is currently a sync function called in loop.
    // It can't await. We might need to spawn or block.
    // For mock client, we can perhaps just spawn a "persist" task or make handle_binary_frame async?
    // Making it async is easier.

    let mut total_received = 0;
    let mut total_added = 0;

    loop {
        // Check for shutdown signal before connecting
        if *shutdown_rx.borrow() {
            println!("MockClient: Shutdown signal received, exiting");
            break;
        }

        println!("MockClient: Connecting to {}...", url);
        match connect_async(url.to_string()).await {
            Ok((ws_stream, _)) => {
                println!("MockClient: Connected");
                let (mut write, mut read) = ws_stream.split();

                // Send initial subscription (MOCK)
                let initial = subscription_rx.borrow().clone();
                if let Err(e) = send_subscription(&mut write, initial).await {
                    eprintln!("MockClient: Failed to send initial: {}", e);
                }

                let mut updates_rx = subscription_rx.clone();
                let mut write = write;

                let write_task = tokio::spawn(async move {
                    while updates_rx.changed().await.is_ok() {
                        let latest = updates_rx.borrow().clone();
                        if let Err(e) = send_subscription(&mut write, latest).await {
                            eprintln!("MockClient: Write error: {}", e);
                            break;
                        }
                    }
                });

                let pool_for_handler = pool.clone();

                loop {
                    tokio::select! {
                        Some(msg) = read.next() => {
                            match msg {
                                Ok(WsMessage::Binary(data)) => {
                                    let (rec, add) = handle_binary_frame(&data, &buffer, &pool_for_handler).await;
                                    total_received += rec;
                                    total_added += add;
                                }
                                Ok(WsMessage::Text(text)) => {
                                    // Handle Ack from python server
                                    if let Ok(ack_value) = serde_json::from_str::<serde_json::Value>(&text)
                                    {
                                        if ack_value.get("type")
                                            == Some(&serde_json::Value::String("subscription_ack".into()))
                                        {
                                            let ack = SubscriptionAck {
                                                type_: "subscription_ack".into(),
                                                accepted: ack_value
                                                    .get("accepted")
                                                    .and_then(|v| serde_json::from_value(v.clone()).ok())
                                                    .unwrap_or_default(),
                                                rejected: ack_value
                                                    .get("rejected")
                                                    .and_then(|v| serde_json::from_value(v.clone()).ok())
                                                    .unwrap_or_default(),
                                                active: ack_value
                                                    .get("active")
                                                    .and_then(|v| serde_json::from_value(v.clone()).ok())
                                                    .unwrap_or_default(),
                                            };
                                            let _ = ack_channel.send(ack);

                                            // If we accumulated stats, emit them now (assuming ACK marks end of batch)
                                            if total_received > 0 {
                                                let _ = app_handle.emit("sync-stats", SyncStats {
                                                    received: total_received,
                                                    added: total_added,
                                                });
                                                total_received = 0;
                                                total_added = 0;
                                            }
                                        }
                                    }
                                }
                                Ok(WsMessage::Close(_)) => break,
                                Err(_) => break,
                                _ => {}
                            }
                        }
                        _ = shutdown_rx.changed() => {
                            if *shutdown_rx.borrow() {
                                println!("MockClient: Shutdown signal received, closing connection");
                                write_task.abort();
                                return;
                            }
                        }
                    }
                }
                write_task.abort();
            }
            Err(e) => {
                eprintln!("MockClient: Connection failed: {}", e);
            }
        }
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
    }
}

async fn send_subscription(
    writer: &mut (impl SinkExt<WsMessage, Error = tokio_tungstenite::tungstenite::Error> + Unpin),
    tickers: Vec<String>,
) -> Result<(), tokio_tungstenite::tungstenite::Error> {
    let payload = serde_json::json!({
        "type": "subscribe",
        "tickers": tickers
    });
    writer
        .send(WsMessage::Text(payload.to_string().into()))
        .await
}

async fn handle_binary_frame(
    data: &[u8],
    buffer: &SharedBufferState,
    pool: &Option<SqlitePool>,
) -> (usize, usize) {
    let mut cursor = 0;
    let mut received = 0;
    let mut added = 0;

    while cursor < data.len() {
        if data.len() - cursor < 14 {
            break;
        }

        let magic = &data[cursor..cursor + 3];

        // framing: \r\nP (Proto) or \r\nD (DBN) + 11 bytes len
        if magic != b"\r\nP" && magic != b"\r\nD" {
            cursor += 1;
            continue;
        }

        let len_str_bytes = &data[cursor + 3..cursor + 14];
        let len_str = String::from_utf8_lossy(len_str_bytes);
        let msg_len: usize = match len_str.trim().parse() {
            Ok(l) => l,
            Err(_) => {
                cursor += 14;
                continue;
            }
        };

        let msg_start = cursor + 14;
        let msg_end = msg_start + msg_len;
        if msg_end > data.len() {
            break;
        }

        let payload = &data[msg_start..msg_end];

        if magic == b"\r\nP" {
            // Proto
            if let Ok(quote) = StockBookQuote::decode(payload) {
                if let Some(tk) = quote.ticker_key {
                    buffer.update(tk.ticker, payload.to_vec());
                }
            }
        } else if magic == b"\r\nD" {
            // DBN
            let expected_size = std::mem::size_of::<InstrumentDefMsg>();
            if payload.len() >= expected_size {
                let def_ptr = payload.as_ptr() as *const InstrumentDefMsg;
                let def = unsafe { std::ptr::read_unaligned(def_ptr) };

                // Extract symbol
                let symbol: String = def
                    .raw_symbol
                    .iter()
                    .take_while(|&&c| c != 0)
                    .map(|&c| c as u8 as char)
                    .collect();
                println!(
                    "MockClient: Received definition for {} ({})",
                    def.hd.instrument_id, symbol
                );

                received += 1;

                // Persist
                if let Some(p) = pool {
                    let blob = serde_json::to_vec(&def).ok();
                    let result = sqlx::query("INSERT OR IGNORE INTO instrument_defs (instrument_id, symbol, definition_blob) VALUES (?, ?, ?)")
                        .bind(def.hd.instrument_id as i64)
                        .bind(&symbol)
                        .bind(blob)
                        .execute(p)
                        .await;

                    match result {
                        Ok(r) => {
                            if r.rows_affected() > 0 {
                                added += 1;
                            }
                        }
                        Err(e) => eprintln!("DB Insert Error: {}", e),
                    }
                }
            }
        }

        cursor = msg_end;
    }
    (received, added)
}
