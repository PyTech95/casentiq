// Camera layout of each kind of phone back, as cut-outs in the case.
// Case drawn for the chosen phone: the product's print in that phone's outline, with its own camera cut-out.
// Units: the case is 100 wide. Each camera part is [kind, x, y, w or r, h, corner].
export const L = {
  'iphone-pro': [['isl', 5, 5, 45, 45, 12], ['lens', 17, 16.5, 8.6], ['lens', 17, 38.5, 8.6], ['lens', 38, 27.5, 8.6], ['flash', 38.5, 11, 3], ['dot', 38.5, 44, 3]],
  'iphone-plateau': [['isl', 4, 4, 92, 36, 11], ['lens', 17, 14.5, 7.8], ['lens', 17, 31, 7.8], ['lens', 32, 22.7, 7.8], ['flash', 83, 14, 3], ['dot', 83, 30, 2.8]],
  'iphone-air': [['isl', 4, 5, 92, 18, 9], ['lens', 15, 14, 6.4], ['flash', 29, 14, 2.6]],
  'iphone-diagonal': [['isl', 5, 5, 41, 41, 11], ['lens', 16, 16, 8.2], ['lens', 35, 35, 8.2], ['flash', 35.5, 15, 3]],
  'iphone-pill': [['isl', 7, 5, 21, 42, 10.5], ['lens', 17.5, 15.5, 7.6], ['lens', 17.5, 36.5, 7.6], ['hole', 34, 13, 3.6], ['flash', 34, 13, 2.6]],
  'iphone-duo': [['isl', 5, 5, 39, 39, 10], ['lens', 15.5, 15.5, 7.8], ['lens', 15.5, 33.5, 7.8], ['flash', 33.5, 15, 3]],
  'iphone-x': [['isl', 7, 5, 16, 35, 8], ['lens', 15, 13.5, 6], ['lens', 15, 31.5, 6], ['flash', 15, 22.5, 2.2]],
  'iphone-single': [['isl', 5, 5, 22, 22, 7], ['lens', 16, 16, 6.6], ['hole', 33, 11, 3.4], ['flash', 33, 11, 2.4]],
  'galaxy-trio': [['ring', 14, 13, 6.4], ['ring', 14, 28.5, 6.4], ['ring', 14, 44, 6.4], ['hole', 27, 13, 3.2], ['flash', 27, 13, 2.2]],
  'galaxy-duo': [['ring', 14, 13, 6.6], ['ring', 14, 29, 6.6], ['hole', 27, 13, 3.2], ['flash', 27, 13, 2.2]],
  'galaxy-ultra': [['ring', 14, 12.5, 6.6], ['ring', 14, 28.5, 6.6], ['ring', 14, 44.5, 6.6], ['ring', 29, 20.5, 5], ['ring', 29, 36, 5], ['hole', 29, 8, 2.6], ['flash', 29, 8, 1.9]],
  'galaxy-pill': [['isl', 6, 5, 17, 48, 8.5], ['lens', 14.5, 13.5, 6], ['lens', 14.5, 29, 6], ['lens', 14.5, 44.5, 6], ['hole', 28, 12, 3.2], ['flash', 28, 12, 2.2]],
  'galaxy-pill-ultra': [['isl', 6, 5, 18, 50, 9], ['lens', 15, 14, 6.4], ['lens', 15, 30, 6.4], ['lens', 15, 46, 6.4], ['ring', 31, 21, 5.2], ['ring', 31, 37, 5.2], ['hole', 31, 8.5, 2.6], ['flash', 31, 8.5, 1.9]],
  'galaxy-block': [['isl', 5, 4, 30, 46, 7], ['lens', 15, 13.5, 6], ['lens', 15, 27, 6], ['lens', 15, 40.5, 6], ['flash', 27, 13.5, 2.4], ['dot', 27, 24, 2]],
  'pixel-visor': [['bar', 0, 13, 100, 17, 0], ['win', 14, 15.5, 34, 12, 6], ['lens', 23, 21.5, 4.8], ['lens', 38, 21.5, 4.8], ['flash', 72, 21.5, 2.4]],
  'pixel-visor3': [['bar', 0, 13, 100, 17, 0], ['win', 12, 15.5, 48, 12, 6], ['lens', 21, 21.5, 4.6], ['lens', 35, 21.5, 4.6], ['lens', 49, 21.5, 4.6], ['flash', 74, 21.5, 2.4]],
  'pixel-island': [['isl', 10, 9, 80, 18, 9], ['lens', 24, 18, 5.6], ['lens', 40, 18, 5.6], ['flash', 74, 18, 2.4]],
  'pixel-island3': [['isl', 10, 9, 80, 18, 9], ['lens', 22, 18, 5.4], ['lens', 36, 18, 5.4], ['lens', 50, 18, 5.4], ['flash', 70, 18, 2.2], ['dot', 79, 18, 2]],
  'pixel-flat': [['isl', 10, 10, 34, 12, 6], ['lens', 17, 16, 4.4], ['lens', 29, 16, 4.4], ['flash', 39, 16, 1.8]],
};
export const brandOf = (d) => (/Galaxy/.test(d) ? 'galaxy' : /Pixel/.test(d) ? 'pixel' : 'iphone');
/** Phone outline in mm (height, width) for the picture; models without published figures get their family's typical size */
export function outline(d, dims) {
  if (dims) return [dims[0], dims[1]];
  if (/mini/.test(d)) return [131.5, 64.2];
  if (/iPhone (X|XS|11 Pro)$/.test(d)) return [143.6, 70.9];
  if (/iPhone.*(Max|Plus)/.test(d)) return [160.8, 78.1];
  if (/iPhone/.test(d)) return [146.7, 71.5];
  if (/Galaxy (S2\d Ultra|Note 20 Ultra)/.test(d)) return [163.3, 78.1];
  if (/Galaxy (S2\d\+|S2\d FE|Note)/.test(d)) return [161.5, 76.4];
  if (/Galaxy A/.test(d)) return [161.5, 77.5];
  if (/Galaxy/.test(d)) return [147.0, 70.6];
  if (/Pixel.*XL|Pixel 8 Pro/.test(d)) return [162.8, 76.5];
  return [152.0, 72.0];
}
