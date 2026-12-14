// Enemy planning: score every reachable tile by the best fight it offers,
// then by how much closer it gets to the player's line.
import { forecast, inRange, manhattan, reachableTiles } from './units.js';

export function planEnemyTurn(unit, units) {
  const foes = units.filter(u => u.alive && u.side !== unit.side);
  if (!foes.length) return { path: [[unit.x, unit.y]], target: null };
  const tiles = reachableTiles(unit, units);
  let best = null;
  for (const tile of tiles.values()) {
    let score = -tile.cost * 0.4;
    const nearest = Math.min(...foes.map(f => Math.abs(f.x - tile.x) + Math.abs(f.y - tile.y)));
    score -= nearest * 6;
    // Holding good ground matters: woods and forts blunt the reply.
    if (tile.x === unit.x && tile.y === unit.y) score += 2;
    let target = null;
    for (const foe of foes) {
      if (!inRange(unit, tile.x, tile.y, foe)) continue;
      const f = forecast({ ...unit, movedTiles: tile.path.length - 1 }, foe, tile.x, tile.y);
      let value = f.dmg * (f.hit / 100) * 10;
      if (f.dmg >= foe.hp) value += 90;                 // finish a wounded unit
      if (foe.cls === 'cleric' || foe.cls === 'mage') value += 14;
      value -= f.counterDmg * (f.counterHit / 100) * 5; // respect the counter
      if (value > score) { score = value; target = foe; }
    }
    if (!best || score > best.score) best = { score, path: tile.path, target, x: tile.x, y: tile.y };
  }
  return best;
}

export function nearestFoe(unit, units) {
  const foes = units.filter(u => u.alive && u.side !== unit.side);
  foes.sort((a, b) => manhattan(unit, a) - manhattan(unit, b));
  return foes[0] || null;
}
