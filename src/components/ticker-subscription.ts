import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import './ticker-input';
import './ticker-tag';
import './ticker-suggestions';

@customElement('ticker-subscription')
export class TickerSubscription extends LitElement {
  @property({ type: Array })
  subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];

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

    .empty-state {
      color: #666;
      font-size: 13px;
      font-style: italic;
    }
  `;

  private handleAddTicker(e: CustomEvent) {
    const ticker = e.detail.ticker;

    if (this.subscribedTickers.includes(ticker)) {
      alert(`${ticker} is already subscribed`);
      return;
    }

    this.subscribedTickers = [...this.subscribedTickers, ticker];
    this.dispatchTickersChanged();
  }

  private handleRemoveTicker(e: CustomEvent) {
    const ticker = e.detail.ticker;
    this.subscribedTickers = this.subscribedTickers.filter(t => t !== ticker);
    this.dispatchTickersChanged();
  }

  private handleSuggestionSelected(e: CustomEvent) {
    const ticker = e.detail.ticker;
    
    if (!this.subscribedTickers.includes(ticker)) {
      this.subscribedTickers = [...this.subscribedTickers, ticker];
      this.dispatchTickersChanged();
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
        <ticker-input
          @add-ticker=${this.handleAddTicker}
        ></ticker-input>

        <div class="tickers-section">
          <span class="ticker-label">Subscribed:</span>
          ${this.subscribedTickers.length > 0 
            ? this.subscribedTickers.map(ticker => html`
                <ticker-tag
                  .ticker=${ticker}
                  @remove-ticker=${this.handleRemoveTicker}
                ></ticker-tag>
              `)
            : html`<span class="empty-state">No tickers subscribed</span>`
          }
        </div>

        <ticker-suggestions
          .suggestions=${suggestions}
          @suggestion-selected=${this.handleSuggestionSelected}
        ></ticker-suggestions>
      </div>
    `;
  }
}
