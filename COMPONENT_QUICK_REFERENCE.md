# Component Quick Reference Guide

## Quick Start

### Import Components
```typescript
// Import all components
import './components/market-grid';

// Or import specific components
import './components/ticker-tag';
import './components/alert-banner';
```

### Use in HTML
```html
<market-grid></market-grid>
```

---

## Component API Reference

### 🏗️ market-grid
**Main application container**

```html
<market-grid></market-grid>
```

**No props** - Top-level component manages its own state

**Internal State:**
- `url: string` - WebSocket URL
- `isStreaming: boolean` - Connection status
- `subscribedTickers: string[]` - Active tickers
- `unsupportedTickers: string[]` - Rejected tickers
- `gridRecords: GridRecord[]` - Market data

---

### 🔔 alert-banner
**Display notifications and alerts**

```html
<alert-banner
  .messages=${['Error message 1', 'Error message 2']}
  type="error"
></alert-banner>
```

**Props:**
- `messages: string[]` - Array of messages to display
- `type: 'error' | 'warning' | 'info'` - Alert type (default: 'warning')

**Auto-hides** when `messages` is empty

---

### 🔌 connection-control
**WebSocket connection management**

```html
<connection-control
  .url=${'ws://localhost:8765'}
  .isConnected=${false}
  @url-changed=${handleUrlChanged}
  @toggle-connection=${handleToggle}
></connection-control>
```

**Props:**
- `url: string` - WebSocket URL
- `isConnected: boolean` - Connection status

**Events:**
- `url-changed` - `{ url: string }`
- `toggle-connection` - No detail

---

### 📊 data-grid
**VTable grid wrapper**

```html
<data-grid
  .records=${[
    { ticker: 'AAPL', bidPrice: 150.25, askPrice: 150.30, ... }
  ]}
></data-grid>
```

**Props:**
- `records: GridRecord[]` - Array of market data

**GridRecord Type:**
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

### 📈 ticker-subscription
**Ticker management UI**

```html
<ticker-subscription
  .subscribedTickers=${['AAPL', 'GOOG']}
  @tickers-changed=${handleTickersChanged}
></ticker-subscription>
```

**Props:**
- `subscribedTickers: string[]` - Current tickers

**Events:**
- `tickers-changed` - `{ tickers: string[] }`

---

### 🏷️ ticker-tag
**Individual ticker display**

```html
<ticker-tag
  .ticker=${'AAPL'}
  .removable=${true}
  @remove-ticker=${handleRemove}
></ticker-tag>
```

**Props:**
- `ticker: string` - Ticker symbol
- `removable: boolean` - Show remove button (default: true)

**Events:**
- `remove-ticker` - `{ ticker: string }`

---

### ⌨️ ticker-input
**Add ticker input field**

```html
<ticker-input
  .value=${''}
  .placeholder=${'Enter ticker...'}
  @add-ticker=${handleAdd}
></ticker-input>
```

**Props:**
- `value: string` - Current input value
- `placeholder: string` - Placeholder text

**Events:**
- `add-ticker` - `{ ticker: string }`

**Features:**
- Auto-uppercase input
- Enter key submission
- Auto-clear after add

---

### 💡 ticker-suggestions
**Quick-add suggestions**

```html
<ticker-suggestions
  .suggestions=${['NVDA', 'META', 'NFLX']}
  @suggestion-selected=${handleSuggestion}
></ticker-suggestions>
```

**Props:**
- `suggestions: string[]` - Available tickers

**Events:**
- `suggestion-selected` - `{ ticker: string }`

**Auto-hides** when `suggestions` is empty

---

## Common Patterns

### Pattern 1: Handle Ticker Changes
```typescript
private handleTickersChanged(e: CustomEvent) {
  const tickers = e.detail.tickers;
  // Update backend
  await invoke('update_subscriptions', { tickers });
}
```

### Pattern 2: Handle Connection Toggle
```typescript
private async handleToggleConnection() {
  if (this.isConnected) {
    this.disconnect();
  } else {
    await this.connect();
  }
}
```

### Pattern 3: Update Grid Data
```typescript
private updateGrid(newData: GridRecord[]) {
  this.gridRecords = [...newData];
  this.requestUpdate(); // Trigger re-render
}
```

### Pattern 4: Show Alert
```typescript
private showError(message: string) {
  this.alertMessages = [message];
  this.requestUpdate();
}
```

---

## Event Handling

### Listening to Events
```typescript
// In template
html`
  <ticker-input
    @add-ticker=${this.handleAddTicker}
  ></ticker-input>
`

// Handler
private handleAddTicker(e: CustomEvent) {
  const ticker = e.detail.ticker;
  console.log('Adding ticker:', ticker);
}
```

### Dispatching Events
```typescript
this.dispatchEvent(new CustomEvent('tickers-changed', {
  detail: { tickers: this.subscribedTickers },
  bubbles: true,
  composed: true
}));
```

---

## Styling

### Component Styles
All components use Shadow DOM with scoped styles:

```typescript
static styles = css`
  :host {
    display: block;
  }
  
  .my-class {
    color: #fff;
  }
`;
```

### Theme Colors
```css
/* Background Colors */
--bg-primary: #1e1e1e
--bg-secondary: #2d2d2d
--bg-tertiary: #3d3d3d

/* Text Colors */
--text-primary: #e0e0e0
--text-secondary: #888
--text-accent: #00d4ff

/* Accent Colors */
--accent-primary: #007acc
--accent-hover: #005999
--accent-active: #003d66

/* Status Colors */
--success: #00ff00
--error: #ff6b6b
--warning: #ffb86b
--info: #6bb6ff
```

---

## Testing

### Unit Test Example
```typescript
import { fixture, html } from '@open-wc/testing';
import { TickerTag } from './ticker-tag';

describe('TickerTag', () => {
  it('displays ticker symbol', async () => {
    const el = await fixture<TickerTag>(html`
      <ticker-tag .ticker=${'AAPL'}></ticker-tag>
    `);
    
    expect(el.ticker).to.equal('AAPL');
  });
  
  it('emits remove-ticker event', async () => {
    const el = await fixture<TickerTag>(html`
      <ticker-tag .ticker=${'AAPL'}></ticker-tag>
    `);
    
    let eventFired = false;
    el.addEventListener('remove-ticker', () => {
      eventFired = true;
    });
    
    const btn = el.shadowRoot!.querySelector('.remove-btn');
    btn?.click();
    
    expect(eventFired).to.be.true;
  });
});
```

---

## Debugging

### Enable Logging
```typescript
// In component
connectedCallback() {
  super.connectedCallback();
  console.log('Component connected:', this.tagName);
}

updated(changedProperties: PropertyValues) {
  super.updated(changedProperties);
  console.log('Properties changed:', changedProperties);
}
```

### Inspect Shadow DOM
```javascript
// In browser console
const grid = document.querySelector('market-grid');
console.log(grid.shadowRoot);
```

### Check Event Flow
```typescript
// Add event listener to window
window.addEventListener('tickers-changed', (e) => {
  console.log('Tickers changed:', e.detail);
}, true); // Use capture phase
```

---

## Performance Tips

1. **Use `requestUpdate()` sparingly**
   - Only call when necessary
   - Batch updates when possible

2. **Avoid unnecessary re-renders**
   - Use `shouldUpdate()` to prevent updates
   - Compare old and new values

3. **Optimize large lists**
   - Use virtual scrolling for 1000+ items
   - Implement pagination

4. **Debounce user input**
   ```typescript
   private debounce(fn: Function, delay: number) {
     let timeout: number;
     return (...args: any[]) => {
       clearTimeout(timeout);
       timeout = setTimeout(() => fn(...args), delay);
     };
   }
   ```

---

## Common Issues

### Issue: Component not rendering
**Solution:** Make sure component is imported and registered
```typescript
import './components/my-component';
```

### Issue: Events not bubbling
**Solution:** Set `bubbles: true` and `composed: true`
```typescript
this.dispatchEvent(new CustomEvent('my-event', {
  bubbles: true,
  composed: true
}));
```

### Issue: Styles not applying
**Solution:** Check Shadow DOM encapsulation
```typescript
// Use :host selector
static styles = css`
  :host {
    display: block;
  }
`;
```

### Issue: Props not updating
**Solution:** Use `@property()` decorator
```typescript
@property({ type: String })
myProp = '';
```

---

## Resources

- [Lit Documentation](https://lit.dev/)
- [Web Components](https://developer.mozilla.org/en-US/docs/Web/Web_Components)
- [VTable Documentation](https://visactor.io/vtable)
- [Tauri Documentation](https://tauri.app/)

---

## Cheat Sheet

| Task | Code |
|------|------|
| Define property | `@property({ type: String }) myProp = '';` |
| Query element | `@query('#my-id') myElement!: HTMLElement;` |
| Dispatch event | `this.dispatchEvent(new CustomEvent('my-event', { detail: {...} }));` |
| Listen to event | `@my-event=${this.handleEvent}` |
| Update component | `this.requestUpdate();` |
| Lifecycle hook | `firstUpdated() { ... }` |
| Conditional render | `${condition ? html\`...\` : ''}` |
| Loop render | `${items.map(item => html\`...\`)}` |
