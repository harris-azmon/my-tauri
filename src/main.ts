import { WebviewWindow } from '@tauri-apps/api/webviewWindow';

// Import all app-level components
import './components/app-alert-banner';
import './components/app-data-grid';

// The app coordinator is imported by the components
// Components communicate through the shared coordinator instance

// Wire up the "Open Add Rows Window" button
window.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('open-add-rows');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    // Try to get the pre-configured hidden window by label and show it.
    // If it doesn't exist (e.g., in some dev flows), create it.
    // Note: label must match `src-tauri/tauri.conf.json` windows["add-rows"].
    const win = await WebviewWindow.getByLabel('add-rows');
    if (win) {
      // If already created, just show and focus it
      await win.show();
      await win.setFocus();
    } else {
      // Create new window if it doesn't exist
      new WebviewWindow('add-rows', {
        url: '/add-rows.html',
        title: 'Add Rows',
        width: 480,
        height: 360,
        resizable: true,
        visible: true,
      });
    }
  });
});
