use crate::buffer_state::SharedBufferState;
use futures_util::StreamExt;
use prost::Message as ProstMessage;
use tokio_tungstenite::{connect_async, tungstenite::protocol::Message};
use url::Url; // Rename to avoid conflict with tungstenite Message

// Define a minimal struct for peeking just the key.
// Prost will ignore fields with tags 2, 3, 4... etc. efficiently.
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

pub async fn connect_and_listen(url_str: String, buffer: SharedBufferState) {
    let url = Url::parse(&url_str).expect("Invalid MLink URL");

    loop {
        println!("Connecting to {}...", url);
        match connect_async(url.to_string()).await {
            Ok((ws_stream, _)) => {
                println!("Connected to MLink!");
                let (_, mut read) = ws_stream.split();

                while let Some(msg) = read.next().await {
                    match msg {
                        Ok(Message::Binary(data)) => {
                            // The user says: "The WebSocket stream contains a header before the Protobuf message."
                            // Header: \r\n (2) + P (1) + Length (11) = 14 bytes.
                            // We need to parse this.
                            // Assuming 'data' contains one or more full frames.

                            let mut cursor = 0;
                            while cursor < data.len() {
                                if data.len() - cursor < 14 {
                                    break; // Not enough bytes for header
                                }

                                // Check for \r\nP signature
                                if &data[cursor..cursor + 3] != b"\r\nP" {
                                    // If we lose sync, strictly we might want to close or search.
                                    // For now, assume sync.
                                    // Or maybe just skip?
                                    // println!("Invalid header signature at {}", cursor);
                                    cursor += 1;
                                    continue;
                                }

                                // Parse length (11 bytes string)
                                let len_str_bytes = &data[cursor + 3..cursor + 14];
                                let len_str = String::from_utf8_lossy(len_str_bytes);
                                let msg_len: usize = match len_str.trim().parse() {
                                    Ok(l) => l,
                                    Err(_) => {
                                        // println!("Failed to parse length: {}", len_str);
                                        cursor += 14;
                                        continue;
                                    }
                                };

                                let msg_start = cursor + 14;
                                let msg_end = msg_start + msg_len;

                                if msg_end > data.len() {
                                    // Partial message? In a simple implementation we might drop it
                                    // or buffer it (complex).
                                    // Assuming MLink sends complete frames for now as per "Ingest... Strip... Peek".
                                    // If we need buffering across chunks, that's a bigger task.
                                    break;
                                }

                                let proto_bytes = &data[msg_start..msg_end];

                                // Peek logic
                                if let Ok(peek) = PeekTicker::decode(proto_bytes) {
                                    if let Some(tk) = peek.ticker_key {
                                        // Insert into Conflation Map
                                        // We store the RAW bytes (proto_bytes) not the decoded struct.
                                        buffer.update(tk.ticker, proto_bytes.to_vec());
                                    }
                                }

                                cursor = msg_end;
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
            }
            Err(e) => {
                eprintln!("Connection failed: {}", e);
            }
        }

        // Reconnect delay
        tokio::time::sleep(tokio::time::Duration::from_secs(5)).await;
    }
}
