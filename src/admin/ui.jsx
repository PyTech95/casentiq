import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { api } from './api.js';

const shots = import.meta.glob('../assets/shots/*_{a,e}.webp', { eager: true, import: 'default' });
export const picture = (p, v = 'a') => p[v] || (p.builtin ? shots[`../assets/shots/${p.id}_${v === 'b' ? 'e' : v}.webp`] : null);
export const itemPicture = (i) => i.custom?.preview || (i.custom?.id && shots[`../assets/shots/${i.custom.id}_a.webp`]) || i.image_a || (i.builtin ? shots[`../assets/shots/${i.product_id}_a.webp`] : null);

export const CURRENCIES = { USD: ['$', 'US dollar'], GBP: ['£', 'British pound'], EUR: ['€', 'Euro'], AUD: ['A$', 'Australian dollar'], CAD: ['C$', 'Canadian dollar'] };
export const money = (cents, code) => new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: code, currencyDisplay: code === 'AUD' || code === 'CAD' ? 'symbol' : 'narrowSymbol', minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export const when = (iso, long) => {
  if (!iso) return '';
  const d = new Date(iso), days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5), t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (!long && days === 0) return `Today, ${t}`;
  if (!long && days === 1) return `Yesterday, ${t}`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + (long ? `, ${t}` : '');
};

/* routing on the hash: #/orders/12 */
export const go = (to) => { location.hash = to; };
export const useRoute = () => {
  const read = () => location.hash.replace(/^#\/?/, '');
  const [r, set] = useState(read);
  useEffect(() => { const f = () => { if (!guard.ok()) { history.replaceState(null, '', `#/${guard.at}`); return; } guard.clear(); set(read()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
};
/* one unsaved form at a time may ask before the page changes */
const guard = { dirty: false, at: '', ok() { return !this.dirty || confirm('Leave without saving your changes?'); }, clear() { this.dirty = false; } };
export const useUnsaved = (dirty) => {
  useEffect(() => { guard.dirty = dirty; guard.at = location.hash.replace(/^#\/?/, ''); const f = (e) => { if (dirty) e.preventDefault(); }; addEventListener('beforeunload', f); return () => { removeEventListener('beforeunload', f); guard.dirty = false; }; }, [dirty]);
};

export const Toast = createContext(() => {});
export const useToast = () => useContext(Toast);

/** Load data, keep it while reloading, and say so when it fails */
export function useLoad(path) {
  const [s, set] = useState({ data: null, error: '' });
  const n = useRef(0);
  const load = useCallback(() => { const t = ++n.current; return api(path).then((data) => t === n.current && set({ data, error: '' }), (e) => t === n.current && set((x) => ({ ...x, error: e.message }))); }, [path]);
  useEffect(() => { load(); return () => { n.current++; }; }, [load]);
  return { ...s, load, set: (data) => set({ data, error: '' }) };
}
/** Run an action once at a time and show its result */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return [busy, async (fn, ok) => { if (busy) return; setBusy(true); try { const r = await fn(); if (ok) toast(ok); return r ?? true; } catch (e) { toast(e.message, true); return undefined; } finally { setBusy(false); } }];
}

const paths = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', orders: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2', truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', tag: 'M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', chat: 'M4 5h16v11H10l-5 4v-4H4z', users: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.200.8 3.500 2.600 3.500 5.500', percent: 'M6 18 18 6M7.500 9a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM16.500 18a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z', mail: 'M3 6h18v12H3zM3 7l9 7 9-7', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', eyes: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', cog: 'M4 7h10M18 7h2M4 12h3M11 12h9M4 17h8M16 17h4M16 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM9 14.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM14 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', search: 'M11 17.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM16 16l4.500 4.500', menu: 'M4 7h16M4 12h16M4 17h16', close: 'm6 6 12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', back: 'M14 6l-6 6 6 6', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', out: 'M14 5H5v14h9M11 12h9M17 8l4 4-4 4', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500h.01',
};
export const Icon = ({ name, size = 20 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;

export const Page = ({ title, back, actions, children, sub, narrow }) => (
  <div className={`page ${narrow ? 'narrow' : ''}`}>
    <header className="page-head">{back && <a className="icon-btn" href={`#/${back}`} aria-label="Back"><Icon name="back" /></a>}<div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="page-actions">{actions}</div></header>
    {children}
  </div>
);
export const Card = ({ title, action, children, flush }) => <section className={`card ${flush ? 'flush' : ''}`}>{(title || action) && <header><h2>{title}</h2>{action}</header>}{children}</section>;
export const Btn = ({ kind = '', icon, children, ...p }) => { const T = p.href ? 'a' : 'button'; return <T type={p.href ? undefined : 'button'} className={`btn ${kind}`} {...p}>{icon && <Icon name={icon} size={18} />}{children}</T>; };
export function Field({ label, hint, children, as, prefix, ...p }) {
  const id = useId();
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      {children ? <select id={id} {...p}>{children}</select> : as === 'textarea' ? <textarea id={id} rows={4} {...p} /> : prefix ? <span className="prefixed"><i>{prefix}</i><input id={id} {...p} /></span> : <input id={id} {...p} />}
      {hint && <small>{hint}</small>}
    </div>
  );
}
export const Check = ({ label, hint, ...p }) => <label className="check"><input type="checkbox" {...p} /><span>{label}{hint && <small>{hint}</small>}</span></label>;

const tones = { paid: 'good', delivered: 'good', active: 'good', pending: 'warn', unfulfilled: 'warn', new: 'warn', packed: 'info', shipped: 'info', 'in transit': 'info', 'out for delivery': 'info', 'label ready': 'info', open: 'info', cancelled: 'off', draft: 'off', closed: 'off', returned: 'bad', refunded: 'bad', test: 'test' };
const words = { pending: 'Payment pending', unfulfilled: 'To pack', paid: 'Paid', refunded: 'Refunded' };
export const Pill = ({ s, children }) => <span className={`pill ${tones[s] ?? 'off'}`}>{children ?? words[s] ?? s[0].toUpperCase() + s.slice(1)}</span>;
export const orderState = (o) => (o.cancelled ? 'cancelled' : o.fulfilment);

export const Thumb = ({ src, bg, size = 44 }) => <span className="thumb" style={{ background: bg, width: size, height: size * 1.25 }}>{src ? <img src={src} alt="" loading="lazy" /> : <Icon name="image" size={18} />}</span>;
export const Empty = ({ title, children }) => <div className="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>;
export const Loading = ({ error, retry }) => <div className="empty">{error ? <><strong>{error}</strong><Btn onClick={retry}>Try again</Btn></> : <span className="spin" role="status" aria-label="Loading" />}</div>;
export const Tabs = ({ list, value, onChange, label }) => <div className="tabs" role="group" aria-label={label}>{list.map(([k, t, n]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{t}{n != null && <i>{n}</i>}</button>)}</div>;

export function Modal({ title, children, onClose, footer }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} className="modal" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => e.target === ref.current && onClose()}><div className="modal-in"><header><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header><div className="modal-body">{children}</div>{footer && <footer>{footer}</footer>}</div></dialog>;
}
/** Button that asks once more, in place, before doing something that cannot be undone */
export function Sure({ children, ask = 'Yes, delete', onYes, kind = 'danger', disabled }) {
  const [on, set] = useState(false);
  useEffect(() => { if (!on) return; const t = setTimeout(() => set(false), 5000); return () => clearTimeout(t); }, [on]);
  return on ? <Btn kind="danger solid" disabled={disabled} onClick={() => { set(false); onYes(); }}>{ask}</Btn> : <Btn kind={kind} disabled={disabled} onClick={() => set(true)}>{children}</Btn>;
}
