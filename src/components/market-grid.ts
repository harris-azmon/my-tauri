import { LitElement, html, css, PropertyValues } from 'lit';
import { customElement, query } from 'lit/decorators.js';
import * as VTable from '@visactor/vtable';
import { Channel, invoke } from '@tauri-apps/api/core';
import { ask, message } from '@tauri-apps/plugin-dialog';
import { spiderrock } from '../generated/spiderrock';
import './ticker-subscription';

const { StockBookQuote } = spiderrock;

type SubscriptionAck = {
  type_: 'subscription_ack';
  accepted: string[];
  rejected: string[];
  active: string[];
};

@customElement('market-grid')
export class MarketGrid extends LitElement {
  @query('#grid-container')
  gridContainer!: HTMLDivElement;

  private tableInstance?: VTable.ListTable;
  private dataChannel?: Channel<Uint8Array[]>;
  private ackChannel?: Channel<SubscriptionAck>;

  private url = 'ws://localhost:8765';
  private isStreaming = false;
  private subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];
  private unsupportedTickers: string[] = [];

  private marketMap = new Map<string, any>();

  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100vh;
      background-color: #1e1e1e;
      color: #e0e0e0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    #controls {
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
    }
    button {
      padding: 8px 16px;
      background-color: #007acc;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }
    button:hover {
      background-color: #005999;
    }
    button:disabled {
      background-color: #444;
      cursor: not-allowed;
    }
    #grid-container {
      flex: 1;
      width: 100%;
      overflow: hidden;
    }
    #alerts {
      padding: 8px 12px;
      background: #3a1f1f;
      color: #ff6b6b;
      border-bottom: 1px solid #5c2b2b;
      font-size: 13px;
    }
  `;

  async firstUpdated(_changedProperties: PropertyValues) {
    super.firstUpdated(_changedProperties);
    this.initVTable();

    // Listen for ticker updates from external windows (e.g., add-rows window)
    document.addEventListener('external-tickers-changed', (e: Event) => {
      const customEvent = e as CustomEvent;
      this.handleTickersChanged(customEvent);
    });

    // Listen for sync stats
    const { listen } = await import('@tauri-apps/api/event');
    await listen('sync-stats', (event: any) => {
      const stats = event.payload;
      message(`Received: ${stats.received}\nAdded to DB: ${stats.added}`, {
        title: 'Sync Complete',
        kind: 'info'
      });
    });
  }

  initVTable() {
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
      records: [],
      columns,
      theme: VTable.themes.DARK,
      defaultRowHeight: 30,
      autoWrapText: false,
    });
  }

  async toggleConnection() {
    if (this.isStreaming) {
      // Ask for confirmation before disconnecting
      const confirmed = await ask('Are you sure you want to disconnect from the server?', {
        title: 'Confirm Disconnect',
        kind: 'warning'
      });

      if (confirmed) {
        await this.teardownConnection();
        await message('Disconnected from server', {
          title: 'Disconnected',
          kind: 'info'
        });
      }
      return;
    }

    // Ask for confirmation before connecting
    const confirmed = await ask(`Connect to ${this.url}?`, {
      title: 'Confirm Connection',
      kind: 'info'
    });

    if (confirmed) {
      try {
        await this.startDataStream();
        await message('Successfully connected to server!', {
          title: 'Connected',
          kind: 'info'
        });
      } catch (error) {
        await message(`Failed to connect: ${error}`, {
          title: 'Connection Error',
          kind: 'error'
        });
      }
    }
  }

  async teardownConnection() {
    // Tell the backend to stop
    try {
      await invoke('stop_databento');
    } catch (err) {
      console.warn('Failed to stop databento:', err);
    }

    this.dataChannel = undefined;
    this.ackChannel = undefined;
    this.marketMap.clear();
    this.tableInstance?.setRecords([]);
    this.isStreaming = false;
    this.requestUpdate();
  }

  async startDataStream() {
    this.isStreaming = true;
    this.requestUpdate();

    this.dataChannel = new Channel<Uint8Array[]>();
    this.ackChannel = new Channel<SubscriptionAck>();

    this.dataChannel.onmessage = batch => {
      if (!this.isStreaming) return;
      const records = batch
        .map(bytes => {
          try {
            const quote = StockBookQuote.decode(bytes);
            const ticker = quote._tickerKey?.ticker || 'UNKNOWN';
            return {
              ticker,
              bidPrice: quote.bidPrice,
              bidSize: quote.bidSize,
              askPrice: quote.askPrice,
              askSize: quote.askSize,
              lastPrice: quote.lastPrice,
              volume: quote.volume,
              timestamp: quote.timestamp?.toString(),
            };
          } catch (e) {
            console.error('Failed to decode quote', e);
            return null;
          }
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (records.length > 0) {
        this.applyBatch(records);
      }
    };

    this.ackChannel.onmessage = ack => {
      if (ack.type_ !== 'subscription_ack') return;
      this.unsupportedTickers = ack.rejected;
      if (!ack.active.length) {
        this.marketMap.clear();
        this.tableInstance?.setRecords([]);
      }
      this.requestUpdate();
    };

    await invoke('start_databento', {
      dataChannel: this.dataChannel,
      ackChannel: this.ackChannel,
      url: this.url,
      initialTickers: this.subscribedTickers,
    });
  }

  private applyBatch(updates: any[]) {
    let hasChanges = false;
    updates.forEach(rec => {
      if (this.subscribedTickers.includes(rec.ticker)) {
        this.marketMap.set(rec.ticker, rec);
        hasChanges = true;
      }
    });

    if (hasChanges && this.tableInstance) {
      const allRecords = Array.from(this.marketMap.entries())
        .filter(([ticker]) => this.subscribedTickers.includes(ticker))
        .map(([, value]) => value);
      this.tableInstance.setRecords(allRecords);
    }
  }

  private async handleTickersChanged(e: CustomEvent) {
    this.subscribedTickers = e.detail.tickers;
    this.marketMap = new Map(
      Array.from(this.marketMap.entries()).filter(([ticker]) => this.subscribedTickers.includes(ticker))
    );

    if (this.tableInstance) {
      this.tableInstance.setRecords(Array.from(this.marketMap.values()));
    }

    try {
      await invoke('update_subscriptions', { tickers: this.subscribedTickers });
    } catch (err) {
      console.warn('Failed to send subscription update', err);
    }
  }

  private async handleSyncSymbols() {
    try {
      await invoke('update_subscriptions', { tickers: ["ALL_SYMBOLS"] });
      await message('Sent request for all symbols.', { title: 'Sync Started', kind: 'info' });
      // NOTE: The mock server acts by replacing the subscription. After sync, 
      // the user might need to click "Connect" again or re-subscribe to their list.
      // Or we can just let it stream definitions.
    } catch (err) {
      console.warn('Failed to sync symbols:', err);
      await message(`Failed to sync: ${err}`, { title: 'Error', kind: 'error' });
    }
  }

  render() {
    return html`
      ${this.unsupportedTickers.length
        ? html`<div id="alerts">Unsupported tickers: ${this.unsupportedTickers.join(', ')} (ignored by server)</div>`
        : ''}
      <ticker-subscription
        .subscribedTickers=${this.subscribedTickers}
        @tickers-changed=${this.handleTickersChanged}
      ></ticker-subscription>
      <div id="controls">
        <input
          type="text"
          .value=${this.url}
          @input=${(e: Event) => (this.url = (e.target as HTMLInputElement).value)}
          ?disabled=${this.isStreaming}
          placeholder="WebSocket URL (e.g., ws://localhost:8765)"
        />
        <button @click=${this.toggleConnection}>${this.isStreaming ? 'Disconnect' : 'Connect'}</button>
        <button
            @click=${this.handleSyncSymbols}
            ?disabled=${!this.isStreaming}
            title="Request all symbols from server"
        >
            Sync Symbols
        </button>
      </div>
      <div id="grid-container"></div>
    `;
  }
}
