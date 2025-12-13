/**
 * App Coordinator - Manages state and communication between components
 * This is a non-visual component that coordinates the application state
 */

import { Channel, invoke } from '@tauri-apps/api/core';
import { spiderrock } from '../generated/spiderrock';
import type { GridRecord } from './data-grid';

const { StockBookQuote } = spiderrock;

type SubscriptionAck = {
  type_: 'subscription_ack';
  accepted: string[];
  rejected: string[];
  active: string[];
};

export class AppCoordinator {
  private static instance: AppCoordinator;
  
  private dataChannel?: Channel<Uint8Array[]>;
  private ackChannel?: Channel<SubscriptionAck>;
  
  public url = 'ws://localhost:8765';
  public isStreaming = false;
  public subscribedTickers: string[] = ['AAPL', 'GOOG', 'MSFT', 'TSLA', 'AMZN'];
  public unsupportedTickers: string[] = [];
  
  private marketMap = new Map<string, GridRecord>();
  public gridRecords: GridRecord[] = [];
  
  private listeners: Set<() => void> = new Set();
  
  private constructor() {}
  
  static getInstance(): AppCoordinator {
    if (!AppCoordinator.instance) {
      AppCoordinator.instance = new AppCoordinator();
    }
    return AppCoordinator.instance;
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
    this.notify();
  }
  
  async startDataStream() {
    this.isStreaming = true;
    this.notify();
    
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
      this.notify();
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
      this.notify();
    }
  }
  
  async updateTickers(tickers: string[]) {
    this.subscribedTickers = tickers;
    this.marketMap = new Map(
      Array.from(this.marketMap.entries()).filter(([ticker]) => this.subscribedTickers.includes(ticker))
    );
    
    this.gridRecords = Array.from(this.marketMap.values());
    this.notify();
    
    try {
      await invoke('update_subscriptions', { tickers: this.subscribedTickers });
    } catch (err) {
      console.warn('Failed to send subscription update', err);
    }
  }
  
  updateUrl(url: string) {
    this.url = url;
    this.notify();
  }
}

// Export singleton instance
export const appCoordinator = AppCoordinator.getInstance();
