import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { appCoordinator } from './app-coordinator';
import './ticker-subscription';

@customElement('app-ticker-subscription')
export class AppTickerSubscription extends LitElement {
  @state()
  private subscribedTickers: string[] = [];

  static styles = css`
    :host {
      display: block;
    }
  `;

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = appCoordinator.subscribe(() => this.updateFromCoordinator());
    this.updateFromCoordinator();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  private unsubscribe?: () => void;

  private updateFromCoordinator() {
    this.subscribedTickers = appCoordinator.subscribedTickers;
  }

  private async handleTickersChanged(e: CustomEvent) {
    await appCoordinator.updateTickers(e.detail.tickers);
  }

  render() {
    return html`
      <ticker-subscription
        .subscribedTickers=${this.subscribedTickers}
        @tickers-changed=${this.handleTickersChanged}
      ></ticker-subscription>
    `;
  }
}
