/**
 * A faint plate behind the page. Static on purpose: scrubbing a transform on a full-screen fixed layer under
 * the fixed header and tab bar made them flicker and vanish on phones, for no gain a reader would notice.
 */
export default function PageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.13] bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url(/Images/art/hero-poster.webp)' }}
    />
  );
}
