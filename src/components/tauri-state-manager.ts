/**
 * Tauri State Manager
 * 
 * This replaces the custom coordinator with Tauri's built-in state management.
 * Instead of managing state in the frontend, we use Tauri commands to interact
 * with the backend state managed by Tauri's Manager API.
 */

import { invoke } from '@tauri-apps/api/core';
import { Channel } from '@tauri-apps/api/core';
import { spiderrock } from '../generated/spiderrock';
import type { GridRecord } from './data-grid';

const { StockBookQuote } = spiderrock;

type SubscriptionAck = {
  type_: 'subscription_ack';
  accepted: string[];
  rejected: string[];
  active: string[];
};

export interface AppState {
  url: string;
  is_streaming: boolean;
  subscribed_tickers: string[];
  unsupported_tickers: string[];
}

export class TauriStateManager {
  private static instance: TauriStateManager;
  
  private dataChannel?: Channel<Uint8Array[]>;
  private ackChannel?: Channel<SubscriptionAck>;
  
  private marketMap = new Map<string, GridRecord>();
  public gridRecords: GridRecord[] = [];
  
  private listeners: Set<() => void> = new Set();
  
  private constructor() {}
  
  static getInstance(): TauriStateManager {
    if (!TauriStateManager.instance) {
      TauriStateManager.instance = new TauriStateManager();
    }
    return TauriStateManager.instance;
  }
  
  // Subscribe to state changes
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  // Notify all listeners of state change
  private notify() {
    this.listeners.forEach(listener => listener());
  }
  
  // Get current state from Tauri backend
  async getState(): Promise<AppState> {
    return await invoke<AppState>('get_app_state');
  }
  
  // Update URL in Tauri state
  async updateUrl(url: string) {
    await invoke('update_url', { url });
    this.notify();
  }
  
  // Toggle connection
  async toggleConnection() {
    const state = await this.getState();
    
    if (state.is_streaming) {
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
    
    // Update Tauri state
    invoke('set_streaming_state', { isStreaming: false });
    invoke('set_unsupported_tickers', { tickers: [] });
    
    this.notify();
  }
  
  async startDataStream() {
    const state = await this.getState();
    
    // Update Tauri state
    await invoke('set_streaming_state', { isStreaming: true });
    this.notify();
    
    this.dataChannel = new Channel<Uint8Array[]>();
    this.ackChannel = new Channel<SubscriptionAck>();
    
    this.dataChannel.onmessage = batch => {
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
      
      // Update Tauri state with unsupported tickers
      invoke('set_unsupported_tickers', { tickers: ack.rejected });
      
      if (!ack.active.length) {
        this.marketMap.clear();
        this.gridRecords = [];
      }
      this.notify();
    };
    
    await invoke('start_databento', {
      dataChannel: this.dataChannel,
      ackChannel: this.ackChannel,
      url: state.url,
      initialTickers: state.subscribed_tickers,
    });
  }
  
  private async applyBatch(updates: GridRecord[]) {
    const state = await this.getState();
    let hasChanges = false;
    
    updates.forEach(rec => {
      if (state.subscribed_tickers.includes(rec.ticker)) {
        this.marketMap.set(rec.ticker, rec);
        hasChanges = true;
      }
    });
    
    if (hasChanges) {
      this.gridRecords = Array.from(this.marketMap.entries())
        .filter(([ticker]) => state.subscribed_tickers.includes(ticker))
        .map(([, value]) => value);
      this.notify();
    }
  }
  
  async updateTickers(tickers: string[]) {
    this.marketMap = new Map(
      Array.from(this.marketMap.entries()).filter(([ticker]) => tickers.includes(ticker))
    );
    
    this.gridRecords = Array.from(this.marketMap.values());
    this.notify();
    
    try {
      await invoke('update_subscriptions', { tickers });
    } catch (err) {
      console.warn('Failed to send subscription update', err);
    }
  }
}

// Export singleton instance
export const tauriStateManager = TauriStateManager.getInstance();
