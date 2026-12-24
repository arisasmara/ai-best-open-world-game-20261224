// All drawing lives here: ground, roads, water, buildings, creatures,
// weather, night light, the HUD, the parchment map and the title screen.
import { WORLD, PALETTE, clamp, distance, formatClock } from './config.js';
import { LAKE, OASIS, BRIDGE, LANDMARKS, ROADS, HOUSES, BEACONS, biomeAt } from './world.js';
import { QUESTS } from './quests.js';

const FLOWER_COLORS = ['#e86a92', '#f2c14e', '#ffffff', '#9b7ed9'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function pill(ctx, x, y, text, fill = 'rgba(34,48,60,0.82)', color = '#f4e8d4', size = 15) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const w = ctx.measureText(text).width + 22;
  roundRect(ctx, x - w / 2, y - size - 6, w, size + 13, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - size / 2 + 1);
  return w;
}
function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(30,45,35,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
export function darknessAt(dayTime) {
  // dayTime 0.30 is dawn, 0.55 noon-ish, 0.78 dusk, 0.95 deep night.
  const sun = Math.sin((dayTime - 0.25) * Math.PI * 2);
  return clamp(0.62 - sun * 0.75, 0, 0.62);
}

function drawGround(ctx, view) {
  const { camX, camY, zoom, w, h } = view;
  const x0 = camX - w / zoom / 2 - 80;
  const y0 = camY - h / zoom / 2 - 80;
  const x1 = camX + w / zoom / 2 + 80;
  const y1 = camY + h / zoom / 2 + 80;
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Meadow mowing stripes, subtle enough to read as grass, not a pitch.
  ctx.fillStyle = 'rgba(255,255,240,0.05)';
  for (let gx = Math.floor(x0 / 260) * 260; gx < x1; gx += 520) {
    ctx.fillRect(gx, y0, 260, y1 - y0);
  }
  // Pinewood floor in the north-west.
  ctx.fillStyle = 'rgba(47,107,79,0.35)';
  ctx.beginPath();
  ctx.ellipse(560, 560, 780, 620, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Snow line across the north with a wavy edge.
  ctx.fillStyle = PALETTE.snow;
  ctx.beginPath();
  ctx.moveTo(-100, -100);
  ctx.lineTo(WORLD.width + 100, -100);
  ctx.lineTo(WORLD.width + 100, 360);
  for (let x = WORLD.width; x >= -100; x -= 180) {
    ctx.quadraticCurveTo(x - 90, 430 + Math.sin(x * 0.01) * 46, x - 180, 392);
  }
  ctx.closePath();
  ctx.fill();
  // Dunes in the south-east.
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.moveTo(2520, WORLD.height + 100);
  ctx.quadraticCurveTo(2580, 1960, 2920, 1820);
  ctx.quadraticCurveTo(3300, 1680, WORLD.width + 100, 1760);
  ctx.lineTo(WORLD.width + 100, WORLD.height + 100);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(185,150,90,0.5)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(2860 + i * 120, 2050 + (i % 3) * 150, 150, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }
  // Village green and farm fields.
  ctx.fillStyle = '#c9b183';
  ctx.beginPath();
  ctx.ellipse(760, 1520, 400, 300, 0, 0, Math.PI * 2);
  ctx.fill();
  const fieldColors = ['#d9a441', '#8fae4e', '#b5763a', '#6f9e57'];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = fieldColors[(row * 3 + col) % fieldColors.length];
      ctx.fillRect(860 + col * 190, 2240 + row * 130, 172, 112);
      ctx.strokeStyle = 'rgba(90,60,30,0.35)';
      ctx.lineWidth = 3;
      for (let line = 1; line < 5; line++) {
        ctx.beginPath();
        ctx.moveTo(860 + col * 190 + line * 34, 2240 + row * 130);
        ctx.lineTo(860 + col * 190 + line * 34, 2352 + row * 130);
        ctx.stroke();
      }
    }
  }
  // World edge: a soft dark rim so the vale feels bounded by wilds.
  ctx.strokeStyle = 'rgba(34,48,60,0.55)';
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
}

function drawRoads(ctx, state) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    for (const [width, color] of [[64, PALETTE.roadEdge], [52, PALETTE.road]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,246,220,0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 30]);
    ctx.beginPath();
    road.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Lantern posts along the village road glow at dusk.
  const dark = darknessAt(state.dayTime);
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const x = 760 + (1900 - 760) * t;
    const y = 1520 + (1300 - 1520) * t + Math.sin(t * 9) * 90;
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(x - 3, y - 34, 6, 36);
    ctx.fillStyle = dark > 0.12 ? '#ffd97a' : '#e9d9ae';
    ctx.beginPath();
    ctx.arc(x, y - 42, 9, 0, Math.PI * 2);
    ctx.fill();
    if (dark > 0.12) {
      const glow = ctx.createRadialGradient(x, y - 42, 4, x, y - 42, 90);
      glow.addColorStop(0, 'rgba(255,205,100,0.35)');
      glow.addColorStop(1, 'rgba(255,205,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 42, 90, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, state) {
  for (const shape of [LAKE, OASIS]) {
    ctx.fillStyle = '#d9c491';
    ctx.beginPath();
    ctx.ellipse(shape.x, shape.y, shape.rx + 26, shape.ry + 22, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createRadialGradient(shape.x - 120, shape.y - 90, 60, shape.x, shape.y, shape.rx);
    grad.addColorStop(0, '#5b9cc0');
    grad.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(shape.x, shape.y, shape.rx, shape.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const wx = shape.x - shape.rx * 0.7 + ((i * 173 + state.time * 22) % (shape.rx * 1.4));
      const wy = shape.y - shape.ry * 0.55 + (i % 5) * shape.ry * 0.26;
      ctx.beginPath();
      ctx.arc(wx, wy, 26, Math.PI * 1.15, Math.PI * 1.65);
      ctx.stroke();
    }
  }
  // Lantern Bridge: stone piers, plank deck, rails and lamps.
  const angle = Math.atan2(BRIDGE.y2 - BRIDGE.y1, BRIDGE.x2 - BRIDGE.x1);
  ctx.save();
  ctx.translate((BRIDGE.x1 + BRIDGE.x2) / 2, (BRIDGE.y1 + BRIDGE.y2) / 2);
  ctx.rotate(angle);
  const len = distance(BRIDGE.x1, BRIDGE.y1, BRIDGE.x2, BRIDGE.y2);
  ctx.fillStyle = 'rgba(30,50,60,0.35)';
  ctx.fillRect(-len / 2, -BRIDGE.width / 2 + 14, len, BRIDGE.width);
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(-len / 2, -BRIDGE.width / 2, len, BRIDGE.width);
  ctx.strokeStyle = 'rgba(80,50,25,0.55)';
  ctx.lineWidth = 3;
  for (let x = -len / 2; x < len / 2; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, -BRIDGE.width / 2);
    ctx.lineTo(x, BRIDGE.width / 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#7c5228';
  ctx.fillRect(-len / 2, -BRIDGE.width / 2 - 8, len, 12);
  ctx.fillRect(-len / 2, BRIDGE.width / 2 - 4, len, 12);
  for (let x = -len / 2 + 60; x < len / 2; x += 190) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(x - 4, side * (BRIDGE.width / 2) - 30, 8, 34);
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath();
      ctx.arc(x, side * (BRIDGE.width / 2) - 38, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Harbor dock.
  ctx.fillStyle = '#8a5a36';
  ctx.fillRect(2260, 1760, 130, 34);
  ctx.fillRect(2310, 1680, 34, 110);
}

function drawTree(ctx, tree, time) {
  const s = tree.size;
  const sway = Math.sin(time * 1.3 + tree.sway) * 3;
  shadow(ctx, tree.x + 10, tree.y + 12, 30 * s, 11 * s);
  ctx.fillStyle = '#6b4426';
  ctx.fillRect(tree.x - 5 * s, tree.y - 16 * s, 10 * s, 24 * s);
  if (tree.kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 12) * s;
      const top = tree.y - (34 + i * 30) * s;
      ctx.fillStyle = i % 2 ? PALETTE.pine : PALETTE.pineDark;
      ctx.beginPath();
      ctx.moveTo(tree.x - w / 2 + sway * i * 0.4, top + 34 * s);
      ctx.lineTo(tree.x + sway * i * 0.4, top - 16 * s);
      ctx.lineTo(tree.x + w / 2 + sway * i * 0.4, top + 34 * s);
      ctx.closePath();
      ctx.fill();
    }
    if (tree.y < 460) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(tree.x + sway, tree.y - 112 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tree.kind === 'palm') {
    ctx.strokeStyle = '#8a5a36';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y);
    ctx.quadraticCurveTo(tree.x + 14 * s, tree.y - 52 * s, tree.x + 30 * s + sway, tree.y - 86 * s);
    ctx.stroke();
    ctx.strokeStyle = '#3f8f57';
    ctx.lineWidth = 6 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + sway * 0.02;
      ctx.beginPath();
      ctx.moveTo(tree.x + 30 * s + sway, tree.y - 86 * s);
      ctx.quadraticCurveTo(
        tree.x + 30 * s + Math.cos(a) * 44 * s,
        tree.y - 86 * s + Math.sin(a) * 22 * s - 16 * s,
        tree.x + 30 * s + Math.cos(a) * 68 * s,
        tree.y - 86 * s + Math.sin(a) * 40 * s + 14 * s,
      );
      ctx.stroke();
    }
  } else {
    for (const [ox, oy, r, color] of [[-24, -44, 30, '#4e7d3a'], [24, -48, 32, '#5d8a46'], [0, -74, 38, '#6da352']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(tree.x + ox * s + sway, tree.y + oy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,150,0.5)';
    ctx.beginPath();
    ctx.arc(tree.x - 12 * s + sway, tree.y - 84 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHouse(ctx, house) {
  shadow(ctx, house.x + 14, house.y + house.h / 2 + 8, house.w * 0.58, 18);
  ctx.fillStyle = '#efe3cb';
  ctx.fillRect(house.x - house.w / 2, house.y - house.h / 2, house.w, house.h);
  ctx.strokeStyle = 'rgba(120,90,55,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(house.x - house.w / 2, house.y - house.h / 2, house.w, house.h);
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(house.x - house.w / 2 - 16, house.y - house.h / 2 + 8);
  ctx.lineTo(house.x, house.y - house.h / 2 - 58);
  ctx.lineTo(house.x + house.w / 2 + 16, house.y - house.h / 2 + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(house.x, house.y - house.h / 2 - 58);
  ctx.lineTo(house.x + house.w / 2 + 16, house.y - house.h / 2 + 8);
  ctx.lineTo(house.x + 10, house.y - house.h / 2 + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4426';
  roundRect(ctx, house.x - 17, house.y + house.h / 2 - 56, 34, 56, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  for (const side of [-1, 1]) {
    ctx.fillRect(house.x + side * house.w * 0.3 - 13, house.y - 12, 26, 26);
    ctx.strokeStyle = '#6b4426';
    ctx.strokeRect(house.x + side * house.w * 0.3 - 13, house.y - 12, 26, 26);
  }
  pill(ctx, house.x, house.y - house.h / 2 - 66, house.label, 'rgba(244,232,212,0.92)', '#4a3826', 14);
}

function drawStructures(ctx, state) {
  const t = state.time;
  // Watchtower of Bells.
  shadow(ctx, 1896, 512, 86, 22);
  ctx.fillStyle = '#a8b0b5';
  ctx.fillRect(1826, 300, 108, 210);
  ctx.fillStyle = '#8d979d';
  for (let y = 330; y < 500; y += 34) ctx.fillRect(1826, y, 108, 5);
  ctx.fillStyle = '#43648c';
  ctx.beginPath();
  ctx.moveTo(1806, 308);
  ctx.lineTo(1880, 208);
  ctx.lineTo(1954, 308);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(1880, 356, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(1862, 440, 36, 70);
  // Lighthouse with a sweeping beam after dusk.
  shadow(ctx, 3096, 1246, 66, 18);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f2ead8' : '#c14b3a';
    const w = 76 - i * 7;
    ctx.fillRect(3080 - w / 2, 1180 - (i + 1) * 44, w, 44);
  }
  ctx.fillStyle = '#33424f';
  ctx.fillRect(3052, 936, 56, 34);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(3080, 953, 15, 0, Math.PI * 2);
  ctx.fill();
  if (darknessAt(state.dayTime) > 0.1) {
    const beam = t * 0.45;
    const grad = ctx.createRadialGradient(3080, 953, 10, 3080, 953, 620);
    grad.addColorStop(0, 'rgba(255,233,163,0.4)');
    grad.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(3080, 953);
    ctx.arc(3080, 953, 620, beam - 0.16, beam + 0.16);
    ctx.closePath();
    ctx.fill();
  }
  // Windmill with turning sails.
  shadow(ctx, 1466, 898, 70, 18);
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(1406, 892);
  ctx.lineTo(1436, 700);
  ctx.lineTo(1464, 700);
  ctx.lineTo(1494, 892);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(1424, 706);
  ctx.lineTo(1450, 648);
  ctx.lineTo(1476, 706);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(1450, 716);
  ctx.rotate(t * 0.7);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f4e8d4';
    ctx.fillRect(8, -15, 118, 30);
    ctx.strokeStyle = '#8a5a36';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, -15, 118, 30);
  }
  ctx.restore();
  ctx.fillStyle = '#5a4028';
  ctx.beginPath();
  ctx.arc(1450, 716, 11, 0, Math.PI * 2);
  ctx.fill();
  // Crystal cave mouth.
  ctx.fillStyle = '#7d8891';
  ctx.beginPath();
  ctx.ellipse(360, 730, 150, 118, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#232d38';
  ctx.beginPath();
  ctx.ellipse(360, 736, 82, 76, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  for (const [ox, oy, s] of [[-110, -38, 30], [104, -30, 36], [-64, -86, 24], [70, -92, 26]]) {
    ctx.fillStyle = '#8fd8e8';
    ctx.beginPath();
    ctx.moveTo(360 + ox, 736 + oy - s);
    ctx.lineTo(360 + ox + s * 0.45, 736 + oy);
    ctx.lineTo(360 + ox - s * 0.45, 736 + oy);
    ctx.closePath();
    ctx.fill();
  }
  // Ruins: broken columns and a fallen arch.
  for (const [x, y, hgt] of [[2920, 400, 130], [3010, 370, 84], [3180, 410, 150], [3260, 520, 96], [2940, 590, 70]]) {
    shadow(ctx, x + 8, y + 8, 34, 10);
    ctx.fillStyle = '#b9b3a4';
    ctx.fillRect(x - 24, y - hgt, 48, hgt);
    ctx.fillStyle = '#9d9687';
    for (let yy = y - hgt + 18; yy < y; yy += 26) ctx.fillRect(x - 24, yy, 48, 4);
    ctx.fillRect(x - 32, y - hgt - 14, 64, 16);
  }
  ctx.strokeStyle = '#a8a193';
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(3090, 520, 150, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
  // Village well and shrine.
  ctx.fillStyle = '#9aa3a8';
  ctx.beginPath();
  ctx.arc(760, 1520, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.beginPath();
  ctx.arc(760, 1520, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5503c';
  ctx.beginPath();
  ctx.moveTo(706, 1468);
  ctx.lineTo(760, 1418);
  ctx.lineTo(814, 1468);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dcc2';
  ctx.fillRect(1588, 1690, 64, 86);
  ctx.fillStyle = '#c97b2d';
  ctx.beginPath();
  ctx.moveTo(1572, 1696);
  ctx.lineTo(1620, 1636);
  ctx.lineTo(1668, 1696);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(1620, 1734, 13 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
  ctx.fill();
  // Beacons: stone braziers, flame when lit.
  for (const beacon of BEACONS) {
    shadow(ctx, beacon.x + 6, beacon.y + 30, 36, 11);
    ctx.fillStyle = '#8d979d';
    ctx.beginPath();
    ctx.moveTo(beacon.x - 26, beacon.y + 30);
    ctx.lineTo(beacon.x - 14, beacon.y - 26);
    ctx.lineTo(beacon.x + 14, beacon.y - 26);
    ctx.lineTo(beacon.x + 26, beacon.y + 30);
    ctx.closePath();
    ctx.fill();
    if (beacon.lit) {
      const flicker = Math.sin(t * 9 + beacon.x) * 5;
      const grad = ctx.createRadialGradient(beacon.x, beacon.y - 48, 4, beacon.x, beacon.y - 48, 130);
      grad.addColorStop(0, 'rgba(255,190,80,0.55)');
      grad.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(beacon.x, beacon.y - 48, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f08c2e';
      ctx.beginPath();
      ctx.ellipse(beacon.x, beacon.y - 48 + flicker * 0.3, 17, 30 + flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath();
      ctx.ellipse(beacon.x, beacon.y - 42, 9, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#4a3826';
      ctx.beginPath();
      ctx.ellipse(beacon.x, beacon.y - 28, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPerson(ctx, person, time, isPlayer = false) {
  const bob = person.moving ? Math.abs(Math.sin(person.walkCycle)) * 4 : Math.sin(time * 2 + person.x * 0.01) * 1.2;
  const y = person.y - bob;
  shadow(ctx, person.x, person.y + 20, 20, 7);
  const robe = person.color || '#3f6f8f';
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(person.x - 16, y + 20);
  ctx.quadraticCurveTo(person.x - 13, y - 16, person.x, y - 20);
  ctx.quadraticCurveTo(person.x + 13, y - 16, person.x + 16, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(person.x - 3, y - 18, 6, 36);
  // Feet stepping with the walk cycle.
  if (person.moving) {
    ctx.fillStyle = '#4a3826';
    const step = Math.sin(person.walkCycle) * 9;
    ctx.beginPath();
    ctx.ellipse(person.x - 8 + step * 0.4, person.y + 21, 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(person.x + 8 - step * 0.4, person.y + 21, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head, hood and face toward travel direction.
  const fx = Math.cos(person.angle) * 4;
  const fy = Math.sin(person.angle) * 3;
  ctx.fillStyle = person.hood || '#2c4f6e';
  ctx.beginPath();
  ctx.arc(person.x, y - 28, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(person.x + fx, y - 26 + fy, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(person.x + fx - 4, y - 27 + fy, 1.8, 0, Math.PI * 2);
  ctx.arc(person.x + fx + 4, y - 27 + fy, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (isPlayer) {
    // Scarf, lantern and sword make the hero readable at a glance.
    ctx.fillStyle = '#e9b44c';
    ctx.fillRect(person.x - 11, y - 17, 22, 7);
    const lx = person.x - Math.cos(person.angle) * 20;
    const ly = y - 2 + Math.sin(time * 3) * 2;
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(lx - 6, ly - 8, 12, 16);
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(lx - 4, ly - 5, 8, 10);
    if (person.swing > 0) {
      const progress = 1 - person.swing / 0.28;
      const a = person.angle - 1.15 + progress * 2.3;
      ctx.strokeStyle = 'rgba(240,248,255,0.9)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(person.x, y - 8, 58, a - 0.5, a + 0.25);
      ctx.stroke();
      ctx.strokeStyle = '#dfe9f2';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(person.x + Math.cos(a) * 22, y - 8 + Math.sin(a) * 22);
      ctx.lineTo(person.x + Math.cos(a) * 66, y - 8 + Math.sin(a) * 66);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#dfe9f2';
      ctx.lineWidth = 4;
      const hx = person.x + Math.cos(person.angle + 0.7) * 20;
      const hy = y + 2 + Math.sin(person.angle + 0.7) * 14;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(person.angle + 0.7) * 30, hy + Math.sin(person.angle + 0.7) * 22);
      ctx.stroke();
    }
  }
}

function drawHorse(ctx, horse, time, rider = null) {
  const gallop = horse.moving ? Math.sin(horse.walkCycle) : 0;
  const bob = horse.moving ? Math.abs(Math.cos(horse.walkCycle)) * 5 : 0;
  shadow(ctx, horse.x, horse.y + 30, 52, 15);
  ctx.save();
  ctx.translate(horse.x, horse.y - bob);
  ctx.scale(Math.cos(horse.angle) < 0 ? -1 : 1, 1);
  // Legs.
  ctx.strokeStyle = '#7a4a28';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  for (const [lx, phase] of [[-34, 0], [-22, Math.PI], [28, Math.PI], [40, 0]]) {
    const swing = horse.moving ? Math.sin(horse.walkCycle + phase) * 20 : 0;
    ctx.beginPath();
    ctx.moveTo(lx, 12);
    ctx.lineTo(lx + swing, 42);
    ctx.stroke();
  }
  // Body, neck, head, mane and tail.
  ctx.fillStyle = '#9c6236';
  ctx.beginPath();
  ctx.ellipse(0, 0, 54, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a96f3e';
  ctx.beginPath();
  ctx.ellipse(46, -24, 30, 17, -0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(74, -40, 22, 12, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a20';
  ctx.beginPath();
  ctx.moveTo(28, -38);
  ctx.quadraticCurveTo(52, -62, 66, -50);
  ctx.quadraticCurveTo(48, -34, 40, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3a20';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-52, -12);
  ctx.quadraticCurveTo(-76, 6 + gallop * 6, -70, 36);
  ctx.stroke();
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(78, -44, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Saddle blanket in festival colors.
  ctx.fillStyle = '#b5503c';
  roundRect(ctx, -24, -24, 48, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#e9b44c';
  ctx.fillRect(-24, -6, 48, 6);
  ctx.restore();
  if (rider) {
    const seated = { ...rider, x: horse.x, y: horse.y - 34 - bob, moving: false };
    drawPerson(ctx, seated, time, true);
  }
}

function drawBoat(ctx, boat, time, rider = null) {
  shadow(ctx, boat.x, boat.y + 26, 58, 16);
  ctx.save();
  ctx.translate(boat.x, boat.y + Math.sin(time * 2) * 3);
  ctx.rotate(boat.angle);
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(-58, -20);
  ctx.quadraticCurveTo(0, 34, 66, 0);
  ctx.quadraticCurveTo(0, -34, -58, -20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.moveTo(-46, -14);
  ctx.quadraticCurveTo(0, 22, 52, 0);
  ctx.quadraticCurveTo(0, -24, -46, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-6, -76);
  ctx.stroke();
  ctx.fillStyle = '#f4e8d4';
  ctx.beginPath();
  ctx.moveTo(-2, -74);
  ctx.quadraticCurveTo(40, -48, 34, -8);
  ctx.lineTo(-2, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e9b44c';
  ctx.beginPath();
  ctx.arc(8, -44, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (rider) drawPerson(ctx, { ...rider, x: boat.x - 24, y: boat.y - 8, moving: false }, time, true);
}

function drawSlime(ctx, slime, time) {
  const squash = 1 + Math.sin(time * 6 + slime.seed) * 0.12;
  const r = slime.boss ? 62 : 26;
  shadow(ctx, slime.x, slime.y + r * 0.72, r * 0.95, r * 0.3);
  ctx.fillStyle = slime.boss ? '#8d979d' : (slime.hurt > 0 ? '#ffb3a0' : '#69b96f');
  ctx.beginPath();
  ctx.ellipse(slime.x, slime.y, r * squash, r * (2 - squash) * 0.82, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(slime.x + r, slime.y + r * 0.55, slime.x, slime.y + r * 0.55);
  ctx.quadraticCurveTo(slime.x - r, slime.y + r * 0.55, slime.x - r * squash, slime.y);
  ctx.fill();
  if (slime.boss) {
    ctx.strokeStyle = 'rgba(60,70,78,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(slime.x - 30, slime.y - 44);
    ctx.lineTo(slime.x - 12, slime.y - 16);
    ctx.lineTo(slime.x - 28, slime.y + 8);
    ctx.moveTo(slime.x + 34, slime.y - 38);
    ctx.lineTo(slime.x + 16, slime.y - 8);
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(slime.x, slime.y - 52, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#22303c';
  const eyeGap = r * 0.34;
  ctx.beginPath();
  ctx.arc(slime.x - eyeGap, slime.y - r * 0.18, slime.boss ? 6 : 3.6, 0, Math.PI * 2);
  ctx.arc(slime.x + eyeGap, slime.y - r * 0.18, slime.boss ? 6 : 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22303c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(slime.x, slime.y + r * 0.08, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (slime.hp < slime.maxHp) {
    const w = slime.boss ? 150 : 56;
    ctx.fillStyle = 'rgba(34,48,60,0.75)';
    roundRect(ctx, slime.x - w / 2, slime.y - r - 30, w, 11, 5);
    ctx.fill();
    ctx.fillStyle = slime.boss ? '#e9b44c' : '#7ed37e';
    roundRect(ctx, slime.x - w / 2 + 2, slime.y - r - 28, (w - 4) * clamp(slime.hp / slime.maxHp, 0, 1), 7, 4);
    ctx.fill();
    if (slime.boss) pill(ctx, slime.x, slime.y - r - 38, 'STONE WARDEN', 'rgba(90,58,32,0.92)', '#ffe9a3', 15);
  }
}

function drawPickups(ctx, state) {
  const t = state.time;
  for (const shard of state.shards) {
    if (shard.taken) continue;
    const bob = Math.sin(t * 3 + shard.x * 0.01) * 6;
    const glow = ctx.createRadialGradient(shard.x, shard.y - 24 + bob, 2, shard.x, shard.y - 24 + bob, 56);
    glow.addColorStop(0, 'rgba(255,217,122,0.65)');
    glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(shard.x, shard.y - 24 + bob, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.save();
    ctx.translate(shard.x, shard.y - 24 + bob);
    ctx.rotate(Math.sin(t * 2 + shard.x) * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 22);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const coin of state.coins) {
    if (coin.taken) continue;
    const bob = Math.sin(t * 4 + coin.x * 0.02) * 3;
    ctx.fillStyle = '#e9b44c';
    ctx.beginPath();
    ctx.ellipse(coin.x, coin.y - 12 + bob, 10 * Math.abs(Math.cos(t * 3 + coin.x)) + 3, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b57f22';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const apple of state.apples) {
    if (apple.taken) continue;
    ctx.fillStyle = '#c93b47';
    ctx.beginPath();
    ctx.arc(apple.x, apple.y - 10, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(apple.x, apple.y - 20);
    ctx.quadraticCurveTo(apple.x + 4, apple.y - 28, apple.x + 9, apple.y - 27);
    ctx.stroke();
  }
}

function drawRoute(ctx, state) {
  const quest = QUESTS[state.questIndex];
  const target = state.questTarget();
  if (!target || state.mode !== 'play') return;
  const { player } = state;
  ctx.strokeStyle = 'rgba(255,205,90,0.85)';
  ctx.lineWidth = 5;
  ctx.setLineDash([4, 22]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 1 + Math.sin(state.time * 4) * 0.18;
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(target.x, target.y - 8, 34 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('★', target.x, target.y - 52 - Math.sin(state.time * 3) * 5);
  void quest;
}

export function drawWorld(ctx, state, view) {
  const { w, h, zoom } = view;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.camera.x, -state.camera.y);
  const viewBox = { camX: state.camera.x, camY: state.camera.y, zoom, w, h };
  drawGround(ctx, viewBox);
  drawRoads(ctx, state);
  drawWater(ctx, state);
  // Flowers and grass tufts, only near the camera.
  const left = state.camera.x - w / zoom / 2 - 60;
  const right = state.camera.x + w / zoom / 2 + 60;
  const top = state.camera.y - h / zoom / 2 - 120;
  const bottom = state.camera.y + h / zoom / 2 + 60;
  for (const flower of state.scenery.flowers) {
    if (flower.x < left || flower.x > right || flower.y < top || flower.y > bottom) continue;
    ctx.fillStyle = FLOWER_COLORS[flower.hue];
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,120,60,0.65)';
  ctx.lineWidth = 2.4;
  for (const tuft of state.scenery.tufts) {
    if (tuft.x < left || tuft.x > right || tuft.y < top || tuft.y > bottom) continue;
    if (biomeAt(tuft.x, tuft.y) === 'snow') continue;
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + Math.cos(tuft.lean) * 7, tuft.y - 11);
    ctx.moveTo(tuft.x + 5, tuft.y);
    ctx.lineTo(tuft.x + 5 + Math.sin(tuft.lean) * 7, tuft.y - 9);
    ctx.stroke();
  }
  drawRoute(ctx, state);
  drawPickups(ctx, state);
  // Y-sorted living layer: whatever stands lower on screen draws last.
  const drawables = [];
  for (const tree of state.scenery.trees) {
    if (tree.x < left - 80 || tree.x > right + 80 || tree.y < top - 80 || tree.y > bottom + 80) continue;
    drawables.push({ y: tree.y, draw: () => drawTree(ctx, tree, state.time) });
  }
  for (const rock of state.scenery.rocks) {
    if (rock.x < left || rock.x > right || rock.y < top || rock.y > bottom) continue;
    drawables.push({
      y: rock.y,
      draw: () => {
        shadow(ctx, rock.x + 6, rock.y + rock.size * 0.4, rock.size, rock.size * 0.32);
        ctx.fillStyle = rock.shade > 0.5 ? '#9aa3a8' : '#868f96';
        ctx.beginPath();
        ctx.moveTo(rock.x - rock.size, rock.y + rock.size * 0.4);
        ctx.lineTo(rock.x - rock.size * 0.4, rock.y - rock.size * 0.8);
        ctx.lineTo(rock.x + rock.size * 0.5, rock.y - rock.size * 0.6);
        ctx.lineTo(rock.x + rock.size, rock.y + rock.size * 0.4);
        ctx.closePath();
        ctx.fill();
      },
    });
  }
  for (const house of HOUSES) drawables.push({ y: house.y + house.h / 2, draw: () => drawHouse(ctx, house) });
  drawables.push({ y: 520, draw: () => drawStructures(ctx, state) });
  for (const npc of state.npcs) {
    drawables.push({
      y: npc.y,
      draw: () => {
        drawPerson(ctx, npc, state.time);
        pill(ctx, npc.x, npc.y - 52, npc.name, 'rgba(244,232,212,0.92)', '#4a3826', 14);
        if (npc.marker) {
          ctx.fillStyle = '#e9b44c';
          ctx.font = '700 30px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(npc.marker, npc.x, npc.y - 86 - Math.sin(state.time * 4) * 4);
        }
      },
    });
  }
  for (const slime of state.slimes) {
    if (slime.hp > 0) drawables.push({ y: slime.y, draw: () => drawSlime(ctx, slime, state.time) });
  }
  if (state.boss.hp > 0) drawables.push({ y: state.boss.y, draw: () => drawSlime(ctx, state.boss, state.time) });
  if (state.player.mounted !== 'horse') {
    drawables.push({ y: state.horse.y, draw: () => drawHorse(ctx, state.horse, state.time) });
  }
  if (state.player.mounted !== 'boat') {
    drawables.push({ y: state.boat.y, draw: () => drawBoat(ctx, state.boat, state.time) });
  }
  drawables.push({
    y: state.player.y + 2,
    draw: () => {
      const blink = state.player.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
      if (blink) ctx.globalAlpha = 0.45;
      if (state.player.mounted === 'horse') drawHorse(ctx, state.horse, state.time, state.player);
      else if (state.player.mounted === 'boat') drawBoat(ctx, state.boat, state.time, state.player);
      else drawPerson(ctx, state.player, state.time, true);
      ctx.globalAlpha = 1;
    },
  });
  drawables.sort((a, b) => a.y - b.y).forEach((item) => item.draw());
  // Landmark nameplates for places on screen.
  for (const mark of LANDMARKS) {
    if (mark.x < left || mark.x > right || mark.y < top || mark.y > bottom) continue;
    pill(ctx, mark.x, mark.y - 118, `${mark.icon} ${mark.name}`, 'rgba(34,48,60,0.78)', '#f4e8d4', 16);
  }
  // Particles and floating reward text.
  for (const particle of state.particles) {
    ctx.globalAlpha = clamp(particle.life, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = clamp(floater.life, 0, 1);
    ctx.fillStyle = floater.color;
    ctx.strokeStyle = 'rgba(34,48,60,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Night veil with lantern light around the hero.
  const dark = darknessAt(state.dayTime);
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(18,26,52,${dark})`;
    ctx.fillRect(0, 0, w, h);
    const px = w / 2 + (state.player.x - state.camera.x) * zoom;
    const py = h / 2 + (state.player.y - state.camera.y) * zoom;
    const glow = ctx.createRadialGradient(px, py, 20, px, py, 240);
    glow.addColorStop(0, 'rgba(255,205,100,0.26)');
    glow.addColorStop(1, 'rgba(255,205,100,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, 240, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 197) % w;
      const sy = (i * 89) % Math.floor(h * 0.5);
      ctx.globalAlpha = dark * (0.4 + ((i * 37) % 10) / 16);
      ctx.fillRect(sx, sy, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (i * 149 + state.time * 520) % (w + 80) - 40;
      const ry = (i * 83 + state.time * 760) % (h + 60) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();
  }
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? PALETTE.heart : 'rgba(34,48,60,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.bezierCurveTo(x - 16, y - 4, x - 8, y - 16, x, y - 6);
  ctx.bezierCurveTo(x + 8, y - 16, x + 16, y - 4, x, y + 10);
  ctx.fill();
}

export function drawHud(ctx, state, view) {
  const { w, h } = view;
  const quest = QUESTS[state.questIndex];
  // Hearts, coins and shards.
  roundRect(ctx, 16, 14, 252, 52, 14);
  ctx.fillStyle = 'rgba(34,48,60,0.82)';
  ctx.fill();
  for (let i = 0; i < state.player.maxHearts; i++) {
    drawHeart(ctx, 44 + i * 34, 42, i < Math.ceil(state.player.hearts));
  }
  roundRect(ctx, 16, 72, 252, 34, 10);
  ctx.fillStyle = 'rgba(34,48,60,0.78)';
  ctx.fill();
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(`● ${state.player.coins} coins`, 30, 95);
  ctx.fillStyle = '#ffe9a3';
  ctx.fillText(`◆ ${state.player.shards}/12 shards`, 132, 95);
  // Quest tracker.
  const questText = quest.goal
    ? `${quest.objective}  (${Math.min(state.questCount, quest.goal)}/${quest.goal})`
    : quest.objective;
  ctx.font = '600 17px Georgia, serif';
  const qw = Math.min(660, Math.max(330, ctx.measureText(questText).width + 44));
  roundRect(ctx, 16, 116, qw, 76, 14);
  ctx.fillStyle = 'rgba(244,232,212,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#c97b2d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#8a5a1e';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`★ QUEST ${state.questIndex + 1} · ${quest.title.toUpperCase()}`, 34, 144);
  ctx.fillStyle = '#33424f';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(questText, 34, 172);
  // Compass and clock.
  const cx = w / 2;
  roundRect(ctx, cx - 170, 14, 340, 42, 12);
  ctx.fillStyle = 'rgba(34,48,60,0.78)';
  ctx.fill();
  const heading = ((state.player.angle * 180) / Math.PI + 450) % 360;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const [label, deg] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) {
    let diff = ((deg - heading + 540) % 360) - 180;
    if (Math.abs(diff) < 95) {
      ctx.fillStyle = label === 'N' ? '#ffd97a' : '#f4e8d4';
      ctx.fillText(label, cx + diff * 1.55, 42);
    }
  }
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(cx, 52);
  ctx.lineTo(cx - 7, 62);
  ctx.lineTo(cx + 7, 62);
  ctx.closePath();
  ctx.fill();
  pill(ctx, cx, 96, `${darknessAt(state.dayTime) > 0.3 ? '☾' : '☀'} ${formatClock(state.dayTime)} · ${state.weather === 'rain' ? 'Rain' : 'Clear'}`, 'rgba(34,48,60,0.78)', '#f4e8d4', 15);
  drawMinimap(ctx, state, view);
  // Controls hint and interact prompt.
  if (!state.dialogue && state.mode === 'play') {
    pill(ctx, w / 2, h - 18,
      'WASD move · Shift sprint · E talk / ride / sail · Space sword · M map · Wheel zoom',
      'rgba(34,48,60,0.72)', '#f4e8d4', 15);
  }
  if (state.prompt && !state.dialogue) {
    pill(ctx, w / 2, h - 74, state.prompt, 'rgba(233,180,76,0.96)', '#33424f', 19);
  }
  if (state.toastTimer > 0) {
    const alpha = clamp(state.toastTimer, 0, 1);
    ctx.globalAlpha = alpha;
    pill(ctx, w / 2, 150, state.toast, 'rgba(244,232,212,0.96)', '#6b4426', 21);
    ctx.globalAlpha = 1;
  }
  if (state.dialogue) drawDialogue(ctx, state, view);
  if (state.input.usingTouch && state.mode === 'play') drawTouchControls(ctx, state, view);
}

function drawMinimap(ctx, state, view) {
  const size = 196;
  const x = view.w - size - 16;
  const y = 14;
  roundRect(ctx, x, y, size, size * (WORLD.height / WORLD.width) + 34, 14);
  ctx.fillStyle = 'rgba(244,232,212,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#8a5a36';
  ctx.lineWidth = 3;
  ctx.stroke();
  const mapH = size * (WORLD.height / WORLD.width);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (size - 16);
  const sy = (wy) => y + 26 + (wy / WORLD.height) * (mapH - 8);
  ctx.fillStyle = '#6b4426';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('VALE MAP', x + 12, y + 19);
  ctx.fillStyle = '#79a85b';
  ctx.fillRect(x + 8, y + 26, size - 16, mapH - 8);
  ctx.fillStyle = '#eef3f6';
  ctx.fillRect(x + 8, y + 26, size - 16, (430 / WORLD.height) * mapH);
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(sx(2600), sy(1800), size - 16 - (2600 / WORLD.width) * (size - 16), mapH - 8 - (1800 / WORLD.height) * mapH);
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * size, (LAKE.ry / WORLD.height) * mapH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbb27f';
  ctx.lineWidth = 2.4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => (i === 0 ? ctx.moveTo(sx(rx), sy(ry)) : ctx.lineTo(sx(rx), sy(ry))));
    ctx.stroke();
  }
  for (const mark of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(mark.id) ? '#b5503c' : 'rgba(90,70,50,0.55)';
    ctx.beginPath();
    ctx.arc(sx(mark.x), sy(mark.y), 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const target = state.questTarget();
  if (target) {
    ctx.fillStyle = '#e9a13b';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', sx(target.x), sy(target.y) + 6);
  }
  ctx.save();
  ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(state.player.angle);
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#6b4426';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('N ↑ · M', x + size - 10, y + 19);
}

function drawDialogue(ctx, state, view) {
  const { w, h } = view;
  const boxW = Math.min(860, w - 48);
  const x = (w - boxW) / 2;
  const y = h - 196;
  roundRect(ctx, x, y, boxW, 128, 16);
  ctx.fillStyle = 'rgba(244,232,212,0.97)';
  ctx.fill();
  ctx.strokeStyle = '#8a5a36';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#33424f';
  ctx.font = '600 21px Georgia, serif';
  ctx.textAlign = 'left';
  const line = state.dialogue.lines[state.dialogue.index];
  wrapText(ctx, line, x + 28, y + 44, boxW - 56, 28);
  ctx.fillStyle = '#8a5a1e';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.dialogue.index < state.dialogue.lines.length - 1 ? 'E / Click ▸' : 'E / Click · Close', x + boxW - 24, y + 108);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawTouchControls(ctx, state, view) {
  const { w, h } = view;
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.arc(96, h - 110, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4e8d4';
  ctx.beginPath();
  ctx.arc(96 + state.input.touchMove.x * 34, h - 110 + state.input.touchMove.y * 34, 26, 0, Math.PI * 2);
  ctx.fill();
  for (const [x, y, label] of [[w - 66, h - 150, '⚔'], [w - 160, h - 84, 'E'], [w - 66, h - 262, '»']]) {
    ctx.fillStyle = '#22303c';
    ctx.beginPath();
    ctx.arc(x, y, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e8d4';
    ctx.font = '700 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 9);
  }
  ctx.globalAlpha = 1;
}

export function drawMapOverlay(ctx, state, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(24,34,44,0.72)';
  ctx.fillRect(0, 0, w, h);
  const mapH = Math.min(h - 176, (Math.min(w - 64, 1080)) * (WORLD.height / WORLD.width));
  const mapW = mapH * (WORLD.width / WORLD.height);
  const x = (w - mapW) / 2;
  const y = (h - mapH) / 2 - 16;
  roundRect(ctx, x - 18, y - 58, mapW + 36, mapH + 108, 20);
  ctx.fillStyle = '#f4e8d4';
  ctx.fill();
  ctx.strokeStyle = '#8a5a36';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#4a3826';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦  SUNDRIFT VALE — MAP OF THE NINE ROADS  ✦', w / 2, y - 18);
  const sx = (wx) => x + (wx / WORLD.width) * mapW;
  const sy = (wy) => y + (wy / WORLD.height) * mapH;
  ctx.save();
  roundRect(ctx, x, y, mapW, mapH, 12);
  ctx.clip();
  ctx.fillStyle = '#8fbc72';
  ctx.fillRect(x, y, mapW, mapH);
  ctx.fillStyle = '#eef3f6';
  ctx.fillRect(x, y, mapW, (430 / WORLD.height) * mapH);
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(sx(2580), sy(1780), mapW, mapH);
  ctx.fillStyle = 'rgba(47,107,79,0.5)';
  ctx.beginPath();
  ctx.ellipse(sx(560), sy(560), mapW * 0.2, mapH * 0.24, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * mapW, (LAKE.ry / WORLD.height) * mapH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(sx(OASIS.x), sy(OASIS.y), (OASIS.rx / WORLD.width) * mapW, (OASIS.ry / WORLD.height) * mapH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5f82';
  ctx.font = 'italic 600 17px Georgia, serif';
  ctx.fillText('Mirror Lake', sx(LAKE.x), sy(LAKE.y) + 44);
  ctx.strokeStyle = '#b98d4f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => (i === 0 ? ctx.moveTo(sx(rx), sy(ry)) : ctx.lineTo(sx(rx), sy(ry))));
    ctx.stroke();
  }
  for (const mark of LANDMARKS) {
    const found = state.discovered.has(mark.id);
    ctx.fillStyle = found ? '#b5503c' : 'rgba(90,70,50,0.6)';
    ctx.beginPath();
    ctx.arc(sx(mark.x), sy(mark.y), 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText(mark.icon, sx(mark.x), sy(mark.y) + 4);
    ctx.fillStyle = '#33424f';
    ctx.font = '700 15px Georgia, serif';
    ctx.strokeStyle = 'rgba(244,232,212,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeText(mark.name, sx(mark.x), sy(mark.y) - 14);
    ctx.fillText(mark.name, sx(mark.x), sy(mark.y) - 14);
  }
  const target = state.questTarget();
  if (target) {
    ctx.fillStyle = '#e9a13b';
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText('★', sx(target.x), sy(target.y) - 22);
  }
  ctx.save();
  ctx.translate(sx(state.player.x), sy(state.player.y));
  ctx.rotate(state.player.angle);
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#4a3826';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('★ quest objective · ● landmark · ▲ you · roads in gold — press M or Esc to close', w / 2, y + mapH + 34);
}

export function drawTitle(ctx, state, view) {
  const { w, h } = view;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(24,38,56,0.25)');
  grad.addColorStop(0.62, 'rgba(24,38,56,0.55)');
  grad.addColorStop(1, 'rgba(24,38,56,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('✦  AN OPEN WORLD OF NINE ROADS  ✦', w / 2, h * 0.16);
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 92px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.fillText('SUNDRIFT VALE', w / 2, h * 0.16 + 96);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#f4e8d4';
  ctx.font = 'italic 600 30px Georgia, serif';
  ctx.fillText('Lanterns of the Nine Roads', w / 2, h * 0.16 + 142);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText('Cross the vale on foot, horseback and boat. Light the beacons before the festival.', w / 2, h * 0.16 + 186);
  const features = ['✦ 12 landmarks', '★ Ride a horse', '⚓ Sail the lake', '★ 6-quest story', '☀ Day & night', '♟ Stone Warden boss'];
  ctx.font = '700 18px Georgia, serif';
  const totalW = features.reduce((sum, f) => sum + ctx.measureText(f).width + 34, -34);
  let fx = w / 2 - totalW / 2;
  for (const feature of features) {
    const fw = ctx.measureText(feature).width + 26;
    roundRect(ctx, fx, h * 0.16 + 214, fw, 40, 20);
    ctx.fillStyle = 'rgba(34,48,60,0.82)';
    ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText(feature, fx + fw / 2, h * 0.16 + 240);
    fx += fw + 8;
  }
  const bw = 400;
  const bh = 68;
  const bx = w / 2 - bw / 2;
  const by = h * 0.72;
  state.titleButton = { x: bx, y: by, w: bw, h: bh };
  roundRect(ctx, bx, by, bw, bh, 16);
  ctx.fillStyle = '#e9b44c';
  ctx.fill();
  ctx.strokeStyle = '#8a5a1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#33424f';
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText('▶ BEGIN THE FESTIVAL', w / 2, by + 44);
  ctx.fillStyle = '#f4e8d4';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('WASD / Arrows move · Shift sprint · E talk, ride, sail · Space sword · M map', w / 2, by + bh + 42);
}

export function drawWin(ctx, state, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(24,34,44,0.55)';
  ctx.fillRect(0, 0, w, h);
  const boxW = Math.min(720, w - 48);
  const x = (w - boxW) / 2;
  const y = h * 0.2;
  roundRect(ctx, x, y, boxW, 360, 22);
  ctx.fillStyle = 'rgba(244,232,212,0.97)';
  ctx.fill();
  ctx.strokeStyle = '#c97b2d';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8a5a1e';
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText('✦ THE VALE IS LIT ✦', w / 2, y + 76);
  ctx.fillStyle = '#33424f';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('Every beacon burns. Every road glows. The festival begins.', w / 2, y + 122);
  const minutes = Math.floor(state.stats.playTime / 60);
  const seconds = Math.floor(state.stats.playTime % 60);
  const rows = [
    `Time crossing the vale: ${minutes}:${String(seconds).padStart(2, '0')}`,
    `Lantern shards: ${state.player.shards}/12 · Coins: ${state.player.coins}/20`,
    `Landmarks discovered: ${state.discovered.size}/${LANDMARKS.length} · Slimes bested: ${state.stats.slimes}`,
  ];
  ctx.font = '600 21px Georgia, serif';
  rows.forEach((row, i) => ctx.fillText(row, w / 2, y + 178 + i * 38));
  const bw = 360;
  const bx = w / 2 - bw / 2;
  const by = y + 282;
  state.titleButton = { x: bx, y: by, w: bw, h: 56 };
  roundRect(ctx, bx, by, bw, 56, 14);
  ctx.fillStyle = '#e9b44c';
  ctx.fill();
  ctx.fillStyle = '#33424f';
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('KEEP ROAMING THE VALE', w / 2, by + 37);
}
