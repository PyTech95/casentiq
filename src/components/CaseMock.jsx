import { useId } from 'react';
import { cameraOf } from '../data/devices.js';
import { phones } from '../data/specs.js';

// Case drawn for the chosen phone: the product's print in that phone's outline, with its own camera cut-out.
// Units: the case is 100 wide. Each camera part is [kind, x, y, w or r, h, corner].
const L = {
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
const brandOf = (d) => (/Galaxy/.test(d) ? 'galaxy' : /Pixel/.test(d) ? 'pixel' : 'iphone');
const corner = { iphone: 15, galaxy: 11, pixel: 14 };

export default function CaseMock({ device, print, frame = '#22305e', body = '#c9ccd3', className, label }) {
  const id = useId().replace(/:/g, '');
  const cam = cameraOf(device), brand = brandOf(device);
  const dims = phones[device]?.dims;
  const H = Math.round(100 * (dims ? (dims[0] + 2.6) / (dims[1] + 2.4) : brand === 'pixel' ? 2.1 : 2.06) * 10) / 10;
  const R = /Ultra/.test(device) && brand === 'galaxy' && !/S2[56]/.test(device) ? 5 : corner[brand];
  const B = 2.6; // bumper width
  const parts = L[cam];
  const lens = (x, y, r, k) => (
    <g key={k}>
      <circle cx={x} cy={y} r={r + 0.7} fill="#000" opacity="0.25" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}m)`} />
      <circle cx={x} cy={y} r={r * 0.74} fill="#08090d" />
      <circle cx={x} cy={y} r={r * 0.56} fill={`url(#${id}g)`} />
      <circle cx={x - r * 0.2} cy={y - r * 0.22} r={r * 0.16} fill="#fff" opacity="0.55" />
    </g>
  );
  return (
    <svg className={className} viewBox={`-8 -6 116 ${H + 16}`} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}c`}><rect x={B} y={B} width={100 - 2 * B} height={H - 2 * B} rx={R - B} /></clipPath>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.04" /><stop offset="0.7" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.14" /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.18" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={body} /><stop offset="1" stopColor={body} /></linearGradient>
        <radialGradient id={`${id}m`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#f4f5f7" /><stop offset="0.55" stopColor="#9a9da5" /><stop offset="1" stopColor="#4a4c52" /></radialGradient>
        <radialGradient id={`${id}g`} cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor="#3b4a7a" /><stop offset="0.6" stopColor="#141a2e" /><stop offset="1" stopColor="#05060a" /></radialGradient>
        <radialGradient id={`${id}l`} cx="0.4" cy="0.4" r="0.6"><stop offset="0" stopColor="#fffbe8" /><stop offset="1" stopColor="#d8cfa6" /></radialGradient>
        <filter id={`${id}d`} x="-20%" y="-10%" width="140%" height="125%"><feDropShadow dx="1.2" dy="3" stdDeviation="2.6" floodColor="#000" floodOpacity="0.28" /></filter>
        <filter id={`${id}i`}><feDropShadow dx="0.3" dy="0.6" stdDeviation="0.6" floodColor="#000" floodOpacity="0.45" /></filter>
      </defs>
      <g filter={`url(#${id}d)`}>
        <rect width="100" height={H} rx={R} fill={frame} />
        {brand === 'iphone' ? <><rect x="99.4" y={H * 0.3} width="1.6" height={H * 0.13} rx="0.8" fill={frame} /><rect x="-1" y={H * 0.17} width="1.6" height={H * 0.05} rx="0.8" fill={frame} /><rect x="-1" y={H * 0.25} width="1.6" height={H * 0.09} rx="0.8" fill={frame} /><rect x="-1" y={H * 0.36} width="1.6" height={H * 0.09} rx="0.8" fill={frame} /></>
          : <><rect x="99.4" y={H * 0.2} width="1.6" height={H * 0.14} rx="0.8" fill={frame} /><rect x="99.4" y={H * 0.38} width="1.6" height={H * 0.07} rx="0.8" fill={frame} /></>}
      </g>
      <rect width="100" height={H} rx={R} fill={`url(#${id}f)`} />
      <image href={print} x={B} y={B} width={100 - 2 * B} height={H - 2 * B} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} />
      <rect x={B} y={B} width={100 - 2 * B} height={H - 2 * B} rx={R - B} fill={`url(#${id}s)`} />
      <rect x={B - 0.3} y={B - 0.3} width={100 - 2 * B + 0.6} height={H - 2 * B + 0.6} rx={R - B} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="0.6" />
      {parts.map(([k, x, y, w, h, r], i) => {
        if (k === 'isl' || k === 'bar') return (
          <g key={i}>
            {k === 'isl' && <rect x={x - 1.6} y={y - 1.6} width={w + 3.2} height={h + 3.2} rx={r + 1.6} fill={frame} filter={`url(#${id}i)`} />}
            <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}b)`} clipPath={k === 'bar' ? `url(#${id}c)` : undefined} />
            <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}s)`} clipPath={k === 'bar' ? `url(#${id}c)` : undefined} />
            <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth="0.5" clipPath={k === 'bar' ? `url(#${id}c)` : undefined} />
          </g>
        );
        if (k === 'win') return <rect key={i} x={x} y={y} width={w} height={h} rx={r} fill="#111318" />;
        if (k === 'ring') return <g key={i}><circle cx={x} cy={y} r={w + 1.6} fill={frame} filter={`url(#${id}i)`} /><circle cx={x} cy={y} r={w + 0.4} fill={`url(#${id}b)`} />{lens(x, y, w, 'l')}</g>;
        if (k === 'hole') return <g key={i}><circle cx={x} cy={y} r={w + 0.9} fill={frame} filter={`url(#${id}i)`} /><circle cx={x} cy={y} r={w} fill={`url(#${id}b)`} /></g>;
        if (k === 'lens') return lens(x, y, w, i);
        if (k === 'flash') return <circle key={i} cx={x} cy={y} r={w} fill={`url(#${id}l)`} stroke="#9c9478" strokeWidth="0.3" />;
        return <circle key={i} cx={x} cy={y} r={w} fill="#1b1d22" />;
      })}
    </svg>
  );
}
