import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('ticker-suggestions')
export class TickerSuggestions extends LitElement {
  @property({ type: Array })
  suggestions: string[] = [];

  static styles = css`
    :host {
      display: block;
    }

    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      color: #888;
      margin-right: 4px;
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
      background-color: #2a2a2a;
    }

    .suggestion-btn:active {
      background-color: #1e1e1e;
    }

    :host([hidden]) {
      display: none;
    }
  `;

  private handleSuggestionClick(ticker: string) {
    this.dispatchEvent(new CustomEvent('suggestion-selected', {
      detail: { ticker },
      bubbles: true,
      composed: true
    }));
  }

  render() {
    if (!this.suggestions || this.suggestions.length === 0) {
      return html``;
    }

    return html`
      <div class="suggestions">
        <span class="label">Quick Add:</span>
        ${this.suggestions.map(ticker => html`
          <button 
            class="suggestion-btn"
            @click=${() => this.handleSuggestionClick(ticker)}
          >
            + ${ticker}
          </button>
        `)}
      </div>
    `;
  }
}
