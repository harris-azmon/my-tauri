use std::collections::HashMap;
use std::sync::Arc;
use std::sync::Mutex;

// Thread-safe container for the latest byte blob per ticker.
// We use a simple Mutex because the critical section (insert/drain) is extremely fast.
pub struct BufferState {
    pub map: Mutex<HashMap<String, Vec<u8>>>,
}

impl BufferState {
    pub fn new() -> Self {
        Self {
            map: Mutex::new(HashMap::new()),
        }
    }

    // Insert or overwrite the latest bytes for a ticker.
    pub fn update(&self, ticker: String, payload: Vec<u8>) {
        if let Ok(mut map) = self.map.lock() {
            map.insert(ticker, payload);
        }
    }

    // Drain all values into a batch and clear the map.
    // This is called by the 33ms ticker.
    pub fn drain(&self) -> Vec<Vec<u8>> {
        if let Ok(mut map) = self.map.lock() {
            if map.is_empty() {
                return Vec::new();
            }
            let batch: Vec<Vec<u8>> = map.values().cloned().collect();
            map.clear();
            return batch;
        }
        Vec::new()
    }
}

// We wrap it in Arc for sharing across threads (WebSocket thread & Timer thread).
pub type SharedBufferState = Arc<BufferState>;
