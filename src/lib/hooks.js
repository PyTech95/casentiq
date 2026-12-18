import { useEffect, useRef, useState } from 'react';

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const today = () => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

/** true while the element is near the viewport; `once` keeps it true after the first hit */
export function useNear(margin = '200px', once = false) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          if (once) io.disconnect();
        } else if (!once) setNear(false);
      },
      { rootMargin: margin }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [margin, once]);
  return [ref, near];
}

/** Keep focus inside an open dialog, close on Escape, and give focus back afterwards.
 *  Dialogs can stack (a page opened from the product window): only the top one answers keys. */
const stack = [];
export function useDialog(open, close) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const el = ref.current;
    const me = {};
    stack.push(me);
    el?.focus({ preventScroll: true });
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (stack.at(-1) !== me) return;
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !el) return;
      const f = [...el.querySelectorAll('button:not([disabled]),a[href],input,select')].filter((n) => n.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === el)) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(me), 1);
      if (!stack.length) document.documentElement.style.overflow = '';
      before?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return ref;
}
