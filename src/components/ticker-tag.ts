import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('ticker-tag')
export class TickerTag extends LitElement {
  @property({ type: String })
  ticker = '';

  @property({ type: Boolean })
  removable = true;

  static styles = css`
    :host {
      display: inline-block;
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

    .ticker-text {
      user-select: none;
    }

    .remove-btn {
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

    .remove-btn:hover {
      transform: scale(1.2);
    }

    .ticker-tag.non-removable {
      padding-right: 12px;
    }
  `;

  private handleRemove() {
    this.dispatchEvent(new CustomEvent('remove-ticker', {
      detail: { ticker: this.ticker },
      bubbles: true,
      composed: true
    }));
  }

  render() {
    return html`
      <div class="ticker-tag ${this.removable ? '' : 'non-removable'}">
        <span class="ticker-text">${this.ticker}</span>
        ${this.removable ? html`
          <button 
            class="remove-btn"
            @click=${this.handleRemove}
            title="Remove ${this.ticker}"
          >
            ×
          </button>
        ` : ''}
      </div>
    `;
  }
}
