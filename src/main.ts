import { invoke } from "@tauri-apps/api/core";

// Import all app-level components
import './components/app-alert-banner';
import './components/app-ticker-subscription';
import './components/app-connection-control';
import './components/app-data-grid';

// The app coordinator is imported by the components
// Components communicate through the shared coordinator instance
