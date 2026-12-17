// Checks a delivery address with the same rules the checkout shows to the shopper
import { countryName, postcodeRule, regions } from '../src/data/geo.js';

export function checkAddress(a, str, Bad) {
  const code = str(a.country, 2, 'Country', true).toUpperCase();
  if (!countryName[code]) throw new Bad('We do not deliver to that country yet. Please contact us.');
  const [regionLabel, regionNeeded, list] = regions[code] ?? ['State or region', false, null];
  const region = str(a.region, 80, regionLabel, regionNeeded);
  if (region && list && !list.includes(region)) throw new Bad(`Please pick your ${regionLabel.toLowerCase()} from the list`);
  const [label, rule] = postcodeRule(code);
  const postcode = str(a.postcode, 12, label, !!rule).toUpperCase();
  if (rule && !rule.test(postcode)) throw new Bad(`That ${label} is not valid for ${countryName[code]}`);
  return { line1: str(a.line1, 160, 'Address', true), line2: str(a.line2, 160, 'Address line 2'), city: str(a.city, 80, 'City', true), region, postcode, country: countryName[code], countryCode: code };
}
