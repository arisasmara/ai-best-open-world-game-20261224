// The vale itself: landmarks, roads, water, forests and solid things.
// Everything is placed by hand or by a seeded scatter, so the map the
// player opens always matches the ground they walk on.
import { WORLD, seededRandom, distance } from './config.js';

export const LAKE = { x: 2380, y: 1280, rx: 560, ry: 400 };
export const BRIDGE = { x1: 1820, y1: 1210, x2: 2940, y2: 1350, width: 92 };
export const OASIS = { x: 3120, y: 2180, rx: 210, ry: 120 };

export const LANDMARKS = [
  { id: 'village', name: 'Sundrift Village', x: 760, y: 1520, icon: '⌂', blurb: 'Home of Elder Mara and the lantern festival.' },
  { id: 'stable', name: 'Nine Roads Stable', x: 1030, y: 1660, icon: '♞', blurb: 'Borrow a horse here. Horses love open roads.' },
  { id: 'windmill', name: 'Miller’s Windmill', x: 1450, y: 820, icon: '✦', blurb: 'Old Tomas grinds grain and gossip alike.' },
  { id: 'castle', name: 'Watchtower of Bells', x: 1880, y: 430, icon: '♜', blurb: 'Its bell once warned the whole vale.' },
  { id: 'cave', name: 'Crystal Cave', x: 360, y: 720, icon: '◆', blurb: 'Shards glow in the dark mouth of the hill.' },
  { id: 'bridge', name: 'Lantern Bridge', x: 2380, y: 1280, icon: '═', blurb: 'The only dry road across Mirror Lake.' },
  { id: 'lighthouse', name: 'Mirror Lake Lighthouse', x: 3080, y: 1180, icon: '☀', blurb: 'Keeper Ines keeps the east light burning.' },
  { id: 'ruins', name: 'Ruins of the First Road', x: 3050, y: 470, icon: '♟', blurb: 'Something old and stony sleeps here.' },
  { id: 'harbor', name: 'Fisher’s Harbor', x: 2320, y: 1980, icon: '⚓', blurb: 'Boats, nets and the best fish soup in the vale.' },
  { id: 'farm', name: 'Sunpatch Farm', x: 1120, y: 2160, icon: '❀', blurb: 'Pumpkins, apples and very proud chickens.' },
  { id: 'oasis', name: 'Amber Oasis', x: 3120, y: 2180, icon: '☾', blurb: 'Sweet water under the dune palms.' },
  { id: 'shrine', name: 'Shrine of Returning Light', x: 1620, y: 1760, icon: '✧', blurb: 'Travelers leave a coin and take a breath.' },
];

export const ROADS = [
  // village -> windmill -> watchtower
  [[760, 1520], [1050, 1240], [1300, 1020], [1450, 820], [1660, 620], [1880, 430]],
  // village -> stable -> shrine -> bridge west -> bridge east -> lighthouse
  [[760, 1520], [1030, 1660], [1350, 1720], [1620, 1760], [1830, 1560], [1900, 1300],
   [2380, 1280], [2900, 1260], [3080, 1180]],
  // bridge east -> ruins
  [[2900, 1260], [3000, 920], [3050, 660], [3050, 470]],
  // village -> farm -> harbor -> oasis
  [[760, 1520], [900, 1880], [1120, 2160], [1600, 2200], [2050, 2080], [2320, 1980],
   [2680, 2100], [3120, 2180]],
  // village -> crystal cave -> pinewood north
  [[760, 1520], [560, 1160], [420, 900], [360, 720], [520, 470], [900, 380]],
  // watchtower -> ruins along the snow line
  [[1880, 430], [2350, 380], [2780, 420], [3050, 470]],
  // harbor -> bridge south shore path
  [[2320, 1980], [2280, 1720], [2380, 1520]],
];

export const HOUSES = [
  { x: 640, y: 1420, w: 150, h: 110, roof: '#b5503c', label: 'Bakery' },
  { x: 900, y: 1400, w: 140, h: 105, roof: '#43648c', label: 'Inn' },
  { x: 620, y: 1640, w: 135, h: 100, roof: '#43648c', label: 'Smithy' },
  { x: 920, y: 1630, w: 145, h: 108, roof: '#b5503c', label: 'Elder’s House' },
  { x: 760, y: 1280, w: 120, h: 92, roof: '#7a5aa0', label: 'Map Maker' },
  { x: 1030, y: 1560, w: 190, h: 96, roof: '#8a5a36', label: 'Stable' },
  { x: 1120, y: 2060, w: 150, h: 105, roof: '#b5503c', label: 'Farmhouse' },
  { x: 2240, y: 1900, w: 135, h: 98, roof: '#43648c', label: 'Fish Soup' },
  { x: 2420, y: 2060, w: 125, h: 92, roof: '#b5503c', label: 'Net Mender' },
  { x: 1450, y: 900, w: 110, h: 86, roof: '#8a5a36', label: 'Miller’s Cottage' },
];

export const BEACONS = [
  { id: 'beacon-castle', name: 'Watchtower Beacon', x: 1960, y: 500, lit: false },
  { id: 'beacon-lighthouse', name: 'Lighthouse Beacon', x: 3080, y: 1080, lit: false },
  { id: 'beacon-ruins', name: 'Ruins Beacon', x: 2960, y: 560, lit: false },
];

export const SHARD_SPOTS = [
  [360, 820], [520, 470], [1450, 700], [1880, 560], [2380, 1180], [3050, 620],
  [3080, 1330], [2320, 1850], [1120, 2280], [3120, 2050], [1620, 1650], [760, 1380],
];
export const COIN_SPOTS = [
  [1050, 1240], [1300, 1020], [1660, 620], [1350, 1720], [1830, 1560], [2100, 1270],
  [2650, 1290], [3000, 920], [900, 1880], [1600, 2200], [2050, 2080], [2680, 2100],
  [560, 1160], [420, 900], [2350, 380], [2780, 420], [2280, 1720], [900, 380],
  [3300, 800], [500, 2050],
];

function nearRoad(x, y, margin) {
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i];
      const [bx, by] = road[i + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      if (distance(x, y, ax + dx * t, ay + dy * t) < margin) return true;
    }
  }
  return false;
}
function nearLandmark(x, y, margin) {
  return LANDMARKS.some((mark) => distance(x, y, mark.x, mark.y) < margin)
    || HOUSES.some((house) => Math.abs(x - house.x) < house.w / 2 + margin
      && Math.abs(y - house.y) < house.h / 2 + margin);
}
export function inEllipse(x, y, shape) {
  const nx = (x - shape.x) / shape.rx;
  const ny = (y - shape.y) / shape.ry;
  return nx * nx + ny * ny < 1;
}
export function onBridge(x, y) {
  return x > BRIDGE.x1 && x < BRIDGE.x2
    && Math.abs(y - (1210 + (x - BRIDGE.x1) * (140 / (BRIDGE.x2 - BRIDGE.x1)))) < BRIDGE.width / 2;
}
export function isWater(x, y) {
  if (onBridge(x, y)) return false;
  return inEllipse(x, y, LAKE) || inEllipse(x, y, OASIS);
}
export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (y < 430) return 'snow';
  if (x > 2650 && y > 1780) return 'dunes';
  if (x < 1250 && y < 1050) return 'pinewood';
  if (distance(x, y, 760, 1520) < 430) return 'village';
  return 'meadow';
}

// Seeded scatter: pines in the north-west, palms at the oasis, rocks in
// the snow, flowers and grass tufts everywhere the roads are not.
export function buildScenery() {
  const rand = seededRandom(20261224);
  const trees = [];
  const rocks = [];
  const flowers = [];
  const tufts = [];
  let guard = 0;
  while (trees.length < 520 && guard++ < 9000) {
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    const biome = biomeAt(x, y);
    if (biome === 'water' || biome === 'village') continue;
    const density = biome === 'pinewood' ? 0.95 : biome === 'snow' ? 0.35
      : biome === 'dunes' ? 0.06 : 0.42;
    if (rand() > density) continue;
    if (nearRoad(x, y, 78) || nearLandmark(x, y, 95)) continue;
    const kind = biome === 'dunes' || distance(x, y, OASIS.x, OASIS.y) < 330 ? 'palm'
      : biome === 'snow' || biome === 'pinewood' ? 'pine' : (rand() < 0.55 ? 'oak' : 'pine');
    trees.push({ x, y, kind, size: 0.8 + rand() * 0.55, sway: rand() * Math.PI * 2 });
  }
  guard = 0;
  while (rocks.length < 190 && guard++ < 5000) {
    const x = 50 + rand() * (WORLD.width - 100);
    const y = 50 + rand() * (WORLD.height - 100);
    if (isWater(x, y) || nearRoad(x, y, 70) || nearLandmark(x, y, 80)) continue;
    rocks.push({ x, y, size: 14 + rand() * 30, shade: rand() });
  }
  for (let i = 0; i < 900; i++) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    if (isWater(x, y) || nearRoad(x, y, 46)) continue;
    flowers.push({ x, y, hue: Math.floor(rand() * 4) });
  }
  for (let i = 0; i < 1100; i++) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    if (isWater(x, y)) continue;
    tufts.push({ x, y, lean: rand() * Math.PI * 2 });
  }
  return { trees, rocks, flowers, tufts };
}

// Solid circles the player, horse and slimes cannot walk through.
export function buildColliders(scenery) {
  const solids = [];
  for (const house of HOUSES) {
    solids.push({ x: house.x, y: house.y + 8, r: Math.max(house.w, house.h) * 0.42 });
  }
  for (const tree of scenery.trees) solids.push({ x: tree.x, y: tree.y + 6, r: 15 * tree.size });
  for (const rock of scenery.rocks) if (rock.size > 24) solids.push({ x: rock.x, y: rock.y, r: rock.size * 0.62 });
  solids.push({ x: 1880, y: 430, r: 74 }); // watchtower
  solids.push({ x: 3080, y: 1180, r: 56 }); // lighthouse
  solids.push({ x: 1450, y: 820, r: 58 }); // windmill
  solids.push({ x: 760, y: 1520, r: 42 }); // village well
  return solids;
}
