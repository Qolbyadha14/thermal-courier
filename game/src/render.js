// Chase view: big rescue helicopter centre frame, cable and stretcher
// swinging below, lit instrument panel across the bottom.
import { drawSkyAndSea, drawCliff, drawPadsAndLedges, drawClimber, project, VIEW } from './terrain.js';
import { stretcherPos, speedKmh } from './physics.js';
import { activeClimber, nearestPad, MISSIONS } from './rescue.js';
import { windWords } from './wind.js';
import { CONFIG } from './config.js';

export function drawFrame(ctx, state) {
  drawSkyAndSea(ctx, state);
  drawCliff(ctx, state);
  drawPadsAndLedges(ctx, state);
  drawTargetMarker(ctx, state);
  drawHelicopter(ctx, state);
  drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'won' || state.phase === 'lost') drawEnd(ctx, state);
}

function drawTargetMarker(ctx, state) {
  const carrying = state.winch.carrying;
  const goal = carrying
    ? { ...nearestPad(state).pad, label: 'DELIVER TO PAD' }
    : (() => { const c = activeClimber(state); return c && { ...c, label: `WINCH ${c.name.toUpperCase()}` }; })();
  if (!goal) return;
  const p = project(state, goal.s, goal.lat, goal.alt);
  const dist = Math.round(Math.hypot(goal.s - state.heli.s, goal.lat - state.heli.lat));
  const x = p ? Math.max(70, Math.min(1210, p.x)) : (goal.s > state.heli.s ? 1180 : 100);
  const y = p ? Math.max(70, Math.min(540, p.y - 66 * p.scale)) : 150;
  ctx.fillStyle = carrying ? '#39d353' : '#ffb020';
  ctx.beginPath();
  ctx.moveTo(x, y + 16); ctx.lineTo(x - 13, y - 8); ctx.lineTo(x + 13, y - 8);
  ctx.fill();
  ctx.font = 'bold 17px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 4;
  const text = `${goal.label} · ${dist} m`;
  ctx.strokeText(text, x, y - 18);
  ctx.fillText(text, x, y - 18);
}

function drawHelicopter(ctx, state) {
  const h = state.heli;
  const bank = Math.max(-0.3, Math.min(0.3, h.vlat * 0.02));
  const bob = Math.sin(state.time * 2.1) * 4;
  const x = VIEW.cx + h.lat * 1.1;
  const y = Math.max(232, Math.min(470, 578 - h.alt * 3.15)) + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);

  // tail boom + tail rotor
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(-58, -18); ctx.lineTo(-238, -44); ctx.lineTo(-244, -26); ctx.lineTo(-60, 4);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(-252, -86, 16, 66);
  ctx.fillStyle = '#c93b2e';
  ctx.fillRect(-252, -86, 16, 20);
  ctx.strokeStyle = 'rgba(30,36,42,.8)';
  ctx.lineWidth = 5;
  const tr = state.time * 40;
  ctx.beginPath();
  ctx.moveTo(-244 + Math.cos(tr) * 30, -58 + Math.sin(tr) * 30);
  ctx.lineTo(-244 - Math.cos(tr) * 30, -58 - Math.sin(tr) * 30);
  ctx.stroke();

  // fuselage: orange rescue livery, white roof, dark belly
  const body = ctx.createLinearGradient(0, -78, 0, 62);
  body.addColorStop(0, '#ff8a3d');
  body.addColorStop(0.55, '#e85d26');
  body.addColorStop(1, '#b23c17');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-86, -34);
  ctx.quadraticCurveTo(-70, -76, 6, -80);
  ctx.quadraticCurveTo(96, -78, 128, -30);
  ctx.quadraticCurveTo(148, 6, 118, 34);
  ctx.quadraticCurveTo(70, 62, -18, 58);
  ctx.quadraticCurveTo(-84, 52, -86, -34);
  ctx.fill();
  ctx.fillStyle = '#f7f2e6';
  ctx.beginPath();
  ctx.moveTo(-70, -52);
  ctx.quadraticCurveTo(0, -82, 82, -66);
  ctx.quadraticCurveTo(30, -50, -70, -52);
  ctx.fill();
  // cockpit glass with crew silhouettes
  const glass = ctx.createLinearGradient(30, -70, 130, 10);
  glass.addColorStop(0, '#bfe6f2');
  glass.addColorStop(1, '#2c5d78');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(38, -64);
  ctx.quadraticCurveTo(104, -62, 126, -26);
  ctx.quadraticCurveTo(132, 2, 108, 16);
  ctx.lineTo(44, 12);
  ctx.quadraticCurveTo(30, -30, 38, -64);
  ctx.fill();
  ctx.fillStyle = 'rgba(18,30,40,.85)';
  ctx.beginPath(); ctx.arc(76, -34, 13, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(104, -30, 11, 0, 7); ctx.fill();
  ctx.fillRect(62, -24, 30, 34);
  // side door open, winch operator, RESCUE lettering
  ctx.fillStyle = '#40261a';
  ctx.fillRect(-34, -44, 58, 74);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(-6, -26, 12, 0, 7); ctx.fill(); // helmet
  ctx.fillStyle = '#274b63';
  ctx.fillRect(-18, -16, 26, 44);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 25px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('RESCUE', -52, 44);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-86, 14, 210, 9);
  // skids
  ctx.strokeStyle = '#2b333b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-72, 88); ctx.lineTo(96, 88);
  ctx.moveTo(-40, 56); ctx.lineTo(-52, 88);
  ctx.moveTo(58, 56); ctx.lineTo(72, 88);
  ctx.stroke();
  // rotor mast + blurred disc + blades
  ctx.fillStyle = '#2b333b';
  ctx.fillRect(-8, -104, 16, 28);
  ctx.fillStyle = 'rgba(240,246,250,.42)';
  ctx.beginPath(); ctx.ellipse(0, -106, 272, 19, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(28,34,40,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -106, 272, 19, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(28,34,40,.92)';
  ctx.lineWidth = 8;
  const ra = state.time * 26;
  for (const off of [0, Math.PI / 2]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(ra + off) * -264, -106 + Math.sin(ra + off) * 16);
    ctx.lineTo(Math.cos(ra + off) * 264, -106 - Math.sin(ra + off) * 16);
    ctx.stroke();
  }
  // engine deck + exhaust
  ctx.fillStyle = '#8a3a1c';
  ctx.beginPath(); ctx.roundRect(-52, -92, 96, 22, 8); ctx.fill();
  ctx.fillStyle = '#2b333b';
  ctx.fillRect(-66, -88, 18, 10);
  ctx.restore();

  drawWinch(ctx, state, x, y);
}

function drawWinch(ctx, state, hx, hy) {
  const w = state.winch;
  const hook = stretcherPos(state);
  const sx = hx + 26 + Math.sin(w.angle) * w.len * 3.15;
  const sy = hy + 42 + Math.cos(w.angle) * w.len * 3.15;
  // winch arm + cable
  ctx.strokeStyle = '#2b333b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(hx + 8, hy + 22); ctx.lineTo(hx + 26, hy + 42); ctx.stroke();
  ctx.strokeStyle = '#1d242b';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(hx + 26, hy + 42); ctx.lineTo(sx, sy); ctx.stroke();
  // stretcher: orange litter, straps, climber aboard when carrying
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(w.angle * 0.7);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.roundRect(-52, -7, 104, 15, 7);
  ctx.fill();
  ctx.strokeStyle = '#7a2d08';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (w.carrying) {
    ctx.fillStyle = '#e2543e';
    ctx.beginPath(); ctx.roundRect(-38, -19, 76, 13, 6); ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(44, -13, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#20262c';
    ctx.lineWidth = 3.4;
    for (const dx of [-24, 2, 26]) {
      ctx.beginPath(); ctx.moveTo(dx, -20); ctx.lineTo(dx, 8); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#20262c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, -7); ctx.lineTo(0, -26); ctx.lineTo(30, -7); ctx.stroke();
  }
  ctx.restore();
  if (w.carrying) drawClimberLabel(ctx, sx, sy - 40, w.carrying.name);
  return hook;
}

function drawClimberLabel(ctx, x, y, name) {
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(0,0,0,.55)';
  ctx.lineWidth = 4;
  ctx.strokeText(name.toUpperCase() + ' ABOARD', x, y);
  ctx.fillText(name.toUpperCase() + ' ABOARD', x, y);
}

function gauge(ctx, x, y, label, value, frac, colour) {
  ctx.fillStyle = '#10181f';
  ctx.beginPath(); ctx.roundRect(x, y, 148, 86, 10); ctx.fill();
  ctx.strokeStyle = '#3d4c59'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8fb6c9';
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, y + 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui';
  ctx.fillText(value, x + 12, y + 56);
  if (frac !== null) {
    ctx.fillStyle = '#26333e';
    ctx.fillRect(x + 12, y + 66, 124, 9);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 12, y + 66, 124 * Math.max(0, Math.min(1, frac)), 9);
  }
}

function drawHud(ctx, state) {
  const h = state.heli;
  // mission + score banners
  ctx.fillStyle = 'rgba(10,20,28,.72)';
  ctx.beginPath(); ctx.roundRect(18, 16, 560, 66, 10); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 21px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(MISSIONS[state.mission].title, 34, 44);
  ctx.fillStyle = '#eaf4f8';
  ctx.font = '17px system-ui';
  ctx.fillText(MISSIONS[state.mission].goal, 34, 70);
  ctx.fillStyle = 'rgba(10,20,28,.72)';
  ctx.beginPath(); ctx.roundRect(986, 16, 276, 66, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 21px system-ui';
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${Math.round(state.score)}`, 1244, 44);
  ctx.font = '17px system-ui';
  ctx.fillText(`RESCUED ${state.rescuedTotal} / 5`, 1244, 70);

  // instrument panel
  ctx.fillStyle = 'rgba(13,22,30,.94)';
  ctx.fillRect(0, 596, VIEW.w, 124);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 596, VIEW.w, 4);
  const gy = 614;
  gauge(ctx, 18, gy, 'ALTITUDE', `${Math.round(h.alt)} m`, h.alt / CONFIG.cliffTop, '#57c7e8');
  gauge(ctx, 178, gy, 'SPEED', `${Math.round(speedKmh(state))} km/h`,
    Math.hypot(h.vs, h.vlat) / CONFIG.maxSpeed, '#57c7e8');
  gauge(ctx, 338, gy, 'HEADING', `${String(Math.round((h.heading + 360) % 360)).padStart(3, '0')}°`, null, '#57c7e8');
  gauge(ctx, 498, gy, 'FUEL', `${Math.round(h.fuel)}%`, h.fuel / 100,
    h.fuel < 22 ? '#ff5347' : '#ffb020');
  gauge(ctx, 658, gy, 'HULL', `${Math.round(h.hull)}%`, h.hull / 100,
    h.hull < 40 ? '#ff5347' : '#39d353');
  gauge(ctx, 818, gy, 'CABLE OUT', `${Math.round(state.winch.len)} m`,
    state.winch.len / CONFIG.winchMax, '#ff8a3d');
  // wind + load lamp block
  ctx.fillStyle = '#10181f';
  ctx.beginPath(); ctx.roundRect(978, gy, 284, 86, 10); ctx.fill();
  ctx.strokeStyle = '#3d4c59'; ctx.stroke();
  ctx.fillStyle = '#8fb6c9';
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText('WIND OFF SEA', 990, gy + 22);
  ctx.fillStyle = Math.abs(state.wind) > 8 ? '#ff5347' : '#fff';
  ctx.font = 'bold 24px system-ui';
  ctx.fillText(`${state.wind.toFixed(1)} m/s ${windWords(state.wind)}`, 990, gy + 52);
  ctx.fillStyle = state.winch.carrying ? '#39d353' : '#43525e';
  ctx.beginPath(); ctx.arc(1002, gy + 72, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#eaf4f8';
  ctx.font = 'bold 15px system-ui';
  ctx.fillText(state.winch.carrying ? 'LOAD ON CABLE' : 'CABLE EMPTY', 1018, gy + 77);
  if (state.events.length) {
    ctx.font = 'bold 20px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.lineWidth = 5;
    const msg = state.events[state.events.length - 1];
    ctx.strokeText(msg, 640, 572);
    ctx.fillText(msg, 640, 572);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,26,.45)';
  ctx.fillRect(0, 0, VIEW.w, 596);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px system-ui';
  ctx.fillText('WINCH OVER BLACKCLIFF', 640, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 25px system-ui';
  ctx.fillText('Helicopter cliff rescue — five climbers, one cable, gusting wind', 640, 196);
  ctx.font = '20px system-ui';
  const lines = [
    'W / S collective climb and sink · ← → fly along the coast',
    'A / D slide toward sea or cliff · Q / E winch cable out and in',
    'Hover slow, lower the stretcher to a climber, lift without swinging her into rock',
    'Deliver to a yellow H pad. Land on a pad to refuel and patch the hull.',
    '',
    'PRESS ENTER TO FLY',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 258 + i * 34));
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,18,26,.55)';
  ctx.fillRect(0, 0, VIEW.w, 596);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === 'won' ? '#39d353' : '#ff5347';
  ctx.font = 'bold 58px system-ui';
  ctx.fillText(state.phase === 'won' ? 'ALL CLIMBERS SAFE' : 'SORTIE LOST', 640, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui';
  ctx.fillText(state.message, 640, 272);
  ctx.font = '22px system-ui';
  ctx.fillText(`Score ${Math.round(state.score)} · rescued ${state.rescuedTotal} of 5`, 640, 318);
  ctx.fillText('Press R to fly again', 640, 366);
}
