// Emberfall Tactics: game state, turn flow, input, combat resolution and staging.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, VIEW_H, VIEW_W } from './config.js';
import { attackRing, forecast, freshArmy, healAmount, inRange, reachableTiles, terrainAt, unitAt } from './units.js';
import { planEnemyTurn } from './ai.js';
import { drawBackdrop, drawBoard, drawUnits } from './render.js';
import { drawEnd, drawForecast, drawLog, drawTitle, drawTopBar, drawTurnOrder, drawUnitCard } from './panel.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let seed = Number(params.get('seed') || 7);
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}

const state = {
  screen: 'title', phase: 'idle', units: [], queue: [], queueIndex: 0,
  active: null, inspect: null, reachable: null, threatRing: null,
  targetTiles: [], hoverUnit: null, hoverPath: null, forecast: null,
  healMode: false, cursor: { x: 2, y: 3 }, round: 1, score: 0, kills: 0,
  log: [], floaters: [], anim: null, waitTimer: 0, startedAt: 0,
};

function say(text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
  statusEl.textContent = text;
}

function floater(x, y, text, color, big = false) {
  state.floaters.push({ x, y, text, color, big, age: 0 });
}

let audio = null;
function blip(freq, dur = 0.09, type = 'triangle', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}

function buildQueue() {
  state.queue = state.units.filter(u => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id);
  state.queueIndex = 0;
}

function startBattle() {
  state.units = freshArmy();
  state.screen = 'battle';
  state.round = 1; state.score = 0; state.kills = 0;
  state.log = []; state.floaters = [];
  buildQueue();
  say('The Ashen host comes for the ford.');
  beginTurn();
}

function beginTurn() {
  // Skip the fallen; a fresh round when the queue runs out.
  while (state.queueIndex < state.queue.length && !state.queue[state.queueIndex].alive) state.queueIndex++;
  if (state.queueIndex >= state.queue.length) {
    state.round++;
    for (const u of state.units) u.acted = false;
    buildQueue();
    say(`Round ${state.round}. The embers drift east.`);
  }
  const unit = state.queue[state.queueIndex];
  state.active = unit;
  state.inspect = unit;
  state.cursor = { x: unit.x, y: unit.y };
  unit.movedTiles = 0;
  const ground = terrainAt(unit.x, unit.y);
  if (ground.heal && unit.hp < unit.maxHp) {
    const healed = Math.min(ground.heal, unit.maxHp - unit.hp);
    unit.hp += healed;
    floater(unit.x, unit.y, `+${healed}`, '#8fe388');
    say(`${unit.name} mends at the wayfort (+${healed}).`);
  }
  if (unit.side === 'player') {
    enterMovePhase();
  } else {
    state.phase = 'enemy';
    state.reachable = null;
    state.waitTimer = 0.55;
  }
}

function enterMovePhase() {
  const unit = state.active;
  state.phase = 'move';
  state.reachable = reachableTiles(unit, state.units);
  const ring = new Map();
  for (const tile of state.reachable.values()) {
    for (const t of attackRing(unit, tile.x, tile.y)) {
      if (!state.reachable.has(t.y * COLS + t.x)) ring.set(t.y * COLS + t.x, t);
    }
  }
  state.threatRing = [...ring.values()];
  state.hoverPath = null;
}

function enterTargetPhase() {
  const unit = state.active;
  const foes = state.units.filter(u => u.alive && u.side !== unit.side && inRange(unit, unit.x, unit.y, u));
  const wounded = unit.cls === 'cleric'
    ? state.units.filter(u => u.alive && u.side === unit.side && u !== unit && u.hp < u.maxHp &&
        Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) <= 2)
    : [];
  if (!foes.length && !wounded.length) { endTurn(); return; }
  state.phase = 'target';
  state.targetTiles = attackRing(unit, unit.x, unit.y);
  state.hoverUnit = foes[0] || wounded[0];
  updateForecast();
}

function updateForecast() {
  const unit = state.active, target = state.hoverUnit;
  if (!target) { state.forecast = null; return; }
  state.healMode = target.side === unit.side;
  state.forecast = state.healMode
    ? { dmg: Math.min(healAmount(unit), target.maxHp - target.hp) }
    : forecast(unit, target);
}

function endTurn() {
  if (checkEnd()) return;
  state.active.acted = true;
  state.queueIndex++;
  state.phase = 'idle';
  state.reachable = null;
  state.hoverUnit = null;
  state.forecast = null;
  beginTurn();
}

function checkEnd() {
  const foes = state.units.some(u => u.alive && u.side === 'enemy');
  const allies = state.units.some(u => u.alive && u.side === 'player');
  if (!foes || !allies) {
    state.screen = foes ? 'defeat' : 'victory';
    state.phase = 'idle';
    if (!foes) {
      state.score += state.units.filter(u => u.alive && u.side === 'player')
        .reduce((sum, u) => sum + u.hp * 4, 0) + Math.max(0, 600 - state.round * 60);
      blip(660, 0.25); setTimeout(() => blip(880, 0.3), 160);
    } else {
      blip(196, 0.4, 'sawtooth', 0.04);
    }
    return true;
  }
  return false;
}

// --- animation helpers -------------------------------------------------
function animateMove(unit, path, done) {
  if (path.length <= 1) { done(); return; }
  state.anim = { kind: 'move', unit, path, seg: 0, t: 0, done };
  unit.movedTiles = path.length - 1;
}

function animateStrike(attacker, defender, done) {
  const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
  state.anim = { kind: 'strike', unit: attacker, dx, dy, t: 0, done, struck: false };
}

function stepAnim(dt) {
  const a = state.anim;
  if (!a) return;
  if (a.kind === 'move') {
    a.t += dt * 5.2;
    while (a.t >= 1 && a.seg < a.path.length - 1) { a.t -= 1; a.seg++; }
    const from = a.path[a.seg], to = a.path[Math.min(a.seg + 1, a.path.length - 1)];
    a.unit.px = from[0] + (to[0] - from[0]) * Math.min(1, a.t);
    a.unit.py = from[1] + (to[1] - from[1]) * Math.min(1, a.t);
    if (a.seg >= a.path.length - 1 && a.t >= 1) {
      a.unit.px = a.unit.x; a.unit.py = a.unit.y;
      state.anim = null;
      a.done();
    }
  } else if (a.kind === 'strike') {
    a.t += dt * 4.4;
    const k = Math.sin(Math.min(1, a.t) * Math.PI);
    a.unit.lungeX = a.dx * k * 20;
    a.unit.lungeY = a.dy * k * 20;
    if (a.t >= 0.5 && !a.struck) { a.struck = true; a.onHit && a.onHit(); }
    if (a.t >= 1) {
      a.unit.lungeX = 0; a.unit.lungeY = 0;
      state.anim = null;
      a.done();
    }
  }
}

// --- combat ------------------------------------------------------------
function applyDamage(target, amount, source) {
  target.hp -= amount;
  target.flash = 0.25;
  floater(target.x, target.y, `-${amount}`, target.side === 'player' ? '#ff9a7a' : '#ffd98a', amount >= 12);
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    floater(target.x, target.y, 'FELLED', '#ffffff', true);
    say(`${target.name} is felled${source ? ' by ' + source.name : ''}.`);
    if (target.side === 'enemy') { state.kills++; state.score += 120; }
    blip(140, 0.22, 'sawtooth', 0.05);
  }
}

function resolveAttack(attacker, defender, done) {
  const f = forecast(attacker, defender);
  animateStrike(attacker, defender, () => {
    if (defender.alive && f.counter) {
      const cf = forecast(defender, attacker);
      animateStrike(defender, attacker, done);
      state.anim.onHit = () => {
        if (rand() * 100 < cf.hit) {
          say(`${defender.name} counters for ${cf.dmg}.`);
          applyDamage(attacker, cf.dmg, defender);
          blip(220, 0.1, 'square', 0.035);
        } else {
          floater(attacker.x, attacker.y, 'MISS', '#d8d8e2');
          say(`${defender.name}'s counter misses — ${terrainAt(attacker.x, attacker.y).name} cover.`);
        }
      };
    } else {
      done();
    }
  });
  state.anim.onHit = () => {
    if (rand() * 100 >= f.hit) {
      floater(defender.x, defender.y, 'MISS', '#d8d8e2');
      say(`${attacker.name} misses ${defender.name} — ${terrainAt(defender.x, defender.y).name} cover.`);
      blip(320, 0.08, 'sine', 0.03);
      return;
    }
    let dmg = f.dmg;
    if (rand() * 100 < f.crit) {
      dmg = Math.round(dmg * 1.5);
      floater(defender.x, defender.y, 'CRIT!', '#ffe27a', true);
    }
    say(`${attacker.name} hits ${defender.name} for ${dmg}.`);
    applyDamage(defender, dmg, attacker);
    blip(180, 0.12, 'square', 0.045);
    if (f.splash) {
      for (const u of state.units) {
        if (!u.alive || u === defender || u.side !== defender.side) continue;
        if (Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1) {
          applyDamage(u, Math.max(1, Math.floor(dmg / 2)), attacker);
          say(`Fire splashes onto ${u.name}.`);
        }
      }
    }
  };
}

function playerAttack(target) {
  const unit = state.active;
  state.phase = 'anim';
  if (target.side === unit.side) {
    const healed = Math.min(healAmount(unit), target.maxHp - target.hp);
    target.hp += healed;
    floater(target.x, target.y, `+${healed}`, '#8fe388', true);
    say(`${unit.name} mends ${target.name} (+${healed}).`);
    blip(740, 0.16, 'sine', 0.05);
    state.waitTimer = 0.5;
    state.pendingEnd = true;
    return;
  }
  resolveAttack(unit, target, () => endTurn());
}

function enemyAct() {
  const unit = state.active;
  const plan = planEnemyTurn(unit, state.units);
  const dest = plan.path[plan.path.length - 1];
  unit.x = dest[0]; unit.y = dest[1];
  state.phase = 'anim';
  animateMove(unit, plan.path, () => {
    if (plan.target && plan.target.alive && inRange(unit, unit.x, unit.y, plan.target)) {
      resolveAttack(unit, plan.target, () => endTurn());
    } else {
      endTurn();
    }
  });
}

// --- input -------------------------------------------------------------
function tileFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = VIEW_W / rect.width, sy = VIEW_H / rect.height;
  const mx = (e.clientX - rect.left) * sx, my = (e.clientY - rect.top) * sy;
  const x = Math.floor((mx - BOARD_X) / TILE), y = Math.floor((my - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

function confirmTile(tile) {
  if (!tile || state.anim) return;
  state.cursor = tile;
  const occupant = unitAt(state.units, tile.x, tile.y);
  if (occupant) state.inspect = occupant;
  if (state.screen !== 'battle') return;
  if (state.phase === 'move') {
    const dest = state.reachable.get(tile.y * COLS + tile.x);
    if (dest) {
      const unit = state.active;
      unit.x = dest.x; unit.y = dest.y;
      state.phase = 'anim';
      state.reachable = null;
      blip(440, 0.06, 'sine', 0.025);
      animateMove(unit, dest.path, () => enterTargetPhase());
    }
  } else if (state.phase === 'target') {
    if (occupant && occupant !== state.active &&
        (occupant.side !== state.active.side || state.active.cls === 'cleric') &&
        (inRange(state.active, state.active.x, state.active.y, occupant) ||
         (occupant.side === state.active.side && Math.abs(occupant.x - state.active.x) + Math.abs(occupant.y - state.active.y) <= 2))) {
      playerAttack(occupant);
    }
  }
}

canvas.addEventListener('pointermove', e => {
  const tile = tileFromEvent(e);
  if (!tile) return;
  state.cursor = tile;
  const occupant = unitAt(state.units, tile.x, tile.y);
  if (occupant) state.inspect = occupant;
  if (state.phase === 'move' && state.reachable) {
    const dest = state.reachable.get(tile.y * COLS + tile.x);
    state.hoverPath = dest ? dest.path : null;
  }
  if (state.phase === 'target' && occupant && occupant !== state.active) {
    state.hoverUnit = occupant;
    updateForecast();
  }
});

canvas.addEventListener('pointerdown', e => {
  if (state.screen === 'title') { startBattle(); return; }
  if (state.screen === 'victory' || state.screen === 'defeat') { state.screen = 'title'; stageTitle(); return; }
  confirmTile(tileFromEvent(e));
});

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) { startBattle(); return; }
  if ((state.screen === 'victory' || state.screen === 'defeat') && k === 'enter') { state.screen = 'title'; stageTitle(); return; }
  if (state.screen !== 'battle') return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (moves[k] && !(k === 'w' && state.phase === 'move' && e.shiftKey)) {
    state.cursor = {
      x: Math.max(0, Math.min(COLS - 1, state.cursor.x + moves[k][0])),
      y: Math.max(0, Math.min(ROWS - 1, state.cursor.y + moves[k][1])),
    };
    const occupant = unitAt(state.units, state.cursor.x, state.cursor.y);
    if (occupant) state.inspect = occupant;
    if (state.phase === 'move' && state.reachable) {
      const dest = state.reachable.get(state.cursor.y * COLS + state.cursor.x);
      state.hoverPath = dest ? dest.path : null;
    }
    if (state.phase === 'target' && occupant && occupant !== state.active) {
      state.hoverUnit = occupant;
      updateForecast();
    }
    e.preventDefault();
  } else if (k === 'enter' || k === ' ') {
    confirmTile(state.cursor);
    e.preventDefault();
  } else if (k === 'escape') {
    if (state.phase === 'target') {
      // Step back: the unit has not struck, let it choose movement again
      // only if it has not moved this turn.
      if (state.active.movedTiles === 0) enterMovePhase();
    }
  } else if (k === 'q' && state.phase === 'move' && !state.anim) {
    say(`${state.active.name} holds position.`);
    enterTargetPhase();
  }
});

// --- screenshot staging --------------------------------------------------
function stageTitle() {
  state.units = freshArmy();
  buildQueue();
  state.active = state.queue[0];
  state.inspect = state.units[0];
  state.round = 1; state.score = 0; state.kills = 0;
  state.log = ['The Ashen host comes for the ford.'];
}

function stageBattle() {
  startBattle();
  // A mid-battle tableau: both lines bloodied, archer to act with ranges shown.
  const by = name => state.units.find(u => u.name === name);
  const place = (name, x, y, hp) => { const u = by(name); u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; };
  place('Ser Branna', 5, 3, 24);
  place('Wren', 4, 2, 21);
  place('Odile', 3, 5, 15);
  place('Tomas', 3, 3, 22);
  place('Perrin', 5, 6, 19);
  place('Ghor', 7, 3, 26);
  place('Sable', 9, 1, 20);
  place('Mirelle', 9, 5, 18);
  place('Thornfang', 7, 7, 11);
  place('Briarjaw', 8, 2, 18);
  place('Usk', 8, 6, 30);
  place('Captain Vey', 10, 3, 36);
  state.round = 3; state.score = 480; state.kills = 0;
  state.log = [
    'Ser Branna hits Ghor for 7.',
    'Sable misses Wren — Emberwood cover.',
    'Odile hits Thornfang for 9. Fire splashes onto Usk.',
    'Round 3. Wren to act.',
  ];
  buildQueue();
  const wren = by('Wren');
  state.queueIndex = state.queue.indexOf(wren);
  state.active = wren;
  state.inspect = wren;
  state.cursor = { x: 6, y: 2 };
  enterMovePhase();
  const dest = state.reachable.get(2 * COLS + 6);
  state.hoverPath = dest ? dest.path : null;
}

function stageForecast() {
  stageBattle();
  const by = name => state.units.find(u => u.name === name);
  const odile = by('Odile');
  state.queueIndex = state.queue.indexOf(odile);
  state.active = odile;
  state.inspect = odile;
  const branna = by('Ser Branna');
  branna.x = 4; branna.y = 3; branna.px = 4; branna.py = 3;
  odile.x = 6; odile.y = 3; odile.px = 6; odile.py = 3;
  odile.movedTiles = 3;
  state.phase = 'target';
  state.targetTiles = attackRing(odile, odile.x, odile.y);
  state.hoverUnit = by('Ghor');
  state.cursor = { x: 7, y: 3 };
  updateForecast();
  state.log.push('Odile lines up a cinder bolt on Ghor.');
}

function stageVictory() {
  stageBattle();
  for (const u of state.units) if (u.side === 'enemy') u.alive = false;
  const by = name => state.units.find(u => u.name === name);
  by('Ser Branna').hp = 18; by('Wren').hp = 21; by('Odile').hp = 9;
  by('Tomas').hp = 22; by('Perrin').hp = 14;
  state.screen = 'victory';
  state.phase = 'idle';
  state.round = 6; state.kills = 7; state.score = 1740;
  state.reachable = null;
}

// --- main loop -----------------------------------------------------------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;
  if (!shot) {
    stepAnim(dt);
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter(f => f.age < 1.2);
    for (const u of state.units) if (u.flash > 0) u.flash -= dt;
    if (state.screen === 'battle' && state.phase === 'enemy' && !state.anim) {
      state.waitTimer -= dt;
      if (state.waitTimer <= 0) enemyAct();
    }
    if (state.pendingEnd) {
      state.waitTimer -= dt;
      if (state.waitTimer <= 0) { state.pendingEnd = false; endTurn(); }
    }
  }
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);
  drawBackdrop(ctx, shot ? 12.5 : time);
  drawBoard(ctx, state, shot ? 12.5 : time);
  drawUnits(ctx, state, shot ? 12.5 : time);
  drawTopBar(ctx, state);
  drawTurnOrder(ctx, state);
  drawUnitCard(ctx, state);
  drawForecast(ctx, state);
  drawLog(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, shot ? 12.5 : time);
  if (state.screen === 'victory' || state.screen === 'defeat') drawEnd(ctx, state);
  requestAnimationFrame(frame);
}

if (shot === 'battle') stageBattle();
else if (shot === 'forecast') stageForecast();
else if (shot === 'victory') stageVictory();
else if (shot === 'title') { stageTitle(); state.screen = 'title'; }
else stageTitle();
requestAnimationFrame(frame);
