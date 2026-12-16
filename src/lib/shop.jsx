import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { amount, currencies, format } from './money.js';

const Shop = createContext(null);
export const useShop = () => useContext(Shop);

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(`casentiq.${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(`casentiq.${key}`, JSON.stringify(value));
  } catch {
    /* private browsing: the page still works, it just forgets */
  }
};
const useStored = (key, fallback) => {
  const [value, set] = useState(() => read(key, fallback));
  useEffect(() => write(key, value), [key, value]);
  return [value, set];
};

export function ShopProvider({ children }) {
  const [savedCurrency, setCurrency] = useStored('currency', 'USD');
  const currency = currencies[savedCurrency] ? savedCurrency : 'USD';
  const [device, setDevice] = useStored('device', 'iPhone 18 Pro Max');
  const [bag, setBag] = useStored('bag', []);
  const [saved, setSaved] = useStored('saved', []);
  const [filter, setFilter] = useState('All');
  const [panel, setPanel] = useState(null); // 'bag' | 'search' | 'menu' | null
  const [sheet, setSheet] = useState(null); // product id
  const [toast, setToast] = useState(null);
  const [flight, setFlight] = useState(null); // image on its way to the bag
  const timer = useRef();

  const say = useCallback((text) => {
    clearTimeout(timer.current);
    setToast(text);
    timer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const add = useCallback(
    (item, from) => {
      // item: { id, name, usd, image, bg, note }
      const note = item.note ?? (item.kind === 'wallet' ? 'Fits any magnetic case' : device);
      const key = `${item.id}|${note}`;
      setBag((b) => {
        const hit = b.find((x) => x.key === key);
        return hit ? b.map((x) => (x.key === key ? { ...x, qty: x.qty + 1 } : x)) : [...b, { key, id: item.id, name: item.name, usd: item.usd, image: item.image, bg: item.bg, note, qty: 1 }];
      });
      if (from) {
        const r = from.getBoundingClientRect();
        setFlight({ image: item.image, x: r.left, y: r.top, w: r.width, h: r.height, n: Date.now() });
      }
      say(`${item.name} is in your bag`);
    },
    [device, setBag, say]
  );

  const setQty = useCallback((key, qty) => setBag((b) => (qty < 1 ? b.filter((x) => x.key !== key) : b.map((x) => (x.key === key ? { ...x, qty } : x)))), [setBag]);
  const toggleSaved = useCallback((id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])), [setSaved]);

  const goShop = useCallback((name = 'All') => {
    setFilter(name);
    setPanel(null);
    requestAnimationFrame(() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }));
  }, []);

  const value = useMemo(
    () => ({
      currency, setCurrency, device, setDevice, bag, add, setQty, saved, toggleSaved, filter, setFilter, panel, setPanel, sheet, setSheet, toast, say, flight, setFlight, goShop,
      price: (usd) => format(amount(usd, currency), currency),
      count: bag.reduce((n, x) => n + x.qty, 0),
      subtotal: format(bag.reduce((n, x) => n + amount(x.usd, currency) * x.qty, 0), currency),
    }),
    [currency, device, bag, saved, filter, panel, sheet, toast, flight, add, setQty, toggleSaved, goShop, say, setCurrency, setDevice]
  );
  return <Shop.Provider value={value}>{children}</Shop.Provider>;
}
