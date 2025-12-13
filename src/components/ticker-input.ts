import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('ticker-input')
export class TickerInput extends LitElement {
  @property({ type: String })
  value = '';

  @property({ type: String })
  placeholder = 'Enter ticker symbol (e.g., AAPL)';

  static styles = css`
    :host {
      display: block;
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
  `;

  private handleInput(e: Event) {
    const input = e.target as HTMLInputElement;
    this.value = input.value;
  }

  private handleKeyPress(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      this.handleAdd();
    }
  }

  private handleAdd() {
    const ticker = this.value.trim().toUpperCase();
    
    if (!ticker) {
      return;
    }

    this.dispatchEvent(new CustomEvent('add-ticker', {
      detail: { ticker },
      bubbles: true,
      composed: true
    }));

    this.value = '';
  }

  render() {
    return html`
      <div class="input-section">
        <input
          type="text"
          .placeholder=${this.placeholder}
          .value=${this.value}
          @input=${this.handleInput}
          @keypress=${this.handleKeyPress}
        />
        <button @click=${this.handleAdd}>Add Ticker</button>
      </div>
    `;
  }
}
