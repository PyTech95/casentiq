// Product list for the demo. Swap names, prices and images here.
// Images live in src/assets/shots as <id>_a.webp (front) and <id>_b.webp (angled).
const shots = import.meta.glob('../assets/shots/*.webp', { eager: true, import: 'default' });
const arts = import.meta.glob('../assets/art/*.webp', { eager: true, import: 'default' });
const thumbs = import.meta.glob('../assets/thumb/*.webp', { eager: true, import: 'default' });

export const shot = (id, view = 'a') => shots[`../assets/shots/${id}_${view}.webp`];
export const art = (id) => arts[`../assets/art/${id}.webp`];
export const thumb = (id) => thumbs[`../assets/thumb/${id}.webp`];

export const products = [
  {"id": "strawberry", "name": "Strawberry Gingham", "kind": "case", "set": "Garden", "usd": 20, "bg": "#ffc2cb", "frame": "#d8343f", "blurb": "Painted strawberries sitting in the open squares of a pink check.", "art": "strawberry", "body": "#f3d6dc"},
  {"id": "wildflower", "name": "Wildflower Press", "kind": "case", "set": "Garden", "usd": 17, "bg": "#bfe3c6", "frame": "#3f7d5c", "blurb": "Lavender, tulips and berries, scattered the way they fall out of a book.", "art": "wildflower", "body": "#d9e2da"},
  {"id": "poppy", "name": "Poppy Field", "kind": "case", "set": "Garden", "usd": 20, "bg": "#ffb59d", "frame": "#1f3f7a", "blurb": "A tall stand of poppies under an open blue sky.", "art": "poppy", "body": "#c9d3e6"},
  {"id": "daisy", "name": "Daisy Pile", "kind": "case", "set": "Garden", "usd": 17, "bg": "#ffe27a", "frame": "#6d55c4", "blurb": "Daisies heaped on lilac until there is barely any lilac left.", "art": "daisy", "body": "#ddd6f2"},
  {"id": "indigo", "name": "Indigo Birds", "kind": "case", "set": "Garden", "usd": 17, "bg": "#b9ccf7", "frame": "#1f3fa0", "blurb": "Songbirds and tulips in one ink, set out like a hand-blocked cloth.", "art": "indigo", "body": "#c9d3e6"},
  {"id": "lemon", "name": "Lemon Tile", "kind": "case", "set": "Garden", "usd": 17, "bg": "#ffe78f", "frame": "#f4b51e", "blurb": "Lemons and blossom dropped over blue kitchen tiles.", "art": "lemon", "body": "#e6e9f0"},
  {"id": "mushroom", "name": "Mushroom Patch", "kind": "case", "set": "Garden", "usd": 17, "bg": "#a9dcc0", "frame": "#d9452f", "blurb": "Spotted toadstools in four colours, with ferns between them.", "art": "mushroom", "body": "#dfe8e0"},
  {"id": "dot", "name": "Cocoa Dot", "kind": "case", "set": "Patterns", "usd": 15, "bg": "#e9d3f5", "frame": "#5a2236", "blurb": "Small cocoa dots on soft pink. Goes with everything you own.", "art": "dot", "body": "#f3d6dc"},
  {"id": "stripe", "name": "Cabana Stripe", "kind": "case", "set": "Patterns", "usd": 15, "bg": "#a8cdf7", "frame": "#ff7a48", "blurb": "Wide blue deckchair stripes with a thin line of orange.", "art": "stripe", "body": "#e6e9f0"},
  {"id": "ribbon", "name": "Ribbon Lattice", "kind": "case", "set": "Patterns", "usd": 17, "bg": "#ffd0db", "frame": "#e0708d", "blurb": "Pink and blue bows tied at every crossing of a ribbon trellis.", "art": "ribbon", "body": "#d8e0f0"},
  {"id": "checker", "name": "Soft Checker", "kind": "case", "set": "Patterns", "usd": 15, "bg": "#ffc49a", "frame": "#b8371a", "blurb": "A checkerboard that has been left in the sun and started to melt.", "art": "checker", "body": "#f0e2c8"},
  {"id": "retro", "name": "Retro Arc", "kind": "case", "set": "Patterns", "usd": 16, "bg": "#8fd3c6", "frame": "#1f5c7a", "blurb": "Five bands of colour that run down one side and turn the corner.", "art": "retro", "body": "#e8dcc6"},
  {"id": "quilt", "name": "Sunday Quilt", "kind": "case", "set": "Patterns", "usd": 20, "bg": "#ffd76e", "frame": "#2d3f8f", "blurb": "A whole patchwork quilt, stitching included, at phone size.", "art": "quilt", "body": "#e6e9f0"},
  {"id": "terrazzo", "name": "Terrazzo Chip", "kind": "case", "set": "Patterns", "usd": 16, "bg": "#cfc0f2", "frame": "#1f2c6b", "blurb": "Chips of coral, navy and mint, polished flat.", "art": "terrazzo", "body": "#e6e9f0"},
  {"id": "bauble", "name": "Bauble Row", "kind": "case", "set": "Holiday", "usd": 20, "bg": "#f7b2bd", "frame": "#1d6a4f", "blurb": "Glass baubles hung on gold thread at six different heights.", "art": "bauble", "body": "#f0dfe2"},
  {"id": "pines", "name": "Snowy Pines", "kind": "case", "set": "Holiday", "usd": 17, "bg": "#aebcf5", "frame": "#1d2a6b", "blurb": "A lit cabin, a low moon and fresh snow on the pines.", "art": "pines", "body": "#c9d3e6"},
  {"id": "tartan", "name": "Winter Tartan", "kind": "case", "set": "Holiday", "usd": 16, "bg": "#b5d6c3", "frame": "#12402f", "blurb": "Red and forest green, woven with one fine yellow line.", "art": "tartan", "body": "#cfd3d6"},
  {"id": "fairisle", "name": "Fair Isle", "kind": "case", "set": "Holiday", "usd": 17, "bg": "#ffb8b0", "frame": "#b92c3a", "blurb": "Snowflakes, hearts and trees, knitted stitch by stitch.", "art": "fairisle", "body": "#c9d3e6"},
  {"id": "moth", "name": "Moonlit Moths", "kind": "case", "set": "Animals and sky", "usd": 20, "bg": "#f7c98a", "frame": "#120f30", "blurb": "Big patterned moths out after dark, with stars behind them.", "art": "moth", "body": "#3a3a52"},
  {"id": "koi", "name": "Koi Pond", "kind": "case", "set": "Animals and sky", "usd": 20, "bg": "#8ad7d6", "frame": "#f0532d", "blurb": "Three koi crossing a teal pond between the lily pads.", "art": "koi", "body": "#cfe0e0"},
  {"id": "cat", "name": "Cat Nap", "kind": "case", "set": "Animals and sky", "usd": 17, "bg": "#ffcf9e", "frame": "#3a3550", "blurb": "Four cats, all asleep, none of them sorry.", "art": "cat", "body": "#f0e2c8"},
  {"id": "celestial", "name": "Sun and Moon", "kind": "case", "set": "Animals and sky", "usd": 17, "bg": "#9fb2f2", "frame": "#e0a83a", "blurb": "Gold suns, crescent moons and the odd ringed planet.", "art": "celestial", "body": "#3a3f5c"},
  {"id": "desert", "name": "Desert Dusk", "kind": "case", "set": "Animals and sky", "usd": 20, "bg": "#ffa98a", "frame": "#7d3259", "blurb": "The last ten minutes of a desert sunset, cactus flowers open.", "art": "desert", "body": "#f0d8c8"},
  {"id": "cleardaisy", "name": "Clear Daisies", "kind": "case", "set": "Clear", "usd": 17, "bg": "#d5ecc9", "frame": "#ffffff", "blurb": "Loose daisies on a see-through shell, so your phone's colour joins in.", "clear": true},
  {"id": "clear", "name": "Crystal Clear", "kind": "case", "set": "Clear", "usd": 15, "bg": "#d3def9", "frame": "#ffffff", "blurb": "Nothing on it but the magnet ring. Shows the phone you chose.", "clear": true},
  {"id": "w-stripe", "name": "Cabana Stripe Wallet", "kind": "wallet", "set": "Wallets", "usd": 12, "bg": "#ffc9ae", "frame": "#ff7a48", "blurb": "Holds your cards behind a blue and orange stripe."},
  {"id": "w-dot", "name": "Cocoa Dot Wallet", "kind": "wallet", "set": "Wallets", "usd": 11, "bg": "#f7d9b8", "frame": "#5a2236", "blurb": "The Cocoa Dot print, wallet sized."},
  {"id": "w-confetti", "name": "Confetti Dot Wallet", "kind": "wallet", "set": "Wallets", "usd": 12, "bg": "#bfe6dd", "frame": "#3f7fd8", "blurb": "Six colours of dot on white. Cheers up any plain case."},
  {"id": "w-strawberry", "name": "Strawberry Wallet", "kind": "wallet", "set": "Wallets", "usd": 12, "bg": "#d4edc0", "frame": "#d8343f", "blurb": "Strawberry Gingham for the back of your case."},
  {"id": "w-indigo", "name": "Indigo Birds Wallet", "kind": "wallet", "set": "Wallets", "usd": 12, "bg": "#ffdf8c", "frame": "#1f3fa0", "blurb": "Indigo Birds, cropped close."},
  {"id": "w-cobalt", "name": "Cobalt Wallet", "kind": "wallet", "set": "Wallets", "usd": 11, "bg": "#ffbccb", "frame": "#1a2f9c", "blurb": "Plain cobalt with a soft pebbled finish."},
  {"id": "g-clear", "name": "Clear Glass", "kind": "glass", "set": "Screen protectors", "usd": 10, "bg": "#c4dcfb", "frame": null, "blurb": "A clear glass sheet that keeps the screen looking like the screen."},
  {"id": "g-matte", "name": "Matte Glass", "kind": "glass", "set": "Screen protectors", "usd": 11, "bg": "#ffd9c2", "frame": null, "blurb": "Takes the glare off, and fingerprints with it."},
  {"id": "g-privacy", "name": "Privacy Glass", "kind": "glass", "set": "Screen protectors", "usd": 12, "bg": "#d9cdf7", "frame": null, "blurb": "Clear from the front, dark from the side."},
  {"id": "g-camera", "name": "Camera Lens Glass", "kind": "glass", "set": "Screen protectors", "usd": 10, "bg": "#ffe08a", "frame": "#f2653a", "blurb": "Three ringed glass covers, one for each lens."},
];

export const byId = Object.fromEntries(products.map((p) => [p.id, p]));
export const printed = products.filter((p) => p.art);
export const filters = ['All', 'Garden', 'Patterns', 'Holiday', 'Animals and sky', 'Clear', 'Wallets', 'Screen protectors'];
