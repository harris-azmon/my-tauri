import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { Channel, invoke } from '@tauri-apps/api/core';
import { spiderrock } from '../generated/spiderrock';
import './ticker-subscription';
import './connection-control';
import './alert-banner';
import './data-grid';
import type { GridRecord } from './data-grid';

const { StockBookQuote } = spiderrock;

type SubscriptionAck = {
  type_: 'subscription_ack';
  accepted: string[];
  rejected: string[];
  active: string[];
};

@customElement('market-grid')
export class MarketGrid extends LitElement {
  private dataChannel?: Channel<Uint8Array[]>;
  private ackChannel?: Channel<SubscriptionAck>;

  private url = 'ws://localhost:8765';
  private isStreaming = false;
  private subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];
  private unsupportedTickers: string[] = [];

  private marketMap = new Map<string, GridRecord>();
  private gridRecords: GridRecord[] = [];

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
  `;

  async toggleConnection() {
    if (this.isStreaming) {
      this.teardownConnection();
      return;
    }

    await this.startDataStream();
  }

  teardownConnection() {
    this.dataChannel = undefined;
    this.ackChannel = undefined;
    this.marketMap.clear();
    this.gridRecords = [];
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
        this.gridRecords = [];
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

  private applyBatch(updates: GridRecord[]) {
    let hasChanges = false;
    updates.forEach(rec => {
      if (this.subscribedTickers.includes(rec.ticker)) {
        this.marketMap.set(rec.ticker, rec);
        hasChanges = true;
      }
    });

    if (hasChanges) {
      this.gridRecords = Array.from(this.marketMap.entries())
        .filter(([ticker]) => this.subscribedTickers.includes(ticker))
        .map(([, value]) => value);
      this.requestUpdate();
    }
  }

  private async handleTickersChanged(e: CustomEvent) {
    this.subscribedTickers = e.detail.tickers;
    this.marketMap = new Map(
      Array.from(this.marketMap.entries()).filter(([ticker]) => this.subscribedTickers.includes(ticker))
    );

    this.gridRecords = Array.from(this.marketMap.values());
    this.requestUpdate();

    try {
      await invoke('update_subscriptions', { tickers: this.subscribedTickers });
    } catch (err) {
      console.warn('Failed to send subscription update', err);
    }
  }

  private handleUrlChanged(e: CustomEvent) {
    this.url = e.detail.url;
  }

  private handleToggleConnection() {
    this.toggleConnection();
  }

  render() {
    return html`
      <alert-banner
        .messages=${this.unsupportedTickers.length 
          ? [`Unsupported tickers: ${this.unsupportedTickers.join(', ')} (ignored by server)`]
          : []}
        type="warning"
      ></alert-banner>
      
      <ticker-subscription
        .subscribedTickers=${this.subscribedTickers}
        @tickers-changed=${this.handleTickersChanged}
      ></ticker-subscription>
      
      <connection-control
        .url=${this.url}
        .isConnected=${this.isStreaming}
        @url-changed=${this.handleUrlChanged}
        @toggle-connection=${this.handleToggleConnection}
      ></connection-control>
      
      <data-grid
        .records=${this.gridRecords}
      ></data-grid>
    `;
  }
}
