import { WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { listen, emit } from '@tauri-apps/api/event';
import './components/market-grid';

// Listen for ticker updates from add-rows window
listen('tickers-updated', (event) => {
  console.log('Received ticker update from add-rows window:', event.payload);
  // Dispatch DOM event for market-grid component to handle
  document.dispatchEvent(new CustomEvent('external-tickers-changed', {
    detail: event.payload
  }));
});

// Listen for ticker state requests from add-rows window
listen('request-ticker-state', async () => {
  console.log('Received ticker state request');
  const marketGrid = document.querySelector('market-grid');
  if (marketGrid) {
    const tickers = (marketGrid as any).subscribedTickers || [];
    await emit('ticker-state-response', { tickers });
  }
});

// Handle opening the add-rows window
window.addEventListener('DOMContentLoaded', () => {
  const openBtn = document.getElementById('open-add-rows-btn');

  if (openBtn) {
    openBtn.addEventListener('click', async () => {
      try {
        // Try to get existing window
        const addRowsWindow = await WebviewWindow.getByLabel('add-rows');

        if (addRowsWindow) {
          // Window exists, just show and focus it
          await addRowsWindow.show();
          await addRowsWindow.setFocus();
        } else {
          // Create new window (shouldn't happen if pre-configured in tauri.conf.json)
          const newWindow = new WebviewWindow('add-rows', {
            url: '/add-rows.html',
            title: 'Add Rows',
            width: 480,
            height: 360,
            resizable: true,
            visible: true,
          });

          // Wait for window to be created
          await newWindow.once('tauri://created', () => {
            console.log('Add rows window created');
          });

          await newWindow.once('tauri://error', (e) => {
            console.error('Error creating window:', e);
          });
        }
      } catch (error) {
        console.error('Failed to open add-rows window:', error);
      }
    });
  }
});
