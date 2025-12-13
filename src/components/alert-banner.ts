import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('alert-banner')
export class AlertBanner extends LitElement {
  @property({ type: Array })
  messages: string[] = [];

  @property({ type: String })
  type: 'error' | 'warning' | 'info' = 'warning';

  static styles = css`
    :host {
      display: block;
    }

    .alert {
      padding: 8px 12px;
      font-size: 13px;
      border-bottom: 1px solid;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .alert.error {
      background: #3a1f1f;
      color: #ff6b6b;
      border-color: #5c2b2b;
    }

    .alert.warning {
      background: #3a2f1f;
      color: #ffb86b;
      border-color: #5c4a2b;
    }

    .alert.info {
      background: #1f2a3a;
      color: #6bb6ff;
      border-color: #2b3f5c;
    }

    .icon {
      font-weight: bold;
      font-size: 16px;
    }

    .message {
      flex: 1;
    }

    :host([hidden]) {
      display: none;
    }
  `;

  render() {
    if (!this.messages || this.messages.length === 0) {
      return html``;
    }

    const icon = this.type === 'error' ? '⚠' : this.type === 'warning' ? '⚠' : 'ℹ';

    return html`
      <div class="alert ${this.type}">
        <span class="icon">${icon}</span>
        <span class="message">${this.messages.join(', ')}</span>
      </div>
    `;
  }
}
