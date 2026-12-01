/**
 * What passes between Gambiarra, the hero mascot, and the hero background. They
 * live in different bundles (the background loads lazily with three.js), so
 * they talk through window events instead of importing each other.
 */
export const FIXER_BREAK_EVENT = 'fixer:break';
export const FIXER_FIX_EVENT = 'fixer:fix';

// Fixes needed to reach each level. Level 1 is where everybody starts.
export const FIXER_XP_STEPS = [0, 3, 8, 15];

export const FIXER_STORAGE_KEY = 'fixer:xp';

export function levelForXp(xp) {
  let level = 1;
  FIXER_XP_STEPS.forEach((step, index) => {
    if (xp >= step) level = index + 1;
  });
  return level;
}

/**
 * Per level: the colour of the sparks that fly when he is touched, and where
 * the eyes are in the artwork. Every value is a percentage of the 896x1200
 * artwork so it holds at any rendered size. `x/y/w/h` is the iris cut-out,
 * `cx/cy/lidW/lidH` the eyelid that closes over it. Level 4 has a single eye:
 * the other one sits behind his monocle.
 */
export const FIXER_LEVELS = [
  {
    id: 1,
    spark: '#ffb347',
    eyes: [
      { x: 41.41, y: 25.33, w: 4.91, h: 3.67, cx: 43.86, cy: 27.17, lidW: 7.53, lidH: 4.12, skin: '#daa98d' },
      { x: 53.68, y: 25.33, w: 4.91, h: 3.67, cx: 56.14, cy: 27.17, lidW: 7.53, lidH: 4.12, skin: '#dda78d' },
    ],
  },
  {
    id: 2,
    spark: '#ffd9a0',
    eyes: [
      { x: 42.19, y: 25.58, w: 4.91, h: 3.67, cx: 44.7, cy: 27.47, lidW: 7.53, lidH: 4.12, skin: '#d69d80' },
      { x: 52.9, y: 25.58, w: 4.91, h: 3.67, cx: 55.39, cy: 27.46, lidW: 7.53, lidH: 4.12, skin: '#c88f75' },
    ],
  },
  {
    id: 3,
    spark: '#5dff8a',
    eyes: [
      { x: 42.19, y: 26.42, w: 5.13, h: 3.83, cx: 44.75, cy: 28.33, lidW: 8.04, lidH: 4.4, skin: '#d39d7f' },
      { x: 52.57, y: 26.42, w: 5.13, h: 3.83, cx: 55.13, cy: 28.33, lidW: 8.04, lidH: 4.4, skin: '#c89075' },
    ],
  },
  {
    id: 4,
    spark: '#ffd76a',
    eyes: [
      { x: 42.19, y: 24.75, w: 5.13, h: 3.83, cx: 44.75, cy: 26.67, lidW: 8.04, lidH: 4.4, skin: '#d4a28a' },
    ],
  },
];
