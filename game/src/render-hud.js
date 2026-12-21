// AURORA POST — built in-window 2026-12-20 by builder B (scene, aircraft & HUD).
// Flight HUD: big ALT/SPD/HDG plates for thumbnails, mission card, four
// resource bars, flight director with ring arrow, warnings and route strip.

import { projectPoint } from './render-scene.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const frac = (v) => clamp(v == null ? 0 : (v > 1.5 ? v / 100 : v), 0, 1);
const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

function panel(ctx, x, y, w, h, r, accent) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = 'rgba(5,14,28,0.72)';
  ctx.fill();
  ctx.strokeStyle = accent || 'rgba(140,205,255,0.42)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align, weight, font) {
  ctx.font = `${weight || 700} ${size}px ${font || SANS}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

function fmtTime(sec) {
  const sign = sec < 0 ? '-' : '';
  const a = Math.abs(Math.round(sec));
  return `${sign}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
}

// Standalone announcement banner, also used by the HUD for ring/leg calls.
export function drawBanner(ctx, W, H, title, sub) {
  if (!title) return;
  const s = clamp(Math.min(W / 1280, H / 800), 0.68, 1.35);
  const bw = Math.min(W * 0.56, 640 * s);
  const bh = (sub ? 92 : 64) * s;
  const bx = W / 2 - bw / 2, by = H * 0.815;
  panel(ctx, bx, by, bw, bh, 14 * s, 'rgba(255,201,60,0.85)');
  // Gold side ticks like a stamped mail label.
  ctx.fillStyle = '#ffc93c';
  ctx.fillRect(bx, by + bh * 0.22, 5 * s, bh * 0.56);
  ctx.fillRect(bx + bw - 5 * s, by + bh * 0.22, 5 * s, bh * 0.56);
  text(ctx, title, W / 2, by + bh * (sub ? 0.46 : 0.64), 34 * s, '#ffe9a8', 'center', 800);
  if (sub) text(ctx, sub, W / 2, by + bh * 0.8, 19 * s, '#cfe8ff', 'center', 600);
}

function resourceBar(ctx, x, y, w, s, label, value, invert) {
  // invert=true for icing: a full bar is bad news, so colours flip.
  const good = invert ? value < 0.4 : value > 0.45;
  const warn = invert ? value < 0.7 : value > 0.22;
  const colour = good ? '#3dff8e' : warn ? '#ffb03a' : '#ff5040';
  text(ctx, label, x, y + 15 * s, 15 * s, '#bfe0ff', 'left', 800);
  text(ctx, `${Math.round(value * 100)}%`, x + w, y + 15 * s, 15 * s, colour, 'right', 800, MONO);
  const barY = y + 21 * s, barH = 11 * s;
  panel(ctx, x, barY, w, barH, 4 * s, 'rgba(140,205,255,0.3)');
  if (value > 0.005) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, colour + 'cc');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x + 1.5, barY + 1.5, Math.max(3, (w - 3) * value), barH - 3, 3 * s);
    ctx.fill();
  }
  // Segment ticks so the level reads at thumbnail size.
  ctx.fillStyle = 'rgba(4,10,20,0.55)';
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i - 0.75, barY + 1, 1.5, barH - 2);
}

export function drawHud(ctx, W, H, view) {
  const v = view || {};
  const st = v.state || {};
  const world = v.world || {};
  const sortie = v.sortie || {};
  const front = v.front || {};
  const time = v.time != null ? v.time : (st.time || 0);
  const s = clamp(Math.min(W / 1280, H / 800), 0.68, 1.35);
  const pad = 16 * s;

  const altFt = Math.max(0, Math.round((st.y || 0) * 3.28084));
  const spdKt = Math.max(0, Math.round((st.speed || 0) * 1.94384));
  const hdg = Math.round(((st.heading || 0) * 180 / Math.PI % 360 + 360) % 360) % 360;

  // ---- Top centre: ALT / SPD / HDG plates, thumbnail-legible ----
  const plateW = 196 * s, plateH = 86 * s, gap = 12 * s;
  const platesX = W / 2 - (plateW * 3 + gap * 2) / 2;
  const plates = [
    ['ALT', altFt.toLocaleString('en-US'), 'FT', '#8fe8ff'],
    ['SPD', String(spdKt), 'KT', '#3dff8e'],
    ['HDG', String(hdg).padStart(3, '0') + '°', '', '#ffe9a8'],
  ];
  plates.forEach(([label, value, unit, colour], i) => {
    const x = platesX + i * (plateW + gap), y = pad;
    panel(ctx, x, y, plateW, plateH, 12 * s, colour + '88');
    text(ctx, label, x + plateW / 2, y + 26 * s, 17 * s, colour, 'center', 800);
    ctx.font = `800 ${42 * s}px ${MONO}`;
    ctx.textAlign = 'center';
    const valueW = ctx.measureText(value).width;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, x + plateW / 2 - (unit ? 14 * s : 0), y + 70 * s);
    if (unit) text(ctx, unit, x + plateW / 2 + valueW / 2 - 6 * s, y + 70 * s, 16 * s, '#9fc6e8', 'left', 800);
  });

  // ---- Compass tape under the plates ----
  const tapeW = plateW * 3 + gap * 2, tapeY = pad + plateH + 8 * s, tapeH = 34 * s;
  panel(ctx, platesX, tapeY, tapeW, tapeH, 8 * s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(platesX + 4, tapeY + 2, tapeW - 8, tapeH - 4);
  ctx.clip();
  const pxPerDeg = tapeW / 90;
  for (let d = -60; d <= 60; d += 5) {
    const heading = ((hdg + d) % 360 + 360) % 360;
    const x = W / 2 + d * pxPerDeg;
    const major = heading % 30 === 0;
    ctx.strokeStyle = major ? '#ffe9a8' : 'rgba(170,215,255,0.6)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, tapeY + tapeH - 4 * s);
    ctx.lineTo(x, tapeY + tapeH - (major ? 15 : 9) * s);
    ctx.stroke();
    if (major) {
      const names = { 0: 'N', 30: '03', 60: '06', 90: 'E', 120: '12', 150: '15', 180: 'S', 210: '21', 240: '24', 270: 'W', 300: '30', 330: '33' };
      text(ctx, names[heading], x, tapeY + 19 * s, 16 * s,
        heading % 90 === 0 ? '#ffe9a8' : '#cfe8ff', 'center', 800, MONO);
    }
  }
  ctx.restore();
  // Lubber triangle.
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.moveTo(W / 2, tapeY + tapeH + 1);
  ctx.lineTo(W / 2 - 8 * s, tapeY + tapeH + 11 * s);
  ctx.lineTo(W / 2 + 8 * s, tapeY + tapeH + 11 * s);
  ctx.closePath(); ctx.fill();

  // ---- Left: mission card ----
  const rings = world.rings || [];
  const ringsHit = st.ringsHit != null ? st.ringsHit : rings.filter((r) => r.hit).length;
  const legIndex = clamp(st.leg || 0, 0, 1);
  const leg = (sortie.legs || [])[legIndex] || {};
  const rw = world.runway || {};
  const distRunwayKm = rw.x != null
    ? Math.hypot(rw.x - (st.x || 0), rw.z - (st.z || 0)) / 1000 : null;
  const parLeft = sortie.parSec != null ? sortie.parSec - (st.time || 0) : null;

  // Card is tall enough for title + route + four rows + FRONT line with
  // clear air between every baseline; long titles shrink to fit the card.
  const cardW = 302 * s, cardH = 232 * s;
  panel(ctx, pad, pad, cardW, cardH, 12 * s, 'rgba(255,201,60,0.55)');
  const fitSize = (str, startSize, weight, font) => {
    let size = startSize;
    ctx.font = `${weight} ${size}px ${font || SANS}`;
    while (size > 11 * s && ctx.measureText(str).width > cardW - 32 * s) {
      size -= 0.5 * s;
      ctx.font = `${weight} ${size}px ${font || SANS}`;
    }
    return size;
  };
  text(ctx, 'AURORA POST', pad + 16 * s, pad + 28 * s, 15 * s, '#ffc93c', 'left', 800);
  const sortieTitle = (sortie.name || 'NIGHT MAIL RUN').toUpperCase();
  text(ctx, sortieTitle, pad + 16 * s, pad + 56 * s,
    fitSize(sortieTitle, 21 * s, 800), '#ffffff', 'left', 800);
  const routeLine = `${sortie.from || '—'}  →  ${sortie.to || '—'}`;
  text(ctx, routeLine, pad + 16 * s, pad + 82 * s,
    fitSize(routeLine, 17 * s, 700), '#8fe8ff', 'left', 700);
  const rows = [
    [`LEG ${legIndex + 1}/2`, leg.name || '—'],
    ['BEACON RINGS', `${ringsHit} / ${rings.length}`],
    ['TO RUNWAY', distRunwayKm == null ? '—' : `${distRunwayKm.toFixed(1)} KM`],
    ['PAR', parLeft == null ? '—' : fmtTime(parLeft)],
  ];
  rows.forEach(([k, val], i) => {
    const y = pad + 110 * s + i * 24 * s;
    text(ctx, k, pad + 16 * s, y, 14 * s, '#8fb8dd', 'left', 700);
    const late = k === 'PAR' && parLeft != null && parLeft < 0;
    let valSize = 16 * s;
    ctx.font = `800 ${valSize}px ${MONO}`;
    while (valSize > 11 * s && ctx.measureText(String(val)).width > cardW - 148 * s) {
      valSize -= 0.5 * s;
      ctx.font = `800 ${valSize}px ${MONO}`;
    }
    text(ctx, String(val), pad + cardW - 16 * s, y, valSize, late ? '#ff7a5c' : '#ffffff', 'right', 800, MONO);
  });
  if (front.name) {
    const windTxt = front.wind != null ? ` · WIND ${Math.round(front.wind)}` : '';
    const gustTxt = front.gust != null ? ` G${Math.round(front.gust)}` : '';
    const visTxt = front.visibility != null
      ? ` · VIS ${Math.round(frac(front.visibility) * 100)}%` : '';
    const frontLine = `FRONT: ${front.name.toUpperCase()}${windTxt}${gustTxt}${visTxt}`;
    ctx.strokeStyle = 'rgba(140,205,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad + 16 * s, pad + cardH - 38 * s);
    ctx.lineTo(pad + cardW - 16 * s, pad + cardH - 38 * s);
    ctx.stroke();
    text(ctx, frontLine, pad + 16 * s, pad + cardH - 16 * s,
      fitSize(frontLine, 13.5 * s, 700), '#b8a6ff', 'left', 700);
  }
  // Altitude trend chevron beside the ALT plate: climbing or sinking,
  // readable without watching the digits change.
  const vsTrend = st.vspeed || 0;
  if (Math.abs(vsTrend) > 0.8) {
    const tx = platesX + plateW - 20 * s, ty = pad + 34 * s;
    const dir = vsTrend > 0 ? -1 : 1;
    ctx.fillStyle = vsTrend > 0 ? '#3dff8e' : '#ffb03a';
    for (let i = 0; i < 2; i++) {
      const yy = ty + dir * i * 11 * s;
      ctx.beginPath();
      ctx.moveTo(tx, yy + dir * 8 * s);
      ctx.lineTo(tx - 8 * s, yy - dir * 4 * s);
      ctx.lineTo(tx + 8 * s, yy - dir * 4 * s);
      ctx.closePath(); ctx.fill();
    }
  }

  // ---- Right: four resources ----
  const resW = 252 * s, resH = 196 * s, resX = W - pad - resW;
  panel(ctx, resX, pad, resW, resH, 12 * s);
  text(ctx, 'AIRCRAFT', resX + 16 * s, pad + 28 * s, 15 * s, '#ffc93c', 'left', 800);
  const fuel = frac(st.fuel), battery = frac(st.battery);
  const icing = frac(st.icing), hull = frac(st.hull == null ? 1 : st.hull);
  resourceBar(ctx, resX + 16 * s, pad + 38 * s, resW - 32 * s, s, 'FUEL', fuel, false);
  resourceBar(ctx, resX + 16 * s, pad + 76 * s, resW - 32 * s, s, 'BATTERY · DE-ICE', battery, false);
  resourceBar(ctx, resX + 16 * s, pad + 114 * s, resW - 32 * s, s, 'ICING', icing, true);
  resourceBar(ctx, resX + 16 * s, pad + 152 * s, resW - 32 * s, s, 'HULL', hull, false);

  // ---- Centre: pitch ladder + flight-path marker ----
  const cx = W / 2, cy = H * 0.47;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-(st.roll || 0) * 0.9);
  const pitchPx = (st.pitch || 0) * H * 0.75;
  ctx.strokeStyle = 'rgba(160,230,255,0.85)';
  ctx.fillStyle = 'rgba(160,230,255,0.9)';
  for (const deg of [-20, -10, 10, 20]) {
    const y = pitchPx + deg * H * 0.011;
    const half = (deg % 20 === 0 ? 74 : 52) * s;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-half, y); ctx.lineTo(-half * 0.42, y);
    ctx.moveTo(half * 0.42, y); ctx.lineTo(half, y);
    if (deg < 0) { // dashed feel below horizon: end ticks point down
      ctx.moveTo(-half, y); ctx.lineTo(-half, y + 8 * s);
      ctx.moveTo(half, y); ctx.lineTo(half, y + 8 * s);
    } else {
      ctx.moveTo(-half, y); ctx.lineTo(-half, y - 8 * s);
      ctx.moveTo(half, y); ctx.lineTo(half, y - 8 * s);
    }
    ctx.stroke();
    text(ctx, String(Math.abs(deg)), half + 10 * s, y + 5 * s, 13 * s, 'rgba(160,230,255,0.9)', 'left', 700, MONO);
  }
  // Horizon bar, longer and brighter.
  ctx.strokeStyle = 'rgba(255,233,168,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-118 * s, pitchPx); ctx.lineTo(-34 * s, pitchPx);
  ctx.moveTo(34 * s, pitchPx); ctx.lineTo(118 * s, pitchPx);
  ctx.stroke();
  ctx.restore();
  // Fixed aircraft symbol at screen centre.
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 3.2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 44 * s, cy); ctx.lineTo(cx - 15 * s, cy); ctx.lineTo(cx - 15 * s, cy + 9 * s);
  ctx.moveTo(cx + 44 * s, cy); ctx.lineTo(cx + 15 * s, cy); ctx.lineTo(cx + 15 * s, cy + 9 * s);
  ctx.stroke();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath(); ctx.arc(cx, cy, 3.4 * s, 0, TAU); ctx.fill();
  // Bank arc ticks above the symbol.
  ctx.strokeStyle = 'rgba(200,232,255,0.8)';
  ctx.lineWidth = 2;
  for (const deg of [-45, -30, -15, 0, 15, 30, 45]) {
    const a = -Math.PI / 2 + deg * Math.PI / 180;
    const r0 = 128 * s, r1 = (deg % 30 === 0 ? 142 : 136) * s;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  const bankA = -Math.PI / 2 - (st.roll || 0);
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(bankA) * 122 * s, cy + Math.sin(bankA) * 122 * s);
  ctx.lineTo(cx + Math.cos(bankA - 0.07) * 138 * s, cy + Math.sin(bankA - 0.07) * 138 * s);
  ctx.lineTo(cx + Math.cos(bankA + 0.07) * 138 * s, cy + Math.sin(bankA + 0.07) * 138 * s);
  ctx.closePath(); ctx.fill();

  // ---- Ring guidance: diamond on the gate, edge arrow when off-screen ----
  const ring = rings[st.ringIndex || 0];
  if (ring && !ring.hit) {
    const p = projectPoint(v, W, H, ring.x, ring.y, ring.z);
    const distM = Math.hypot(ring.x - (st.x || 0), ring.y - (st.y || 0), ring.z - (st.z || 0));
    const label = distM >= 1000 ? `${(distM / 1000).toFixed(1)} KM` : `${Math.round(distM)} M`;
    const margin = 90 * s;
    const onScreen = !p.behind && p.sx > margin && p.sx < W - margin && p.sy > margin && p.sy < H - margin;
    if (onScreen) {
      const r = clamp((ring.r || 26) * p.scale * 1.55, 16 * s, H * 0.4);
      // Corner brackets hugging the gold hoop.
      ctx.strokeStyle = 'rgba(255,233,168,0.95)';
      ctx.lineWidth = 3 * s;
      const b = r * 1.18, arm = clamp(r * 0.34, 10 * s, 34 * s);
      for (const [sxSign, sySign] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const bx = p.sx + sxSign * b, by = p.sy + sySign * b;
        ctx.beginPath();
        ctx.moveTo(bx - sxSign * arm, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by - sySign * arm);
        ctx.stroke();
      }
      const labelY = p.sy - b - 14 * s;
      panel(ctx, p.sx - 62 * s, labelY - 24 * s, 124 * s, 30 * s, 8 * s, 'rgba(255,201,60,0.8)');
      text(ctx, `RING ${label}`, p.sx, labelY - 3 * s, 17 * s, '#ffe9a8', 'center', 800, MONO);
    } else {
      // Clamp an arrow to an ellipse around centre, pointing at the gate.
      let dx = p.sx - cx, dy = p.sy - cy;
      if (p.behind) { dx = -dx || 1; dy = Math.abs(dy) * 0.4; }
      const ang = Math.atan2(dy, dx);
      const ex = cx + Math.cos(ang) * W * 0.34;
      const ey = cy + Math.sin(ang) * H * 0.3;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang);
      ctx.fillStyle = '#ffc93c';
      ctx.strokeStyle = 'rgba(40,26,0,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30 * s, 0); ctx.lineTo(-14 * s, -17 * s); ctx.lineTo(-6 * s, 0); ctx.lineTo(-14 * s, 17 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      panel(ctx, ex - 62 * s, ey + 26 * s, 124 * s, 30 * s, 8 * s, 'rgba(255,201,60,0.8)');
      text(ctx, `RING ${label}`, ex, ey + 47 * s, 17 * s, '#ffe9a8', 'center', 800, MONO);
    }
  } else if (rings.length && ringsHit >= rings.length && distRunwayKm != null) {
    // All rings done: point the pilot at the runway instead.
    panel(ctx, cx - 150 * s, H * 0.24, 300 * s, 40 * s, 10 * s, 'rgba(61,255,142,0.8)');
    text(ctx, `LAND · RUNWAY ${distRunwayKm.toFixed(1)} KM`, cx, H * 0.24 + 27 * s, 19 * s, '#b8ffd4', 'center', 800, MONO);
  }

  // ---- Warnings, flashing under the compass tape ----
  const warnings = [];
  if (st.stalling) warnings.push(['STALL', '#ff4030']);
  if (icing > 0.55) warnings.push(['ICING — DE-ICE!', '#ffb03a']);
  if (fuel < 0.2) warnings.push(['LOW FUEL', '#ff4030']);
  if (battery < 0.2) warnings.push(['LOW BATTERY', '#ffb03a']);
  if (hull < 0.3) warnings.push(['HULL CRITICAL', '#ff4030']);
  const flash = Math.sin(time * 9) > -0.25;
  warnings.forEach(([label, colour], i) => {
    const w = 230 * s, h = 38 * s;
    const x = cx - w / 2, y = tapeY + tapeH + 22 * s + i * (h + 8 * s);
    panel(ctx, x, y, w, h, 8 * s, colour);
    ctx.globalAlpha = flash ? 1 : 0.35;
    text(ctx, `⚠ ${label}`, cx, y + 26 * s, 20 * s, colour, 'center', 800);
    ctx.globalAlpha = 1;
  });

  // ---- Left bottom: throttle + flap/brake state ----
  const thrW = 252 * s, thrH = 118 * s, thrY = H - pad - thrH;
  panel(ctx, pad, thrY, thrW, thrH, 12 * s);
  const throttle = frac(st.throttle);
  text(ctx, 'THROTTLE', pad + 16 * s, thrY + 28 * s, 15 * s, '#bfe0ff', 'left', 800);
  text(ctx, `${Math.round(throttle * 100)}%`, pad + thrW - 16 * s, thrY + 28 * s, 17 * s, '#ffffff', 'right', 800, MONO);
  const trackX = pad + 16 * s, trackW = thrW - 32 * s, trackY = thrY + 40 * s;
  panel(ctx, trackX, trackY, trackW, 16 * s, 6 * s, 'rgba(140,205,255,0.3)');
  const thrGrad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
  thrGrad.addColorStop(0, '#2e7dd6');
  thrGrad.addColorStop(0.7, '#3dff8e');
  thrGrad.addColorStop(1, '#ffc93c');
  ctx.fillStyle = thrGrad;
  if (throttle > 0.005) {
    ctx.beginPath();
    ctx.roundRect(trackX + 2, trackY + 2, Math.max(4, (trackW - 4) * throttle), 12 * s, 5 * s);
    ctx.fill();
  }
  // Vertical speed readout beside the throttle.
  const vs = st.vspeed || 0;
  text(ctx, `V/S ${vs >= 0 ? '+' : ''}${vs.toFixed(1)} M/S`, pad + 16 * s, thrY + 82 * s, 15 * s,
    vs < -6 ? '#ff7a5c' : '#bfe0ff', 'left', 700, MONO);
  const flapsOn = frac(st.flaps) > 0.03;
  const brakeOn = st.brake === true || frac(st.brake) > 0.03;
  const chips = [['FLAPS', flapsOn, '#8fe8ff'], ['BRAKE', brakeOn, '#ffb03a'],
    ['GEAR·SKI', true, '#3dff8e']];
  chips.forEach(([label, on, colour], i) => {
    const chipW = 68 * s, chipX = pad + 16 * s + i * (chipW + 8 * s), chipY = thrY + thrH - 34 * s;
    panel(ctx, chipX, chipY, chipW, 24 * s, 6 * s, on ? colour : 'rgba(140,205,255,0.25)');
    text(ctx, label, chipX + chipW / 2, chipY + 17 * s, 12.5 * s,
      on ? colour : 'rgba(160,190,220,0.55)', 'center', 800);
  });

  // ---- Right bottom: route strip minimap ----
  const mapW = 252 * s, mapH = 218 * s, mapX = W - pad - mapW, mapY = H - pad - mapH;
  panel(ctx, mapX, mapY, mapW, mapH, 12 * s);
  text(ctx, 'ROUTE', mapX + 16 * s, mapY + 27 * s, 15 * s, '#ffc93c', 'left', 800);
  text(ctx, sortie.cargo ? String(sortie.cargo).toUpperCase() : '', mapX + mapW - 16 * s,
    mapY + 27 * s, 12.5 * s, '#8fb8dd', 'right', 700);
  const stripTop = mapY + 44 * s, stripBot = mapY + mapH - 20 * s;
  const stripCx = mapX + mapW / 2;
  // Fjord channel behind the route line.
  ctx.fillStyle = 'rgba(46,90,124,0.5)';
  ctx.beginPath();
  ctx.roundRect(stripCx - 34 * s, stripTop - 6 * s, 68 * s, stripBot - stripTop + 12 * s, 16 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6 * s, 6 * s]);
  ctx.beginPath(); ctx.moveTo(stripCx, stripBot); ctx.lineTo(stripCx, stripTop); ctx.stroke();
  ctx.setLineDash([]);
  const length = Math.max(1, world.length || (rings.length ? rings[rings.length - 1].z : 1));
  const zToY = (z) => stripBot - clamp(z / length, 0, 1) * (stripBot - stripTop);
  // Runway glyph at the far end.
  const rwY = zToY(rw.z != null ? rw.z : length);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillRect(stripCx - 5 * s, rwY - 15 * s, 10 * s, 30 * s);
  ctx.fillStyle = '#16283f';
  ctx.fillRect(stripCx - 1.2 * s, rwY - 13 * s, 2.4 * s, 26 * s);
  text(ctx, 'RWY', stripCx + 16 * s, rwY + 5 * s, 12.5 * s, '#cfe8ff', 'left', 800, MONO);
  // Ring dots: gold current, green hit, pale upcoming.
  rings.forEach((r, i) => {
    const y = zToY(r.z);
    const x = stripCx + clamp((r.x || 0) / 900, -1, 1) * 26 * s;
    const isCurrent = i === (st.ringIndex || 0) && !r.hit;
    ctx.fillStyle = r.hit ? '#3dff8e' : isCurrent ? '#ffc93c' : 'rgba(160,220,255,0.8)';
    ctx.beginPath(); ctx.arc(x, y, (isCurrent ? 7 : 4.5) * s, 0, TAU); ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = 'rgba(255,201,60,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, (10 + Math.sin(time * 4) * 2) * s, 0, TAU); ctx.stroke();
    }
  });
  // Aircraft marker with heading wedge.
  const planeY = zToY(st.z || 0);
  const planeX = stripCx + clamp((st.x || 0) / 900, -1, 1) * 26 * s;
  ctx.save();
  ctx.translate(planeX, planeY);
  ctx.rotate(st.heading || 0);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#8e1f2f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -11 * s); ctx.lineTo(8 * s, 8 * s); ctx.lineTo(0, 4 * s); ctx.lineTo(-8 * s, 8 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, sortie.from || 'START', stripCx + 16 * s, stripBot + 4 * s, 12 * s, '#8fb8dd', 'left', 700);
  text(ctx, sortie.to || 'DEST', stripCx + 16 * s, stripTop + 4 * s, 12 * s, '#8fb8dd', 'left', 700);

  // ---- Message line + banner ----
  if (v.message) {
    ctx.font = `700 ${19 * s}px ${SANS}`;
    const mw = ctx.measureText(v.message).width + 44 * s;
    panel(ctx, cx - mw / 2, H * 0.755, mw, 36 * s, 9 * s, 'rgba(140,205,255,0.55)');
    text(ctx, v.message, cx, H * 0.755 + 25 * s, 19 * s, '#eaf6ff', 'center', 700);
  }
  if (v.banner && v.banner.title) drawBanner(ctx, W, H, v.banner.title, v.banner.sub);
}
