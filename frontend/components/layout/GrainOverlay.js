/**
 * Real 35mm grain over the flat ink surfaces. The tile is measurably seamless,
 * so a plain repeat has no visible edge; a generated feTurbulence never quite
 * gets the clumping right.
 *
 * Only on devices with a real pointer. A full-screen layer that blends with the page, painted above the
 * fixed header and tab bar, makes phone GPUs drop those fixed bars, and a phone screen gains nothing from it.
 */
export default function GrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] hidden opacity-[0.05] mix-blend-overlay [@media(hover:hover)_and_(pointer:fine)]:block"
      style={{
        backgroundImage: 'url(/Images/art/grain-256.png)',
        backgroundRepeat: 'repeat',
        backgroundSize: '256px 256px',
      }}
    />
  );
}
