import { useCallback, useEffect, useRef, useState } from 'react';
import { HeaderLogo } from '../components/Logo.jsx';
import { api, post, whenSignedOut } from './api.js';
import { Btn, Field, Icon, Toast, go, useRoute } from './ui.jsx';
import Home from './Home.jsx';
import { Orders, Order, Shipments } from './Orders.jsx';
import { Collections, Product, Products } from './Products.jsx';
import { Customers, Discounts, Inquiries, Subscribers, Waitlist } from './People.jsx';
import Settings from './Settings.jsx';

const nav = [['', 'Home', 'home'], ['orders', 'Orders', 'orders'], ['shipments', 'Shipments', 'truck'], ['products', 'Products', 'tag'], ['collections', 'Collections', 'grid'], ['inquiries', 'Inquiries', 'chat'], ['customers', 'Customers', 'users'], ['discounts', 'Discounts', 'percent'], ['waitlist', 'Waiting list', 'clock'], ['subscribers', 'Email list', 'mail'], ['settings', 'Settings', 'cog']];

export default function Admin() {
  const [user, setUser] = useState(undefined);
  const [setup, setSetup] = useState(() => /^#setup-([\w-]+)/.exec(location.hash)?.[1]);
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const say = useCallback((text, bad) => { clearTimeout(timer.current); setToast({ text, bad }); timer.current = setTimeout(() => setToast(null), bad ? 6000 : 3000); }, []);
  useEffect(() => { whenSignedOut(() => setUser(null)); api('/me').then((r) => setUser(r.user), (e) => { setUser(null); say(e.message, true); }); }, [say]);
  const enter = (u) => { history.replaceState(null, '', '/admin'); setSetup(null); setUser(u); };
  return (
    <Toast.Provider value={say}>
      {setup ? <Setup code={setup} enter={enter} /> : user === undefined ? null : user ? <Shell user={user} leave={() => post('/logout').finally(() => setUser(null))} /> : <Login enter={enter} />}
      {toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role={toast.bad ? 'alert' : 'status'}>{toast.text}</div>}
    </Toast.Provider>
  );
}

const Gate = ({ title, children, onSubmit }) => <main className="gate"><form onSubmit={onSubmit}><HeaderLogo /><h1>{title}</h1>{children}</form></main>;

function Login({ enter }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const sign = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); setBusy(true); setError(''); try { enter((await post('/login', f)).user); } catch (x) { setError(x.message); setBusy(false); } };
  return <Gate title="Sign in to your store" onSubmit={sign}><Field label="Login ID" name="login" autoComplete="username" required autoFocus /><Field label="Password" name="password" type="password" autoComplete="current-password" required />{error && <p className="error" role="alert">{error}</p>}<button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></Gate>;
}

function Setup({ code, enter }) {
  const [state, setState] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { post('/setup/check', { code }).then(setState, (e) => setError(e.message)); }, [code]);
  const save = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget));
    if (f.password !== f.again) return setError('The two passwords are not the same');
    setBusy(true); setError('');
    try { enter((await post('/setup', { code, ...f })).user); } catch (x) { setError(x.message); setBusy(false); }
  };
  if (!state) return <Gate title="One moment">{error && <p className="error">{error}</p>}</Gate>;
  if (!state.ok) return <Gate title="This link no longer works"><p>Setup links work once, for one hour.</p><Btn kind="primary" onClick={() => { location.href = '/admin'; }}>Go to sign in</Btn></Gate>;
  return <Gate title={state.owner ? 'Choose a new ID and password' : 'Set up your admin panel'} onSubmit={save}><p>You will use these to sign in at casentiq.com/admin. Only you will know the password.</p><Field label="Your name" name="name" autoComplete="name" required maxLength={80} autoFocus /><Field label="Login ID" name="login" autoComplete="username" required minLength={3} maxLength={120} hint="An email address or a short name, without spaces" /><Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters" /><Field label="Password again" name="again" type="password" autoComplete="new-password" required minLength={10} />{error && <p className="error" role="alert">{error}</p>}<button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save and open the panel'}</button></Gate>;
}

function Shell({ user, leave }) {
  const route = useRoute(), [section, id] = route.split('/');
  const [menu, setMenu] = useState(false), [counts, setCounts] = useState({}), [q, setQ] = useState('');
  const count = useCallback(() => api('/counts').then(setCounts, () => {}), []);
  useEffect(() => { count(); const t = setInterval(() => !document.hidden && count(), 60000); return () => clearInterval(t); }, [count, route]);
  useEffect(() => setMenu(false), [route]);
  const find = (e) => { e.preventDefault(); if (q.trim()) { go(`/orders/find-${encodeURIComponent(q.trim())}`); } };
  const page = () => {
    switch (section) {
      case 'orders': return id && /^\d+$/.test(id) ? <Order key={id} id={id} refresh={count} /> : <Orders key={id} find={id?.startsWith('find-') ? decodeURIComponent(id.slice(5)) : ''} />;
      case 'shipments': return <Shipments />;
      case 'products': return id ? <Product key={id} id={decodeURIComponent(id)} /> : <Products />;
      case 'collections': return <Collections />;
      case 'inquiries': return <Inquiries open={id} refresh={count} />;
      case 'customers': return <Customers />;
      case 'discounts': return <Discounts />;
      case 'subscribers': return <Subscribers />;
      case 'waitlist': return <Waitlist />;
      case 'settings': return <Settings user={user} />;
      default: return <Home user={user} />;
    }
  };
  return (
    <div className="shell" data-menu={menu || undefined}>
      <header className="top">
        <button className="icon-btn menu" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name={menu ? 'close' : 'menu'} /></button>
        <a href="#/" className="brand" aria-label="Admin home"><HeaderLogo /></a>
        <form className="find" role="search" onSubmit={find}><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an order, name, email or tracking number" aria-label="Find an order" /></form>
        <a className="top-link" href="/" target="_blank" rel="noreferrer"><Icon name="eye" size={18} /><span>View store</span></a>
        <button className="top-link" onClick={leave}><Icon name="out" size={18} /><span>Sign out</span></button>
      </header>
      <nav className="side" aria-label="Admin">
        {nav.map(([to, text, icon]) => <a key={to} href={`#/${to}`} aria-current={section === to ? 'page' : undefined}><Icon name={icon} />{text}{counts[to] > 0 && <i>{counts[to]}</i>}</a>)}
        <p>Signed in as {user.name}</p>
      </nav>
      <main>{page()}</main>
    </div>
  );
}
