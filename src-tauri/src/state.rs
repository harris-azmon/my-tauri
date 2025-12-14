use once_cell::sync::Lazy;
use std::sync::Mutex;
use tokio::sync::watch;

static SUBSCRIPTION_SENDER: Lazy<Mutex<Option<watch::Sender<Vec<String>>>>> =
    Lazy::new(|| Mutex::new(None));

static SHUTDOWN_SENDER: Lazy<Mutex<Option<watch::Sender<bool>>>> = Lazy::new(|| Mutex::new(None));

pub fn set_subscription_sender(sender: watch::Sender<Vec<String>>) {
    if let Ok(mut guard) = SUBSCRIPTION_SENDER.lock() {
        *guard = Some(sender);
    }
}

pub fn set_shutdown_sender(sender: watch::Sender<bool>) {
    if let Ok(mut guard) = SHUTDOWN_SENDER.lock() {
        *guard = Some(sender);
    }
}

pub fn with_subscription_sender<F, R>(f: F) -> Option<R>
where
    F: FnOnce(&watch::Sender<Vec<String>>) -> R,
{
    SUBSCRIPTION_SENDER
        .lock()
        .ok()
        .and_then(|guard| guard.as_ref().map(f))
}

/// Send a shutdown signal (true) to any background tasks and remove the sender.
pub fn send_shutdown() {
    if let Ok(mut guard) = SHUTDOWN_SENDER.lock() {
        if let Some(sender) = guard.take() {
            let _ = sender.send(true);
        }
    }
}

/// Clear the subscription sender (used when stopping to avoid future sends).
pub fn clear_subscription_sender() {
    if let Ok(mut guard) = SUBSCRIPTION_SENDER.lock() {
        *guard = None;
    }
}
