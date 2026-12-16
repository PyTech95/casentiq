// Every price point is set by hand per market, the way a real store does it,
// so shoppers see round numbers instead of a raw exchange-rate conversion.
export const currencies = {
  USD: { symbol: '$', label: 'US dollar', locale: 'en-US' },
  GBP: { symbol: '£', label: 'British pound', locale: 'en-GB' },
  EUR: { symbol: '€', label: 'Euro', locale: 'en-IE' },
  INR: { symbol: '₹', label: 'Indian rupee', locale: 'en-IN' },
};

const table = {
  10: { GBP: 8, EUR: 9, INR: 949 },
  11: { GBP: 8.5, EUR: 10, INR: 999 },
  12: { GBP: 9, EUR: 11, INR: 1099 },
  15: { GBP: 12, EUR: 14, INR: 1399 },
  16: { GBP: 12.5, EUR: 15, INR: 1499 },
  17: { GBP: 13, EUR: 16, INR: 1599 },
  20: { GBP: 15.5, EUR: 18, INR: 1849 },
  24: { GBP: 18.5, EUR: 22, INR: 2249 },
};

export const amount = (usd, code) => (code === 'USD' ? usd : table[usd][code]);

export const format = (value, code) =>
  new Intl.NumberFormat(currencies[code].locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
