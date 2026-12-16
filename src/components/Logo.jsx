import { useId } from 'react';
import { motion } from 'motion/react';

/* The client's CQ logo, redrawn as vector from the approved picture so it stays sharp at any size.
   To change the logo later, replace the shapes in this one file (and public/favicon.svg). */
const C = 'M1253 972L1206 937C1143 1019 1089 1077 992 1121C665 1269 343 1020 343 676C343 581 362 490 410 407C480 287 587 213 724 197C901 176 1046 292 1126 442L1246 343C1120 178 885 115 685 141C513 163 359 251 260 394C191 492 161 599 164 718C173 1132 637 1334 1004 1189C1120 1143 1184 1073 1253 972Z';
const Q = 'M771 1120A509 453 0 1 1 1617 1293L1549 1231A362 395 0 1 0 921 1103ZM889 1283A509 453 0 0 0 1437 1395L1389 1349A362 395 0 0 1 1005 1248ZM1262 1168H1428L1778 1488H1622Z';
const letters = [
  'M403 389C340 440 290 448 233 440C7 401 21 77 262 66C323 64 353 81 405 110L377 151C340 123 323 110 275 108C118 101 73 333 223 391C290 418 335 393 385 351Z',
  'M682 72H706L867 434H811L764 336H614L569 434H520ZM690 162L636 294H745Z',
  'M1009 353L981 392C1029 431 1072 450 1136 440C1175 433 1206 414 1223 377C1281 245 1088 229 1058 183C1028 136 1087 92 1142 114C1162 122 1172 133 1189 147L1218 106C1166 75 1126 51 1062 77C1033 88 1009 107 1000 138C964 259 1136 259 1171 316C1203 367 1134 421 1071 397C1050 389 1026 367 1009 353Z',
  'M1380 76V434H1600V392H1438V270H1577V226H1438V118H1596V76Z',
  'M1756 434V76H1788L2018 334V76H2065V434H2036L1806 176V434Z',
  'M2211 77H2482V120H2376V434H2322V120H2211Z',
  'M2632 76H2682V434H2632Z',
  'M2831 254A196 188 0 1 1 3223 254A196 188 0 1 1 2831 254ZM2887 254A140 144 0 1 0 3167 254A140 144 0 1 0 2887 254ZM3131 415L3176 462H3244L3171 388Z',
];
const out = [0.16, 1, 0.3, 1];

export function Monogram({ className = '', view = false }) {
  const id = useId();
  const go = view ? { initial: 'off', whileInView: 'on', viewport: { once: true, amount: 0.5 } } : { initial: 'off', animate: 'on' };
  return (
    <motion.svg className={className} viewBox="100 80 1740 1460" aria-hidden="true" {...go}>
      <defs>
        <linearGradient id={`${id}g`} x1=".2" y1="0" x2=".45" y2="1"><stop offset="0" stopColor="#fdf3cf" /><stop offset=".28" stopColor="#f0d194" /><stop offset=".6" stopColor="#cf9b4d" /><stop offset="1" stopColor="#a8752c" /></linearGradient>
        <linearGradient id={`${id}s`} x1=".6" y1="0" x2=".4" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#c9cacf" /><stop offset="1" stopColor="#85868c" /></linearGradient>
      </defs>
      <motion.path d={C} fill={`url(#${id}g)`} variants={{ off: { x: -260, opacity: 0 }, on: { x: 0, opacity: 1 } }} transition={{ duration: 0.9, ease: out }} />
      <motion.path d={Q} fill={`url(#${id}s)`} variants={{ off: { x: 260, opacity: 0 }, on: { x: 0, opacity: 1 } }} transition={{ duration: 0.9, delay: 0.12, ease: out }} />
    </motion.svg>
  );
}

export function Wordmark({ className = '', metal = false }) {
  const id = useId();
  return (
    <motion.svg className={className} viewBox="55 50 3200 420" aria-hidden="true" initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.06 }}>
      <defs>
        {metal ? (
          <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="2560" y1="40" x2="3000" y2="480"><stop offset="0" stopColor="#f4f4f6" /><stop offset=".3" stopColor="#f1e4c6" /><stop offset="1" stopColor="#c48e3f" /></linearGradient>
        ) : (
          <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="2840" y1="60" x2="3200" y2="470"><stop offset="0" stopColor="#b07a2c" /><stop offset="1" stopColor="#7d5013" /></linearGradient>
        )}
      </defs>
      {letters.map((d, i) => (
        <motion.path key={i} d={d} fillRule={i === 1 ? 'evenodd' : 'nonzero'} fill={metal || i === 7 ? `url(#${id}w)` : 'currentColor'} variants={{ off: { y: 300, opacity: 0 }, on: { y: 0, opacity: 1 } }} transition={{ duration: 0.8, ease: out }} />
      ))}
    </motion.svg>
  );
}

export const HeaderLogo = () => (
  <span className="logo"><span className="logo-tile"><Monogram /></span><Wordmark className="logo-word" /></span>
);

export const FooterLogo = () => (
  <div className="lockup" role="img" aria-label="Casentiq, premium phone cases">
    <Monogram className="lockup-mark" view />
    <Wordmark className="lockup-word" metal />
    <p><i /><span>Premium phone cases</span><i /></p>
  </div>
);
