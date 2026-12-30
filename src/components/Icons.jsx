const S = ({ children, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const Bag = (p) => <S {...p}><path d="M5 8h14l1 12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" /><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500" /></S>;
export const Search = (p) => <S {...p}><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></S>;
export const Menu = (p) => <S {...p}><path d="M4 8h16M4 16h16" /></S>;
export const Close = (p) => <S {...p}><path d="m6 6 12 12M18 6 6 18" /></S>;
export const Plus = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const Minus = (p) => <S {...p}><path d="M5 12h14" /></S>;
export const Heart = ({ on, ...p }) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7.300 4.200 4.200 0 0 1 20 9.200C20 15 12 20 12 20Z" /></svg>
);
export const Spin = (p) => <S {...p}><path d="M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5" /></S>;
export const Dice = (p) => <S {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01M12 12h.01" strokeWidth="2.600" /></S>;
export const Arrow = (p) => <S {...p}><path d="M5 12h14M13 6l6 6-6 6" /></S>;
