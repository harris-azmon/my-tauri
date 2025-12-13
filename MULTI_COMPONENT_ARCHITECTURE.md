# Multi-Component Architecture

## Overview

The application has been refactored from a single `<market-grid>` component to **multiple independent components** in the body, coordinated through a shared state manager.

## Architecture

### Before (Single Component)

```html
<body>
  <market-grid></market-grid>
</body>
```

All logic and state was contained within the `market-grid` component.

### After (Multiple Components)

```html
<body>
  <app-alert-banner></app-alert-banner>
  <app-ticker-subscription></app-ticker-subscription>
  <app-connection-control></app-connection-control>
  <app-data-grid></app-data-grid>
</body>
```

Each component is **independent** and communicates through a **shared coordinator**.

## Component Structure

### 1. App Coordinator (State Manager)

**File:** `src/components/app-coordinator.ts`

**Purpose:** Centralized state management and business logic

**Responsibilities:**
- Manages WebSocket connections
- Handles data streaming
- Maintains market data state
- Coordinates between components
- Implements observer pattern for state updates

**Key Features:**
- Singleton pattern
- Subscribe/notify mechanism
- No UI rendering (pure logic)

```typescript
// Usage
import { appCoordinator } from './app-coordinator';

// Subscribe to state changes
const unsubscribe = appCoordinator.subscribe(() => {
  // Update component when state changes
});

// Update state
appCoordinator.updateTickers(['AAPL', 'GOOG']);
```

### 2. App-Level Components

These are wrapper components that connect UI components to the coordinator:

#### app-alert-banner
- Displays alerts and warnings
- Subscribes to `unsupportedTickers` from coordinator
- Auto-updates when state changes

#### app-ticker-subscription
- Manages ticker subscriptions
- Subscribes to `subscribedTickers` from coordinator
- Sends ticker updates to coordinator

#### app-connection-control
- Manages WebSocket connection UI
- Subscribes to `url` and `isStreaming` from coordinator
- Triggers connection/disconnection through coordinator

#### app-data-grid
- Displays market data grid
- Subscribes to `gridRecords` from coordinator
- Auto-updates when new data arrives

### 3. Base UI Components

These are reusable UI components (unchanged):
- `alert-banner` - Generic alert display
- `ticker-subscription` - Ticker management UI
- `connection-control` - Connection controls UI
- `data-grid` - VTable grid wrapper
- `ticker-tag`, `ticker-input`, `ticker-suggestions` - UI primitives

## Data Flow

```mermaid
flowchart TD
    A[User Action] --> B[App Component]
    B --> C[App Coordinator]
    C --> D[Update State]
    D --> E[Notify Subscribers]
    E --> F[All App Components]
    F --> G[Re-render UI]
    
    H[WebSocket Data] --> C
    C --> I[Process Data]
    I --> D
```

### Example: Adding a Ticker

1. User enters ticker in `<app-ticker-subscription>`
2. Component calls `appCoordinator.updateTickers()`
3. Coordinator updates state and notifies all subscribers
4. `<app-data-grid>` receives notification and re-renders
5. `<app-ticker-subscription>` updates its display

## Benefits

### 1. Separation of Concerns
- **UI Components** - Only handle rendering
- **App Components** - Connect UI to state
- **Coordinator** - Manages all business logic

### 2. Reusability
- Base UI components can be used anywhere
- App components can be rearranged in HTML
- Coordinator logic is independent of UI

### 3. Flexibility
- Easy to add/remove components from body
- Components can be placed anywhere in DOM
- No parent-child coupling required

### 4. Testability
- Coordinator can be tested independently
- UI components can be tested in isolation
- App components have clear interfaces

### 5. Maintainability
- Clear separation of concerns
- Single source of truth (coordinator)
- Easy to understand data flow

## File Structure

```
src/
├── components/
│   ├── app-coordinator.ts           # State manager (NEW)
│   ├── app-alert-banner.ts          # Alert wrapper (NEW)
│   ├── app-ticker-subscription.ts   # Ticker wrapper (NEW)
│   ├── app-connection-control.ts    # Connection wrapper (NEW)
│   ├── app-data-grid.ts             # Grid wrapper (NEW)
│   ├── alert-banner.ts              # Base UI component
│   ├── ticker-subscription.ts       # Base UI component
│   ├── connection-control.ts        # Base UI component
│   ├── data-grid.ts                 # Base UI component
│   ├── ticker-tag.ts                # UI primitive
│   ├── ticker-input.ts              # UI primitive
│   ├── ticker-suggestions.ts        # UI primitive
│   └── market-grid.ts               # Legacy (can be removed)
├── index.html                       # Multiple components (UPDATED)
├── main.ts                          # Import app components (UPDATED)
└── styles.css                       # Body layout (UPDATED)
```

## Usage

### Adding a New Component

1. **Create the component:**
```typescript
// src/components/app-my-component.ts
import { LitElement, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { appCoordinator } from './app-coordinator';

@customElement('app-my-component')
export class AppMyComponent extends LitElement {
  @state()
  private myData: any;

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = appCoordinator.subscribe(() => {
      this.myData = appCoordinator.someData;
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  private unsubscribe?: () => void;

  render() {
    return html`<div>${this.myData}</div>`;
  }
}
```

2. **Import in main.ts:**
```typescript
import './components/app-my-component';
```

3. **Add to HTML:**
```html
<app-my-component></app-my-component>
```

### Accessing Coordinator State

```typescript
// Read state
const tickers = appCoordinator.subscribedTickers;
const isConnected = appCoordinator.isStreaming;

// Update state
appCoordinator.updateTickers(['AAPL', 'GOOG']);
appCoordinator.updateUrl('ws://localhost:8765');
await appCoordinator.toggleConnection();

// Subscribe to changes
const unsubscribe = appCoordinator.subscribe(() => {
  console.log('State changed!');
});
```

## Migration from Old Architecture

### Old Way (Single Component)
```html
<body>
  <market-grid></market-grid>
</body>
```

All logic in one component, tightly coupled.

### New Way (Multiple Components)
```html
<body>
  <app-alert-banner></app-alert-banner>
  <app-ticker-subscription></app-ticker-subscription>
  <app-connection-control></app-connection-control>
  <app-data-grid></app-data-grid>
</body>
```

Separated concerns, loosely coupled through coordinator.

## Advantages Over Single Component

| Aspect | Single Component | Multiple Components |
|--------|-----------------|---------------------|
| **Flexibility** | Fixed structure | Rearrangeable |
| **Reusability** | Low | High |
| **Testability** | Difficult | Easy |
| **Maintainability** | Complex | Simple |
| **State Management** | Internal | Centralized |
| **Component Coupling** | Tight | Loose |

## Best Practices

### 1. Keep App Components Thin
App components should only:
- Subscribe to coordinator
- Pass data to UI components
- Handle events from UI components

### 2. Keep Business Logic in Coordinator
All business logic should be in the coordinator:
- Data processing
- API calls
- State management

### 3. Keep UI Components Pure
UI components should:
- Only render based on props
- Emit events for user actions
- Have no business logic

### 4. Use TypeScript
Strong typing helps catch errors:
```typescript
interface GridRecord {
  ticker: string;
  bidPrice?: number;
  // ...
}
```

### 5. Clean Up Subscriptions
Always unsubscribe in `disconnectedCallback`:
```typescript
disconnectedCallback() {
  super.disconnectedCallback();
  this.unsubscribe?.();
}
```

## Future Enhancements

Possible improvements:
- Add more granular subscriptions (subscribe to specific state)
- Implement undo/redo functionality
- Add state persistence
- Implement time-travel debugging
- Add state middleware for logging

## Summary

The new architecture provides:
- ✅ **Multiple independent components** in the body
- ✅ **Centralized state management** through coordinator
- ✅ **Loose coupling** between components
- ✅ **Easy to extend** with new components
- ✅ **Better separation of concerns**
- ✅ **Improved testability**

**The application is now more flexible, maintainable, and scalable! 🚀**
