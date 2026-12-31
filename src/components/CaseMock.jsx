import { useEffect, useState } from 'react';

/** The case on the chosen phone: a studio render made in the browser (three.js loads only when needed) */
export default function CaseMock({ device, print, frame, body, className = '', label, size = 900 }) {
  const [url, setUrl] = useState(null);
  const [shownFor, setShownFor] = useState(null);
  useEffect(() => {
    let gone = false;
    import('../three/phonecase.js').then(({ renderCase }) => renderCase({ device, print, frame, body, size })).then((u) => { if (!gone) { setUrl(u); setShownFor(device); } }).catch(() => {});
    return () => { gone = true; };
  }, [device, print, frame, body, size]);
  return (
    <span className={`mock ${className}`} data-busy={shownFor !== device || undefined}>
      {url ? <img src={url} alt={label ?? ''} draggable="false" /> : <span className="mock-wait" />}
    </span>
  );
}
