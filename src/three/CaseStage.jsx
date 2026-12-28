import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useNear } from '../lib/hooks.js';

/**
 * A live 3D case. Loads three.js only when it is about to be seen and
 * falls back to the still image when WebGL is not available.
 */
const CaseStage = forwardRef(function CaseStage({ look, options, still, label, className = '', onFrame, onTouch, caseStyle, children }, ref) {
  const canvas = useRef(null);
  const stage = useRef(null);
  const latest = useRef(look);
  const [wrap, near] = useNear('250px');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  latest.current = look;

  useImperativeHandle(ref, () => ({ get stage() { return stage.current; } }), []);

  useEffect(() => {
    if (!near || stage.current || failed) return;
    let gone = false;
    (async () => {
      try {
        const { Stage } = await import('./stage.js');
        if (gone || stage.current) return;
        const s = new Stage(canvas.current, options);
        stage.current = s;
        await s.load();
        if (caseStyle) s.setStyle(caseStyle);
        await s.dress(latest.current);
        if (s.dead) return;
        s.start();
        setReady(true);
      } catch (e) {
        console.warn('3D view unavailable, showing the still image instead.', e);
        stage.current?.dispose(); stage.current = null;
        if (!gone) setFailed(true);
      }
    })();
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, failed]);

  useEffect(() => { const s = stage.current; if (!s || !ready) return; near ? s.start() : s.stop(); }, [near, ready]);
  useEffect(() => { if (stage.current) { stage.current.onFrame = onFrame; stage.current.onTouch = onTouch; } });
  useEffect(() => { if (ready && caseStyle) stage.current?.setStyle(caseStyle); }, [ready, caseStyle]);
  useEffect(() => () => { stage.current?.dispose(); stage.current = null; }, []);

  return (
    <div ref={wrap} className={`stage ${className}`} data-ready={ready || undefined}>
      {still && !ready && <img className="stage-still" src={still} alt="" />}
      {!failed && <canvas ref={canvas} role="img" aria-label={label} />}
      {children}
    </div>
  );
});
export default CaseStage;
