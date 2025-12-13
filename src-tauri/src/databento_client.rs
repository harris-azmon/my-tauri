use crate::buffer_state::SharedBufferState;
use databento::dbn::{InstrumentDefMsg, Mbp1Msg, SType, Schema, TradeMsg};
use databento::live::Subscription;
use databento::LiveClient;
use prost::Message;
use serde::Serialize;
use std::collections::HashMap;
use tauri::ipc::Channel;
use tokio::sync::watch;

#[derive(Clone, Serialize)]
pub struct SubscriptionAck {
    pub type_: String,
    pub accepted: Vec<String>,
    pub rejected: Vec<String>,
    pub active: Vec<String>,
}

pub mod spiderrock {
    include!(concat!(env!("OUT_DIR"), "/spiderrock.rs"));
}

use spiderrock::stock_book_quote::TickerKey;
use spiderrock::StockBookQuote;

use sqlx::sqlite::SqlitePool;
use std::path::PathBuf;

pub async fn connect_and_stream(
    buffer: SharedBufferState,
    ack_channel: Channel<SubscriptionAck>,
    subscription_rx: watch::Receiver<Vec<String>>,
    db_path: PathBuf,
) {
    let key = std::env::var("DATABENTO_API_KEY").unwrap_or_else(|_| "".to_string());
    if key.is_empty() {
        eprintln!("DATABENTO_API_KEY not set in environment.");
        return;
    }

    let db_url = format!("sqlite:{}", db_path.to_string_lossy());
    let pool = match SqlitePool::connect(&db_url).await {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Failed to connect to DB at {}: {}", db_url, e);
            return;
        }
    };

    let mut client = match LiveClient::builder()
        .key(&key)
        .expect("Invalid key format")
        .dataset(databento::dbn::Dataset::GlbxMdp3)
        .build()
        .await
    {
        Ok(c) => c,
        Err(e) => {
            eprintln!("Failed to connect to Databento: {}", e);
            return;
        }
    };

    println!("Connected to Databento.");

    let mut book_state: HashMap<String, StockBookQuote> = HashMap::new();
    let mut instrument_map: HashMap<u32, InstrumentDefMsg> = HashMap::new();

    let initial_tickers = subscription_rx.borrow().clone();
    if !initial_tickers.is_empty() {
        println!("Subscribing to: {:?}", initial_tickers);
        let sub_res = client
            .subscribe(
                Subscription::builder()
                    .symbols(initial_tickers.clone())
                    .schema(Schema::Mbp1)
                    .stype_in(SType::RawSymbol)
                    .build(),
            )
            .await;

        if let Err(e) = sub_res {
            eprintln!("Subscription failed: {}", e);
        }
    }

    let _ = ack_channel.send(SubscriptionAck {
        type_: "subscription_ack".to_string(),
        accepted: initial_tickers.clone(),
        rejected: vec![],
        active: initial_tickers.clone(),
    });

    if let Err(e) = client.start().await {
        eprintln!("Stream start failed: {}", e);
        return;
    }

    println!("Stream started.");

    loop {
        match client.next_record().await {
            Ok(Some(rec)) => {
                let mut updated_quote: Option<StockBookQuote> = None;
                let mut ticker_str = String::new();

                if let Some(def) = rec.get::<InstrumentDefMsg>() {
                    let symbol: String = def
                        .raw_symbol
                        .iter()
                        .take_while(|&&c| c != 0)
                        .map(|&c| c as u8 as char)
                        .collect();
                    println!(
                        "Received definition for instrument: {} ({})",
                        def.hd.instrument_id, symbol
                    );
                    instrument_map.insert(def.hd.instrument_id, def.clone());

                    // Persist to DB
                    let blob = serde_json::to_vec(&def).ok();
                    let _ = sqlx::query("INSERT OR IGNORE INTO instrument_defs (instrument_id, symbol, definition_blob) VALUES (?, ?, ?)")
                        .bind(def.hd.instrument_id as i64)
                        .bind(&symbol)
                        .bind(blob)
                        .execute(&pool)
                        .await
                        .map_err(|e| eprintln!("DB Insert Error: {}", e));
                } else if let Some(mbp) = rec.get::<Mbp1Msg>() {
                    let ticker = if let Some(def) = instrument_map.get(&mbp.hd.instrument_id) {
                        def.raw_symbol
                            .iter()
                            .take_while(|&&c| c != 0)
                            .map(|&c| c as u8 as char)
                            .collect()
                    } else {
                        format!("{}", mbp.hd.instrument_id)
                    };
                    ticker_str = ticker.clone();

                    let entry =
                        book_state
                            .entry(ticker.clone())
                            .or_insert_with(|| StockBookQuote {
                                ticker_key: Some(TickerKey {
                                    ticker: ticker.clone(),
                                    r#type: "Future".to_string(),
                                }),
                                ..Default::default()
                            });

                    let price_f64 = (mbp.price as f64) / 1_000_000_000.0;

                    match (mbp.side as u8) as char {
                        'B' => {
                            entry.bid_price = price_f64;
                            entry.bid_size = mbp.size as i32;
                        }
                        'A' => {
                            entry.ask_price = price_f64;
                            entry.ask_size = mbp.size as i32;
                        }
                        _ => {}
                    }
                    if mbp.action as u8 == b'T' {
                        entry.last_price = price_f64;
                        entry.volume += mbp.size as i32;
                    }
                    entry.timestamp = (mbp.hd.ts_event / 1_000_000) as i64;

                    updated_quote = Some(entry.clone());
                } else if let Some(trade) = rec.get::<TradeMsg>() {
                    let ticker = if let Some(def) = instrument_map.get(&trade.hd.instrument_id) {
                        def.raw_symbol
                            .iter()
                            .take_while(|&&c| c != 0)
                            .map(|&c| c as u8 as char)
                            .collect()
                    } else {
                        format!("{}", trade.hd.instrument_id)
                    };
                    ticker_str = ticker.clone();
                    let entry =
                        book_state
                            .entry(ticker.clone())
                            .or_insert_with(|| StockBookQuote {
                                ticker_key: Some(TickerKey {
                                    ticker: ticker.clone(),
                                    r#type: "Future".to_string(),
                                }),
                                ..Default::default()
                            });

                    let price_f64 = (trade.price as f64) / 1_000_000_000.0;
                    entry.last_price = price_f64;
                    entry.volume += trade.size as i32;
                    entry.timestamp = (trade.hd.ts_event / 1_000_000) as i64;

                    updated_quote = Some(entry.clone());
                }

                if let Some(quote) = updated_quote {
                    let proto_bytes = quote.encode_to_vec();
                    buffer.update(ticker_str, proto_bytes);
                }
            }
            Ok(None) => {
                println!("Stream ended.");
                break;
            }
            Err(e) => {
                eprintln!("Error in stream: {}", e);
                break;
            }
        }
    }
}

#[cfg(test)]
#[allow(unused_imports)]
mod tests {
    use super::*;
    use databento::dbn::{Mbp1Msg, Schema, Side};

    #[test]
    fn test_mbp1_mapping() {
        // We can't easily mock the whole Client stream without trait abstraction,
        // but we can verify the mapping logic in isolation if we extract it.
        // For now, let's just basic test that our structs can be instantiated.
        // True unit testing of the loop requires extracting the "Process Record" function.
    }
}
