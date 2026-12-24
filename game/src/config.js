// Sundrift Vale — shared constants and palette for every module.
export const WORLD = { width: 3600, height: 2600 };
export const DAY_LENGTH = 300; // seconds for one full day and night
export const PLAYER = {
  walkSpeed: 235,
  sprintSpeed: 345,
  horseSpeed: 470,
  boatSpeed: 320,
  radius: 17,
  maxHearts: 6,
};
export const PALETTE = {
  ink: '#22303c',
  parchment: '#f4e8d4',
  gold: '#e9b44c',
  amber: '#c97b2d',
  grass: '#79a85b',
  grassDark: '#5d8a46',
  pine: '#2f6b4f',
  pineDark: '#21513c',
  sand: '#e6cf9a',
  snow: '#eef3f6',
  water: '#3d7ea6',
  waterDeep: '#2c5f82',
  road: '#cbb27f',
  roadEdge: '#a98f5e',
  roofRed: '#b5503c',
  roofBlue: '#43648c',
  stone: '#9aa3a8',
  wood: '#8a5a36',
  heart: '#d94f5c',
};
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export function angleLerp(a, b, t) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
// Small deterministic random generator so every visit grows the same vale.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function formatClock(dayTime) {
  const hours = Math.floor(dayTime * 24) % 24;
  const minutes = Math.floor((dayTime * 24 * 60) % 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
