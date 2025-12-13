import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { appCoordinator } from './app-coordinator';
import './connection-control';

@customElement('app-connection-control')
export class AppConnectionControl extends LitElement {
  @state()
  private url = '';

  @state()
  private isConnected = false;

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
    this.url = appCoordinator.url;
    this.isConnected = appCoordinator.isStreaming;
  }

  private handleUrlChanged(e: CustomEvent) {
    appCoordinator.updateUrl(e.detail.url);
  }

  private handleToggleConnection() {
    appCoordinator.toggleConnection();
  }

  render() {
    return html`
      <connection-control
        .url=${this.url}
        .isConnected=${this.isConnected}
        @url-changed=${this.handleUrlChanged}
        @toggle-connection=${this.handleToggleConnection}
      ></connection-control>
    `;
  }
}
