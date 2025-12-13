# Tauri State Management vs Custom Coordinator

## Why Use Tauri's Manager API?

You're absolutely right to question the custom coordinator! Tauri provides a built-in state management system that is **superior** to a custom frontend coordinator for several reasons:

## Advantages of Tauri State Management

### 1. **Single Source of Truth (Backend)**
- State lives in Rust (backend), not JavaScript (frontend)
- Survives page reloads and navigation
- More reliable and predictable

### 2. **Type Safety Across the Stack**
```rust
// Backend (Rust) - Strongly typed
#[derive(Default, Clone, Serialize)]
pub struct AppStateInner {
    pub url: String,
    pub is_streaming: bool,
    pub subscribed_tickers: Vec<String>,
}

// Frontend (TypeScript) - Type-safe interface
interface AppState {
  url: string;
  is_streaming: boolean;
  subscribed_tickers: string[];
}
```

### 3. **Thread-Safe by Default**
- Tauri uses `Mutex<T>` for safe concurrent access
- No race conditions
- Automatic locking/unlocking

### 4. **No Duplication**
- Don't need to sync state between frontend and backend
- Backend is the authority
- Frontend just queries when needed

### 5. **Better Performance**
- State mutations happen in Rust (faster)
- Only send updates when needed
- No unnecessary re-renders

### 6. **Persistence Ready**
- Easy to add state persistence
- Can save/load from disk
- Survives app restarts

## Architecture Comparison

### ❌ Custom Coordinator (What We Had)

```typescript
// Frontend manages state
export class AppCoordinator {
  public url = 'ws://localhost:8765';
  public isStreaming = false;
  public subscribedTickers: string[] = [];
  
  // State lives in JavaScript
  // Lost on page reload
  // Duplicated with backend
}
```

**Problems:**
- State duplicated in frontend and backend
- Lost on page reload
- Harder to persist
- More complex synchronization

### ✅ Tauri State Management (Better Approach)

```rust
// Backend manages state
#[derive(Default)]
struct AppStateInner {
    url: String,
    is_streaming: bool,
    subscribed_tickers: Vec<String>,
}

type AppState = Mutex<AppStateInner>;

// In setup
app.manage(Mutex::new(AppStateInner::default()));
```

```typescript
// Frontend just queries state
const state = await invoke<AppState>('get_app_state');
```

**Benefits:**
- Single source of truth (backend)
- Survives page reloads
- Easy to persist
- Type-safe
- Thread-safe

## Implementation

### Backend (Rust)

**1. Define State:**
```rust
// src-tauri/src/app_state.rs
use std::sync::Mutex;
use serde::Serialize;

#[derive(Default, Clone, Serialize)]
pub struct AppStateInner {
    pub url: String,
    pub is_streaming: bool,
    pub subscribed_tickers: Vec<String>,
    pub unsupported_tickers: Vec<String>,
}

pub type AppState = Mutex<AppStateInner>;
```

**2. Register State:**
```rust
// src-tauri/src/lib.rs
tauri::Builder::default()
    .setup(|app| {
        app.manage(Mutex::new(AppStateInner::default()));
        Ok(())
    })
```

**3. Create Commands:**
```rust
#[tauri::command]
fn get_app_state(state: State<'_, AppState>) -> Result<AppStateInner, String> {
    let state = state.lock().unwrap();
    Ok(state.clone())
}

#[tauri::command]
fn update_url(state: State<'_, AppState>, url: String) -> Result<(), String> {
    let mut state = state.lock().unwrap();
    state.url = url;
    Ok(())
}
```

### Frontend (TypeScript)

**1. Query State:**
```typescript
import { invoke } from '@tauri-apps/api/core';

interface AppState {
  url: string;
  is_streaming: boolean;
  subscribed_tickers: string[];
}

const state = await invoke<AppState>('get_app_state');
console.log(state.url); // Type-safe!
```

**2. Update State:**
```typescript
await invoke('update_url', { url: 'ws://localhost:9000' });
```

**3. Components Subscribe to Changes:**
```typescript
class TauriStateManager {
  private listeners = new Set<() => void>();
  
  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  private notify() {
    this.listeners.forEach(l => l());
  }
  
  async updateUrl(url: string) {
    await invoke('update_url', { url });
    this.notify(); // Tell components to re-fetch
  }
}
```

## When to Use Each Approach

### Use Tauri State Management When:
- ✅ State needs to persist across page reloads
- ✅ State is shared across multiple windows
- ✅ State needs to be saved to disk
- ✅ You want type safety across the stack
- ✅ You need thread-safe access
- ✅ **Most of the time!**

### Use Frontend State When:
- UI-only state (e.g., modal open/closed)
- Temporary state (e.g., form input)
- Animation state
- Component-local state

## Migration Path

### Step 1: Move State to Backend
```rust
// Define your state
#[derive(Default, Clone, Serialize)]
pub struct AppStateInner {
    // Your fields here
}
```

### Step 2: Create Commands
```rust
#[tauri::command]
fn get_state(state: State<'_, AppState>) -> AppStateInner {
    state.lock().unwrap().clone()
}

#[tauri::command]
fn update_field(state: State<'_, AppState>, value: String) {
    state.lock().unwrap().field = value;
}
```

### Step 3: Update Frontend
```typescript
// Remove custom coordinator
// Use Tauri commands instead
const state = await invoke('get_state');
await invoke('update_field', { value: 'new value' });
```

## Best Practices

### 1. Keep State Minimal
Only store what you need:
```rust
// ✅ Good
struct AppState {
    url: String,
    is_connected: bool,
}

// ❌ Too much
struct AppState {
    url: String,
    is_connected: bool,
    last_10000_messages: Vec<Message>, // Too much data!
}
```

### 2. Use Type Aliases
```rust
// Makes it easier to use
type AppState = Mutex<AppStateInner>;

// In commands
fn my_command(state: State<'_, AppState>) { }
```

### 3. Clone for Reading
```rust
// Don't hold the lock longer than needed
let state_copy = {
    let state = state.lock().unwrap();
    state.clone()
};
// Lock is released here
```

### 4. Emit Events for Updates
```rust
use tauri::Manager;

#[tauri::command]
fn update_state(app: AppHandle, state: State<'_, AppState>, value: String) {
    {
        let mut state = state.lock().unwrap();
        state.field = value;
    }
    // Notify frontend
    app.emit_all("state-updated", ()).unwrap();
}
```

```typescript
// Frontend listens
import { listen } from '@tauri-apps/api/event';

listen('state-updated', async () => {
    const state = await invoke('get_state');
    // Update UI
});
```

## Summary

| Feature | Custom Coordinator | Tauri State |
|---------|-------------------|-------------|
| **Location** | Frontend (JS) | Backend (Rust) |
| **Persistence** | ❌ Lost on reload | ✅ Survives reload |
| **Type Safety** | ⚠️ TypeScript only | ✅ Rust + TypeScript |
| **Thread Safety** | ⚠️ Manual | ✅ Automatic (Mutex) |
| **Performance** | ⚠️ JS overhead | ✅ Rust performance |
| **Complexity** | ⚠️ Sync required | ✅ Single source |
| **Best For** | UI state | App state |

## Recommendation

**Use Tauri's Manager API for application state!**

The custom coordinator was reinventing what Tauri already provides. By using Tauri's built-in state management:

1. ✅ State lives in Rust (faster, safer)
2. ✅ Type-safe across the stack
3. ✅ Thread-safe by default
4. ✅ Survives page reloads
5. ✅ Easy to persist
6. ✅ Less code to maintain

**The Tauri way is the right way! 🦀**
