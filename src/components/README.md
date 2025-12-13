# Component Architecture

This directory contains all Lit-based web components for the Tauri market data application.

## Component Hierarchy

```
market-grid (Main Container)
├── alert-banner (Notifications)
├── ticker-subscription (Ticker Management)
│   ├── ticker-input (Add Tickers)
│   ├── ticker-tag (Individual Ticker Display)
│   └── ticker-suggestions (Quick Add)
├── connection-control (WebSocket Connection)
└── data-grid (VTable Grid Display)
```

## Components

### Main Container

#### `market-grid`
**Purpose**: Main application container that orchestrates all sub-components and manages WebSocket data streaming.

**Responsibilities**:
- Manages WebSocket connection lifecycle
- Handles data streaming from Tauri backend
- Coordinates state between sub-components
- Processes market data updates

**Events Emitted**: None (top-level component)

**Events Listened**:
- `tickers-changed` - Updates subscribed tickers
- `url-changed` - Updates WebSocket URL
- `toggle-connection` - Connects/disconnects WebSocket

---

### Feature Components

#### `ticker-subscription`
**Purpose**: Manages ticker subscription UI and state.

**Responsibilities**:
- Displays subscribed tickers
- Handles adding/removing tickers
- Shows quick-add suggestions

**Properties**:
- `subscribedTickers: string[]` - List of currently subscribed tickers

**Events Emitted**:
- `tickers-changed` - Fired when ticker list changes
  - Detail: `{ tickers: string[] }`

**Events Listened**:
- `add-ticker` - From ticker-input
- `remove-ticker` - From ticker-tag
- `suggestion-selected` - From ticker-suggestions

---

#### `connection-control`
**Purpose**: Manages WebSocket connection UI.

**Responsibilities**:
- Displays WebSocket URL input
- Provides connect/disconnect button
- Disables URL input when connected

**Properties**:
- `url: string` - WebSocket URL
- `isConnected: boolean` - Connection status

**Events Emitted**:
- `url-changed` - Fired when URL input changes
  - Detail: `{ url: string }`
- `toggle-connection` - Fired when connect/disconnect button clicked

---

#### `data-grid`
**Purpose**: Displays market data in a VTable grid.

**Responsibilities**:
- Initializes and manages VTable instance
- Updates grid when records change
- Handles grid styling and configuration

**Properties**:
- `records: GridRecord[]` - Array of market data records

**Types**:
```typescript
interface GridRecord {
  ticker: string;
  bidPrice?: number;
  bidSize?: number;
  askPrice?: number;
  askSize?: number;
  lastPrice?: number;
  volume?: number;
  timestamp?: string;
}
```

---

#### `alert-banner`
**Purpose**: Displays alerts and notifications.

**Responsibilities**:
- Shows error, warning, or info messages
- Auto-hides when no messages
- Supports multiple message types

**Properties**:
- `messages: string[]` - Array of messages to display
- `type: 'error' | 'warning' | 'info'` - Alert type

---

### UI Components

#### `ticker-tag`
**Purpose**: Displays individual ticker with optional remove button.

**Responsibilities**:
- Shows ticker symbol
- Provides remove functionality
- Handles hover states

**Properties**:
- `ticker: string` - Ticker symbol
- `removable: boolean` - Whether to show remove button (default: true)

**Events Emitted**:
- `remove-ticker` - Fired when remove button clicked
  - Detail: `{ ticker: string }`

---

#### `ticker-input`
**Purpose**: Input field for adding new tickers.

**Responsibilities**:
- Accepts ticker symbol input
- Validates and formats input (uppercase)
- Handles Enter key submission
- Clears input after successful add

**Properties**:
- `value: string` - Current input value
- `placeholder: string` - Input placeholder text

**Events Emitted**:
- `add-ticker` - Fired when ticker is submitted
  - Detail: `{ ticker: string }`

---

#### `ticker-suggestions`
**Purpose**: Displays quick-add ticker suggestions.

**Responsibilities**:
- Shows available ticker suggestions
- Filters out already subscribed tickers
- Handles suggestion clicks

**Properties**:
- `suggestions: string[]` - Array of ticker suggestions

**Events Emitted**:
- `suggestion-selected` - Fired when suggestion clicked
  - Detail: `{ ticker: string }`

---

## Component Communication

Components communicate using custom events that bubble up the component tree:

1. **User adds ticker via input**:
   - `ticker-input` → `add-ticker` event
   - `ticker-subscription` catches event, updates state
   - `ticker-subscription` → `tickers-changed` event
   - `market-grid` catches event, updates backend

2. **User removes ticker**:
   - `ticker-tag` → `remove-ticker` event
   - `ticker-subscription` catches event, updates state
   - `ticker-subscription` → `tickers-changed` event
   - `market-grid` catches event, updates backend

3. **User connects to WebSocket**:
   - `connection-control` → `toggle-connection` event
   - `market-grid` catches event, initiates connection

## Styling

All components use Shadow DOM with scoped styles:
- Dark theme consistent across all components
- CSS custom properties for theming
- Responsive design principles
- Accessible color contrasts

## Testing

Component tests are located alongside their source files:
- `market-grid.test.ts` - Tests for market-grid component

## Usage

Import components in your main entry point:

```typescript
import './components/market-grid';
```

Or import specific components:

```typescript
import './components/ticker-tag';
import './components/ticker-input';
```

Use in HTML:

```html
<market-grid></market-grid>
```

## Future Enhancements

Potential improvements:
- Add loading states to components
- Implement error boundaries
- Add keyboard navigation
- Create storybook for component documentation
- Add more comprehensive tests
- Implement virtual scrolling for large datasets
