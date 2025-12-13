import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { invoke } from '@tauri-apps/api/core';

@customElement('ticker-subscription')
export class TickerSubscription extends LitElement {
    @property({ type: Array })
    subscribedTickers: string[] = [];

    @property({ type: String })
    inputValue: string = '';

    @state()
    suggestions: string[] = [];

    @state()
    dbSymbols: string[] = [];

    private searchTimeout?: number;
    private availableTickers = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META', 'NFLX', 'UBER', 'AMD'];

    static styles = css`
        :host {
            display: block;
            padding: 20px;
            background-color: #2d2d2d;
            border-radius: 8px;
            font-family: 'Inter', sans-serif;
        }

        .subscription-container {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .input-section {
            display: flex;
            gap: 10px;
            align-items: center;
        }

        input {
            padding: 10px;
            border-radius: 4px;
            border: 1px solid #3d3d3d;
            background-color: #1e1e1e;
            color: #ffffff;
            font-size: 14px;
            flex-grow: 1;
            outline: none;
        }

        input:focus {
            border-color: #4a9eff;
        }

        button {
            padding: 10px 20px;
            border-radius: 4px;
            border: none;
            background-color: #4CAF50;
            color: white;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background-color 0.2s;
        }

        button:hover {
            background-color: #45a049;
        }

        .current-tickers {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
        }

        .ticker-tag {
            background-color: #3d3d3d;
            padding: 5px 10px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 5px;
        }

        .ticker-label {
            color: #888;
            font-size: 12px;
            text-transform: uppercase;
            margin-right: 10px;
        }

        .remove-btn {
            cursor: pointer;
            color: #ff4444;
            font-weight: bold;
            padding: 0 4px;
        }

        .remove-btn:hover {
            color: #ff0000;
        }

        .empty-state {
            font-style: italic;
            color: #666;
            font-size: 13px;
        }

        .suggestions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 5px;
        }

        .suggestion-btn {
            background-color: #1e1e1e;
            color: #aaa;
            border: 1px solid #3d3d3d;
            padding: 4px 8px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            transition: all 0.2s;
        }

        .suggestion-btn:hover {
            background-color: #4CAF50;
            color: white;
            border-color: #4CAF50;
        }

        .db-list {
            margin-top: 15px;
            border-top: 1px solid #3d3d3d;
            padding-top: 10px;
        }

        .db-list h4 {
            margin: 0 0 10px 0;
            font-size: 13px;
            color: #888;
        }

        .db-list ul {
            list-style-type: disc;
            margin: 0;
            padding-left: 20px;
            color: #ccc;
            font-size: 13px;
            max-height: 200px;
            overflow-y: auto;
        }

        .db-list li {
            margin-bottom: 4px;
        }
    `;

    async firstUpdated() {
        await this.fetchDbSymbols();

        // Listen for sync-stats to refresh list
        const { listen } = await import('@tauri-apps/api/event');
        await listen('sync-stats', () => {
            this.fetchDbSymbols();
        });
    }

    async fetchDbSymbols() {
        try {
            this.dbSymbols = await invoke<string[]>('search_symbols', { query: '' });
        } catch (err) {
            console.error("Failed to fetch symbols", err);
        }
    }

    private handleAddTicker() {
        if (this.inputValue) {
            const ticker = this.inputValue.toUpperCase();
            if (!this.subscribedTickers.includes(ticker)) {
                this.dispatchAddTicker(ticker);
                this.inputValue = '';
                this.suggestions = [];
            }
        }
    }

    private removeTicker(ticker: string) {
        if (this.subscribedTickers.includes(ticker)) {
            this.subscribedTickers = this.subscribedTickers.filter(t => t !== ticker);
            this.dispatchTickersChanged();
        }
    }

    private dispatchAddTicker(ticker: string) {
        if (!this.subscribedTickers.includes(ticker)) {
            this.subscribedTickers = [...this.subscribedTickers, ticker];
            this.dispatchTickersChanged();
        }
    }

    private handleInput(e: any) {
        this.inputValue = e.target.value;
        if (this.searchTimeout) {
            window.clearTimeout(this.searchTimeout);
        }

        this.searchTimeout = window.setTimeout(async () => {
            if (!this.inputValue.trim()) {
                this.suggestions = [];
                return;
            }
            try {
                const results = await invoke<string[]>('search_symbols', { query: this.inputValue });
                this.suggestions = results.filter(s => !this.subscribedTickers.includes(s));
            } catch (err) {
                console.error("Search failed", err);
            }
        }, 300);
    }

    private handleSuggestionClick(ticker: string) {
        if (!this.subscribedTickers.includes(ticker)) {
            this.subscribedTickers = [...this.subscribedTickers, ticker];
            this.suggestions = this.suggestions.filter(s => s !== ticker);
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

    async handleClearDb() {
        try {
            await invoke('clear_instruments');
            this.dbSymbols = [];
        } catch (err) {
            console.error("Failed to clear DB", err);
        }
    }

    render() {
        const quickAddSuggestions = this.getAvailableSuggestions();

        return html`
            <div class="subscription-container">
                <div class="input-section">
                    <input
                        type="text"
                        placeholder="Enter ticker symbol (e.g., AAPL)"
                        .value="${this.inputValue}"
                        @input="${this.handleInput}"
                        @keypress="${this.handleKeyPress}"
                    />
                    <button @click="${this.handleAddTicker}">Add Ticker</button>
                </div>

                <div class="current-tickers">
                    <span class="ticker-label">Subscribed:</span>
                    ${this.subscribedTickers.length > 0
                ? this.subscribedTickers.map(ticker => html`
                            <div class="ticker-tag">
                                ${ticker}
                                <span class="remove-btn" @click="${() => this.removeTicker(ticker)}">&times;</span>
                            </div>
                        `)
                : html`<span class="empty-state">No tickers subscribed</span>`
            }
                </div>

                ${this.suggestions.length > 0 ? html`
                    <div class="suggestions">
                        <span class="ticker-label">Search Suggestions:</span>
                        ${this.suggestions.map(ticker => html`
                            <button 
                                class="suggestion-btn"
                                @click="${() => this.handleSuggestionClick(ticker)}"
                            >
                                + ${ticker}
                            </button>
                        `)}
                    </div>
                ` : ''}

                ${quickAddSuggestions.length > 0 && this.suggestions.length === 0 && !this.inputValue.trim() ? html`
                    <div class="suggestions">
                        <span class="ticker-label">Quick Add:</span>
                        ${quickAddSuggestions.map(ticker => html`
                            <button 
                                class="suggestion-btn"
                                @click="${() => this.handleSuggestionClick(ticker)}"
                            >
                                + ${ticker}
                            </button>
                        `)}
                    </div>
                ` : ''}

                <div class="db-list">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                        <h4>Available in DB (${this.dbSymbols.length}):</h4>
                        <button class="suggestion-btn" style="background-color: #d32f2f; color: white; border-color: #b71c1c;" @click="${this.handleClearDb}">Clear DB</button>
                    </div>
                    <ul>
                        ${this.dbSymbols.length > 0
                ? this.dbSymbols.map(s => html`<li>${s}</li>`)
                : html`<li>No symbols found. Sync to populate.</li>`
            }
                    </ul>
                </div>
            </div>
        `;
    }
}
