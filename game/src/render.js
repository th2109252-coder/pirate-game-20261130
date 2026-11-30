// Blacktide renderer: draws the charted sea, the ships under sail, the cannon
// arc on the water, the crew & cargo panel, and the title / end screens.
// All art is drawn in code — no image files, no network requests.
import { CREW, FONT, PALETTE, PANEL_X, SEA, SHIP, VIEW, WIN_GOLD } from './config.js';
import { ENEMY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, SEA.height);
  g.addColorStop(0, PALETTE.seaDeep);
  g.addColorStop(0.55, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SEA.width, SEA.height);

  // Chart grid: latitude / longitude lines, faint, with a compass rose.
  ctx.strokeStyle = PALETTE.chartLine;
  ctx.lineWidth = 1;
  for (let x = 80; x < SEA.width; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SEA.height); ctx.stroke();
  }
  for (let y = 60; y < SEA.height; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SEA.width, y); ctx.stroke();
  }
  // Dotted trade route across the chart.
  ctx.strokeStyle = 'rgba(232, 213, 164, 0.45)';
  ctx.setLineDash([2, 9]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 640);
  ctx.bezierCurveTo(300, 480, 520, 640, 700, 420);
  ctx.bezierCurveTo(820, 260, 900, 300, 970, 130);
  ctx.stroke();
  ctx.setLineDash([]);

  // Compass rose, top-left of the chart.
  const cx = 92; const cy = 92;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = PALETTE.chartInk;
  ctx.fillStyle = PALETTE.chartInk;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 46 : 28;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -56);
  ctx.fillText('S', 0, 56);
  ctx.fillText('E', 58, 0);
  ctx.fillText('W', -58, 0);
  ctx.restore();

  // Depth soundings and a sea serpent doodle, in chart ink.
  ctx.fillStyle = 'rgba(216, 192, 138, 0.55)';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const soundings = [[300, 90, '12'], [600, 210, '9'], [120, 300, '21'], [880, 480, '14'], [420, 620, '7'], [700, 80, '18']];
  for (const [x, y, n] of soundings) ctx.fillText(n, x, y);
  ctx.strokeStyle = 'rgba(216, 192, 138, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= 20; i += 1) {
    const x = 60 + i * 5;
    const y = 470 + Math.sin(i * 0.9 + t * 0.5) * 7;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Gentle moving swell lines.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 90 + i * 130 + Math.sin(t * 0.4 + i) * 8;
    ctx.beginPath();
    for (let x = 0; x <= SEA.width; x += 24) {
      const yy = y + Math.sin(x * 0.02 + t + i * 2) * 5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawIsland(ctx, is, t) {
  ctx.save();
  ctx.translate(is.x, is.y);
  // Sand ring, then green.
  ctx.fillStyle = '#d9c184';
  ctx.beginPath(); ctx.ellipse(0, 0, is.r, is.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4d7a3a';
  ctx.beginPath(); ctx.ellipse(0, -3, is.r * 0.78, is.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  // Palm trees.
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 3;
  const palms = [[-is.r * 0.3, -6], [is.r * 0.25, -10], [0, 4]];
  for (const [px, py] of palms) {
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 3, py - 14, px + 8, py - 20); ctx.stroke();
    ctx.strokeStyle = '#2f6b2f';
    ctx.lineWidth = 2;
    for (let f = 0; f < 4; f += 1) {
      const a = -Math.PI / 2 + (f - 1.5) * 0.6 + Math.sin(t + px) * 0.05;
      ctx.beginPath();
      ctx.moveTo(px + 8, py - 20);
      ctx.quadraticCurveTo(px + 8 + Math.cos(a) * 12, py - 20 + Math.sin(a) * 12, px + 8 + Math.cos(a) * 18, py - 20 + Math.sin(a) * 18 + 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 3;
  }
  ctx.fillStyle = '#20242a';
  ctx.font = `italic 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(is.name, 0, is.r * 0.72 + 14);
  ctx.restore();
}

function drawRock(ctx, rk) {
  ctx.fillStyle = '#5c6670';
  ctx.beginPath();
  ctx.ellipse(rk.x, rk.y, rk.r, rk.r * 0.7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d8894';
  ctx.beginPath();
  ctx.ellipse(rk.x - 3, rk.y - 3, rk.r * 0.55, rk.r * 0.35, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawShip(ctx, x, y, angle, scale, sailColor, flagColor, isPlayer, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2); // art is drawn pointing up; angle 0 = east
  ctx.scale(scale, scale);
  // Wake.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, 26); ctx.quadraticCurveTo(-14, 40, -6, 52);
  ctx.moveTo(8, 26); ctx.quadraticCurveTo(14, 40, 6, 52);
  ctx.stroke();
  // Hull: dark wood with a gold trim line and a stern castle.
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(15, -18, 13, 8);
  ctx.quadraticCurveTo(12, 26, 0, 32);
  ctx.quadraticCurveTo(-12, 26, -13, 8);
  ctx.quadraticCurveTo(-15, -18, 0, -34);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, 20); ctx.lineTo(12, 20);
  ctx.moveTo(-13, 8); ctx.lineTo(13, 8);
  ctx.stroke();
  ctx.fillStyle = '#5d3a22';
  ctx.fillRect(-9, 22, 18, 8);
  // Deck planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let i = -20; i <= 16; i += 6) {
    ctx.beginPath(); ctx.moveTo(-10, i); ctx.lineTo(10, i); ctx.stroke();
  }
  // Masts and billowing sails.
  const billow = Math.sin(t * 2.2 + x * 0.01) * 2;
  for (const [my, w, h] of [[-14, 30, 26], [8, 24, 20]]) {
    ctx.strokeStyle = '#3a2415';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, my - h - 4); ctx.lineTo(0, my + 8); ctx.stroke();
    ctx.fillStyle = sailColor;
    ctx.beginPath();
    ctx.moveTo(-w / 2, my - h);
    ctx.quadraticCurveTo(0, my - h + billow + 6, w / 2, my - h);
    ctx.quadraticCurveTo(w / 2 - 2, my - 2, 0, my + 2);
    ctx.quadraticCurveTo(-w / 2 + 2, my - 2, -w / 2, my - h);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Yard lines.
    ctx.beginPath(); ctx.moveTo(-w / 2, my - h + 4); ctx.lineTo(w / 2, my - h + 4); ctx.stroke();
  }
  // Jolly Roger / pennant at the mainmast.
  ctx.fillStyle = flagColor;
  ctx.beginPath();
  ctx.moveTo(0, -44); ctx.lineTo(16, -40); ctx.lineTo(0, -36);
  ctx.closePath(); ctx.fill();
  if (isPlayer) {
    // Gun ports along the sides.
    ctx.fillStyle = '#1c1210';
    for (let i = -16; i <= 12; i += 7) {
      ctx.beginPath(); ctx.arc(-12, i, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, i, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCannonArc(ctx, ship, t) {
  const aim = Math.atan2(ship.aimY - ship.y, ship.aimX - ship.x);
  const range = SHIP.cannonRange;
  ctx.save();
  // The firing cone on the water: translucent gold wedge + dashed rim.
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.arc(ship.x, ship.y, range, aim - SHIP.cannonArc, aim + SHIP.cannonArc);
  ctx.closePath();
  ctx.fillStyle = 'rgba(242, 201, 76, 0.13)';
  ctx.fill();
  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = 'rgba(242, 201, 76, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  // Range rings.
  ctx.strokeStyle = 'rgba(242, 201, 76, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ship.x, ship.y, range * 0.55, aim - SHIP.cannonArc, aim + SHIP.cannonArc); ctx.stroke();
  // Pulsing aim point.
  const px = ship.x + Math.cos(aim) * Math.min(range, Math.hypot(ship.aimX - ship.x, ship.aimY - ship.y));
  const py = ship.y + Math.sin(aim) * Math.min(range, Math.hypot(ship.aimX - ship.x, ship.aimY - ship.y));
  const pr = 7 + Math.sin(t * 5) * 1.5;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px - pr - 5, py); ctx.lineTo(px - pr + 2, py);
  ctx.moveTo(px + pr - 2, py); ctx.lineTo(px + pr + 5, py);
  ctx.moveTo(px, py - pr - 5); ctx.lineTo(px, py - pr + 2);
  ctx.moveTo(px, py + pr - 2); ctx.lineTo(px, py + pr + 5);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CANNON ARC', ship.x + 14, ship.y - range * 0.4);
  ctx.restore();
}

function drawCrate(ctx, c) {
  const bob = Math.sin(c.bob) * 2;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-11, -8, 22, 16);
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-11, -8, 22, 16);
  ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(0, -12, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3ead2';
  ctx.fillText(`+${c.gold}`, 0, 26);
  ctx.restore();
}

function drawPanel(ctx, state, t) {
  const x = PANEL_X;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, 0, VIEW.width - x, VIEW.height);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let y = 34;
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText('⚓ BLACKTIDE', x + 16, y);
  y += 8;
  ctx.strokeStyle = 'rgba(216,192,138,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(VIEW.width - 16, y); ctx.stroke();
  y += 30;
  // Hull bar.
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('HULL', x + 16, y);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(state.ship.hull)} / 100`, VIEW.width - 16, y);
  ctx.textAlign = 'left';
  y += 8;
  ctx.fillStyle = '#0f1a28';
  rr(ctx, x + 16, y, VIEW.width - x - 32, 14, 7); ctx.fill();
  ctx.fillStyle = state.ship.hull > 40 ? PALETTE.hull : PALETTE.hullLow;
  rr(ctx, x + 16, y, (VIEW.width - x - 32) * (state.ship.hull / 100), 14, 7); ctx.fill();
  y += 34;
  // Morale bar.
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('CREW MORALE', x + 16, y);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText(`${state.morale}%`, VIEW.width - 16, y);
  ctx.textAlign = 'left';
  y += 8;
  ctx.fillStyle = '#0f1a28';
  rr(ctx, x + 16, y, VIEW.width - x - 32, 10, 5); ctx.fill();
  ctx.fillStyle = '#7ec8f7';
  rr(ctx, x + 16, y, (VIEW.width - x - 32) * (state.morale / 100), 10, 5); ctx.fill();
  y += 32;
  // Cargo.
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('— CARGO HOLD —', x + 16, y);
  y += 26;
  ctx.font = `15px ${FONT}`;
  const cargo = [
    ['🪙  Gold doubloons', `${state.gold}  /  ${WIN_GOLD}`, PALETTE.gold],
    ['🍷  Rum barrels', `${state.rum}`, '#d89a4a'],
    ['🌶  Spice chests', `${state.spice}`, '#c07cc0'],
    ['💣  Cannonballs', `${state.cannonballs}`, '#cfd6dd'],
    ['⭐  Score', `${state.score}`, PALETTE.text],
  ];
  for (const [label, value, color] of cargo) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, x + 16, y);
    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(value, VIEW.width - 16, y);
    ctx.textAlign = 'left';
    y += 24;
  }
  y += 8;
  // Crew roster.
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('— CREW · 8 HANDS —', x + 16, y);
  y += 24;
  ctx.font = `13px ${FONT}`;
  for (const member of CREW) {
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(member.name, x + 16, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(member.role, VIEW.width - 16, y);
    ctx.textAlign = 'left';
    y += 20;
  }
  y += 10;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Wave ${state.wave}  ·  Ships sunk: ${state.sunk}`, x + 16, y);
  y += 20;
  ctx.fillText(`Best score: ${state.best}`, x + 16, y);
  y += 26;
  ctx.fillStyle = 'rgba(216,192,138,0.7)';
  ctx.font = `italic 12px ${FONT}`;
  ctx.fillText('“Take the gold, spare the rum.”', x + 16, y);
}

function drawHud(ctx, state) {
  // Top strip over the sea: wave, objective, controls hint.
  ctx.fillStyle = 'rgba(10, 22, 36, 0.72)';
  ctx.fillRect(0, 0, SEA.width, 40);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`WAVE ${state.wave}`, 16, 26);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`🪙 ${state.gold} / ${WIN_GOLD} gold to win`, 130, 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('W/S sails · A/D rudder · Mouse aim · Click / Space fire · P pause · M mute', SEA.width - 14, 25);
  ctx.textAlign = 'left';
  if (state.messageTimer > 0 && state.message) {
    ctx.fillStyle = 'rgba(10, 22, 36, 0.8)';
    const w = ctx.measureText(state.message).width + 28;
    rr(ctx, (SEA.width - w) / 2, 52, w, 30, 8); ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, SEA.width / 2, 72);
    ctx.textAlign = 'left';
  }
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(6, 14, 24, 0.66)';
  ctx.fillRect(0, 0, SEA.width, SEA.height);
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, SEA.width / 2 - 330, 120, 660, 420, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark;
  ctx.lineWidth = 3;
  rr(ctx, SEA.width / 2 - 330, 120, 660, 420, 14); ctx.stroke();
  ctx.fillStyle = '#20242a';
  ctx.textAlign = 'center';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(title, SEA.width / 2, 190);
  ctx.fillStyle = accent;
  ctx.font = `bold 17px ${FONT}`;
  let y = 232;
  for (const line of lines) {
    ctx.fillStyle = '#20242a';
    ctx.font = `16px ${FONT}`;
    ctx.fillText(line, SEA.width / 2, y);
    y += 28;
  }
}

export function draw(ctx, state, t, screen) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSea(ctx, t);
  for (const is of state.islands) drawIsland(ctx, is, t);
  for (const rk of state.rocks) drawRock(ctx, rk);

  // Enemy sails on the horizon: faint distant ships at the chart's edge.
  if (screen === SCREEN_TITLE) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawShip(ctx, 880, 90, Math.PI * 0.55, 0.7, PALETTE.enemySail, '#20242a', false, t);
    drawShip(ctx, 140, 430, -Math.PI * 0.3, 0.6, PALETTE.enemySail, '#20242a', false, t);
    ctx.restore();
  }

  // Cannon arc on the water, under the ships.
  if (screen === SCREEN_PLAY) drawCannonArc(ctx, state.ship, t);

  for (const c of state.crates) if (c.active) drawCrate(ctx, c);

  for (const e of state.enemies) {
    if (!e.active) continue;
    const scale = e.kind === 'galleon' ? 1.15 : e.kind === 'brig' ? 1.0 : 0.85;
    drawShip(ctx, e.x, e.y, e.angle, scale, PALETTE.enemySail, '#20242a', false, t);
    // Enemy hull bar.
    const spec = ENEMY[e.kind];
    ctx.fillStyle = 'rgba(10,22,36,0.7)';
    ctx.fillRect(e.x - 22, e.y - 48, 44, 6);
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(e.x - 22, e.y - 48, 44 * Math.max(0, e.hull / spec.hull), 6);
    ctx.fillStyle = '#f3ead2';
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(e.kind.toUpperCase(), e.x, e.y - 54);
    ctx.textAlign = 'left';
  }

  // Player ship under sail, flashing while invulnerable after a hit.
  if (!(state.ship.invulnerable > 0 && Math.floor(t * 12) % 2 === 0)) {
    drawShip(ctx, state.ship.x, state.ship.y, state.ship.angle, 1.0, PALETTE.playerSail, PALETTE.flag, true, t);
  }

  for (const b of state.balls) {
    if (!b.active) continue;
    ctx.fillStyle = '#14100c';
    ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.stroke();
  }
  for (const s of state.splashes) {
    if (!s.active) continue;
    const p = s.life / s.max;
    ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - p)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.5 + p), 0, Math.PI * 2); ctx.stroke();
  }

  drawHud(ctx, state);
  drawPanel(ctx, state, t);

  if (screen === SCREEN_TITLE) {
    drawOverlay(ctx, 'BLACKTIDE', [
      'Captain Mara Voss and her crew of eight sail the charted sea',
      'for the lost treasure of Isla Dorada — 1,500 gold doubloons.',
      '',
      'W / S — raise & lower sail      A / D — rudder',
      'Mouse — aim the cannons (the gold arc shows their bearing)',
      'Click or Space — fire a broadside      Sail over crates to loot',
      'Sink enemy ships. Mind the islands. Mind your hull.',
      '',
      'Press ENTER or click to set sail',
    ], PALETTE.gold);
  } else if (screen === SCREEN_OVER) {
    drawOverlay(ctx, 'THE SHIP IS LOST', [
      `The Blacktide went down in wave ${state.wave} with ${state.gold} gold aboard.`,
      `Ships sunk: ${state.sunk}    ·    Score: ${state.score}`,
      '',
      'The crew was picked up by a passing brig —',
      'and Mara Voss is already planning the next voyage.',
      '',
      'Press R to sail again',
    ], PALETTE.hullLow);
  } else if (screen === SCREEN_WIN) {
    drawOverlay(ctx, 'THE TREASURE IS YOURS!', [
      `1,500 gold doubloons — Isla Dorada's hoard is aboard the Blacktide.`,
      `Ships sunk: ${state.sunk}    ·    Score: ${state.score}`,
      '',
      'The crew drinks the captain’s rum, the quartermaster counts',
      'the gold twice, and the chart gets a brand-new X.',
      '',
      'Press R to sail again',
    ], PALETTE.gold);
  }
}
