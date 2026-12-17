import { useShop } from '../lib/shop.jsx';
import { store } from '../data/products.js';
import { devices } from '../data/devices.js';
import { mm, phones, withCase } from '../data/specs.js';
import { format } from '../lib/money.js';
import { Panel } from './Help.jsx';

export const topics = {
  size: 'Size guide',
  delivery: 'Shipping and delivery times',
  returns: 'Returns and refunds',
  offers: 'Free shipping and multi-buy offers',
  payments: 'Ways to pay',
};

const freeLine = (currency) => {
  const r = store.shipping?.[currency];
  if (!r || r.rate == null) return null;
  if (r.rate === 0) return 'Delivery is free on every order.';
  return r.freeOver != null ? `Free delivery on orders over ${format(r.freeOver, currency)}. Below that, delivery is ${format(r.rate, currency)}.` : `Delivery is ${format(r.rate, currency)} per order.`;
};
export const offerLines = (currency) => [
  freeLine(currency),
  ...(store.multibuy ?? []).map((t) => `Buy ${t.qty} or more, save ${t.percent}% on the whole bag.`),
].filter(Boolean);

function Size() {
  const { device } = useShop();
  return (
    <>
      <p className="policy">Every Casentiq case is made for one phone model, so pick yours from the list on the product page. If you are not sure which model you have: on iPhone go to Settings, General, About; on Galaxy and Pixel go to Settings, About phone.</p>
      {Object.entries(devices).map(([brand, list]) => (
        <section key={brand} className="size-group">
          <h3>{brand}</h3>
          <table className="size-table">
            <thead><tr><th scope="col">Phone</th><th scope="col">Screen</th><th scope="col">Phone size</th><th scope="col">With the case</th></tr></thead>
            <tbody>{list.map((d) => { const s = phones[d]; return <tr key={d} data-on={d === device || undefined}><th scope="row">{d}</th><td>{s ? `${s.screen}″` : '–'}</td><td>{mm(s?.dims)}</td><td>{mm(withCase(s?.dims))}</td></tr>; })}</tbody>
          </table>
        </section>
      ))}
      <p className="small-print">Sizes are height × width × depth. A case adds about 2.6 mm in height, 2.4 mm in width and 2.6 mm in depth. Magnetic wallets fit every case and every phone with a magnet ring.</p>
    </>
  );
}

function Delivery() {
  const { currency } = useShop();
  const free = freeLine(currency);
  return (
    <>
      <dl className="facts-list">
        <div><dt>Packed and sent</dt><dd>Within 1 to 2 working days. Design-your-own cases are printed to order and leave in 3 to 4 working days.</dd></div>
        <div><dt>India</dt><dd>3 to 6 working days</dd></div>
        <div><dt>USA, UK, Europe, Australia, Canada</dt><dd>7 to 12 working days, tracked</dd></div>
        <div><dt>UAE, Singapore and the rest of the world</dt><dd>8 to 15 working days, tracked</dd></div>
        {free && <div><dt>Cost</dt><dd>{free}</dd></div>}
      </dl>
      <p className="policy">You get a tracking number by email when your order leaves us, and you can follow it any time under “Track an order”. Import duties, where a country charges them, are paid by the buyer.</p>
      {store.deliveryText && <p className="policy">{store.deliveryText}</p>}
    </>
  );
}

function Returns() {
  const days = store.returnDays ?? 7;
  return (
    <>
      <dl className="facts-list">
        <div><dt>Change of mind</dt><dd>Send it back within {days} days of delivery, unused and in its box, and we refund the price of the item.</dd></div>
        <div><dt>Damaged or wrong item</dt><dd>Tell us within 48 hours of delivery with a photo, and we send a new one free or refund you in full.</dd></div>
        <div><dt>Design-your-own cases</dt><dd>These are made just for you, so they can only be returned if they arrive damaged or with a print fault.</dd></div>
        <div><dt>Screen protectors</dt><dd>Can be returned if the pack is unopened.</dd></div>
        <div><dt>Refunds</dt><dd>Paid back to the way you paid within 5 to 7 working days of the return reaching us.</dd></div>
      </dl>
      <p className="policy">To start a return, send us a message with your order number. We reply within one working day.</p>
      {store.returnsText && <p className="policy">{store.returnsText}</p>}
    </>
  );
}

function Offers() {
  const { currency } = useShop();
  return (
    <>
      <ul className="offer-list">{offerLines(currency).map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="policy">Multi-buy savings work across everything in the bag: cases, wallets, screen protectors and design-your-own cases. They come off automatically at checkout. If you also have a discount code, the bigger saving is used.</p>
    </>
  );
}

function Payments() {
  return (
    <>
      <PayMarks />
      <dl className="facts-list">
        {store.methods?.online && <div><dt>Pay online</dt><dd>Cards (Visa, Mastercard, RuPay, American Express), UPI, net banking and wallets, through Razorpay. International cards are charged in the currency you shop in.</dd></div>}
        {store.methods?.cod && <div><dt>Cash on delivery</dt><dd>For orders delivered in India. Pay the courier when your parcel arrives.</dd></div>}
        {store.methods?.link && <div><dt>Payment link</dt><dd>We check your order and email you a secure link to pay by card, UPI or PayPal.</dd></div>}
      </dl>
      <p className="policy">Your card details go straight to the payment company over an encrypted connection. Casentiq never sees or stores them.</p>
    </>
  );
}

export function PayMarks() {
  return <ul className="paymarks" aria-label="Ways to pay">{['Visa', 'Mastercard', 'RuPay', 'Amex', 'UPI', 'Net banking', 'PayPal'].map((m) => <li key={m}>{m}</li>)}</ul>;
}

export default function Info({ which }) {
  const body = { size: <Size />, delivery: <Delivery />, returns: <Returns />, offers: <Offers />, payments: <Payments /> }[which];
  return <Panel title={topics[which]}>{body}</Panel>;
}
