// Phone sizes for the size guide, and what each kind of product is made of.
// Phone figures are from the makers' spec pages (height x width x depth in mm, screen in inches).
export const phones = {
  'iPhone 18 Pro Max': { dims: [163.4, 78.0, 8.75], screen: 6.9, grams: 249 },
  'iPhone 18 Pro': { dims: [150.0, 71.9, 8.75], screen: 6.3, grams: 211 },
  'iPhone Air': { dims: [156.2, 74.7, 5.64], screen: 6.5, grams: 165 },
  'iPhone 17 Pro Max': { dims: [163.4, 78.0, 8.75], screen: 6.9, grams: 231 },
  'iPhone 17 Pro': { dims: [150.0, 71.9, 8.75], screen: 6.3, grams: 204 },
  'iPhone 17': { dims: [149.6, 71.5, 7.95], screen: 6.3, grams: 177 },
  'iPhone 16 Pro Max': { dims: [163.0, 77.6, 8.25], screen: 6.9, grams: 227 },
  'iPhone 16 Pro': { dims: [149.6, 71.5, 8.25], screen: 6.3, grams: 199 },
  'iPhone 16 Plus': { dims: [160.9, 77.8, 7.8], screen: 6.7, grams: 199 },
  'iPhone 16': { dims: [147.6, 71.6, 7.8], screen: 6.1, grams: 170 },
  'Galaxy S26 Ultra': { dims: [163.6, 78.1, 7.9], screen: 6.9, grams: 214 },
  'Galaxy S26+': { dims: [158.4, 75.8, 7.3], screen: 6.7, grams: 190 },
  'Galaxy S26': { dims: [149.6, 71.7, 7.2], screen: 6.3, grams: 167 },
  'Galaxy S25 Ultra': { dims: [162.8, 77.6, 8.2], screen: 6.9, grams: 218 },
  'Galaxy S25': { dims: [146.9, 70.5, 7.2], screen: 6.2, grams: 162 },
  'Pixel 11 Pro XL': { dims: [162.7, 76.5, 8.5], screen: 6.8, grams: 226 },
  'Pixel 11 Pro': { dims: [152.7, 71.9, 8.4], screen: 6.3, grams: 204 },
  'Pixel 11': { dims: null, screen: 6.3, grams: null },
  'Pixel 10 Pro': { dims: [152.8, 72.0, 8.6], screen: 6.3, grams: 207 },
};

// What a case adds to the phone, in mm (height, width, depth)
export const CASE_ADDS = [2.6, 2.4, 2.6];
export const withCase = (dims) => dims && dims.map((v, i) => Math.round((v + CASE_ADDS[i]) * 10) / 10);
export const mm = (d) => (d ? d.map((v) => v.toFixed(1)).join(' × ') + ' mm' : 'Size to follow');

export const kinds = {
  case: [
    ['Material', 'Hard polycarbonate back, soft TPU grip frame'],
    ['Print', 'Printed under a scratch-resistant matte coat, edge to edge'],
    ['Magnets', 'Built-in magnet ring for magnetic chargers, mounts and wallets'],
    ['Protection', 'Raised lip around the screen and a raised ring around the cameras'],
    ['Adds', '2.6 mm to the thickness and about 32 g'],
    ['Charging', 'Works with wireless and magnetic chargers, no need to take it off'],
  ],
  clear: [
    ['Material', 'Clear polycarbonate back with an anti-yellowing coat, TPU grip frame'],
    ['Magnets', 'Built-in magnet ring for magnetic chargers, mounts and wallets'],
    ['Protection', 'Raised lip around the screen and a raised ring around the cameras'],
    ['Adds', '2.6 mm to the thickness and about 30 g'],
    ['Charging', 'Works with wireless and magnetic chargers'],
  ],
  wallet: [
    ['Material', 'Printed vegan leather over a strong magnet plate'],
    ['Holds', 'Up to 3 cards'],
    ['Size', 'About 96 × 64 × 7 mm, 28 g'],
    ['Fits', 'Any case or phone with a magnet ring'],
    ['Tip', 'Take it off before you charge wirelessly'],
  ],
  glass: [
    ['Material', '9H tempered glass, 0.33 mm thin'],
    ['Coating', 'Oil-repellent coat, so fingerprints wipe off'],
    ['In the box', 'Glass, fitting frame, wet and dry wipes, dust sticker'],
    ['Fits', 'Made for your phone model, works with every Casentiq case'],
  ],
  other: [],
};
export const specsFor = (p) => kinds[p.clear ? 'clear' : p.kind] ?? [];
