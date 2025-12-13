import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('connection-control')
export class ConnectionControl extends LitElement {
  @property({ type: String })
  url = 'ws://localhost:8765';

  @property({ type: Boolean })
  isConnected = false;

  static styles = css`
    :host {
      display: block;
    }

    .controls {
      padding: 10px;
      background-color: #2d2d2d;
      border-bottom: 1px solid #3d3d3d;
      display: flex;
      gap: 10px;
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

    input:disabled {
      opacity: 0.5;
      cursor: not-allowed;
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
      min-width: 100px;
    }

    button:hover {
      background-color: #005999;
    }

    button:disabled {
      background-color: #444;
      cursor: not-allowed;
    }

    button.disconnect {
      background-color: #d9534f;
    }

    button.disconnect:hover {
      background-color: #c9302c;
    }
  `;

  private handleUrlChange(e: Event) {
    const input = e.target as HTMLInputElement;
    this.dispatchEvent(new CustomEvent('url-changed', {
      detail: { url: input.value },
      bubbles: true,
      composed: true
    }));
  }

  private handleToggleConnection() {
    this.dispatchEvent(new CustomEvent('toggle-connection', {
      bubbles: true,
      composed: true
    }));
  }

  render() {
    return html`
      <div class="controls">
        <input
          type="text"
          .value=${this.url}
          @input=${this.handleUrlChange}
          ?disabled=${this.isConnected}
          placeholder="WebSocket URL (e.g., ws://localhost:8765)"
        />
        <button 
          class=${this.isConnected ? 'disconnect' : ''}
          @click=${this.handleToggleConnection}
        >
          ${this.isConnected ? 'Disconnect' : 'Connect'}
        </button>
      </div>
    `;
  }
}
