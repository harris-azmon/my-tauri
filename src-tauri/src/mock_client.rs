use crate::buffer_state::SharedBufferState;
use crate::databento_client::SubscriptionAck;
use futures_util::{SinkExt, StreamExt};
use prost::Message;
use tauri::ipc::Channel;
use tokio::sync::watch;
use tokio_tungstenite::{connect_async, tungstenite::protocol::Message as WsMessage};
use url::Url;

pub mod spiderrock {
    include!(concat!(env!("OUT_DIR"), "/spiderrock.rs"));
}
use spiderrock::StockBookQuote;

// Reuse PeekTicker if needed for parsing legacy stream,
// but based on server.py, it sends: b"\r\nP" + len_str + proto_bytes
// The server.py sends StockBookQuote directly.
// We need to parse this framing.

pub async fn connect_and_stream(
    url_str: String,
    buffer: SharedBufferState,
    ack_channel: Channel<SubscriptionAck>,
    subscription_rx: watch::Receiver<Vec<String>>,
    mut shutdown_rx: watch::Receiver<bool>,
) {
    let url = Url::parse(&url_str).expect("Invalid WebSocket URL");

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
                let mut write = write; // Move into task? No, we need split.
                                       // We can spawn a writer task or just ignore updates for now for simplicity of mock.
                                       // Let's spawn a writer task.

                // We need to wrap write in Arc/Mutex or just spawn a task that takes it?
                // Split gives us WriteHalf.

                // Simplified Writer Task
                let write_task = tokio::spawn(async move {
                    while updates_rx.changed().await.is_ok() {
                        let latest = updates_rx.borrow().clone();
                        if let Err(e) = send_subscription(&mut write, latest).await {
                            eprintln!("MockClient: Write error: {}", e);
                            break;
                        }
                    }
                });

                loop {
                    tokio::select! {
                        Some(msg) = read.next() => {
                            match msg {
                                Ok(WsMessage::Binary(data)) => {
                                    handle_binary_frame(&data, &buffer);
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
                                return; // Exit the entire function, breaking all loops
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

fn handle_binary_frame(data: &[u8], buffer: &SharedBufferState) {
    let mut cursor = 0;
    while cursor < data.len() {
        if data.len() - cursor < 14 {
            break;
        }

        // framing: \r\nP + 11 bytes len
        if &data[cursor..cursor + 3] != b"\r\nP" {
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

        let proto_bytes = &data[msg_start..msg_end];

        // Verify it decodes to StockBookQuote
        if let Ok(quote) = StockBookQuote::decode(proto_bytes) {
            // It matches!
            // Store raw bytes as requested (State Passthrough for Mock)
            // But wait, our buffer uses KEY -> Bytes.
            // We need to extract the key from the quote.
            if let Some(tk) = quote.ticker_key {
                buffer.update(tk.ticker, proto_bytes.to_vec());
            }
        }

        cursor = msg_end;
    }
}
