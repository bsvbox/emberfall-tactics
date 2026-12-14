// All drawing: the ford, terrain art, unit tokens, highlights and the side panel.
import { BOARD_X, BOARD_Y, CLASSES, COLS, MAP_ROWS, PANEL_X, ROWS, TERRAIN, TILE, VIEW_H, VIEW_W } from './config.js';

export const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seeded(x, y, n) {
  let v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#241a12');
  g.addColorStop(0.55, '#1b130d');
  g.addColorStop(1, '#120d09');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Drifting embers.
  for (let i = 0; i < 42; i++) {
    const ex = (seeded(i, 3, 1) * VIEW_W + time * (6 + seeded(i, 5, 2) * 14)) % VIEW_W;
    const ey = (seeded(i, 7, 3) * VIEW_H - time * 9) % VIEW_H;
    ctx.fillStyle = `rgba(255,${140 + Math.floor(seeded(i, 9, 4) * 70)},60,${0.12 + seeded(i, 11, 5) * 0.3})`;
    ctx.beginPath();
    ctx.arc(ex, ey < 0 ? ey + VIEW_H : ey, 1 + seeded(i, 13, 6) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTerrainArt(ctx, ch, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (ch === 'F') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + seeded(x, y, i) * 34;
      const ty = py + 16 + seeded(y, x, i + 4) * 30;
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(tx - 2, ty + 8, 4, 8);
      ctx.fillStyle = i % 2 ? '#2f5230' : '#38603a';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 16);
      ctx.lineTo(tx - 11, ty + 10);
      ctx.lineTo(tx + 11, ty + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,150,70,0.5)';
      ctx.beginPath();
      ctx.arc(tx + 4, ty - 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ch === 'H') {
    ctx.fillStyle = '#7d6f52';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + TILE - 10);
    ctx.lineTo(cx, py + 12);
    ctx.lineTo(px + TILE - 8, py + TILE - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(cx - 7, py + 24);
    ctx.lineTo(cx, py + 12);
    ctx.lineTo(cx + 7, py + 24);
    ctx.lineTo(cx + 2, py + 28);
    ctx.lineTo(cx - 3, py + 25);
    ctx.closePath();
    ctx.fill();
  } else if (ch === 'W') {
    ctx.strokeStyle = 'rgba(190,225,245,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 17;
      const off = Math.sin(time * 1.6 + x + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(px + 8 + off, wy);
      ctx.quadraticCurveTo(px + 22 + off, wy - 5, px + 36 + off, wy);
      ctx.quadraticCurveTo(px + 48 + off, wy + 5, px + TILE - 6 + off, wy);
      ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = '#6d5a43';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3, py + 6 + i * 14, TILE - 6, 10);
    ctx.fillStyle = '#54432f';
    ctx.fillRect(px + 3, py + 2, TILE - 6, 5);
    ctx.fillRect(px + 3, py + TILE - 7, TILE - 6, 5);
  } else if (ch === 'T') {
    ctx.fillStyle = '#c9b184';
    ctx.fillRect(px + 10, py + 18, TILE - 20, TILE - 26);
    ctx.fillStyle = '#a33b2e';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 20);
    ctx.lineTo(cx, py + 4);
    ctx.lineTo(px + TILE - 6, py + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(cx - 6, py + TILE - 24, 12, 16);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(cx - 2, py + 26, 4, 6);
  } else {
    ctx.fillStyle = 'rgba(255,255,230,0.16)';
    for (let i = 0; i < 4; i++) {
      const gx = px + 8 + seeded(x, y, i + 9) * 46;
      const gy = py + 10 + seeded(y, x, i + 13) * 42;
      ctx.fillRect(gx, gy, 2, 6);
      ctx.fillRect(gx + 3, gy + 2, 2, 4);
    }
  }
}

export function drawBoard(ctx, state, time) {
  // Frame.
  ctx.fillStyle = '#0d0906';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = MAP_ROWS[y][x];
      const t = TERRAIN[ch];
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = (x + y) % 2 ? t.color : t.dark;
      ctx.fillRect(px, py, TILE, TILE);
      drawTerrainArt(ctx, ch, x, y, time);
      ctx.strokeStyle = 'rgba(20,14,8,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    }
  }
  drawHighlights(ctx, state, time);
}

function drawHighlights(ctx, state, time) {
  const pulse = 0.55 + Math.sin(time * 5) * 0.18;
  if (state.phase === 'move' && state.reachable) {
    for (const tile of state.reachable.values()) {
      const px = BOARD_X + tile.x * TILE, py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = `rgba(90,170,255,${pulse * 0.5})`;
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(170,220,255,0.9)';
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
    // Attack ring beyond the move, shown faintly so ranges read at a glance.
    if (state.threatRing) {
      for (const tile of state.threatRing) {
        const px = BOARD_X + tile.x * TILE, py = BOARD_Y + tile.y * TILE;
        ctx.fillStyle = 'rgba(255,90,70,0.30)';
        ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      }
    }
    if (state.hoverPath && state.hoverPath.length > 1) {
      ctx.fillStyle = '#fff3cf';
      for (const [x, y] of state.hoverPath) {
        const [cx, cy] = tileCenter(x, y);
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (state.phase === 'target') {
    for (const tile of state.targetTiles || []) {
      const px = BOARD_X + tile.x * TILE, py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = `rgba(255,80,60,${pulse * 0.55})`;
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ffb3a0';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
    if (state.hoverUnit) {
      const [cx, cy] = tileCenter(state.hoverUnit.x, state.hoverUnit.y);
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, TILE * 0.46, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Keyboard cursor.
  if (state.cursor && state.screen === 'battle') {
    const px = BOARD_X + state.cursor.x * TILE, py = BOARD_Y + state.cursor.y * TILE;
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = 2;
    const c = 12;
    for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [TILE, 0, -1, 1], [0, TILE, 1, -1], [TILE, TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * c, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + dy * c);
      ctx.stroke();
    }
  }
}

function drawClassMark(ctx, unit, cx, cy, r) {
  ctx.fillStyle = CLASSES[unit.cls].trim;
  ctx.strokeStyle = CLASSES[unit.cls].trim;
  ctx.lineWidth = 3;
  const cls = unit.cls;
  if (cls === 'knight' || cls === 'brute') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.45, cy - r * 0.35);
    ctx.lineTo(cx + r * 0.4, cy + r * 0.3);
    ctx.lineTo(cx, cy + r * 0.6);
    ctx.lineTo(cx - r * 0.4, cy + r * 0.3);
    ctx.lineTo(cx - r * 0.45, cy - r * 0.35);
    ctx.closePath();
    ctx.fill();
  } else if (cls === 'archer' || cls === 'cinder') {
    ctx.beginPath();
    ctx.arc(cx - r * 0.15, cy, r * 0.55, -1.25, 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.15 + Math.cos(-1.25) * r * 0.55, cy + Math.sin(-1.25) * r * 0.55);
    ctx.lineTo(cx - r * 0.15 + Math.cos(1.25) * r * 0.55, cy + Math.sin(1.25) * r * 0.55);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy);
    ctx.lineTo(cx + r * 0.55, cy);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (cls === 'mage' || cls === 'hexer') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.5, cy + r * 0.25);
    ctx.lineTo(cx - r * 0.5, cy + r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - r * 0.62, cy + r * 0.25, r * 1.24, r * 0.16);
  } else if (cls === 'cleric') {
    ctx.fillRect(cx - r * 0.14, cy - r * 0.55, r * 0.28, r * 1.1);
    ctx.fillRect(cx - r * 0.42, cy - r * 0.2, r * 0.84, r * 0.28);
  } else if (cls === 'lancer') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.4);
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.62, cy - r * 0.62);
    ctx.lineTo(cx + r * 0.28, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.55, cy - r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (cls === 'wolf') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * r * 0.15, cy - r * 0.3);
      ctx.lineTo(cx + s * r * 0.5, cy - r * 0.68);
      ctx.lineTo(cx + s * r * 0.52, cy - r * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx - r * 0.18, cy + r * 0.05, 3, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.18, cy + r * 0.05, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (cls === 'captain') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + r * 0.35);
    ctx.lineTo(cx - r * 0.5, cy - r * 0.25);
    ctx.lineTo(cx - r * 0.22, cy + r * 0.02);
    ctx.lineTo(cx, cy - r * 0.5);
    ctx.lineTo(cx + r * 0.22, cy + r * 0.02);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.25);
    ctx.lineTo(cx + r * 0.5, cy + r * 0.35);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawUnitToken(ctx, unit, cx, cy, r, opts = {}) {
  const c = CLASSES[unit.cls];
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.82, r * 0.8, r * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.2, cx, cy, r);
  g.addColorStop(0, c.trim);
  g.addColorStop(0.35, c.color);
  g.addColorStop(1, '#201612');
  ctx.fillStyle = unit.flash > 0 ? '#fff2e0' : g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'player' ? '#9fd0ff' : '#ff9a7a';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3.5, 0, Math.PI * 2);
  ctx.stroke();
  drawClassMark(ctx, unit, cx, cy, r * 0.82);
  ctx.restore();
}

export function drawUnits(ctx, state, time) {
  const sorted = [...state.units].filter(u => u.alive).sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    const [cx, cy] = tileCenter(unit.px, unit.py);
    const bob = state.active === unit ? Math.sin(time * 6) * 2.5 : 0;
    if (state.active === unit && state.screen === 'battle') {
      ctx.strokeStyle = `rgba(255,220,120,${0.7 + Math.sin(time * 6) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, TILE * 0.47, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffdc78';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - TILE * 0.62 + bob);
      ctx.lineTo(cx + 7, cy - TILE * 0.62 + bob);
      ctx.lineTo(cx, cy - TILE * 0.48 + bob);
      ctx.closePath();
      ctx.fill();
    }
    drawUnitToken(ctx, unit, cx + unit.lungeX, cy + unit.lungeY + bob * 0.4, TILE * 0.38, { dim: unit.acted && state.active !== unit });
    // HP bar.
    const w = TILE * 0.78, frac = Math.max(0, unit.hp / unit.maxHp);
    const bx = cx - w / 2, by = cy + TILE * 0.4;
    ctx.fillStyle = 'rgba(10,8,6,0.8)';
    ctx.fillRect(bx - 1, by - 1, w + 2, 8);
    ctx.fillStyle = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#ffc94d' : '#ff5a4d';
    ctx.fillRect(bx, by, w * frac, 6);
    ctx.fillStyle = '#fff8ea';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(unit.hp), cx, by + 6);
  }
  // Floating combat text.
  for (const f of state.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.15);
    ctx.font = `bold ${f.big ? 30 : 22}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,10,4,0.9)';
    const yy = cy - 26 - f.age * 42;
    ctx.strokeText(f.text, cx, yy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, yy);
    ctx.globalAlpha = 1;
  }
}
