// Chase-view renderer: the glider in frame over terraced rice fields at
// dusk, parcel rings ahead, thermal columns rising, instruments lit
// (speed, altitude, heading, variometer, hull, daylight as fuel).
// Everything is drawn from the physics state — screenshots are real
// renders of this code, staged by shots.js.
import { CONFIG } from './config.js';
import {
  groundHeight, terraceBand, terraceKind, villageLights, palmClusters,
} from './terrain.js';
import { cellHash } from './rng.js';
import { missionFor, nextGate } from './physics.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const FOCAL = 540;

// v2 palette: flooded steps mirror the dusk sky itself (mauve into
// peach), so a flooded terrace is unmistakable next to matte green and
// gold steps. Index 0/1/2 is the step shading (tread / riser shade).
const FIELD_COLOURS = [
  ['#565d94', '#6b639e', '#846a9c'], // flooded: deep dusk sky reflected
  ['#2f5527', '#3f6d31', '#54863c'], // young rice
  ['#8f641f', '#a87c2c', '#c29436'], // ripe gold
];
const BUND = 'rgba(34,42,24,0.85)'; // dark earth bund between steps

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

// Lateral boundaries aligned to the terrace steps (9 m treads from
// |x| = 26, see terrain.js), widening on the outer wall. Colour comes
// from the terrace LEVEL, so each step is one long contour ribbon.
const STEP_EDGES = [0, 13, 26, 35, 44, 53, 62, 71, 80, 92, 106, 124, 148, 180];

function drawGround(ctx, state, horizon) {
  const rows = [];
  for (let z = 820; z >= 14; z -= z > 300 ? 65 : z > 130 ? 34 : 17) rows.push(z);
  for (let r = 0; r < rows.length - 1; r += 1) {
    const zFar = rows[r]; const zNear = rows[r + 1];
    const rowIndex = Math.floor((state.dist + zFar) / 34);
    const rowBlock = Math.floor(rowIndex / 2); // crop rotates along the valley
    for (const side of [-1, 1]) {
      for (let s = 0; s < STEP_EDGES.length - 1; s += 1) {
        const x0 = side * STEP_EDGES[s];
        const x1 = side * STEP_EDGES[s + 1];
        const midX = (x0 + x1) / 2;
        const band = terraceBand(state.dist + zFar, midX);
        const kind = terraceKind(band, rowBlock, side);
        // Alternate tread shading by level and along the valley, so
        // steps separate and long ribbons break into field lengths.
        const shade = (band + rowBlock) % 3 === 0 ? 2 : band % 2 === 0 ? 1 : 0;
        const p1 = project(state, horizon, x0, groundHeight(state.dist + zFar, x0), zFar);
        const p2 = project(state, horizon, x1, groundHeight(state.dist + zFar, x1), zFar);
        const p3 = project(state, horizon, x1, groundHeight(state.dist + zNear, x1), zNear);
        const p4 = project(state, horizon, x0, groundHeight(state.dist + zNear, x0), zNear);
        ctx.fillStyle = FIELD_COLOURS[kind][shade];
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath(); ctx.fill();
        // Sun glint down the middle of a flooded tread.
        if (kind === 0 && zNear < 420) {
          ctx.strokeStyle = 'rgba(255,196,140,0.35)';
          ctx.lineWidth = Math.max(1, 46 / zNear);
          ctx.beginPath();
          ctx.moveTo((p1.x + p2.x) / 2, p1.y);
          ctx.lineTo((p4.x + p3.x) / 2, p4.y);
          ctx.stroke();
        }
        // Dark bund along the step edge (the contour line itself) —
        // only where the level changes, never a full grid.
        if (s >= 1) {
          ctx.strokeStyle = BUND;
          ctx.lineWidth = Math.max(1, Math.min(4.5, 130 / zNear));
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p4.x, p4.y); ctx.stroke();
        }
        // Sparse cross-bund: one field division every few rows,
        // offset per step so divisions never line up into a grid.
        const offset = Math.floor(cellHash(s * 3 + (side > 0 ? 40 : 0), 7) * 3);
        if ((rowIndex + offset) % 3 === 0 && s >= 1) {
          ctx.strokeStyle = 'rgba(30,38,20,0.72)';
          ctx.lineWidth = Math.max(1.2, Math.min(4, 120 / zNear));
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
      }
    }
    drawRiverSlice(ctx, state, horizon, zFar, zNear);
  }
  drawPalms(ctx, state, horizon);
  drawVillageLights(ctx, state, horizon);
}

// Palm silhouettes on the bunds: curved trunk, drooping fronds. Drawn
// far to near so nearer trees overlap the steps behind them.
function drawPalms(ctx, state, horizon) {
  const segLen = 110;
  const first = Math.floor(state.dist / segLen);
  const palms = [];
  for (let seg = first; seg < first + 8; seg += 1) {
    for (const palm of palmClusters(seg)) {
      const ahead = seg * segLen + palm.along * segLen - state.dist;
      if (ahead > 36 && ahead < 700) palms.push({ ...palm, ahead });
    }
  }
  palms.sort((a, b) => b.ahead - a.ahead);
  for (const palm of palms) {
    const base = project(state, horizon, palm.x,
      groundHeight(state.dist + palm.ahead, palm.x), palm.ahead);
    const h = Math.min(155, (540 / palm.ahead) * 18 * palm.tall);
    if (h < 9) continue;
    const topX = base.x + palm.lean * h * 0.45;
    const topY = base.y - h;
    ctx.strokeStyle = 'rgba(38,34,26,0.9)';
    ctx.lineWidth = Math.max(1.2, h * 0.045);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.quadraticCurveTo(base.x + palm.lean * h * 0.12, base.y - h * 0.6, topX, topY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(26,52,30,0.92)';
    ctx.lineWidth = Math.max(1.1, h * 0.035);
    for (let f = 0; f < 7; f += 1) {
      const ang = Math.PI * (0.08 + f * 0.14); // fan of fronds
      const len = h * (0.42 + (f % 3) * 0.07);
      const ex = topX + Math.cos(ang) * len * (f < 3.5 ? -1 : 1) * 0.9;
      const ey = topY - Math.sin(ang) * len * 0.45 + len * 0.38;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + (ex - topX) * 0.55, topY - len * 0.34, ex, ey);
      ctx.stroke();
    }
  }
}

function riverCentre(dist) { return Math.sin(dist / 420) * 17; }

function drawRiverSlice(ctx, state, horizon, zFar, zNear) {
  // A narrow winding river, not a runway centreline: half the v1
  // width, deep reflective water with the sunset on it.
  const cFar = riverCentre(state.dist + zFar);
  const cNear = riverCentre(state.dist + zNear);
  const w = 4.2;
  const p1 = project(state, horizon, cFar - w, 0.4, zFar);
  const p2 = project(state, horizon, cFar + w, 0.4, zFar);
  const p3 = project(state, horizon, cNear + w, 0.4, zNear);
  const p4 = project(state, horizon, cNear - w, 0.4, zNear);
  ctx.fillStyle = '#a86a52';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
  ctx.closePath(); ctx.fill();
}

function drawVillageLights(ctx, state, horizon) {
  // Tiny huts with lit windows along the river: place and scale, and
  // the reason the parcel route exists. Halo first, then the hut
  // silhouette, then the warm window itself.
  const segLen = 190;
  const first = Math.floor(state.dist / segLen);
  for (let seg = first; seg < first + 5; seg += 1) {
    for (const light of villageLights(seg)) {
      const ahead = seg * segLen + light.along * segLen - state.dist;
      if (ahead < 24 || ahead > 780) continue;
      const p = project(state, horizon, light.x, 2.5, ahead);
      const r = Math.max(1.6, 150 / ahead);
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.5);
      halo.addColorStop(0, 'rgba(255,198,100,0.5)');
      halo.addColorStop(1, 'rgba(255,198,100,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 4.5, 0, Math.PI * 2); ctx.fill();
      if (ahead < 520) {
        const w = Math.max(6, 4400 / ahead);
        const h = w * 0.62;
        ctx.fillStyle = 'rgba(30,26,38,0.88)';
        ctx.beginPath(); // walls + pitched roof in one silhouette
        ctx.moveTo(p.x - w / 2, p.y + h * 0.4);
        ctx.lineTo(p.x - w / 2, p.y - h * 0.25);
        ctx.lineTo(p.x, p.y - h * 0.75);
        ctx.lineTo(p.x + w / 2, p.y - h * 0.25);
        ctx.lineTo(p.x + w / 2, p.y + h * 0.4);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = light.warm > 0.5 ? 'rgba(255,196,96,0.98)' : 'rgba(255,228,160,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawThermals(ctx, state, horizon, tick) {
  // v2: a narrow rising spiral, not a translucent rectangle. Two
  // helical strands + drifting motes keep the terraces and the ring
  // readable through the column. Visual width is capped — the physics
  // half-width (CONFIG.thermalHalfWidth) is unchanged; only the ink
  // stops washing out the centre of the frame when a column is close.
  for (const th of state.thermals) {
    const ahead = th.dist - state.dist;
    if (ahead < -60 || ahead > 760) continue;
    const base = project(state, horizon, th.x, 0, Math.max(26, ahead));
    const top = project(state, horizon, th.x, 190, Math.max(26, ahead));
    const w = Math.max(9, Math.min(88, CONFIG.thermalHalfWidth * base.scale * 0.62));
    const height = base.y - top.y;
    if (height < 24) continue;
    // Faint warm core, far narrower than the old wash.
    const core = ctx.createLinearGradient(0, top.y, 0, base.y);
    core.addColorStop(0, 'rgba(255,220,160,0)');
    core.addColorStop(1, 'rgba(255,196,110,0.13)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(base.x, (base.y + top.y) / 2, w * 0.42, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Helical strands winding up the column.
    for (const strand of [0, Math.PI]) {
      ctx.beginPath();
      for (let i = 0; i <= 42; i += 1) {
        const t = i / 42;
        const ang = strand + t * Math.PI * 5 + tick / 520;
        const radius = w * (0.34 + t * 0.5);
        const x = base.x + Math.cos(ang) * radius;
        const y = base.y - t * height + Math.sin(ang) * radius * 0.16;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strand === 0
        ? 'rgba(255,228,170,0.85)' : 'rgba(255,196,120,0.55)';
      ctx.lineWidth = Math.max(1.6, Math.min(4.2, 260 / Math.max(60, ahead)));
      ctx.stroke();
    }
    // Motes carried up inside the spiral.
    ctx.fillStyle = 'rgba(255,236,190,0.85)';
    for (let i = 0; i < 14; i += 1) {
      const t = ((tick / 2400) + i / 14) % 1;
      const ang = i * 2.4 + t * Math.PI * 5 + tick / 520;
      const radius = w * (0.2 + t * 0.55);
      const x = base.x + Math.cos(ang) * radius;
      const y = base.y - t * height;
      const r = Math.max(1, Math.min(3, 150 / Math.max(60, ahead))) * (1 - t * 0.4);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (ahead > 130 && ahead < 420) {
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
  // v2 wing: real dihedral — each panel rises from root to tip, the
  // sunlit top surface is bright, the trailing underside falls into
  // shade, and the low wing darkens further in a bank. Reads as a
  // wing in three dimensions, not a flat top-down cut-out.
  for (const side of [-1, 1]) {
    const tipX = side * span / 2;
    const rootY = -14; const tipY = -52; // dihedral rise
    const lowWing = Math.sign(state.bank) === side && Math.abs(state.bank) > 0.12;
    const wing = ctx.createLinearGradient(0, rootY - 18, 0, rootY + 22);
    wing.addColorStop(0, lowWing ? '#e6dcc6' : '#fffaf0');
    wing.addColorStop(0.62, lowWing ? '#cfc2a8' : '#f0e6d2');
    wing.addColorStop(1, '#a99a80'); // shaded underside at the trailing edge
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(0, rootY - 17);
    ctx.quadraticCurveTo(side * span * 0.28, (rootY + tipY) / 2 - 17, tipX, tipY);
    ctx.lineTo(tipX - side * 16, tipY + 25);
    ctx.quadraticCurveTo(side * span * 0.28, (rootY + tipY) / 2 + 15, 0, rootY + 17);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Aileron hinge line + rib shading toward the tip.
    ctx.strokeStyle = 'rgba(120,100,74,0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(side * span * 0.30, -27);
    ctx.quadraticCurveTo(side * span * 0.40, -36, tipX - side * 22, tipY + 17);
    ctx.stroke();
    // Orange tip band, following the dihedral.
    ctx.fillStyle = '#e86a2c';
    ctx.beginPath();
    ctx.moveTo(side * (span / 2 - 62), tipY + 7);
    ctx.lineTo(tipX - side * 3, tipY + 1);
    ctx.lineTo(tipX - side * 17, tipY + 24);
    ctx.lineTo(side * (span / 2 - 74), tipY + 27);
    ctx.closePath(); ctx.fill();
    // Winglet flicking up at the tip.
    ctx.fillStyle = '#d95d24';
    ctx.beginPath();
    ctx.moveTo(tipX - side * 4, tipY + 2);
    ctx.lineTo(tipX + side * 7, tipY - 17);
    ctx.lineTo(tipX - side * 13, tipY + 16);
    ctx.closePath(); ctx.fill();
  }
  // Airbrakes pop up when braking, sitting on the dihedral wing.
  if (state.braking) {
    ctx.fillStyle = '#c94f22';
    for (const side of [-1, 1]) ctx.fillRect(side * 118 - 22, -52, 44, 17);
  }
  // Fuselage: side-lit so it has volume — bright spine, shaded flanks.
  const body = ctx.createLinearGradient(-26, 0, 26, 0);
  body.addColorStop(0, '#b7a98f');
  body.addColorStop(0.42, '#fdf8ec');
  body.addColorStop(0.72, '#e9dfca');
  body.addColorStop(1, '#9c8d72');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.quadraticCurveTo(27, -32, 24, 8);
  ctx.quadraticCurveTo(18, 40, 7, 58);
  ctx.lineTo(-7, 58);
  ctx.quadraticCurveTo(-18, 40, -24, 8);
  ctx.quadraticCurveTo(-27, -32, 0, -54);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.stroke();
  // Orange cheatline down the flank.
  ctx.strokeStyle = '#e86a2c'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-14, 26, -6, 52);
  ctx.moveTo(20, -6); ctx.quadraticCurveTo(14, 26, 6, 52);
  ctx.stroke();
  ctx.fillStyle = '#2e4a5e';
  ctx.beginPath(); ctx.ellipse(0, -32, 15, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,230,245,0.85)';
  ctx.beginPath(); ctx.ellipse(-5, -40, 6, 10, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath(); ctx.arc(0, -26, 7.5, 0, Math.PI * 2); ctx.fill(); // pilot helmet
  ctx.fillStyle = '#e86a2c';
  ctx.fillRect(-7.5, -29, 15, 4);
  // Tailplane with its own slight dihedral, and the fin.
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath();
  ctx.moveTo(-74, 44); ctx.lineTo(0, 54); ctx.lineTo(74, 44);
  ctx.lineTo(60, 62); ctx.lineTo(0, 68); ctx.lineTo(-60, 62);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e86a2c';
  ctx.beginPath();
  ctx.moveTo(-4, 34); ctx.lineTo(0, 4); ctx.lineTo(10, 34); ctx.lineTo(10, 58); ctx.lineTo(-4, 58);
  ctx.closePath(); ctx.fill();
  // The parcel: a wooden crate slung on ropes under the fuselage,
  // swaying gently. Fragile = red-and-white hazard tape and a red
  // strap — deliberately NOT a medical cross (v1 read as an ambulance).
  const sway = Math.sin(tick / 780) * 3 - state.bank * 7;
  ctx.strokeStyle = 'rgba(60,44,28,0.92)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, 20); ctx.lineTo(-20 + sway, 58);
  ctx.moveTo(12, 20); ctx.lineTo(20 + sway, 58);
  ctx.moveTo(0, 34); ctx.lineTo(sway, 58);
  ctx.stroke();
  ctx.save();
  ctx.translate(sway, 58);
  ctx.rotate(sway * 0.006);
  const crate = ctx.createLinearGradient(0, 0, 0, 38);
  crate.addColorStop(0, state.fragile ? '#e8c9a0' : '#c08a48');
  crate.addColorStop(1, state.fragile ? '#c49a68' : '#8f622c');
  ctx.fillStyle = crate;
  ctx.fillRect(-25, 0, 50, 38);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2;
  ctx.strokeRect(-25, 0, 50, 38);
  ctx.strokeStyle = 'rgba(110,74,34,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); // plank seams + rope net diagonals
  ctx.moveTo(-25, 13); ctx.lineTo(25, 13);
  ctx.moveTo(-25, 26); ctx.lineTo(25, 26);
  ctx.moveTo(-25, 0); ctx.lineTo(25, 38);
  ctx.moveTo(25, 0); ctx.lineTo(-25, 38);
  ctx.stroke();
  if (state.fragile) {
    // Hazard tape across the lid, red strap around the middle.
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 ? '#f6efe2' : '#d92c1e';
      ctx.beginPath();
      ctx.moveTo(-25 + i * 9, 0); ctx.lineTo(-19 + i * 9, 0);
      ctx.lineTo(-23 + i * 9, 9); ctx.lineTo(-29 + i * 9, 9);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#d92c1e';
    ctx.fillRect(-25, 16, 50, 6);
    label(ctx, 'FRAGILE', 0, 35, 10, '#fff3e2');
  }
  ctx.restore();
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
  // One strong line, top centre (v2 declutter): the mission line
  // already says FRAGILE when it matters, and the ring carries its
  // own label — the old message + FRAGILE PARCEL ABOARD stack said
  // the same thing three times over the sunset. A transient message
  // still shows, but never stacked under a fragile mission line.
  label(ctx, missionFor(state), VIEW_W / 2, 48, 24, '#ffffff');
  if (state.messageTime < 4.5 && !state.fragile) {
    label(ctx, state.message, VIEW_W / 2, 82, 21, '#ffe2aa');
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

