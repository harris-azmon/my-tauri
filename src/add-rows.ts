import './components/ticker-subscription';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { emit, listen } from '@tauri-apps/api/event';

window.addEventListener('DOMContentLoaded', async () => {
  console.log('Add Rows window loaded');

  // Request current ticker state from main window
  await emit('request-ticker-state');

  // Listen for ticker state response from main window
  await listen('ticker-state-response', (event: any) => {
    const tickerComponent = document.querySelector('ticker-subscription');
    if (tickerComponent && event.payload.tickers) {
      (tickerComponent as any).subscribedTickers = event.payload.tickers;
    }
  });

  // Listen for ticker changes and emit to main window
  document.addEventListener('tickers-changed', async (e: Event) => {
    const customEvent = e as CustomEvent;
    await emit('tickers-updated', customEvent.detail);
  });
});

// Hide window instead of closing to allow reuse
const currentWindow = getCurrentWindow();
window.addEventListener('beforeunload', async () => {
  await currentWindow.hide();
});
