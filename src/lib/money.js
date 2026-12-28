// Each product carries its own price in every currency (set in the admin panel),
// so shoppers see round numbers instead of a raw exchange-rate conversion.
export const currencies = {
  USD: { symbol: '$', label: 'US dollar', locale: 'en-US' },
  GBP: { symbol: '£', label: 'British pound', locale: 'en-GB' },
  EUR: { symbol: '€', label: 'Euro', locale: 'en-IE' },
  AUD: { symbol: 'A$', label: 'Australian dollar', locale: 'en-AU' },
  CAD: { symbol: 'C$', label: 'Canadian dollar', locale: 'en-CA' },
};

// A product saved before a currency was added still gets a sensible price in it
const fallback = { AUD: (p) => (p?.USD != null ? Math.round(p.USD * 1.6) : undefined), CAD: (p) => (p?.USD != null ? Math.round(p.USD * 1.4) : undefined) };
export const amount = (prices, code) => prices?.[code] ?? fallback[code]?.(prices) ?? 0;

export const format = (value, code) =>
  new Intl.NumberFormat(currencies[code].locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
