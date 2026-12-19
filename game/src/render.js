// Chase-view renderer: the glider in frame over terraced rice fields at
// dusk, parcel rings ahead, thermal columns rising, instruments lit
// (speed, altitude, heading, variometer, hull, daylight as fuel).
// Everything is drawn from the physics state — screenshots are real
// renders of this code, staged by shots.js.
import { CONFIG } from './config.js';
import { groundHeight, fieldKind, terraceBand, villageLights } from './terrain.js';
import { missionFor, nextGate } from './physics.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const FOCAL = 540;

const FIELD_COLOURS = [
  ['#6f7fae', '#7d8cb4', '#8d9ab8'], // flooded: mirrors the dusk sky
  ['#3f6d31', '#4c7f38', '#5a9040'], // young rice
  ['#a87c2c', '#bc8c34', '#cfa03e'], // ripe gold
];

export function drawScene(ctx, state, screen, tick) {
  const horizon = 292 - state.pitch * 34 - state.vy * 2.2;
  drawSky(ctx, state, horizon, tick);
  drawMountains(ctx, state, horizon);
  drawGround(ctx, state, horizon);
  drawThermals(ctx, state, horizon, tick);
  drawGates(ctx, state, horizon, tick);
  drawGlider(ctx, state, tick);
  drawHud(ctx, state);
  if (screen === 'title') drawTitle(ctx, state);
  if (screen === 'end') drawEnd(ctx, state);
  if (state.scraping) flashEdges(ctx, 'rgba(255,70,40,0.35)');
  if (state.stalled && screen === 'play') stallWarning(ctx, tick);
}

function project(state, horizon, worldX, worldAlt, ahead) {
  const z = Math.max(8, ahead);
  const scale = FOCAL / z;
  return {
    x: VIEW_W / 2 + (worldX - state.x) * scale,
    y: horizon + (state.alt + 9 - worldAlt) * scale,
    scale,
  };
}

function drawSky(ctx, state, horizon, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 60);
  sky.addColorStop(0, '#2c2a55');
  sky.addColorStop(0.45, '#7a4a72');
  sky.addColorStop(0.78, '#d97b4f');
  sky.addColorStop(1, '#f2b263');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, horizon + 60);
  // Sun low over the valley, drifting with heading.
  const sunX = VIEW_W / 2 - state.bank * 60 - (state.x * 1.2);
  const glow = ctx.createRadialGradient(sunX, horizon - 46, 8, sunX, horizon - 46, 260);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.25, 'rgba(255,170,90,0.45)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, horizon - 320, 560, 420);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(sunX, horizon - 46, 34, 0, Math.PI * 2); ctx.fill();
  // Cloud bands and early stars.
  ctx.fillStyle = 'rgba(255,190,150,0.35)';
  for (let i = 0; i < 7; i += 1) {
    const y = 44 + i * 34;
    const off = ((state.dist * (0.4 + i * 0.13) + i * 310) % 1500) - 120;
    roundedBar(ctx, off, y, 300 - i * 22, 9);
    roundedBar(ctx, off + 640, y + 12, 220 - i * 14, 7);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 46; i += 1) {
    const sx = (i * 173) % VIEW_W;
    const sy = (i * 61) % 150;
    if (sy < horizon - 130) ctx.fillRect(sx, sy, 2, 2);
  }
  // Birds riding the last thermal, silhouetted.
  ctx.strokeStyle = 'rgba(30,24,48,0.85)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i += 1) {
    const bx = 880 + i * 54 + Math.sin(tick / 900 + i) * 16;
    const by = 128 + i * 17 + Math.cos(tick / 700 + i * 2) * 7;
    const flap = Math.sin(tick / 160 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawMountains(ctx, state, horizon) {
  const layers = [
    { colour: '#4a3a63', amp: 74, base: 6, par: 0.012 },
    { colour: '#3a2f52', amp: 52, base: 22, par: 0.03 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    ctx.moveTo(0, horizon + layer.base);
    for (let sx = 0; sx <= VIEW_W; sx += 32) {
      const wx = sx / 90 + state.dist * layer.par - state.x * 0.02;
      const y = horizon + layer.base - layer.amp *
        (0.45 + 0.55 * Math.abs(Math.sin(wx * 1.7) * Math.cos(wx * 0.6)));
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(VIEW_W, horizon + layer.base);
    ctx.closePath(); ctx.fill();
  }
}

function drawGround(ctx, state, horizon) {
  // Terraced field patches in perspective, far to near.
  const rows = [];
  for (let z = 820; z >= 14; z -= z > 300 ? 65 : z > 130 ? 34 : 17) rows.push(z);
  for (let r = 0; r < rows.length - 1; r += 1) {
    const zFar = rows[r]; const zNear = rows[r + 1];
    const rowIndex = Math.floor((state.dist + zFar) / 34);
    for (let col = -8; col < 8; col += 1) {
      const x0 = col * 19; const x1 = x0 + 19;
      const midX = x0 + 9.5;
      // Big terrace patches, not checkerboard: kind changes slowly along
      // and across the valley; flooded mirrors sit low near the river,
      // ripe gold climbs the outer steps.
      const bandRaw = terraceBand(state.dist + zFar, midX);
      let kind = fieldKind(Math.floor(rowIndex / 3), Math.floor((col + 40) / 2));
      if (bandRaw === 0 && kind === 2) kind = 0;
      if (bandRaw >= 3 && kind === 0) kind = 2;
      const band = Math.min(2, bandRaw % 3);
      const p1 = project(state, horizon, x0, groundHeight(state.dist + zFar, x0), zFar);
      const p2 = project(state, horizon, x1, groundHeight(state.dist + zFar, x1), zFar);
      const p3 = project(state, horizon, x1, groundHeight(state.dist + zNear, x1), zNear);
      const p4 = project(state, horizon, x0, groundHeight(state.dist + zNear, x0), zNear);
      ctx.fillStyle = FIELD_COLOURS[kind][band];
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(38,52,30,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    drawRiverSlice(ctx, state, horizon, zFar, zNear);
  }
  drawVillageLights(ctx, state, horizon);
}

function riverCentre(dist) { return Math.sin(dist / 420) * 17; }

function drawRiverSlice(ctx, state, horizon, zFar, zNear) {
  const cFar = riverCentre(state.dist + zFar);
  const cNear = riverCentre(state.dist + zNear);
  const w = 8.5;
  const p1 = project(state, horizon, cFar - w, 0.4, zFar);
  const p2 = project(state, horizon, cFar + w, 0.4, zFar);
  const p3 = project(state, horizon, cNear + w, 0.4, zNear);
  const p4 = project(state, horizon, cNear - w, 0.4, zNear);
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
  ctx.closePath(); ctx.fill();
}

function drawVillageLights(ctx, state, horizon) {
  const segLen = 190;
  const first = Math.floor(state.dist / segLen);
  for (let seg = first; seg < first + 5; seg += 1) {
    for (const light of villageLights(seg)) {
      const ahead = seg * segLen + light.along * segLen - state.dist;
      if (ahead < 24 || ahead > 780) continue;
      const p = project(state, horizon, light.x, 2.5, ahead);
      const r = Math.max(1.4, 130 / ahead);
      ctx.fillStyle = light.warm > 0.5 ? 'rgba(255,196,96,0.95)' : 'rgba(255,224,150,0.9)';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawThermals(ctx, state, horizon, tick) {
  for (const th of state.thermals) {
    const ahead = th.dist - state.dist;
    if (ahead < -60 || ahead > 760) continue;
    const base = project(state, horizon, th.x, 0, Math.max(26, ahead));
    const top = project(state, horizon, th.x, 190, Math.max(26, ahead));
    const w = Math.max(7, CONFIG.thermalHalfWidth * base.scale);
    const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
    grad.addColorStop(0, 'rgba(255,220,160,0.05)');
    grad.addColorStop(1, 'rgba(255,196,110,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(base.x - w, top.y, w * 2, base.y - top.y);
    // Rising rings inside the column.
    ctx.strokeStyle = 'rgba(255,226,170,0.55)';
    ctx.lineWidth = Math.max(1.2, 90 / Math.max(60, ahead));
    for (let i = 0; i < 4; i += 1) {
      const phase = ((tick / 1600) + i / 4) % 1;
      const y = base.y - phase * (base.y - top.y);
      const rw = w * (0.45 + phase * 0.5);
      ctx.beginPath();
      ctx.ellipse(base.x, y, rw, rw * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ahead > 40 && ahead < 420) {
      label(ctx, 'THERMAL', base.x, top.y - 8, Math.max(11, 2600 / ahead), '#ffe2aa');
    }
  }
}

function drawGates(ctx, state, horizon, tick) {
  const gate = nextGate(state);
  for (let i = state.gates.length - 1; i >= state.gateCursor; i -= 1) {
    const g = state.gates[i];
    const ahead = g.dist - state.dist;
    if (ahead < -30 || ahead > 720) continue;
    const isNext = g === gate;
    const p = project(state, horizon, g.x, g.alt, Math.max(20, ahead));
    const r = Math.max(6, g.radius * p.scale);
    const fragile = isNext && state.fragile;
    const colour = fragile ? '#ff5a4e' : isNext ? '#ffd24e' : 'rgba(255,210,110,0.55)';
    ctx.save();
    ctx.shadowColor = colour;
    ctx.shadowBlur = isNext ? 22 : 6;
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2.5, r * 0.11);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.9, 0, Math.PI * 2); ctx.stroke();
    // Flags on the ring so it reads as a target, not a decoration.
    for (const side of [-1, 1]) {
      ctx.fillStyle = fragile ? '#ff5a4e' : '#ff8a3c';
      ctx.beginPath();
      ctx.moveTo(p.x + side * r, p.y - r * 0.16);
      ctx.lineTo(p.x + side * (r + r * 0.34), p.y);
      ctx.lineTo(p.x + side * r, p.y + r * 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (isNext && ahead > 26) {
      const tag = fragile ? 'FRAGILE — SMALL RING' : 'PARCEL RING';
      label(ctx, `${tag} · ${Math.max(0, Math.round(ahead))} m`, p.x, p.y - r - 16,
        Math.max(15, Math.min(24, 5200 / ahead)), fragile ? '#ffb3ab' : '#ffe9a8');
    }
  }
}
function drawGlider(ctx, state, tick) {
  const cx = VIEW_W / 2 - state.bank * 46;
  const cy = 452 - state.pitch * 26 + Math.sin(tick / 620) * 3;
  const roll = state.bank * 0.42;
  // Shadow on the terraces below, shrinking with altitude.
  const shadowScale = Math.max(0.25, 1 - state.alt / 260);
  ctx.fillStyle = 'rgba(24,34,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx + 26, 648, 210 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll);
  const span = 470;
  // Long glider wing, swept tips, orange stripes.
  const wing = ctx.createLinearGradient(-span / 2, 0, span / 2, 0);
  wing.addColorStop(0, '#e8e2d4'); wing.addColorStop(0.5, '#fdf8ec');
  wing.addColorStop(1, '#e8e2d4');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-span / 2, -16);
  ctx.quadraticCurveTo(-span / 4, -36, 0, -30);
  ctx.quadraticCurveTo(span / 4, -36, span / 2, -16);
  ctx.lineTo(span / 2 - 14, 8);
  ctx.quadraticCurveTo(0, -2, -span / 2 + 14, 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#e86a2c';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * (span / 2 - 58), -19);
    ctx.lineTo(side * (span / 2 - 6), -13);
    ctx.lineTo(side * (span / 2 - 20), 0);
    ctx.lineTo(side * (span / 2 - 70), -4);
    ctx.closePath(); ctx.fill();
  }
  // Airbrakes pop up when braking.
  if (state.braking) {
    ctx.fillStyle = '#c94f22';
    for (const side of [-1, 1]) ctx.fillRect(side * 118 - 22, -42, 44, 17);
  }
  // Fuselage tapering to the tail, canopy, pilot.
  const body = ctx.createLinearGradient(0, -34, 0, 44);
  body.addColorStop(0, '#fdf8ec'); body.addColorStop(1, '#cfc4ae');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(27, -30, 24, 8);
  ctx.quadraticCurveTo(18, 40, 7, 58);
  ctx.lineTo(-7, 58);
  ctx.quadraticCurveTo(-18, 40, -24, 8);
  ctx.quadraticCurveTo(-27, -30, 0, -52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.stroke();
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath(); ctx.ellipse(0, -30, 15, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,230,245,0.8)';
  ctx.beginPath(); ctx.ellipse(-5, -38, 6, 10, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath(); ctx.arc(0, -24, 7.5, 0, Math.PI * 2); ctx.fill(); // pilot helmet
  ctx.fillStyle = '#e86a2c';
  ctx.fillRect(-7.5, -27, 15, 4);
  // Tailplane and fin.
  ctx.fillStyle = '#f3ecdc';
  ctx.beginPath();
  ctx.moveTo(-72, 52); ctx.lineTo(72, 52); ctx.lineTo(58, 66); ctx.lineTo(-58, 66);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e86a2c';
  ctx.beginPath();
  ctx.moveTo(-4, 34); ctx.lineTo(0, 6); ctx.lineTo(9, 34); ctx.lineTo(9, 58); ctx.lineTo(-4, 58);
  ctx.closePath(); ctx.fill();
  // The parcel crate slung underneath — red cross when fragile.
  ctx.strokeStyle = 'rgba(60,44,28,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-13, 22); ctx.lineTo(-19, 52);
  ctx.moveTo(13, 22); ctx.lineTo(19, 52);
  ctx.stroke();
  ctx.fillStyle = state.fragile ? '#f6e3d8' : '#b07a3e';
  ctx.fillRect(-24, 52, 48, 36);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2;
  ctx.strokeRect(-24, 52, 48, 36);
  ctx.beginPath();
  ctx.moveTo(-24, 70); ctx.lineTo(24, 70);
  ctx.moveTo(0, 52); ctx.lineTo(0, 88);
  ctx.stroke();
  if (state.fragile) {
    ctx.fillStyle = '#d92c1e';
    ctx.fillRect(-4, 58, 8, 24);
    ctx.fillRect(-12, 66, 24, 8);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,18,34,0.72)';
  ctx.strokeStyle = 'rgba(255,205,130,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
}

function label(ctx, text, x, y, size, colour, align = 'center') {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(10,10,24,0.65)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function roundedBar(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

function drawHud(ctx, state) {
  // Parcels and score, top left — the concrete number, always on screen.
  panel(ctx, 22, 20, 276, 104);
  label(ctx, `PARCELS ${state.parcels}/${CONFIG.winParcels}`, 42, 62, 34, '#ffe9a8', 'left');
  label(ctx, `score ${state.score} · ${(state.dist / 1000).toFixed(1)} km flown`,
    42, 96, 18, '#cfd6f2', 'left');
  // Daylight, top right: dusk is the fuel gauge.
  panel(ctx, VIEW_W - 292, 20, 270, 104);
  const low = state.daylight < 10;
  label(ctx, `DAYLIGHT ${Math.max(0, state.daylight).toFixed(1)}s`,
    VIEW_W - 272, 62, 32, low ? '#ff8a7a' : '#ffe9a8', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundedBar(ctx, VIEW_W - 272, 78, 230, 14);
  ctx.fillStyle = low ? '#ff5a4e' : '#ffb84e';
  const frac = Math.max(0, Math.min(1, state.daylight / 60));
  if (frac > 0.01) roundedBar(ctx, VIEW_W - 272, 78, 230 * frac, 14);
  // Mission and message, top centre.
  label(ctx, missionFor(state), VIEW_W / 2, 46, 23, '#ffffff');
  if (state.messageTime < 4.5) {
    label(ctx, state.message, VIEW_W / 2, 80, 21,
      state.fragile ? '#ffb3ab' : '#ffe2aa');
  }
  if (state.fragile) {
    label(ctx, 'FRAGILE PARCEL ABOARD', VIEW_W / 2, 112, 20, '#ff7a6e');
  }
  drawInstruments(ctx, state);
}

function drawInstruments(ctx, state) {
  // Lit instrument strip: speed, altitude, heading, variometer, hull.
  const y = VIEW_H - 92;
  panel(ctx, 190, y, 900, 76);
  gauge(ctx, 268, y + 38, 'SPEED', `${Math.round(state.speed)}`, 'km/h',
    state.stalled ? '#ff7a6e' : '#aee6ff');
  gauge(ctx, 442, y + 38, 'ALTITUDE', `${Math.max(0, Math.round(state.alt))}`, 'm', '#aee6ff');
  gauge(ctx, 640, y + 38, 'HEADING', `${String(Math.round(state.heading)).padStart(3, '0')}°`,
    compassPoint(state.heading), '#ffe9a8');
  const vario = state.vy >= 0 ? `+${state.vy.toFixed(1)}` : state.vy.toFixed(1);
  gauge(ctx, 822, y + 38, 'VARIO', vario, 'm/s',
    state.inThermal ? '#9fe8a8' : '#cfd6f2');
  // Hull bar and thermal lamp.
  label(ctx, 'HULL', 946, y + 30, 16, '#cfd6f2', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundedBar(ctx, 946, y + 38, 118, 13);
  ctx.fillStyle = state.hull > 45 ? '#7ed492' : state.hull > 20 ? '#ffb84e' : '#ff5a4e';
  if (state.hull > 1) roundedBar(ctx, 946, y + 38, 118 * state.hull / 100, 13);
  ctx.fillStyle = state.inThermal ? '#9fe8a8' : 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.arc(954, y + 66, 7, 0, Math.PI * 2); ctx.fill();
  label(ctx, state.inThermal ? 'IN THERMAL — CLIMB!' : 'thermal',
    968, y + 72, 16, state.inThermal ? '#9fe8a8' : '#8b93b8', 'left');
}

function gauge(ctx, cx, cy, name, value, unit, colour) {
  label(ctx, name, cx, cy - 16, 15, '#8b93b8');
  label(ctx, value, cx, cy + 20, 36, colour);
  label(ctx, unit, cx + 52, cy + 20, 15, '#8b93b8', 'left');
}

function compassPoint(heading) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(heading / 45) % 8];
}

function stallWarning(ctx, tick) {
  if (Math.floor(tick / 320) % 2 === 0) {
    label(ctx, 'STALL — DIVE TO REGAIN SPEED', VIEW_W / 2, 150, 30, '#ff7a6e');
  }
}

function flashEdges(ctx, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 26;
  ctx.strokeRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, state) {
  panel(ctx, 56, 146, 560, 442);
  label(ctx, 'THERMAL COURIER', 92, 226, 54, '#ffe9a8', 'left');
  label(ctx, 'One glider. No engine. Ten parcels before dark.', 92, 264, 22, '#ffffff', 'left');
  const lines = [
    'HOLD  ↑ / SPACE   climb — only inside a thermal',
    'RELEASE / ↓       dive to trade height for speed',
    '← →  or mouse     bank across the terraces',
    'SHIFT             airbrake when the ring is close',
    '',
    'Thread the gold rings to deliver. Each parcel',
    'buys daylight. Every 5th parcel is FRAGILE and',
    'its ring shrinks. Clip a terrace and hull suffers.',
    'Stall below 62 km/h — dive out of it.',
  ];
  lines.forEach((line, i) => {
    label(ctx, line, 92, 308 + i * 27, 21, '#cfd6f2', 'left');
  });
  label(ctx, 'Press ENTER or click to launch', 92, 566, 24, '#9fe8a8', 'left');
  void state;
}

function drawEnd(ctx, state) {
  panel(ctx, 290, 168, 700, 360);
  label(ctx, state.won ? 'ROUTE FLOWN' : 'FLIGHT OVER', VIEW_W / 2, 248, 56,
    state.won ? '#9fe8a8' : '#ffb3ab');
  wrapLabel(ctx, state.endReason, VIEW_W / 2, 300, 23, '#ffffff', 620);
  label(ctx, `Parcels ${state.parcels}/${CONFIG.winParcels} · Score ${state.score} · ` +
    `${(state.dist / 1000).toFixed(1)} km · Hull ${Math.round(state.hull)}%`,
    VIEW_W / 2, 392, 26, '#ffe9a8');
  label(ctx, `Missed rings ${state.missed} · Best streak x${Math.max(state.streak, state.parcels)}`,
    VIEW_W / 2, 434, 21, '#cfd6f2');
  label(ctx, 'Press ENTER to fly the dusk route again', VIEW_W / 2, 492, 23, '#9fe8a8');
}

function wrapLabel(ctx, text, x, y, size, colour, maxWidth) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      lines.push(line); line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => label(ctx, l, x, y + i * (size + 8), size, colour));
}

