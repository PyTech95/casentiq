// Phones we make cases for, newest first in each brand. iPhone from X up, Pixel from 8 up, Galaxy S20 up plus Note 20 and A series.
export const devices = {
  iPhone: ['iPhone 18 Pro Max', 'iPhone 18 Pro', 'iPhone Air', 'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone 17', 'iPhone 17e', 'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16', 'iPhone 16e',
    'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14', 'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
    'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini', 'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X'],
  'Galaxy S': ['Galaxy S26 Ultra', 'Galaxy S26+', 'Galaxy S26', 'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25', 'Galaxy S25 Edge', 'Galaxy S25 FE', 'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
    'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE', 'Galaxy S22 Ultra', 'Galaxy S22+', 'Galaxy S22', 'Galaxy S21 Ultra', 'Galaxy S21+', 'Galaxy S21', 'Galaxy S21 FE', 'Galaxy S20 Ultra', 'Galaxy S20+', 'Galaxy S20', 'Galaxy S20 FE'],
  'Galaxy Note and A': ['Galaxy Note 20 Ultra', 'Galaxy Note 20', 'Galaxy A57', 'Galaxy A56', 'Galaxy A55', 'Galaxy A37', 'Galaxy A36', 'Galaxy A35'],
  Pixel: ['Pixel 11 Pro XL', 'Pixel 11 Pro', 'Pixel 11', 'Pixel 10 Pro XL', 'Pixel 10 Pro', 'Pixel 10', 'Pixel 10a', 'Pixel 9 Pro XL', 'Pixel 9 Pro', 'Pixel 9', 'Pixel 9a', 'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a'],
};

/** The camera layout on the back of each phone, used to draw the case for the phone the shopper picks */
export function cameraOf(d) {
  const rules = [
    [/iPhone (17|18) Pro/, 'iphone-plateau'], [/iPhone Air/, 'iphone-air'], [/iPhone 1[1-6] Pro/, 'iphone-pro'],
    [/iPhone 1[67]e/, 'iphone-single'], [/iPhone (16|17)/, 'iphone-pill'], [/iPhone 1[345]/, 'iphone-diagonal'], [/iPhone 1[12]/, 'iphone-duo'],
    [/iPhone XR/, 'iphone-single'], [/iPhone X/, 'iphone-x'],
    [/Galaxy S26 Ultra/, 'galaxy-pill-ultra'], [/Galaxy S26/, 'galaxy-pill'], [/Galaxy S2[2-5] Ultra/, 'galaxy-ultra'], [/Galaxy S25 Edge/, 'galaxy-duo'],
    [/Galaxy (S2[01]|Note)/, 'galaxy-block'], [/Galaxy/, 'galaxy-trio'],
    [/Pixel 8 Pro/, 'pixel-visor3'], [/Pixel 8/, 'pixel-visor'], [/Pixel \d+a/, 'pixel-flat'], [/Pixel \d+ Pro/, 'pixel-island3'], [/Pixel/, 'pixel-island'],
  ];
  return rules.find(([r]) => r.test(d))?.[1] ?? 'iphone-pro';
}
/** Layouts that look like the phone in the product photos, so the photos can lead */
export const PHOTO_LIKE = ['iphone-pro', 'iphone-plateau'];
