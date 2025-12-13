import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { appCoordinator } from './app-coordinator';
import './data-grid';
import type { GridRecord } from './data-grid';

@customElement('app-data-grid')
export class AppDataGrid extends LitElement {
  @state()
  private records: GridRecord[] = [];

  static styles = css`
    :host {
      display: block;
      flex: 1;
      overflow: hidden;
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
    this.records = appCoordinator.gridRecords;
  }

  render() {
    return html`
      <data-grid .records=${this.records}></data-grid>
    `;
  }
}
