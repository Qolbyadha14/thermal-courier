// Blackcliff coast, side-chase view: sea below, a strata rock wall
// filling the right of frame, ledges with climbers, lighthouse and
// village on the clifftop, helipads on headlands. The helicopter's
// lateral position reads as distance from the rock face.
import { CONFIG } from './config.js';

export const VIEW = { w: 1280, h: 720, horizon: 430, cx: 540 };

// World (s along coast, alt up) to screen. lat only nudges depth.
export function project(state, s, lat, alt) {
  return {
    x: VIEW.cx + (s - state.heli.s) * 1.9 + lat * 0.7,
    y: 578 - alt * 3.15,
    scale: 1,
    dz: Math.abs(s - state.heli.s),
  };
}

// Clifftop height profile: harbour low, then the great wall.
function cliffTopAt(s) {
  if (s < 430) return 30 + Math.max(0, (s - 300)) * 0.2;
  if (s > 3150) return 118 - (s - 3150) * 0.25;
  return CONFIG.cliffTop + Math.sin(s * 0.011) * 7 + Math.sin(s * 0.047) * 3;
}

export function drawSkyAndSea(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#2a68ad');
  sky.addColorStop(0.6, '#79b4dc');
  sky.addColorStop(1, '#d9edf2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(138, 88, 40, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 9; i += 1) {
    const cx = ((i * 271 - state.heli.s * 0.16) % 1500 + 1500) % 1500 - 110;
    const cy = 48 + (i % 4) * 36;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78, 17, 0, 0, 7);
    ctx.ellipse(cx + 46, cy + 5, 54, 13, 0, 0, 7);
    ctx.fill();
  }
  // distant headlands across the bay
  ctx.fillStyle = 'rgba(90,130,150,.55)';
  ctx.beginPath();
  ctx.moveTo(0, 438);
  for (let x = 0; x <= VIEW.w; x += 80) {
    ctx.lineTo(x, 392 - Math.sin((x + state.heli.s * 0.3) * 0.006) * 34);
  }
  ctx.lineTo(VIEW.w, 438);
  ctx.closePath();
  ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, 430, 0, VIEW.h);
  sea.addColorStop(0, '#2f86ad');
  sea.addColorStop(1, '#123f63');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 438, VIEW.w, VIEW.h - 438);
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i += 1) {
    const wx = ((i * 173 - state.heli.s * 1.9) % 1400 + 1400) % 1400 - 60;
    const wy = 462 + (i % 7) * 19;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 22, wy - 5, wx + 46, wy);
    ctx.stroke();
  }
  // surf foam at the cliff foot
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 44) {
    const y = 566 + Math.sin(x * 0.05 + state.time * 2) * 3;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawCliff(ctx, state) {
  const s0 = state.heli.s - 430;
  const s1 = state.heli.s + 560;
  // rock mass with strata bands
  const bands = [
    [0, 30, '#4a382a'], [30, 56, '#6e5138'], [56, 80, '#86644a'],
    [80, 100, '#75563e'], [100, 140, '#93714e'],
  ];
  for (const [lo, hi, colour] of bands) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    let started = false;
    for (let s = s0; s <= s1; s += 36) {
      const top = Math.min(cliffTopAt(s), hi);
      if (top <= lo) continue;
      const p = project(state, s, 30, top);
      if (!started) { ctx.moveTo(p.x, 578 - lo * 3.15); started = true; }
      ctx.lineTo(p.x, p.y);
    }
    if (!started) continue;
    ctx.lineTo(project(state, s1, 30, lo).x, 578 - lo * 3.15);
    ctx.closePath();
    ctx.fill();
  }
  // strata seams, cracks and rock teeth for texture
  ctx.strokeStyle = 'rgba(38,26,16,.5)';
  for (const alt of [30, 56, 80, 100]) {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let s = s0; s <= s1; s += 36) {
      if (cliffTopAt(s) <= alt) continue;
      const p = project(state, s, 30, alt + Math.sin(s * 0.03) * 1.6);
      if (s === s0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(38,26,16,.55)';
  ctx.lineWidth = 2;
  for (let s = Math.floor(s0 / 90) * 90; s <= s1; s += 90) {
    const top = cliffTopAt(s + 30);
    if (top < 60) continue;
    const a = project(state, s + 30, 30, top - 6);
    const b = project(state, s + 52, 30, Math.max(8, top - 58));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // clifftop grass + path
  ctx.strokeStyle = '#4e8444';
  ctx.lineWidth = 13;
  ctx.beginPath();
  for (let s = s0; s <= s1; s += 36) {
    const p = project(state, s, 30, cliffTopAt(s) + 2);
    if (s === s0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#6fae5c';
  ctx.lineWidth = 5;
  ctx.stroke();
  drawLighthouse(ctx, state);
  drawVillage(ctx, state);
  // foreground surf washing the cliff foot
  const surf = ctx.createLinearGradient(0, 528, 0, 596);
  surf.addColorStop(0, 'rgba(47,134,173,.88)');
  surf.addColorStop(1, 'rgba(18,63,99,.96)');
  ctx.fillStyle = surf;
  ctx.beginPath();
  ctx.moveTo(0, 596);
  for (let x = 0; x <= VIEW.w; x += 44) {
    ctx.lineTo(x, 540 + Math.sin(x * 0.045 + state.time * 2.2) * 5);
  }
  ctx.lineTo(VIEW.w, 596);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 44) {
    const y = 540 + Math.sin(x * 0.045 + state.time * 2.2) * 5;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawLighthouse(ctx, state) {
  const lh = state.coast.lighthouse;
  const base = project(state, lh.s, 34, cliffTopAt(lh.s));
  if (base.x < -80 || base.x > VIEW.w + 80) return;
  const hgt = 168;
  const wid = 34;
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 ? '#c93b2e' : '#f4efe4';
    const w = wid - i * 2.4;
    ctx.fillRect(base.x - w / 2, base.y - hgt * (i + 1) / 5, w, hgt / 5);
  }
  ctx.fillStyle = '#22303c';
  ctx.fillRect(base.x - 20, base.y - hgt - 22, 40, 22);
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.arc(base.x, base.y - hgt - 11, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.beginPath();
  ctx.moveTo(base.x - 24, base.y - hgt - 22);
  ctx.lineTo(base.x, base.y - hgt - 44);
  ctx.lineTo(base.x + 24, base.y - hgt - 22);
  ctx.fill();
}

function drawVillage(ctx, state) {
  const v = state.coast.village;
  for (let i = 0; i < 6; i += 1) {
    const s = v.s + i * 62;
    const p = project(state, s, 40 + (i % 3) * 10, cliffTopAt(s));
    if (p.x < -70 || p.x > VIEW.w + 70) continue;
    const w = 46;
    ctx.fillStyle = '#e8dcc4';
    ctx.fillRect(p.x - w / 2, p.y - 30, w, 30);
    ctx.fillStyle = '#9c4a34';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - 30);
    ctx.lineTo(p.x, p.y - 52);
    ctx.lineTo(p.x + w * 0.62, p.y - 30);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(p.x - 6, p.y - 20, 12, 12);
  }
}

export function drawPadsAndLedges(ctx, state) {
  for (const pad of state.coast.pads) {
    const p = project(state, pad.s, pad.lat, pad.alt);
    if (p.x < -160 || p.x > VIEW.w + 160) continue;
    // headland platform on stilts over the surf
    ctx.fillStyle = '#5d4a36';
    ctx.beginPath();
    ctx.moveTo(p.x - 96, p.y + 16);
    ctx.lineTo(p.x + 96, p.y + 16);
    ctx.lineTo(p.x + 62, 578);
    ctx.lineTo(p.x - 62, 578);
    ctx.fill();
    ctx.fillStyle = '#37424c';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 92, 27, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 74, 20, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 34px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('H', p.x, p.y + 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui';
    ctx.strokeStyle = 'rgba(0,0,0,.5)';
    ctx.lineWidth = 4;
    ctx.strokeText(pad.label, p.x, p.y - 42);
    ctx.fillText(pad.label, p.x, p.y - 42);
    // windsock
    ctx.strokeStyle = '#22303c';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x + 84, p.y); ctx.lineTo(p.x + 84, p.y - 44); ctx.stroke();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(p.x + 84, p.y - 44);
    ctx.lineTo(p.x + 84 + 26 + state.wind * 2, p.y - 38);
    ctx.lineTo(p.x + 84, p.y - 32);
    ctx.fill();
  }
  for (const c of state.coast.climbers) {
    if (c.state === 'rescued' || c.state === 'carrying') continue;
    const p = project(state, c.s, c.lat, c.alt);
    if (p.x < -120 || p.x > VIEW.w + 120) continue;
    // ledge shelf jutting from the face
    ctx.fillStyle = '#3f2f21';
    ctx.beginPath();
    ctx.moveTo(p.x - 58, p.y + 8);
    ctx.lineTo(p.x + 66, p.y + 2);
    ctx.lineTo(p.x + 48, p.y + 30);
    ctx.lineTo(p.x - 40, p.y + 32);
    ctx.fill();
    ctx.fillStyle = '#5d9450';
    ctx.fillRect(p.x - 58, p.y + 2, 124, 7);
    // flare + smoke trail
    ctx.strokeStyle = 'rgba(255,110,60,.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x + 26, p.y);
    ctx.quadraticCurveTo(p.x + 52, p.y - 52, p.x + 30, p.y - 96);
    ctx.stroke();
    ctx.fillStyle = '#ff5347';
    ctx.beginPath(); ctx.arc(p.x + 26, p.y - 4, 6, 0, 7); ctx.fill();
    drawClimber(ctx, p.x, p.y + 4, 44, state.time);
  }
}

export function drawClimber(ctx, x, y, hgt, time) {
  const wave = Math.sin(time * 6) * hgt * 0.22;
  ctx.strokeStyle = '#20262c';
  ctx.lineWidth = Math.max(2.4, hgt * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - hgt * 0.42); ctx.lineTo(x - hgt * 0.2, y);
  ctx.moveTo(x, y - hgt * 0.42); ctx.lineTo(x + hgt * 0.22, y);
  ctx.moveTo(x, y - hgt * 0.42); ctx.lineTo(x, y - hgt * 0.78);
  ctx.moveTo(x, y - hgt * 0.72); ctx.lineTo(x + hgt * 0.34, y - hgt * 1.05 + wave);
  ctx.moveTo(x, y - hgt * 0.72); ctx.lineTo(x - hgt * 0.3, y - hgt * 0.45);
  ctx.stroke();
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.arc(x, y - hgt * 0.62, hgt * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x, y - hgt * 0.9, hgt * 0.15, 0, 7); ctx.fill();
}
