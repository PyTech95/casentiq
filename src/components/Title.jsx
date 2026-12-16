import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { reduced } from '../lib/hooks.js';

const out = [0.16, 1, 0.3, 1];

/** Section heading: words rise into place, going from a thin weight to the normal one */
export function Title({ children, className }) {
  return (
    <motion.h2 className={className} aria-label={children} initial="off" whileInView="on" viewport={{ once: true, amount: 0.6 }} transition={{ staggerChildren: 0.07 }}>
      {children.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true"><span className="clip"><motion.span variants={{ off: { y: '105%', fontWeight: 200 }, on: { y: '0%', fontWeight: 500 } }} transition={{ duration: 0.9, ease: out }}>{w}</motion.span></span>{' '}</span>
      ))}
    </motion.h2>
  );
}

const Letters = ({ text, from = 0 }) =>
  [...text].map((ch, i) => (
    <span key={i} className="clip" data-ch={ch}>
      <motion.span data-letter initial={{ y: '108%', rotate: 9, fontWeight: 150 }} animate={{ y: '0%', rotate: 0, fontWeight: 500 }} exit={{ y: '-108%', rotate: -6, transition: { duration: 0.32, delay: i * 0.025, ease: [0.6, 0, 0.8, 0.2] } }} transition={{ duration: 0.95, delay: from + i * 0.04, ease: out }}>{ch}</motion.span>
    </span>
  ));

/** Hero headline: letters rise in one by one. With every new print the last word swaps and a thin ripple runs through the rest. */
export function HeroTitle({ word, turn }) {
  const root = useRef(null);
  useEffect(() => {
    if (!turn || reduced()) return;
    root.current.querySelectorAll('.steady [data-letter]').forEach((el, i) =>
      el.animate([{ fontWeight: 500 }, { fontWeight: 180 }, { fontWeight: 500 }], { duration: 900, delay: i * 38, easing: 'ease-in-out' })
    );
  }, [turn]);
  return (
    <h1 className="hero-title" aria-label="Your phone’s best side">
      <span ref={root} aria-hidden="true">
        <span className="line steady"><Letters text="Your" from={0.1} />&nbsp;<Letters text="phone’s" from={0.24} /></span>
        <span className="line"><span className="steady"><Letters text="best" from={0.42} />&nbsp;</span>
          <AnimatePresence mode="wait"><motion.span key={word} className="swap"><Letters text={word} from={turn ? 0.05 : 0.58} /></motion.span></AnimatePresence>
        </span>
      </span>
    </h1>
  );
}
