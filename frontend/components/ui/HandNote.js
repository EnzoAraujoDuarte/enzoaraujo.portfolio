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
const ARROWS = {
  // Curls down and to the right, ending in a small head.
  'down-right': { box: '0 0 60 60', line: 'M4 6 C 14 4, 40 8, 48 40', head: 'M40 33 L48 42 L53 30' },
  // Curls down and to the left.
  'down-left': { box: '0 0 60 60', line: 'M56 6 C 46 4, 20 8, 12 40', head: 'M20 33 L12 42 L7 30' },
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

/** A short handwritten note with an arrow. `arrow` says which way the arrow curls, or null for the words alone. */
export function HandNote({ children, arrow = 'down-right', rotate = -4, delay = 1.2, className = '' }) {
  const shape = arrow ? ARROWS[arrow] : null;
  const ref = useDrawOnView();
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <span className="block font-hand text-xl leading-none text-bone/90 tablet:text-2xl">{children}</span>
      {shape ? (
      <svg
        viewBox={shape.box}
        className={`mt-1 h-10 w-10 overflow-visible text-ember ${arrow === 'down-left' ? 'ml-auto' : ''}`}
        style={{ '--marker-delay': `${delay}s` }}
      >
        <path d={shape.line} pathLength="1" className="marker-stroke" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d={shape.head} pathLength="1" className="marker-stroke" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ '--marker-delay': `${delay + 0.5}s` }} />
      </svg>
      ) : null}
    </span>
  );
}
