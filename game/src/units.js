// Unit state, movement reach (Dijkstra over terrain costs) and combat maths.
import { CLASSES, COLS, MAP_ROWS, ROSTER, ROWS, TERRAIN } from './config.js';

let nextId = 1;

export function makeUnit(spec) {
  const c = CLASSES[spec.cls];
  return {
    id: nextId++, cls: spec.cls, side: spec.side, name: spec.name,
    x: spec.x, y: spec.y, px: spec.x, py: spec.y,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    range: c.range, speed: c.speed, skill: c.skill,
    acted: false, alive: true, movedTiles: 0, flash: 0, lungeX: 0, lungeY: 0,
  };
}

export function freshArmy() {
  nextId = 1;
  return ROSTER.map(makeUnit);
}

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP_ROWS[y][x]];
}

export function unitAt(units, x, y) {
  return units.find(u => u.alive && u.x === x && u.y === y) || null;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Every tile the unit can end its move on, with the cheapest path to each.
// Allies can be passed through, enemies block, water is impassable.
export function reachableTiles(unit, units) {
  const key = (x, y) => y * COLS + x;
  const cost = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = queue.shift();
    if (c > cost.get(key(x, y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      const t = terrainAt(nx, ny);
      if (!t || t.cost > 90) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker.side !== unit.side) continue;
      const nc = c + t.cost;
      if (nc > unit.move) continue;
      if (nc < (cost.get(key(nx, ny)) ?? Infinity)) {
        cost.set(key(nx, ny), nc);
        prev.set(key(nx, ny), [x, y]);
        queue.push([nc, nx, ny]);
      }
    }
  }
  const tiles = new Map();
  for (const [k, c] of cost) {
    const x = k % COLS, y = Math.floor(k / COLS);
    const occupant = unitAt(units, x, y);
    if (occupant && occupant !== unit) continue;
    const path = [];
    let cur = [x, y];
    while (cur) {
      path.unshift(cur);
      cur = prev.get(key(cur[0], cur[1]));
    }
    tiles.set(k, { x, y, cost: c, path });
  }
  return tiles;
}

// Tiles the unit could strike from a given tile (its attack ring).
export function attackRing(unit, fromX, fromY) {
  const tiles = [];
  const [lo, hi] = unit.range;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d >= lo && d <= hi) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function inRange(unit, fromX, fromY, target) {
  const d = Math.abs(target.x - fromX) + Math.abs(target.y - fromY);
  return d >= unit.range[0] && d <= unit.range[1];
}

export function isCaster(unit) {
  return unit.cls === 'mage' || unit.cls === 'hexer';
}

// The numbers the preview panel shows, and the fight then uses.
export function forecast(attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const ground = terrainAt(defender.x, defender.y);
  const high = terrainAt(fromX, fromY).name === 'High Ridge' ? 10 : 0;
  let hit = 88 + (attacker.skill - defender.skill) * 2 + high - ground.evade;
  hit = Math.max(35, Math.min(100, hit));
  let dmg = Math.max(1, attacker.atk - defender.def - ground.def);
  if (attacker.cls === 'lancer' && attacker.movedTiles >= 3) dmg += 3;
  const crit = 8 + Math.max(0, attacker.skill - defender.skill);
  const counter = inRange(defender, defender.x, defender.y, { x: fromX, y: fromY });
  let counterDmg = 0, counterHit = 0;
  if (counter) {
    const home = terrainAt(fromX, fromY);
    counterHit = Math.max(35, Math.min(100, 88 + (defender.skill - attacker.skill) * 2 - home.evade));
    counterDmg = Math.max(1, defender.atk - attacker.def - home.def);
  }
  return { hit, dmg, crit, counter, counterDmg, counterHit, splash: isCaster(attacker) };
}

export function healAmount(cleric) {
  return 11;
}
