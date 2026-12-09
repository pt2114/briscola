import React, { useEffect, useRef } from 'react';

// HTML owns input, focus and semantics. Three owns the physical table and cards.
// Loading the renderer is optional: a failed import/context leaves the HTML game intact.
export default function TableScene({ gameId }) {
  const mount = useRef(null);
  useEffect(() => {
    let cancelled = false, dispose;
    import('./tableRenderer.js').then(({ createTableScene }) => {
      if (!cancelled) dispose = createTableScene(mount.current);
    }).catch(() => {});
    return () => { cancelled = true; dispose?.(); };
  }, [gameId]);
  return <div className="table-scene" ref={mount} aria-hidden="true" />;
}
