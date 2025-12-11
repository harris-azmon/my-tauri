import { LitElement, html, css, PropertyValues } from 'lit';
import { customElement, query } from 'lit/decorators.js';
import * as VTable from '@visactor/vtable';
// Correct import for Tauri v2 Channel. If @tauri-apps/api is not updated, we might need to verify.
// Assuming @tauri-apps/api/core has Channel.
import { Channel, invoke } from '@tauri-apps/api/core';
import { spiderrock } from '../generated/spiderrock';
const { StockBookQuote } = spiderrock;

@customElement('market-grid')
export class MarketGrid extends LitElement {
    @query('#grid-container')
    gridContainer!: HTMLDivElement;

    private tableInstance?: VTable.ListTable;
    private channel?: Channel<Uint8Array[]>; // Rust sends Vec<Vec<u8>> -> JS Uint8Array[]

    // State for runtime config
    private url: string = "wss://mlink-live.spiderrockconnect.com/mlink/json";
    private isStreaming: boolean = false;

    static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100vh;
      background-color: #1e1e1e;
      color: #e0e0e0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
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
  `;

    async firstUpdated(_changedProperties: PropertyValues) {
        super.firstUpdated(_changedProperties);
        this.initVTable();
        // Do not auto-start. Wait for user to confirm URL.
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
            theme: VTable.themes.DARK, // Use built-in dark theme if available or custom
            defaultRowHeight: 30,
            autoWrapText: false,
        });
    }

    async toggleConnection() {
        if (this.isStreaming) {
            // Disconnect logic: mainly just stop listening.
            // In a real app we'd send a command to Rust to stop the threads, 
            // but relying on channel drop is a safe fallback for this demo.
            this.channel = undefined;
            this.isStreaming = false;
            this.requestUpdate();
            return;
        }

        this.isStreaming = true;
        this.requestUpdate();
        await this.startDataStream();
    }

    async startDataStream() {
        // Create the channel to receive data from Rust
        this.channel = new Channel<Uint8Array[]>();

        this.channel.onmessage = (batch: Uint8Array[]) => {
            if (!this.isStreaming) return; // Ignore if disconnected

            // Decode batch
            const records = batch.map(bytes => {
                try {
                    const quote = StockBookQuote.decode(bytes);
                    const ticker = quote._tickerKey?.ticker || 'UNKNOWN';

                    return {
                        ticker: ticker,
                        bidPrice: quote.bidPrice,
                        bidSize: quote.bidSize,
                        askPrice: quote.askPrice,
                        askSize: quote.askSize,
                        lastPrice: quote.lastPrice,
                        volume: quote.volume,
                        timestamp: quote.timestamp?.toString(),
                    };
                } catch (e) {
                    console.error("Failed to decode quote", e);
                    return null;
                }
            }).filter(r => r !== null);

            if (this.tableInstance && records.length > 0) {
                this.applyBatch(records);
            }
        };

        // Invoke the Rust command with the user-provided URL
        await invoke('start_mlink', {
            channel: this.channel,
            url: this.url
        });
    }

    // Local state for full market view
    private marketMap = new Map<string, any>();

    applyBatch(updates: any[]) {
        let hasChanges = false;
        updates.forEach(rec => {
            this.marketMap.set(rec.ticker, rec);
            hasChanges = true;
        });

        if (hasChanges && this.tableInstance) {
            const allRecords = Array.from(this.marketMap.values());
            this.tableInstance.setRecords(allRecords);
        }
    }

    render() {
        return html`
            <div id="controls">
                <input 
                    type="text" 
                    .value="${this.url}" 
                    @input="${(e: any) => this.url = e.target.value}"
                    ?disabled="${this.isStreaming}"
                >
                <button @click="${this.toggleConnection}">
                    ${this.isStreaming ? 'Disconnect' : 'Connect'}
                </button>
            </div>
            <div id="grid-container"></div>
        `;
    }
}
