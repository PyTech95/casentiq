// Each product carries its own price in every currency (set in the admin panel),
// so shoppers see round numbers instead of a raw exchange-rate conversion.
export const currencies = {
  USD: { symbol: '$', label: 'US dollar', locale: 'en-US' },
  GBP: { symbol: '£', label: 'British pound', locale: 'en-GB' },
  EUR: { symbol: '€', label: 'Euro', locale: 'en-IE' },
  INR: { symbol: '₹', label: 'Indian rupee', locale: 'en-IN' },
};

export const amount = (prices, code) => prices?.[code] ?? 0;

export const format = (value, code) =>
  new Intl.NumberFormat(currencies[code].locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
