/**
 * The hand-made layer: a wobbly marker line and short notes in the margins, as if the person who built
 * the site had scribbled on it. Hand-drawn on purpose, so the lines are not quite straight. Decorative,
 * so it is hidden from assistive technology; anything that matters is also in the page text.
 */

import { useEffect, useRef } from 'react';

/** Marks the element once it is on screen, so its strokes draw when someone can see them. */
function useDrawOnView() {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      node.setAttribute('data-drawn', '');
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.setAttribute('data-drawn', '');
        observer.disconnect();
      },
      { threshold: 0.6 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return ref;
}

// Paths are in a 100x20 box, drawn by eye so no two ever match.
const UNDERLINE = 'M2 13 C 14 6, 24 16, 38 10 S 62 5, 74 11 S 92 8, 98 6';
// Each arrow hangs off the words on the side it points to, so the note is placed by its words and the
// tip lands a few pixels from whatever it means. `box` is the drawing area, `place` where it sits.
const ARROWS = {
  right: { box: '0 0 64 32', line: 'M3 19 C 18 8, 40 8, 58 17', head: 'M50 8 L59 17 L48 25', place: 'left-full ml-1 top-1/2 -translate-y-1/2 h-8 w-16' },
  left: { box: '0 0 64 32', line: 'M61 19 C 46 8, 24 8, 6 17', head: 'M14 8 L5 17 L16 25', place: 'right-full mr-1 top-1/2 -translate-y-1/2 h-8 w-16' },
  down: { box: '0 0 32 56', line: 'M17 3 C 8 17, 24 31, 16 47', head: 'M8 39 L16 49 L25 37', place: 'top-full mt-1 left-1/2 -translate-x-1/2 h-14 w-8' },
};

export function MarkerUnderline({ className = '', delay = 0.6 }) {
  const ref = useDrawOnView();
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 100 20"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-[-2%] -bottom-[0.28em] h-[0.5em] w-[104%] overflow-visible text-ember ${className}`}
      style={{ '--marker-delay': `${delay}s` }}
    >
      <path d={UNDERLINE} pathLength="1" className="marker-stroke" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * A short handwritten note. `arrow` is the side it points to (`right`, `left` or `down`), or null for the
 * words alone. Place the note by its words: the arrow reaches out from the edge that faces its target.
 */
export function HandNote({ children, arrow = null, rotate = -4, delay = 1.2, className = '' }) {
  const shape = arrow ? ARROWS[arrow] : null;
  const ref = useDrawOnView();
  return (
    <span ref={ref} aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <span className="relative inline-block" style={{ transform: `rotate(${rotate}deg)` }}>
        <span className="hand block whitespace-nowrap">{children}</span>
        {shape ? (
          <svg viewBox={shape.box} className={`absolute overflow-visible text-ember ${shape.place}`} style={{ '--marker-delay': `${delay}s` }}>
            <path d={shape.line} pathLength="1" className="marker-stroke" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <path d={shape.head} pathLength="1" className="marker-stroke" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ '--marker-delay': `${delay + 0.5}s` }} />
          </svg>
        ) : null}
      </span>
    </span>
  );
}
