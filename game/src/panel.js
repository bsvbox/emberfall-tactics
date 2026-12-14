// Top bar, turn-order rail, unit card, damage forecast and end screens.
import { CLASSES, PANEL_X, VIEW_H, VIEW_W } from './config.js';
import { drawUnitToken } from './render.js';
import { terrainAt } from './units.js';

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(34,24,16,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(20,14,9,0.95)';
  ctx.fillRect(0, 0, VIEW_W, 62);
  ctx.fillStyle = '#8a6a3f';
  ctx.fillRect(0, 62, VIEW_W, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('EMBERFALL TACTICS', 28, 42);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#e8dcc4';
  const foes = state.units.filter(u => u.alive && u.side === 'enemy').length;
  const allies = state.units.filter(u => u.alive && u.side === 'player').length;
  ctx.fillText(`Round ${state.round}   ·   Your company ${allies}   ·   Ashen host ${foes}   ·   Score ${state.score}`, 470, 40);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb27a';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('Defeat the Ashen host at the ford', VIEW_W - 28, 40);
}

export function drawTurnOrder(ctx, state) {
  const x = PANEL_X, y = 84, w = VIEW_W - PANEL_X - 24;
  panelBox(ctx, x, y, w, 112);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('TURN ORDER', x + 16, y + 26);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#cbb894';
  ctx.fillText('fastest acts first', x + 132, y + 26);
  const queue = state.queue.slice(state.queueIndex, state.queueIndex + 7);
  queue.forEach((unit, i) => {
    const cx = x + 38 + i * 60, cy = y + 66;
    if (i === 0) {
      ctx.strokeStyle = '#ffdc78';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 27, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawUnitToken(ctx, unit, cx, cy, 23, { dim: unit.acted });
    ctx.fillStyle = unit.side === 'player' ? '#9fd0ff' : '#ff9a7a';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit.name.split(' ').pop(), cx, cy + 40);
    if (i < queue.length - 1) {
      ctx.fillStyle = '#8a6a3f';
      ctx.font = '16px Georgia, serif';
      ctx.fillText('›', cx + 30, cy + 5);
    }
  });
}

export function drawUnitCard(ctx, state) {
  const x = PANEL_X, y = 202, w = VIEW_W - PANEL_X - 24;
  panelBox(ctx, x, y, w, 196);
  const unit = state.inspect || state.active;
  if (!unit) return;
  const c = CLASSES[unit.cls];
  drawUnitToken(ctx, unit, x + 52, y + 56, 38, {});
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3dc';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(unit.name, x + 104, y + 46);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = unit.side === 'player' ? '#9fd0ff' : '#ff9a7a';
  ctx.fillText(`${c.label} · ${unit.side === 'player' ? 'Your company' : 'Ashen host'}`, x + 104, y + 70);
  ctx.fillStyle = '#e8dcc4';
  ctx.font = '15px Georgia, serif';
  const ground = terrainAt(unit.x, unit.y);
  const rows = [
    [`HP ${unit.hp} / ${unit.maxHp}`, `Move ${unit.move}`],
    [`Atk ${unit.atk} · Def ${unit.def}`, `Range ${unit.range[0]}${unit.range[1] > unit.range[0] ? '–' + unit.range[1] : ''}`],
    [`Speed ${unit.speed} · Skill ${unit.skill}`, ground.name],
  ];
  rows.forEach((row, i) => {
    ctx.fillText(row[0], x + 20, y + 118 + i * 24);
    ctx.fillText(row[1], x + 210, y + 118 + i * 24);
  });
  // HP bar.
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x + 104, y + 80, w - 128, 10);
  ctx.fillStyle = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#ffc94d' : '#ff5a4d';
  ctx.fillRect(x + 104, y + 80, (w - 128) * frac, 10);
  ctx.fillStyle = '#cbb894';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText(`${c.weapon} — ${c.blurb}`, x + 20, y + 184);
}

export function drawForecast(ctx, state) {
  const x = PANEL_X, y = 412, w = VIEW_W - PANEL_X - 24;
  panelBox(ctx, x, y, w, 132);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = 'bold 17px Georgia, serif';
  const f = state.forecast;
  if (state.phase === 'target' && f && state.hoverUnit) {
    const a = state.active, d = state.hoverUnit;
    ctx.fillText(state.healMode ? 'HEAL' : 'FORECAST', x + 16, y + 28);
    drawUnitToken(ctx, a, x + 44, y + 68, 24, {});
    drawUnitToken(ctx, d, x + w - 44, y + 68, 24, {});
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3dc';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(a.name.split(' ').pop(), x + 44, y + 108);
    ctx.fillText(d.name.split(' ').pop(), x + w - 44, y + 108);
    ctx.font = 'bold 21px Georgia, serif';
    if (state.healMode) {
      ctx.fillStyle = '#8fe388';
      ctx.fillText(`+${f.dmg} HP`, x + w / 2, y + 62);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = '#e8dcc4';
      ctx.fillText('click to mend', x + w / 2, y + 88);
    } else {
      ctx.fillStyle = '#ffb27a';
      ctx.fillText(`${f.dmg} dmg · ${f.hit}% hit`, x + w / 2, y + 58);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = '#e8dcc4';
      const bits = [`crit ${f.crit}%`];
      if (f.splash) bits.push('splashes neighbours');
      if (f.counter) bits.push(`counter ${f.counterDmg} @ ${f.counterHit}%`);
      else bits.push('no counter');
      ctx.fillText(bits.join(' · '), x + w / 2, y + 84);
      ctx.fillStyle = '#cbb894';
      ctx.fillText(f.dmg >= d.hp ? 'This would fell them.' : 'Click to strike · Esc to step back', x + w / 2, y + 108);
    }
    return;
  }
  ctx.fillText('ORDERS', x + 16, y + 28);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#e8dcc4';
  const lines = state.phase === 'move'
    ? ['Blue tiles: where they can move.', 'Red wash: where they can strike.', 'Click a tile, or press Q to hold.']
    : state.phase === 'target'
      ? ['Choose a target in the red ring.', 'Hover to preview the fight.', 'Esc steps back to movement.']
      : state.active && state.active.side === 'enemy'
        ? ['The Ashen host is moving…', 'Hold the bridge. Guard the cleric.', '']
        : ['Click a unit to inspect it.', '', ''];
  lines.forEach((line, i) => ctx.fillText(line, x + 16, y + 58 + i * 26));
}

export function drawLog(ctx, state) {
  const x = PANEL_X, y = 558, w = VIEW_W - PANEL_X - 24;
  panelBox(ctx, x, y, w, VIEW_H - y - 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('BATTLE LOG', x + 16, y + 24);
  ctx.font = '14.5px Georgia, serif';
  state.log.slice(-4).forEach((line, i) => {
    ctx.fillStyle = i === 3 ? '#fff3dc' : '#c9b894';
    ctx.fillText(line, x + 16, y + 50 + i * 22);
  });
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,7,4,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf8a';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('EMBERFALL', 400, 240);
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = '#ffb27a';
  ctx.fillText('T A C T I C S', 400, 300);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#f2e6cc';
  ctx.fillText('Five souls hold the ford against the Ashen host.', 400, 356);
  ctx.fillText('Move on blue, strike in red, mind the turn order.', 400, 388);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#cbb894';
  ctx.fillText('Mouse or arrows + Enter · Q hold · Esc back', 400, 432);
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.fillStyle = `rgba(255,220,140,${pulse})`;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Click or press Enter to begin', 400, 510);
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,7,4,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const won = state.screen === 'victory';
  ctx.fillStyle = won ? '#ffdc78' : '#ff8a70';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText(won ? 'THE FORD HOLDS' : 'THE FORD FALLS', 400, 250);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#f2e6cc';
  const survivors = state.units.filter(u => u.alive && u.side === 'player');
  ctx.fillText(won
    ? `Captain Vey's host is broken. ${survivors.length} of your company still stand.`
    : 'The Ashen host crosses the river. The embers remember.', 400, 306);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#ffcf8a';
  ctx.fillText(`Score ${state.score} · Rounds ${state.round} · Foes felled ${state.kills}`, 400, 366);
  if (won && survivors.length) {
    survivors.forEach((u, i) => {
      const cx = 400 + (i - (survivors.length - 1) / 2) * 96;
      drawUnitToken(ctx, u, cx, 452, 34, {});
      ctx.fillStyle = '#e8dcc4';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(u.name, cx, 512);
      ctx.fillText(`${u.hp} HP`, cx, 534);
    });
  }
  ctx.fillStyle = '#ffdc78';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Click or press Enter to play again', 400, 612);
}
