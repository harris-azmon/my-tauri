import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { tauriStateManager } from './tauri-state-manager';
import './alert-banner';

@customElement('app-alert-banner')
export class AppAlertBanner extends LitElement {
  @state()
  private messages: string[] = [];

  static styles = css`
    :host {
      display: block;
    }
  `;

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = tauriStateManager.subscribe(() => this.updateFromState());
    this.updateFromState();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  private unsubscribe?: () => void;

  private async updateFromState() {
    const state = await tauriStateManager.getState();
    this.messages = state.unsupported_tickers.length
      ? [`Unsupported tickers: ${state.unsupported_tickers.join(', ')} (ignored by server)`]
      : [];
  }

  render() {
    return html`
      <alert-banner
        .messages=${this.messages}
        type="warning"
      ></alert-banner>
    `;
  }
}
