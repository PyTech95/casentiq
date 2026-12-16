import { createRoot } from 'react-dom/client';
import '@fontsource-variable/urbanist/wght.css';
import '@fontsource-variable/manrope/wght.css';
import './styles.css';
import { loadStore } from './data/products.js';

// the page is drawn once the live catalogue is in, so prices never change under the shopper
await loadStore();
const { default: App } = await import('./App.jsx');
createRoot(document.getElementById('root')).render(<App />);
