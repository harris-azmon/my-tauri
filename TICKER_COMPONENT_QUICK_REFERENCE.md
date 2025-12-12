# Ticker Subscription Component - Quick Reference

## Component Usage

### Basic HTML
```html
<ticker-subscription 
    .subscribedTickers="${this.subscribedTickers}"
    @tickers-changed="${this.handleTickersChanged}"
></ticker-subscription>
```

### TypeScript Integration
```typescript
import './ticker-subscription';

// In your component class:
private subscribedTickers: string[] = ['AAPL', 'GOOG'];

private handleTickersChanged(e: CustomEvent) {
    this.subscribedTickers = e.detail.tickers;
    console.log('New subscriptions:', this.subscribedTickers);
}
```

---

## Component API

### Properties
```typescript
@property({ type: Array })
subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];

@property({ type: String })
inputValue: string = '';
```

### Events
```typescript
// Emitted when subscriptions change
CustomEvent('tickers-changed', {
    detail: { tickers: string[] },
    bubbles: true,
    composed: true
})
```

### Methods (Private)
- `handleAddTicker()` - Add ticker from input
- `handleRemoveTicker(ticker)` - Remove specific ticker
- `handleSuggestionClick(ticker)` - Add from suggestions
- `handleKeyPress(e)` - Handle Enter key
- `dispatchTickersChanged()` - Emit event
- `getAvailableSuggestions()` - Get unused suggestions

---

## UI Elements

### Input Section
```
[Text Input: "Enter ticker symbol"] [Add Ticker Button]
```
- Accepts any text
- Auto-converts to uppercase
- Validates on submission
- Clears after successful add

### Subscribed Tickers
```
Subscribed: [AAPL ×] [GOOG ×] [MSFT ×]
```
- Shows all active subscriptions
- Click × to remove
- Hover for highlight effect
- Empty state message if none

### Quick Add Suggestions
```
Quick Add: [+ NVDA] [+ META] [+ NFLX] [+ UBER] [+ AMD]
```
- Pre-populated common tickers
- One-click addition
- Auto-hides subscribed tickers
- Only shows if suggestions available

---

## Styling

### CSS Variables (if needed)
```css
--ticker-bg: #1e1e1e
--ticker-border: #007acc
--ticker-text: #00d4ff
--button-bg: #007acc
--button-hover: #005999
```

### Key Classes
```css
.subscription-container    /* Main wrapper */
.input-section            /* Input + button area */
.tickers-section          /* Subscribed tickers display */
.ticker-tag               /* Individual ticker badge */
.ticker-label             /* Section labels */
.suggestions              /* Quick add area */
.suggestion-btn           /* Quick add buttons */
.remove-btn               /* Remove button on tags */
.empty-state              /* No subscriptions message */
```

---

## Common Patterns

### Initialize with Custom Tickers
```typescript
private subscribedTickers: string[] = ['AAPL', 'MSFT', 'GOOGL'];
```

### Handle Subscription Changes
```typescript
private handleTickersChanged(e: CustomEvent) {
    const { tickers } = e.detail;
    
    // Update local state
    this.subscribedTickers = tickers;
    
    // Filter data
    this.filterDataByTickers(tickers);
    
    // Save to storage
    localStorage.setItem('subscriptions', JSON.stringify(tickers));
}
```

### Add Ticker Programmatically
```typescript
private addTicker(ticker: string) {
    if (!this.subscribedTickers.includes(ticker)) {
        this.subscribedTickers = [...this.subscribedTickers, ticker];
        this.requestUpdate();
    }
}
```

### Remove All Tickers
```typescript
private clearSubscriptions() {
    this.subscribedTickers = [];
    this.requestUpdate();
}
```

---

## Validation Rules

| Rule | Behavior |
|------|----------|
| Empty input | Ignored, no action |
| Duplicate ticker | Alert shown, not added |
| Whitespace | Trimmed automatically |
| Case | Converted to uppercase |
| Special chars | Allowed (no validation) |

---

## Event Handling

### Listen for Changes
```typescript
element.addEventListener('tickers-changed', (e: CustomEvent) => {
    console.log('Tickers changed:', e.detail.tickers);
});
```

### In Lit Template
```html
<ticker-subscription 
    @tickers-changed="${(e) => this.onTickersChanged(e)}"
></ticker-subscription>
```

---

## Styling Customization

### Override Component Styles
```css
ticker-subscription {
    --ticker-bg: #2a2a2a;
    --ticker-border: #00ff00;
    --ticker-text: #00ff00;
}

ticker-subscription::part(input) {
    /* Custom input styling */
}
```

### Modify Internal Styles
Edit `src/components/ticker-subscription.ts`:
```typescript
static styles = css`
    /* Modify colors, spacing, fonts, etc. */
    input {
        background-color: #your-color;
        /* ... */
    }
`;
```

---

## Performance Considerations

- **Rendering**: Uses Lit's efficient diffing
- **Memory**: Stores only ticker strings (minimal)
- **Events**: Bubbles for parent capture
- **DOM**: Shadow DOM encapsulation
- **Updates**: Only re-renders on property changes

---

## Accessibility

- ✅ Keyboard navigation (Tab, Enter)
- ✅ Focus indicators
- ✅ Semantic HTML
- ✅ ARIA labels (can be added)
- ✅ Color contrast (WCAG AA)

### Enhance Accessibility
```html
<ticker-subscription 
    aria-label="Manage stock ticker subscriptions"
    role="region"
></ticker-subscription>
```

---

## Troubleshooting

### Component Not Showing
- Ensure import: `import './ticker-subscription';`
- Check browser console for errors
- Verify Lit is installed

### Events Not Firing
- Check event listener syntax
- Verify `bubbles: true` in event
- Use `@tickers-changed` in Lit templates

### Styling Not Applied
- Check Shadow DOM encapsulation
- Use `::part()` for external styling
- Verify CSS specificity

### Duplicate Prevention Not Working
- Check `subscribedTickers` array
- Verify array comparison logic
- Check for case sensitivity

---

## Browser DevTools Tips

### Inspect Component
```javascript
// In console
document.querySelector('ticker-subscription')
```

### Access Properties
```javascript
const comp = document.querySelector('ticker-subscription');
console.log(comp.subscribedTickers);
```

### Trigger Events
```javascript
const comp = document.querySelector('ticker-subscription');
comp.dispatchEvent(new CustomEvent('tickers-changed', {
    detail: { tickers: ['AAPL', 'MSFT'] }
}));
```

---

## Related Files

- **Component:** `src/components/ticker-subscription.ts`
- **Parent:** `src/components/market-grid.ts`
- **Docs:** `TICKER_SUBSCRIPTION_COMPONENT.md`
- **Changes:** `CHANGES_SUMMARY.md`

---

## Version Info

- **Component Version:** 1.0.0
- **Lit Version:** 3.x
- **TypeScript:** 4.x+
- **Node:** 16+

---

## Support & Feedback

For issues or improvements:
1. Check the documentation files
2. Review the component source code
3. Test in browser DevTools
4. Check console for error messages
