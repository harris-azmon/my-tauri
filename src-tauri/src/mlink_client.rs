use crate::buffer_state::SharedBufferState;
use futures_util::{SinkExt, StreamExt};
use prost::Message as ProstMessage;
use serde::Serialize;
use tokio::sync::watch;
use tokio_tungstenite::{connect_async, tungstenite::protocol::Message};
use url::Url;

#[derive(Clone, PartialEq, ::prost::Message)]
pub struct PeekTicker {
    #[prost(message, tag = "1")]
    pub ticker_key: Option<PeekTickerKey>,
}

#[derive(Clone, PartialEq, ::prost::Message)]
pub struct PeekTickerKey {
    #[prost(string, tag = "1")]
    pub ticker: String,
}

#[derive(Clone, Serialize)]
pub struct SubscriptionAck {
    pub type_: String,
    pub accepted: Vec<String>,
    pub rejected: Vec<String>,
    pub active: Vec<String>,
}

pub async fn connect_and_listen(
    url_str: String,
    buffer: SharedBufferState,
    ack_channel: tauri::ipc::Channel<SubscriptionAck>,
    mut subscription_rx: watch::Receiver<Vec<String>>,
) {
    let url = Url::parse(&url_str).expect("Invalid MLink URL");

    loop {
        println!("Connecting to {}...", url);
        match connect_async(url.to_string()).await {
            Ok((ws_stream, _)) => {
                println!("Connected to server");
                let (mut write, mut read) = ws_stream.split();

                // Send initial subscription snapshot
                let initial = subscription_rx.borrow().clone();
                if let Err(e) = send_subscription(&mut write, initial).await {
                    eprintln!("Failed to send initial subscription: {}", e);
                }

                let mut updates_rx = subscription_rx.clone();
                let write_task = tokio::spawn(async move {
                    while updates_rx.changed().await.is_ok() {
                        let latest = updates_rx.borrow().clone();
                        if let Err(e) = send_subscription(&mut write, latest).await {
                            eprintln!("Failed to send subscription update: {}", e);
                            break;
                        }
                    }
                });

                while let Some(msg) = read.next().await {
                    match msg {
                        Ok(Message::Binary(data)) => {
                            handle_binary_frame(&data, &buffer);
                        }
                        Ok(Message::Text(text)) => {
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
                        Ok(Message::Close(_)) => break,
                        Err(e) => {
                            eprintln!("WebSocket error: {}", e);
                            break;
                        }
                        _ => {}
                    }
                }

                write_task.abort();
            }
            Err(e) => {
                eprintln!("Connection failed: {}", e);
            }
        }

        tokio::time::sleep(tokio::time::Duration::from_secs(5)).await;
    }
}

fn handle_binary_frame(data: &[u8], buffer: &SharedBufferState) {
    let mut cursor = 0;
    while cursor < data.len() {
        if data.len() - cursor < 14 {
            break;
        }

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
        if let Ok(peek) = PeekTicker::decode(proto_bytes) {
            if let Some(tk) = peek.ticker_key {
                buffer.update(tk.ticker, proto_bytes.to_vec());
            }
        }

        cursor = msg_end;
    }
}

async fn send_subscription(
    writer: &mut (impl SinkExt<Message, Error = tokio_tungstenite::tungstenite::Error> + Unpin),
    tickers: Vec<String>,
) -> Result<(), tokio_tungstenite::tungstenite::Error> {
    let payload = serde_json::json!({
        "type": "subscribe",
        "tickers": tickers
    });
    writer
        .send(Message::Text(payload.to_string().into()))
        .await
}
