// Sundrift Vale — game state, movement, quests, combat and the main loop.
// The world is crossed three ways: on foot, on horseback along the roads,
// and by boat across Mirror Lake. Every system feeds the quest chain.
import { WORLD, PLAYER, DAY_LENGTH, clamp, distance, angleLerp } from './config.js';
import {
  LANDMARKS, BEACONS, SHARD_SPOTS, COIN_SPOTS,
  buildScenery, buildColliders, isWater, onBridge, biomeAt,
} from './world.js';
import { QUESTS, DIALOGUE } from './quests.js';
import { Input } from './input.js';
import { ValeAudio } from './audio.js';
import { drawWorld, drawHud, drawMapOverlay, drawTitle, drawWin } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new ValeAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const scenery = buildScenery();
const colliders = buildColliders(scenery);

const state = {
  mode: 'title',
  time: 0,
  dayTime: 0.42,
  weather: 'clear',
  weatherTimer: 70,
  scenery,
  input,
  camera: { x: 760, y: 1450, zoom: 0.92 },
  player: {
    x: 760, y: 1600, angle: -Math.PI / 2, moving: false, walkCycle: 0,
    hearts: PLAYER.maxHearts, maxHearts: PLAYER.maxHearts,
    coins: 0, shards: 0, mounted: 'foot', swing: 0, swingCooldown: 0, invuln: 0,
    color: '#3f6f8f', hood: '#2c4f6e',
  },
  horse: { x: 1030, y: 1740, angle: 0.4, moving: false, walkCycle: 0 },
  boat: { x: 2320, y: 1780, angle: -Math.PI / 2, moving: false, walkCycle: 0 },
  npcs: [
    { id: 'mara', name: 'Elder Mara', x: 880, y: 1560, homeX: 880, homeY: 1560, angle: 2.6, moving: false, walkCycle: 0, color: '#7a5aa0', hood: '#5d4380', marker: '!', wander: 0 },
    { id: 'tomas', name: 'Miller Tomas', x: 1520, y: 900, homeX: 1520, homeY: 900, angle: 3.4, moving: false, walkCycle: 0, color: '#8a5a36', hood: '#6b4426', marker: '', wander: 2 },
    { id: 'ines', name: 'Keeper Ines', x: 3000, y: 1240, homeX: 3000, homeY: 1240, angle: 3.1, moving: false, walkCycle: 0, color: '#b5503c', hood: '#8f3d2e', marker: '', wander: 4 },
    { id: 'bram', name: 'Fisher Bram', x: 2260, y: 1900, homeX: 2260, homeY: 1900, angle: -1.2, moving: false, walkCycle: 0, color: '#3f7d6b', hood: '#2f5f51', marker: '', wander: 1 },
    { id: 'petra', name: 'Smith Petra', x: 700, y: 1580, homeX: 700, homeY: 1580, angle: 0.4, moving: false, walkCycle: 0, color: '#5d6b73', hood: '#46525a', marker: '', wander: 3 },
    { id: 'wren', name: 'Little Wren', x: 830, y: 1470, homeX: 830, homeY: 1470, angle: 1.8, moving: false, walkCycle: 0, color: '#d97b4f', hood: '#b55f38', marker: '', wander: 5 },
  ],
  slimes: [],
  boss: { x: 3050, y: 500, hp: 14, maxHp: 14, boss: true, seed: 7, hurt: 0, angle: 0, touchCooldown: 0 },
  shards: SHARD_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  coins: COIN_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  apples: [[980, 2320], [1240, 2300], [1080, 2420], [760, 1380], [2320, 1980]]
    .map(([x, y]) => ({ x, y, taken: false })),
  particles: [],
  floaters: [],
  questIndex: 0,
  questCount: 0,
  dialogue: null,
  prompt: '',
  toast: '',
  toastTimer: 0,
  mapOpen: false,
  paused: false,
  discovered: new Set(['village']),
  stats: { playTime: 0, slimes: 0, distance: 0 },
  titleButton: null,
  festival: false,
  questTarget() {
    const quest = QUESTS[this.questIndex];
    if (!quest) return null;
    if (quest.id === 'shards') {
      const next = this.shards.find((shard) => !shard.taken);
      return next ? { x: next.x, y: next.y, name: 'Lantern shard' } : quest.target;
    }
    if (quest.id === 'beacons') {
      const next = BEACONS.find((beacon) => !beacon.lit);
      return next ? { x: next.x, y: next.y, name: next.name } : quest.target;
    }
    if (quest.id === 'parcel' && this.player.mounted !== 'horse'
      && distance(this.player.x, this.player.y, 1030, 1740) > 260) {
      return { x: 1030, y: 1740, name: 'Horse at the stable' };
    }
    return quest.target;
  },
};

const SLIME_HOMES = [
  [560, 1160], [1300, 1020], [2100, 1270], [2650, 1290], [3000, 920],
  [900, 1880], [2680, 2100], [2350, 380], [420, 900], [3300, 800],
  [1600, 2200], [520, 470],
];
function spawnSlimes() {
  state.slimes = SLIME_HOMES.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, hp: 3, maxHp: 3, boss: false,
    seed: i * 1.7, hurt: 0, angle: i, touchCooldown: 0, respawn: 0,
  }));
}
spawnSlimes();

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function toast(text, seconds = 3.4) {
  state.toast = text;
  state.toastTimer = seconds;
}
function floater(x, y, text, color = '#ffe9a3') {
  state.floaters.push({ x, y, text, color, life: 1.6 });
}
function burst(x, y, color, count = 16, speed = 150) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(angle) * speed * (0.4 + Math.random() * 0.8) - 60,
      life: 0.7 + Math.random() * 0.6,
      size: 3 + Math.random() * 4,
      color,
    });
  }
}
function say(lines, onDone = null) {
  state.dialogue = { lines, index: 0, onDone };
}
function advanceQuest() {
  const finished = QUESTS[state.questIndex];
  state.questIndex = Math.min(state.questIndex + 1, QUESTS.length - 1);
  state.questCount = 0;
  audio.quest();
  toast(`★ Quest complete — ${finished.reward}`, 4.2);
  burst(state.player.x, state.player.y - 40, '#ffd97a', 26, 190);
  updateMarkers();
}
function updateMarkers() {
  for (const npc of state.npcs) npc.marker = '';
  const quest = QUESTS[state.questIndex];
  if (quest.id === 'elder' || quest.id === 'return') state.npcs[0].marker = '!';
  if (quest.id === 'parcel') state.npcs[1].marker = '!';
}

function blocked(x, y, radius, mounted) {
  if (x < 46 || y < 46 || x > WORLD.width - 46 || y > WORLD.height - 46) return true;
  const water = isWater(x, y);
  if (mounted === 'boat') {
    if (!water && !onBridge(x, y)) return true;
  } else if (water) return true;
  for (const solid of colliders) {
    if (distance(x, y, solid.x, solid.y) < solid.r + radius - 6) return true;
  }
  return false;
}
function tryMove(entity, dx, dy, radius, mounted) {
  let moved = false;
  if (!blocked(entity.x + dx, entity.y, radius, mounted)) { entity.x += dx; moved = true; }
  if (!blocked(entity.x, entity.y + dy, radius, mounted)) { entity.y += dy; moved = true; }
  return moved;
}

function nearestInteractable() {
  const { player } = state;
  const options = [];
  for (const npc of state.npcs) {
    const d = distance(player.x, player.y, npc.x, npc.y);
    if (d < 96) options.push({ kind: 'npc', npc, d, label: `E — Talk to ${npc.name}` });
  }
  for (const beacon of BEACONS) {
    const d = distance(player.x, player.y, beacon.x, beacon.y);
    if (d < 110 && !beacon.lit) options.push({ kind: 'beacon', beacon, d, label: `E — Light the ${beacon.name}` });
  }
  if (player.mounted === 'foot') {
    const dh = distance(player.x, player.y, state.horse.x, state.horse.y);
    if (dh < 110) options.push({ kind: 'horse', d: dh, label: 'E — Ride the horse' });
    const db = distance(player.x, player.y, state.boat.x, state.boat.y);
    if (db < 150) options.push({ kind: 'boat', d: db, label: 'E — Sail the boat' });
  } else if (player.mounted === 'horse') {
    options.push({ kind: 'dismount', d: 0, label: 'E — Dismount' });
  } else if (player.mounted === 'boat') {
    options.push({ kind: 'dock', d: 0, label: 'E — Step ashore (near a shore)' });
  }
  options.sort((a, b) => a.d - b.d);
  return options[0] || null;
}

function interact(option) {
  const { player } = state;
  if (!option) return;
  audio.unlock();
  if (option.kind === 'horse') {
    player.mounted = 'horse';
    audio.neigh();
    toast('♞ You ride! Roads are fast — Shift to gallop.');
  } else if (option.kind === 'dismount') {
    player.mounted = 'foot';
    player.x = state.horse.x + 46;
    player.y = state.horse.y + 30;
  } else if (option.kind === 'boat') {
    player.mounted = 'boat';
    audio.splash();
    toast('⛵ You sail Mirror Lake. E at a shore to step off.');
  } else if (option.kind === 'dock') {
    // Find a nearby shore tile to step onto.
    let placed = false;
    for (let ring = 70; ring <= 210 && !placed; ring += 35) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const x = state.boat.x + Math.cos(a) * ring;
        const y = state.boat.y + Math.sin(a) * ring;
        if (!isWater(x, y) && !blocked(x, y, PLAYER.radius, 'foot')) {
          player.x = x;
          player.y = y;
          placed = true;
          break;
        }
      }
    }
    if (placed) {
      player.mounted = 'foot';
      audio.splash();
    } else toast('No shore within reach — sail closer to land.');
  } else if (option.kind === 'beacon') {
    option.beacon.lit = true;
    audio.beacon();
    burst(option.beacon.x, option.beacon.y - 50, '#ffb35c', 34, 220);
    floater(option.beacon.x, option.beacon.y - 110, `${option.beacon.name} lit!`);
    if (QUESTS[state.questIndex].id === 'beacons') {
      state.questCount = BEACONS.filter((beacon) => beacon.lit).length;
      if (state.questCount >= 3) advanceQuest();
      else toast(`🔥 Beacon lit — ${state.questCount}/3. The vale brightens.`);
    }
  } else if (option.kind === 'npc') {
    talkTo(option.npc);
  }
}

function talkTo(npc) {
  const quest = QUESTS[state.questIndex];
  if (npc.id === 'mara' && quest.id === 'elder') {
    say(DIALOGUE.maraStart, () => advanceQuest());
  } else if (npc.id === 'mara' && quest.id === 'return') {
    say(DIALOGUE.maraReturn, () => {
      advanceQuest();
      state.festival = true;
      state.mode = 'win';
      for (let i = 0; i < 5; i++) {
        setTimeout(() => burst(
          state.player.x + (Math.random() - 0.5) * 700,
          state.player.y - 260 - Math.random() * 200,
          ['#ffd97a', '#e86a92', '#8fd8e8', '#7ed37e'][i % 4], 40, 260,
        ), i * 320);
      }
    });
  } else if (npc.id === 'tomas' && quest.id === 'parcel') {
    if (state.player.mounted === 'horse' || state.stats.rodeHorse) {
      say(DIALOGUE.tomas, () => advanceQuest());
    } else {
      say(['Miller Tomas: “That parcel is heavy, friend. Borrow the stable horse and ride it here.”']);
    }
  } else if (npc.id === 'ines') say(DIALOGUE.ines);
  else if (npc.id === 'bram') say(DIALOGUE.fisher);
  else if (npc.id === 'petra') say(DIALOGUE.smith);
  else if (npc.id === 'wren') say(DIALOGUE.child);
  else if (npc.id === 'mara') say(['Elder Mara: “Follow the golden route, and the map in your pocket — M — never lies.”']);
  else say([`${npc.name}: “Fine day for the Nine Roads, traveler.”`]);
}

function swingSword() {
  const { player } = state;
  if (player.swingCooldown > 0 || player.mounted === 'boat') return;
  player.swing = 0.28;
  player.swingCooldown = 0.42;
  audio.swing();
  const reach = player.mounted === 'horse' ? 104 : 88;
  const targets = [...state.slimes.filter((s) => s.hp > 0)];
  if (state.boss.hp > 0) targets.push(state.boss);
  for (const target of targets) {
    const d = distance(player.x, player.y, target.x, target.y);
    const reachHere = reach + (target.boss ? 44 : 16);
    if (d > reachHere) continue;
    let diff = Math.atan2(target.y - player.y, target.x - player.x) - player.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) > 1.25 && d > 46) continue;
    target.hp -= 1;
    target.hurt = 0.25;
    audio.hit();
    burst(target.x, target.y - 20, target.boss ? '#c9ced3' : '#a8e6a1', 12, 140);
    const knock = target.boss ? 14 : 46;
    target.x += Math.cos(player.angle) * knock;
    target.y += Math.sin(player.angle) * knock;
    if (target.hp <= 0) {
      if (target.boss) {
        burst(target.x, target.y - 40, '#ffd97a', 60, 300);
        floater(target.x, target.y - 130, 'STONE WARDEN BESTED!', '#ffd97a');
        state.player.coins += 5;
        if (QUESTS[state.questIndex].id === 'warden') advanceQuest();
      } else {
        state.stats.slimes++;
        target.respawn = 45;
        burst(target.x, target.y - 16, '#7ed37e', 22, 170);
        floater(target.x, target.y - 64, '+1 coin', '#ffd97a');
        state.player.coins++;
      }
    }
  }
}

function hurtPlayer(fromX, fromY) {
  const { player } = state;
  if (player.invuln > 0 || state.mode !== 'play') return;
  player.hearts -= 0.5;
  player.invuln = 1.1;
  audio.hurt();
  burst(player.x, player.y - 24, '#d94f5c', 14, 150);
  const angle = Math.atan2(player.y - fromY, player.x - fromX);
  tryMove(player, Math.cos(angle) * 54, Math.sin(angle) * 54, PLAYER.radius, player.mounted);
  if (player.hearts <= 0) {
    player.hearts = player.maxHearts;
    player.mounted = 'foot';
    player.x = 760;
    player.y = 1600;
    toast('🌿 The vale carries you home to Sundrift Village. Hearts restored.');
  }
}

function updatePlayer(dt) {
  const { player } = state;
  const move = input.moveVector();
  const sprint = input.sprinting();
  let speed = PLAYER.walkSpeed;
  if (player.mounted === 'horse') speed = sprint ? PLAYER.horseSpeed * 1.28 : PLAYER.horseSpeed;
  else if (player.mounted === 'boat') speed = sprint ? PLAYER.boatSpeed * 1.25 : PLAYER.boatSpeed;
  else if (sprint) speed = PLAYER.sprintSpeed;
  player.moving = Math.hypot(move.x, move.y) > 0.08;
  if (player.moving) {
    const targetAngle = Math.atan2(move.y, move.x);
    player.angle = angleLerp(player.angle, targetAngle, clamp(dt * 12, 0, 1));
    const beforeX = player.x;
    const beforeY = player.y;
    tryMove(player, move.x * speed * dt, move.y * speed * dt, PLAYER.radius, player.mounted);
    state.stats.distance += distance(beforeX, beforeY, player.x, player.y);
    player.walkCycle += dt * (player.mounted === 'foot' ? 11 : 13);
    if (player.mounted === 'horse') {
      state.stats.rodeHorse = true;
      if (Math.random() < dt * 7) {
        state.particles.push({
          x: player.x - Math.cos(player.angle) * 40, y: player.y + 26,
          vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40,
          life: 0.55, size: 4, color: 'rgba(203,178,127,0.8)',
        });
      }
    }
    if (player.mounted === 'boat' && Math.random() < dt * 9) {
      state.particles.push({
        x: player.x - Math.cos(player.angle) * 52, y: player.y + 14,
        vx: (Math.random() - 0.5) * 50, vy: 12,
        life: 0.8, size: 4.5, color: 'rgba(220,240,255,0.85)',
      });
    }
  }
  if (player.mounted === 'horse') {
    state.horse.x = player.x;
    state.horse.y = player.y;
    state.horse.angle = player.angle;
    state.horse.moving = player.moving;
    state.horse.walkCycle = player.walkCycle;
  } else {
    state.horse.moving = false;
  }
  if (player.mounted === 'boat') {
    state.boat.x = player.x;
    state.boat.y = player.y;
    state.boat.angle = angleLerp(state.boat.angle, player.angle, clamp(dt * 4, 0, 1));
    state.boat.moving = player.moving;
  }
  player.swing = Math.max(0, player.swing - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  // Pickups.
  for (const shard of state.shards) {
    if (!shard.taken && distance(player.x, player.y, shard.x, shard.y) < 52) {
      shard.taken = true;
      player.shards++;
      audio.pickup();
      burst(shard.x, shard.y - 24, '#ffd97a', 20, 170);
      floater(shard.x, shard.y - 80, `◆ Lantern shard ${player.shards}/12`);
      if (QUESTS[state.questIndex].id === 'shards') {
        state.questCount = Math.min(player.shards, 5);
        if (player.shards >= 5) advanceQuest();
      }
    }
  }
  for (const coin of state.coins) {
    if (!coin.taken && distance(player.x, player.y, coin.x, coin.y) < 46) {
      coin.taken = true;
      player.coins++;
      audio.coin();
      floater(coin.x, coin.y - 52, '+1 coin', '#ffd97a');
    }
  }
  for (const apple of state.apples) {
    if (!apple.taken && distance(player.x, player.y, apple.x, apple.y) < 46
      && player.hearts < player.maxHearts) {
      apple.taken = true;
      player.hearts = Math.min(player.maxHearts, player.hearts + 1);
      audio.pickup();
      floater(apple.x, apple.y - 56, '♥ +1 heart', '#ff9aa5');
    }
  }
  // Landmark discovery.
  for (const mark of LANDMARKS) {
    if (!state.discovered.has(mark.id) && distance(player.x, player.y, mark.x, mark.y) < 240) {
      state.discovered.add(mark.id);
      toast(`${mark.icon} Discovered: ${mark.name} — ${mark.blurb}`, 4);
      audio.pickup();
    }
  }
}

function updateCreatures(dt) {
  const { player } = state;
  for (const npc of state.npcs) {
    npc.wander -= dt;
    const nearPlayer = distance(player.x, player.y, npc.x, npc.y) < 150;
    if (npc.wander <= 0) {
      npc.wander = 2.4 + Math.random() * 3;
      npc.targetX = npc.homeX + (Math.random() - 0.5) * 150;
      npc.targetY = npc.homeY + (Math.random() - 0.5) * 110;
    }
    if (!nearPlayer && npc.targetX !== undefined) {
      const d = distance(npc.x, npc.y, npc.targetX, npc.targetY);
      npc.moving = d > 14;
      if (npc.moving) {
        npc.angle = Math.atan2(npc.targetY - npc.y, npc.targetX - npc.x);
        npc.x += Math.cos(npc.angle) * 52 * dt;
        npc.y += Math.sin(npc.angle) * 52 * dt;
        npc.walkCycle += dt * 8;
      }
    } else {
      npc.moving = false;
      if (nearPlayer) npc.angle = Math.atan2(player.y - npc.y, player.x - npc.x);
    }
  }
  const allSlimes = [...state.slimes, state.boss];
  for (const slime of allSlimes) {
    slime.hurt = Math.max(0, slime.hurt - dt);
    slime.touchCooldown = Math.max(0, slime.touchCooldown - dt);
    if (slime.hp <= 0) {
      if (!slime.boss) {
        slime.respawn -= dt;
        if (slime.respawn <= 0) {
          slime.hp = slime.maxHp;
          slime.x = slime.homeX;
          slime.y = slime.homeY;
        }
      }
      continue;
    }
    const d = distance(player.x, player.y, slime.x, slime.y);
    const aggro = slime.boss ? 620 : 330;
    let tx = slime.homeX ?? slime.x;
    let ty = slime.homeY ?? slime.y;
    if (d < aggro && state.mode === 'play') { tx = player.x; ty = player.y; }
    const speed = slime.boss ? 92 : 78;
    if (distance(slime.x, slime.y, tx, ty) > (slime.boss ? 74 : 40)) {
      const angle = Math.atan2(ty - slime.y, tx - slime.x);
      const hop = 0.55 + Math.abs(Math.sin(state.time * 5 + slime.seed)) * 0.75;
      const nx = slime.x + Math.cos(angle) * speed * hop * dt;
      const ny = slime.y + Math.sin(angle) * speed * hop * dt;
      if (!isWater(nx, ny)) { slime.x = nx; slime.y = ny; }
    }
    if (d < (slime.boss ? 92 : 48) && slime.touchCooldown <= 0) {
      slime.touchCooldown = 0.9;
      hurtPlayer(slime.x, slime.y);
    }
  }
}

function updateWorld(dt) {
  state.time += dt;
  state.dayTime = (state.dayTime + dt / DAY_LENGTH) % 1;
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 55 + Math.random() * 70;
    state.weather = state.weather === 'clear' && Math.random() < 0.4 ? 'rain' : 'clear';
    if (state.weather === 'rain') toast('🌧 Rain sweeps the vale. The roads shine.');
  }
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 190 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const floaterItem of state.floaters) {
    floaterItem.y -= 42 * dt;
    floaterItem.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.toastTimer = Math.max(0, state.toastTimer - dt);
  if (state.festival && Math.random() < dt * 1.6) {
    burst(
      state.player.x + (Math.random() - 0.5) * 900,
      state.player.y - 240 - Math.random() * 260,
      ['#ffd97a', '#e86a92', '#8fd8e8', '#7ed37e'][Math.floor(Math.random() * 4)], 34, 240,
    );
  }
}

function startGame() {
  audio.unlock();
  state.mode = 'play';
  toast('★ Talk to Elder Mara — follow the golden route. Press M for the map.', 4.5);
}

function handleActions() {
  const view = { w: window.innerWidth, h: window.innerHeight };
  if (input.wasPressed('enter') && state.mode === 'title') startGame();
  if (input.mouse.clicked && (state.mode === 'title' || state.mode === 'win') && state.titleButton) {
    const b = state.titleButton;
    if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
      && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
      if (state.mode === 'title') startGame();
      else state.mode = 'play';
    }
  }
  if (state.mode !== 'play') return;
  if (input.wasPressed('m')) state.mapOpen = !state.mapOpen;
  if (input.wasPressed('escape')) state.mapOpen = false;
  if (input.wasPressed('p')) {
    state.paused = !state.paused;
    toast(state.paused ? '⏸ Paused — press P to resume.' : '▶ Resumed.');
  }
  if (input.wasPressed('n')) {
    audio.muted = !audio.muted;
    toast(audio.muted ? '🔇 Sound off (N).' : '🔊 Sound on (N).');
  }
  if (input.zoomDelta) {
    state.camera.zoom = clamp(state.camera.zoom + input.zoomDelta, 0.62, 1.45);
  }
  if (state.dialogue) {
    if (input.wasPressed('e') || input.wasPressed(' ') || input.mouse.clicked) {
      state.dialogue.index++;
      if (state.dialogue.index >= state.dialogue.lines.length) {
        const done = state.dialogue.onDone;
        state.dialogue = null;
        if (done) done();
      }
    }
    return;
  }
  if (state.mapOpen || state.paused) return;
  const option = nearestInteractable();
  state.prompt = option ? option.label : '';
  if (input.wasPressed('e')) interact(option);
  if (input.wasPressed(' ') || input.mouse.clicked) {
    if (input.mouse.clicked) {
      const worldX = state.camera.x + (input.mouse.x - view.w / 2) / state.camera.zoom;
      const worldY = state.camera.y + (input.mouse.y - view.h / 2) / state.camera.zoom;
      state.player.angle = Math.atan2(worldY - state.player.y, worldX - state.player.x);
    }
    swingSword();
  }
}

// Screenshot staging: ?shot=cover|bridge|night|map places the hero in a
// real, playable moment so the dossier shows the game as it truly runs.
function stageShot(name) {
  state.mode = 'play';
  state.toastTimer = 0;
  if (name === 'cover') {
    state.dayTime = 0.46;
    state.player.x = 815;
    state.player.y = 1695;
    state.player.angle = -0.55;
    state.player.mounted = 'horse';
    state.horse.x = 815;
    state.horse.y = 1695;
    state.horse.angle = -0.55;
    state.questIndex = 2;
    state.questCount = 0;
    state.player.shards = 5;
    state.player.coins = 7;
    state.discovered = new Set(['village', 'stable', 'shrine', 'farm']);
    state.camera = { x: 845, y: 1530, zoom: 0.8 };
  } else if (name === 'bridge') {
    state.dayTime = 0.62;
    state.player.x = 2380;
    state.player.y = 1280;
    state.player.angle = 0.06;
    state.player.mounted = 'horse';
    state.horse.x = 2380;
    state.horse.y = 1280;
    state.horse.angle = 0.06;
    state.questIndex = 3;
    state.questCount = 1;
    BEACONS[0].lit = true;
    state.player.shards = 7;
    state.player.coins = 11;
    state.discovered = new Set(LANDMARKS.map((mark) => mark.id));
    state.camera = { x: 2430, y: 1230, zoom: 0.74 };
  } else if (name === 'night') {
    state.dayTime = 0.86;
    state.player.x = 2980;
    state.player.y = 620;
    state.player.angle = -0.9;
    state.questIndex = 4;
    state.player.shards = 9;
    state.player.coins = 14;
    BEACONS.forEach((beacon) => { beacon.lit = true; });
    state.boss.x = 3060;
    state.boss.y = 500;
    state.boss.hp = 9;
    state.discovered = new Set(LANDMARKS.map((mark) => mark.id));
    state.camera = { x: 3010, y: 570, zoom: 0.94 };
  } else if (name === 'map') {
    state.dayTime = 0.5;
    state.player.x = 1620;
    state.player.y = 1760;
    state.player.angle = -0.4;
    state.questIndex = 3;
    state.questCount = 1;
    BEACONS[0].lit = true;
    state.player.shards = 6;
    state.player.coins = 9;
    state.discovered = new Set(LANDMARKS.map((mark) => mark.id));
    state.mapOpen = true;
    state.camera = { x: 1620, y: 1700, zoom: 0.9 };
  }
  updateMarkers();
}
if (shot) stageShot(shot);
updateMarkers();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  const view = { w: window.innerWidth, h: window.innerHeight, zoom: state.camera.zoom };
  handleActions();
  if (state.mode === 'title') {
    // Slow pan across the village behind the title.
    state.time += dt;
    state.camera.x = 900 + Math.sin(state.time * 0.07) * 260;
    state.camera.y = 1450 + Math.cos(state.time * 0.05) * 130;
    state.camera.zoom = 0.82;
    updateCreatures(dt);
    updateWorld(dt);
  } else if (state.mode === 'play' && !state.paused && !state.mapOpen) {
    state.stats.playTime += dt;
    if (!state.dialogue) updatePlayer(dt);
    updateCreatures(dt);
    updateWorld(dt);
    if (!shot) {
      const lookX = state.player.x + Math.cos(state.player.angle) * 70;
      const lookY = state.player.y + Math.sin(state.player.angle) * 46;
      state.camera.x += (lookX - state.camera.x) * clamp(dt * 4.5, 0, 1);
      state.camera.y += (lookY - state.camera.y) * clamp(dt * 4.5, 0, 1);
    }
    const halfW = view.w / state.camera.zoom / 2;
    const halfH = view.h / state.camera.zoom / 2;
    state.camera.x = clamp(state.camera.x, Math.min(halfW, WORLD.width / 2), Math.max(WORLD.width - halfW, WORLD.width / 2));
    state.camera.y = clamp(state.camera.y, Math.min(halfH, WORLD.height / 2), Math.max(WORLD.height - halfH, WORLD.height / 2));
    audio.update(dt, state.dayTime > 0.8 || state.dayTime < 0.28);
  } else {
    updateWorld(dt);
  }
  view.zoom = state.camera.zoom;
  drawWorld(ctx, state, view);
  if (state.mode === 'title') drawTitle(ctx, state, view);
  else {
    drawHud(ctx, state, view);
    if (state.mapOpen) drawMapOverlay(ctx, state, view);
    if (state.mode === 'win') drawWin(ctx, state, view);
    if (state.paused) {
      ctx.fillStyle = 'rgba(24,34,44,0.45)';
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.fillStyle = '#f4e8d4';
      ctx.font = '700 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏸ PAUSED', view.w / 2, view.h / 2);
    }
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing in the console; harmless in production.
window.sundrift = { state, biomeAt, onBridge };
