import { createRoot } from 'react-dom/client';
import '@fontsource-variable/urbanist/wght.css';
import '@fontsource-variable/manrope/wght.css';
import './styles.css';
import { loadStore, online } from './data/products.js';

// the page is drawn once the live catalogue is in, so prices never change under the shopper
await loadStore();
// visit count for the admin home page: a date in this browser, nothing about the person
if (online) {
  try {
    const day = new Date().toISOString().slice(0, 10), first = localStorage.getItem('cq-day') !== day;
    localStorage.setItem('cq-day', day);
    fetch('/api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ first }), keepalive: true }).catch(() => {});
  } catch { /* storage blocked: skip the count */ }
}
const { default: App } = await import('./App.jsx');
createRoot(document.getElementById('root')).render(<App />);
