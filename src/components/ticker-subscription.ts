import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('ticker-subscription')
export class TickerSubscription extends LitElement {
    @property({ type: Array })
    subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];

    @property({ type: String })
    inputValue: string = '';

    private availableTickers = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'NFLX', 'UBER', 'AMD'];

    static styles = css`
        :host {
            display: block;
            padding: 10px;
            background-color: #2d2d2d;
            border-bottom: 1px solid #3d3d3d;
            color: #e0e0e0;
        }

        .subscription-container {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .input-section {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        input {
            flex: 1;
            padding: 8px;
            background-color: #1e1e1e;
            border: 1px solid #3d3d3d;
            color: #fff;
            border-radius: 4px;
            font-size: 14px;
        }

        input:focus {
            outline: none;
            border-color: #007acc;
            box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.2);
        }

        button {
            padding: 8px 16px;
            background-color: #007acc;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background-color 0.2s;
        }

        button:hover {
            background-color: #005999;
        }

        button:active {
            background-color: #003d66;
        }

        .tickers-section {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
        }

        .ticker-label {
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
            color: #888;
            margin-right: 4px;
        }

        .ticker-tag {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            background-color: #1e1e1e;
            border: 1px solid #007acc;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 500;
            color: #00d4ff;
            transition: all 0.2s;
        }

        .ticker-tag:hover {
            background-color: #007acc;
            color: white;
            border-color: #005999;
        }

        .ticker-tag .remove-btn {
            background: none;
            border: none;
            color: inherit;
            cursor: pointer;
            font-size: 16px;
            padding: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 16px;
            height: 16px;
            transition: transform 0.2s;
        }

        .ticker-tag .remove-btn:hover {
            transform: scale(1.2);
        }

        .suggestions {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 8px;
        }

        .suggestion-btn {
            padding: 4px 10px;
            background-color: #1e1e1e;
            border: 1px solid #3d3d3d;
            color: #888;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            transition: all 0.2s;
        }

        .suggestion-btn:hover {
            border-color: #007acc;
            color: #00d4ff;
        }

        .suggestion-btn.subscribed {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .empty-state {
            color: #666;
            font-size: 13px;
            font-style: italic;
        }
    `;

    private handleAddTicker() {
        const ticker = this.inputValue.trim().toUpperCase();
        
        if (!ticker) {
            return;
        }

        if (this.subscribedTickers.includes(ticker)) {
            alert(`${ticker} is already subscribed`);
            return;
        }

        this.subscribedTickers = [...this.subscribedTickers, ticker];
        this.inputValue = '';
        this.dispatchTickersChanged();
    }

    private handleRemoveTicker(ticker: string) {
        this.subscribedTickers = this.subscribedTickers.filter(t => t !== ticker);
        this.dispatchTickersChanged();
    }

    private handleSuggestionClick(ticker: string) {
        if (!this.subscribedTickers.includes(ticker)) {
            this.subscribedTickers = [...this.subscribedTickers, ticker];
            this.dispatchTickersChanged();
        }
    }

    private handleKeyPress(e: KeyboardEvent) {
        if (e.key === 'Enter') {
            this.handleAddTicker();
        }
    }

    private dispatchTickersChanged() {
        this.dispatchEvent(new CustomEvent('tickers-changed', {
            detail: { tickers: this.subscribedTickers },
            bubbles: true,
            composed: true
        }));
    }

    private getAvailableSuggestions() {
        return this.availableTickers.filter(t => !this.subscribedTickers.includes(t));
    }

    render() {
        const suggestions = this.getAvailableSuggestions();

        return html`
            <div class="subscription-container">
                <div class="input-section">
                    <input
                        type="text"
                        placeholder="Enter ticker symbol (e.g., AAPL)"
                        .value="${this.inputValue}"
                        @input="${(e: any) => this.inputValue = e.target.value}"
                        @keypress="${this.handleKeyPress}"
                    />
                    <button @click="${this.handleAddTicker}">Add Ticker</button>
                </div>

                <div class="tickers-section">
                    <span class="ticker-label">Subscribed:</span>
                    ${this.subscribedTickers.length > 0 
                        ? this.subscribedTickers.map(ticker => html`
                            <div class="ticker-tag">
                                ${ticker}
                                <button 
                                    class="remove-btn"
                                    @click="${() => this.handleRemoveTicker(ticker)}"
                                    title="Remove ${ticker}"
                                >
                                    ×
                                </button>
                            </div>
                        `)
                        : html`<span class="empty-state">No tickers subscribed</span>`
                    }
                </div>

                ${suggestions.length > 0 ? html`
                    <div class="suggestions">
                        <span class="ticker-label">Quick Add:</span>
                        ${suggestions.map(ticker => html`
                            <button 
                                class="suggestion-btn"
                                @click="${() => this.handleSuggestionClick(ticker)}"
                            >
                                + ${ticker}
                            </button>
                        `)}
                    </div>
                ` : ''}
            </div>
        `;
    }
}
