import { LitElement, html, css, PropertyValues } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import * as VTable from '@visactor/vtable';

export interface GridRecord {
  ticker: string;
  bidPrice?: number;
  bidSize?: number;
  askPrice?: number;
  askSize?: number;
  lastPrice?: number;
  volume?: number;
  timestamp?: string;
}

@customElement('data-grid')
export class DataGrid extends LitElement {
  @query('#grid-container')
  gridContainer!: HTMLDivElement;

  @property({ type: Array })
  records: GridRecord[] = [];

  private tableInstance?: VTable.ListTable;

  static styles = css`
    :host {
      display: block;
      flex: 1;
      width: 100%;
      overflow: hidden;
    }

    #grid-container {
      width: 100%;
      height: 100%;
    }
  `;

  firstUpdated(_changedProperties: PropertyValues) {
    super.firstUpdated(_changedProperties);
    this.initVTable();
  }

  updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    
    if (changedProperties.has('records') && this.tableInstance) {
      this.tableInstance.setRecords(this.records);
    }
  }

  private initVTable() {
    const columns = [
      { field: 'ticker', title: 'Ticker', width: 100, sort: true },
      { field: 'bidPrice', title: 'Bid', width: 100, style: { color: '#00ff00' } },
      { field: 'bidSize', title: 'Bid Sz', width: 80 },
      { field: 'askPrice', title: 'Ask', width: 100, style: { color: '#ff0000' } },
      { field: 'askSize', title: 'Ask Sz', width: 80 },
      { field: 'lastPrice', title: 'Last', width: 100 },
      { field: 'volume', title: 'Vol', width: 100 },
      { field: 'timestamp', title: 'Time', width: 150 },
    ];

    this.tableInstance = new VTable.ListTable(this.gridContainer, {
      records: this.records,
      columns,
      theme: VTable.themes.DARK,
      defaultRowHeight: 30,
      autoWrapText: false,
    });
  }

  render() {
    return html`<div id="grid-container"></div>`;
  }
}
