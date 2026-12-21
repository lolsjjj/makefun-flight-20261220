// AURORA POST — built in-window 2026-12-20 by builder B (scene, aircraft & HUD).
// Pseudo-3D night scene: aurora sky, snow peaks, fjord ice, beacon rings,
// the lit ice runway and settlement lights, all projected from one camera.

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Deterministic hash so stars, cracks and huts never flicker between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function cameraFor(view) {
  const s = view.state || {};
  const heading = s.heading || 0;
  const fwd = { x: Math.sin(heading), z: Math.cos(heading) };
  const right = { x: Math.cos(heading), z: -Math.sin(heading) };
  const chase = view.camera !== 'cockpit';
  const back = chase ? 30 : -2.5;
  const lift = chase ? 9.5 : 1.6;
  return {
    x: (s.x || 0) - fwd.x * back,
    y: Math.max(2.2, (s.y || 0) + lift),
    z: (s.z || 0) - fwd.z * back,
    fwd, right,
    pitch: s.pitch || 0,
    roll: s.roll || 0,
  };
}

// Single projection shared by the scene and the HUD ring arrow.
// x east, z north, y metres up; heading 0 faces +z.
export function projectPoint(view, W, H, x, y, z) {
  const cam = cameraFor(view || {});
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const forward = dx * cam.fwd.x + dz * cam.fwd.z;
  const side = dx * cam.right.x + dz * cam.right.z;
  const focal = H * 0.92;
  if (forward < 1.2) {
    return { sx: W / 2 + (side < 0 ? -W : W), sy: H / 2, scale: 0, behind: true, dist: forward };
  }
  let sx = W / 2 + (side / forward) * focal;
  // Nose up pushes the horizon down the screen.
  let sy = H * 0.52 + cam.pitch * focal * 0.85 - (dy / forward) * focal;
  // Roll the whole world around screen centre, opposite the bank.
  const a = -cam.roll * 0.88;
  const cx = W / 2, cy = H * 0.52;
  const rx = sx - cx, ry = sy - cy;
  sx = cx + rx * Math.cos(a) - ry * Math.sin(a);
  sy = cy + rx * Math.sin(a) + ry * Math.cos(a);
  return { sx, sy, scale: focal / forward, behind: false, dist: forward };
}

function poly(ctx, pts, fill) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function glowDot(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, colour);
  g.addColorStop(0.35, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, TAU); ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha + 0.25);
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, r * 0.55), 0, TAU); ctx.fill();
  ctx.restore();
}

// One aurora curtain: a wavy ribbon with vertical ray streaks inside it.
function auroraBand(ctx, W, H, time, baseY, amp, hueStops, alpha, phase, sway) {
  const steps = 42;
  const top = [], bottom = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -W * 0.08 + t * W * 1.16;
    const wave = Math.sin(t * 5.1 + phase + time * 0.11) * amp
      + Math.sin(t * 11.7 - phase - time * 0.07) * amp * 0.38;
    const y = baseY + wave + Math.sin(t * Math.PI) * -H * 0.035;
    top.push({ x, y });
    bottom.push({ x: x + sway, y: y + H * (0.13 + 0.05 * Math.sin(t * 7 + phase)) });
  }
  const grad = ctx.createLinearGradient(0, baseY - amp, 0, baseY + H * 0.2);
  for (const [at, col] of hueStops) grad.addColorStop(at, col);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(top[0].x, top[0].y);
  for (const p of top) ctx.lineTo(p.x, p.y);
  for (let i = bottom.length - 1; i >= 0; i--) ctx.lineTo(bottom[i].x, bottom[i].y);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  // Ray streaks: brighter near-vertical filaments hanging from the ribbon.
  ctx.lineWidth = Math.max(1, W * 0.0016);
  for (let i = 2; i < steps; i += 2) {
    const shimmer = 0.25 + 0.75 * Math.abs(Math.sin(time * 0.6 + i * 1.7 + phase));
    ctx.globalAlpha = alpha * 0.32 * shimmer;
    ctx.strokeStyle = hueStops[1][1];
    ctx.beginPath();
    ctx.moveTo(top[i].x, top[i].y + 2);
    ctx.lineTo(bottom[i].x, bottom[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSky(ctx, W, H, time, rollShift, pitchShift) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#02061a');
  sky.addColorStop(0.38, '#071a3d');
  sky.addColorStop(0.62, '#0d2c52');
  sky.addColorStop(0.78, '#16405f');
  sky.addColorStop(1, '#1b4a63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Stars, denser and brighter toward the zenith.
  for (let i = 0; i < 260; i++) {
    const x = hash(i * 3 + 1) * W;
    const y = Math.pow(hash(i * 3 + 2), 1.35) * H * 0.72;
    const tw = 0.55 + 0.45 * Math.sin(time * (1 + hash(i) * 2) + i);
    ctx.globalAlpha = (0.25 + hash(i * 7) * 0.75) * tw * (1 - y / (H * 0.95));
    ctx.fillStyle = hash(i * 11) > 0.82 ? '#cfe8ff' : '#ffffff';
    const r = hash(i * 13) > 0.93 ? 1.9 : 1.05;
    ctx.beginPath(); ctx.arc(x + rollShift * (y / H), y + pitchShift, r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with halo, upper right so it never fights the gold ring.
  const mx = W * 0.855 + rollShift * 0.4, my = H * 0.145 + pitchShift;
  const mr = Math.min(W, H) * 0.038;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 5);
  halo.addColorStop(0, 'rgba(210,230,255,0.5)');
  halo.addColorStop(1, 'rgba(210,230,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(mx, my, mr * 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#eef4ff';
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,210,0.55)';
  for (const [ox, oy, orr] of [[-0.3, -0.15, 0.2], [0.25, 0.3, 0.15], [0.4, -0.35, 0.11]]) {
    ctx.beginPath(); ctx.arc(mx + ox * mr, my + oy * mr, orr * mr, 0, TAU); ctx.fill();
  }

  // Three curtains: green main, cyan under-glow, violet crown.
  auroraBand(ctx, W, H, time, H * 0.16 + pitchShift, H * 0.045,
    [[0, 'rgba(150,90,255,0)'], [0.35, 'rgba(120,80,230,0.55)'], [1, 'rgba(80,40,180,0)']],
    0.5, 2.1, W * 0.03 + rollShift);
  auroraBand(ctx, W, H, time, H * 0.24 + pitchShift, H * 0.055,
    [[0, 'rgba(60,255,170,0)'], [0.3, 'rgba(45,255,160,0.85)'], [0.75, 'rgba(20,220,190,0.4)'], [1, 'rgba(0,180,160,0)']],
    0.85, 0.4, W * 0.045 + rollShift);
  auroraBand(ctx, W, H, time, H * 0.36 + pitchShift, H * 0.04,
    [[0, 'rgba(70,230,255,0)'], [0.4, 'rgba(70,220,255,0.6)'], [1, 'rgba(30,140,255,0)']],
    0.55, 4.4, W * 0.06 + rollShift);
}

function distantRidge(ctx, W, H, baseY, height, colour, seed, shift) {
  ctx.beginPath();
  ctx.moveTo(-W * 0.05, H);
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = -W * 0.05 + t * W * 1.1 + shift;
    // Keep a low open channel at screen centre: the fjord and the runway
    // light strip own the middle of the frame, ridges frame the sides.
    const channel = clamp((Math.abs(t - 0.5) - 0.14) / 0.2, 0.06, 1);
    const peak = (Math.pow(hash(seed + i * 5), 1.4) * height
      + Math.sin(t * 9 + seed) * height * 0.16) * channel;
    ctx.lineTo(x, baseY - peak);
    ctx.lineTo(x + W * 0.021, baseY - peak * 0.42);
  }
  ctx.lineTo(W * 1.05, H);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

// Menu / backdrop reuse: full night sky over layered far ridges.
export function drawBackdrop(ctx, W, H, time) {
  drawSky(ctx, W, H, time || 0, 0, 0);
  distantRidge(ctx, W, H, H * 0.8, H * 0.3, '#10294d', 17, 0);
  // Snow sheen on the nearer ridge crests.
  distantRidge(ctx, W, H, H * 0.88, H * 0.24, '#1a3a63', 43, W * 0.012);
  distantRidge(ctx, W, H, H * 1.0, H * 0.2, '#0a1e3a', 71, -W * 0.01);
  // Aurora reflected as a soft green wash on the low ice.
  const wash = ctx.createLinearGradient(0, H * 0.82, 0, H);
  wash.addColorStop(0, 'rgba(45,255,170,0)');
  wash.addColorStop(1, 'rgba(45,255,170,0.13)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
}

function drawIce(ctx, W, H, view, cam) {
  const s = view.state || {};
  // Perspective bands of fjord ice stretching ahead of the camera.
  const edges = [6, 14, 26, 45, 75, 120, 190, 300, 470, 720, 1100, 1700, 2600, 4200];
  const halfWidth = 2600;
  const corner = (dist, lateral) => projectPoint(view, W, H,
    cam.x + cam.fwd.x * dist + cam.right.x * lateral, 0,
    cam.z + cam.fwd.z * dist + cam.right.z * lateral);
  for (let i = edges.length - 2; i >= 0; i--) {
    const d0 = edges[i], d1 = edges[i + 1];
    const bandIndex = Math.floor(((s.z || 0) + d0) / 90) + i;
    const shade = bandIndex % 2 === 0 ? '#27506f' : '#2e5a7c';
    poly(ctx, [corner(d0, -halfWidth), corner(d0, halfWidth),
      corner(d1, halfWidth), corner(d1, -halfWidth)], shade);
  }
  // Aurora and moonlight sheen down the middle of the fjord.
  const sheenTop = corner(2400, 0), sheenBot = corner(10, 0);
  const sheen = ctx.createLinearGradient(0, sheenTop.sy, 0, sheenBot.sy);
  sheen.addColorStop(0, 'rgba(70,255,190,0.20)');
  sheen.addColorStop(0.6, 'rgba(90,200,255,0.10)');
  sheen.addColorStop(1, 'rgba(120,220,255,0.02)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  const l0 = corner(2400, -260), r0 = corner(2400, 260);
  const l1 = corner(10, -340), r1 = corner(10, 340);
  ctx.moveTo(l0.sx, l0.sy); ctx.lineTo(r0.sx, r0.sy);
  ctx.lineTo(r1.sx, r1.sy); ctx.lineTo(l1.sx, l1.sy);
  ctx.closePath(); ctx.fill();
  // Aurora reflection: broken green/cyan glints shimmering on the ice
  // directly under the curtains, so sky and fjord feel like one place.
  const reflTime = view.time != null ? view.time : ((view.state || {}).time || 0);
  for (let i = 0; i < 34; i++) {
    const along = 120 + hash(i * 29) * 2100;
    const lateral = (hash(i * 31) - 0.5) * 760;
    const p = corner(along, lateral);
    if (p.behind || p.sy < 0 || p.sy > H) continue;
    const shimmer = 0.35 + 0.65 * Math.abs(Math.sin(reflTime * 1.7 + i * 2.3));
    const w = clamp(p.scale * (26 + hash(i * 37) * 60), 3, 130);
    ctx.globalAlpha = 0.16 * shimmer;
    ctx.fillStyle = i % 3 === 0 ? '#54e0ff' : '#3dffb0';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, Math.max(1, w * 0.045), 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Pressure cracks: pale jagged lines anchored to world grid cells.
  ctx.lineCap = 'round';
  const cell = 170;
  const baseCell = Math.floor(((s.z || 0) - 100) / cell);
  for (let c = baseCell; c < baseCell + 16; c++) {
    for (let k = 0; k < 3; k++) {
      const seed = c * 31 + k * 7;
      const startLateral = (hash(seed) - 0.5) * 1500;
      const startAlong = c * cell + hash(seed + 1) * cell;
      let px = (s.x || 0) + startLateral * 0.4 + (hash(seed + 2) - 0.5) * 300;
      let pz = startAlong;
      let prev = projectPoint(view, W, H, px, 0.15, pz);
      if (prev.behind) continue;
      ctx.strokeStyle = 'rgba(190,230,255,0.5)';
      ctx.lineWidth = clamp(prev.scale * 0.55, 0.6, 2.6);
      ctx.beginPath(); ctx.moveTo(prev.sx, prev.sy);
      for (let seg = 0; seg < 5; seg++) {
        px += (hash(seed + seg * 3) - 0.5) * 130;
        pz += 26 + hash(seed + seg * 3 + 1) * 55;
        const p = projectPoint(view, W, H, px, 0.15, pz);
        if (p.behind) break;
        ctx.lineTo(p.sx, p.sy);
        prev = p;
      }
      ctx.stroke();
    }
  }
  // Snow drifts: soft white streaks lying across the ice.
  for (let i = 0; i < 26; i++) {
    const along = (s.z || 0) - 60 + hash(i * 19 + Math.floor((s.z || 0) / 400)) * 1500;
    const lateral = (hash(i * 23) - 0.5) * 1700;
    const p = projectPoint(view, W, H, (s.x || 0) + lateral, 0.2, along);
    if (p.behind || p.sy > H + 40) continue;
    const w = clamp(p.scale * 46, 4, 190);
    ctx.fillStyle = 'rgba(225,242,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, w, Math.max(1.2, w * 0.07), 0, 0, TAU);
    ctx.fill();
  }
}

function drawPeaks(ctx, W, H, view) {
  const s = view.state || {};
  const peaks = [...(view.world?.peaks || [])]
    .map((p) => ({ p, d: Math.hypot(p.x - (s.x || 0), p.z - (s.z || 0)) }))
    .filter((e) => e.d < 6500)
    .sort((a, b) => b.d - a.d);
  for (const { p, d } of peaks) {
    const heading = s.heading || 0;
    const right = { x: Math.cos(heading), z: -Math.sin(heading) };
    const half = (p.w || 500) / 2;
    const at = (lateral, y) => projectPoint(view, W, H,
      p.x + right.x * lateral, y, p.z + right.z * lateral);
    const baseL = at(-half, 0), baseR = at(half, 0);
    const summit = at((hash(p.x + p.z) - 0.5) * half * 0.3, p.h || 400);
    const shoulderL = at(-half * 0.42, (p.h || 400) * (0.45 + hash(p.z) * 0.2));
    const shoulderR = at(half * 0.48, (p.h || 400) * (0.38 + hash(p.x) * 0.22));
    if (summit.behind || baseL.behind || baseR.behind) continue;
    if (baseR.sx < -W * 0.4 || baseL.sx > W * 1.4) continue;
    const fog = clamp(1 - d / 6500, 0.25, 1);
    // Shadow face, then aurora-lit face, so the ridge reads as solid rock.
    poly(ctx, [baseL, shoulderL, summit], `rgba(24,48,84,${0.92 * fog})`);
    poly(ctx, [baseL, summit, shoulderR, baseR], `rgba(38,72,112,${0.95 * fog})`);
    poly(ctx, [summit, shoulderR, baseR], `rgba(20,40,72,${0.9 * fog})`);
    // Snow cap: bright blue-white above 62% of the height.
    const capL = { sx: lerp(shoulderL.sx, summit.sx, 0.55), sy: lerp(shoulderL.sy, summit.sy, 0.55) };
    const capR = { sx: lerp(shoulderR.sx, summit.sx, 0.55), sy: lerp(shoulderR.sy, summit.sy, 0.55) };
    const capMid = { sx: summit.sx + (capR.sx - capL.sx) * 0.12, sy: lerp(capL.sy, capR.sy, 0.5) + (baseL.sy - summit.sy) * 0.07 };
    poly(ctx, [capL, summit, capR, capMid], `rgba(214,236,255,${0.96 * fog})`);
    // Snowfield shading below the cap: a lit facet on the aurora side and
    // pale gully streaks running downhill, so peaks never read as flat
    // solid triangles.
    const facetTop = { sx: lerp(summit.sx, shoulderR.sx, 0.35), sy: lerp(summit.sy, shoulderR.sy, 0.35) };
    const facetBot = { sx: lerp(baseR.sx, summit.sx, 0.3), sy: lerp(baseR.sy, summit.sy, 0.3) };
    const facetMid = { sx: lerp(shoulderR.sx, baseR.sx, 0.45), sy: lerp(shoulderR.sy, baseR.sy, 0.45) };
    poly(ctx, [facetTop, facetMid, facetBot], `rgba(148,196,238,${0.38 * fog})`);
    const shadeTop = { sx: lerp(summit.sx, shoulderL.sx, 0.4), sy: lerp(summit.sy, shoulderL.sy, 0.4) };
    const shadeBot = { sx: lerp(baseL.sx, summit.sx, 0.25), sy: lerp(baseL.sy, summit.sy, 0.25) };
    poly(ctx, [shadeTop, shadeBot, { sx: lerp(baseL.sx, baseR.sx, 0.42), sy: lerp(baseL.sy, baseR.sy, 0.42) }],
      `rgba(96,140,196,${0.3 * fog})`);
    ctx.strokeStyle = `rgba(205,232,255,${0.4 * fog})`;
    ctx.lineWidth = clamp(summit.scale * 1.1, 0.6, 2);
    for (let g = 0; g < 3; g++) {
      const gf = 0.25 + g * 0.24 + hash(p.x + g * 9) * 0.08;
      const gx0 = lerp(capL.sx, capR.sx, gf), gy0 = lerp(capL.sy, capR.sy, gf);
      const gx1 = lerp(baseL.sx, baseR.sx, gf + (hash(p.z + g) - 0.5) * 0.12);
      const gy1 = lerp(baseL.sy, baseR.sy, gf);
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      ctx.quadraticCurveTo((gx0 + gx1) / 2 + (hash(g + p.x) - 0.5) * 14, (gy0 + gy1) / 2, gx1, gy1);
      ctx.stroke();
    }
    // Moonlit crest line.
    ctx.strokeStyle = `rgba(190,225,255,${0.65 * fog})`;
    ctx.lineWidth = clamp(summit.scale * 1.4, 0.7, 2.4);
    ctx.beginPath();
    ctx.moveTo(shoulderL.sx, shoulderL.sy);
    ctx.lineTo(summit.sx, summit.sy);
    ctx.lineTo(shoulderR.sx, shoulderR.sy);
    ctx.stroke();
  }
}

function drawRunway(ctx, W, H, view, time) {
  const rw = view.world?.runway;
  if (!rw) return;
  const s = view.state || {};
  const fwd = { x: Math.sin(rw.heading || 0), z: Math.cos(rw.heading || 0) };
  const right = { x: Math.cos(rw.heading || 0), z: -Math.sin(rw.heading || 0) };
  const halfL = (rw.length || 900) / 2, halfW = (rw.width || 45) / 2;
  const pt = (along, lateral, y = 0.4) => projectPoint(view, W, H,
    rw.x + fwd.x * along + right.x * lateral, y,
    rw.z + fwd.z * along + right.z * lateral);
  const nearL = pt(-halfL, -halfW), nearR = pt(-halfL, halfW);
  const farR = pt(halfL, halfW), farL = pt(halfL, -halfW);
  if (farL.behind && nearL.behind) return;
  const dist = Math.hypot(rw.x - (s.x || 0), rw.z - (s.z || 0));
  // Cleared dark strip with bright snow banks either side: at 600-900 m
  // this trapezoid must read instantly against the steel-blue fjord ice.
  poly(ctx, [pt(-halfL, -halfW * 1.9), pt(-halfL, halfW * 1.9),
    pt(halfL, halfW * 1.9), pt(halfL, -halfW * 1.9)], 'rgba(222,240,255,0.95)');
  poly(ctx, [nearL, nearR, farR, farL], '#0c1a2e');
  // Glowing amber edge lines converging to the far threshold.
  ctx.strokeStyle = 'rgba(255,190,80,0.95)';
  ctx.lineCap = 'round';
  for (const [a, b] of [[nearL, farL], [nearR, farR]]) {
    if (a.behind || b.behind) continue;
    ctx.lineWidth = clamp(a.scale * 1.1, 1.6, 5);
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
  }
  // Green threshold bar across the approach end.
  if (!nearL.behind && !nearR.behind) {
    ctx.strokeStyle = 'rgba(61,255,142,0.98)';
    ctx.lineWidth = clamp(nearL.scale * 1.6, 2.2, 7);
    ctx.beginPath(); ctx.moveTo(nearL.sx, nearL.sy); ctx.lineTo(nearR.sx, nearR.sy); ctx.stroke();
  }
  // Centreline dashes.
  ctx.fillStyle = 'rgba(240,248,255,0.92)';
  for (let a = -halfL + 40; a < halfL - 30; a += 75) {
    const p0 = pt(a, -1.1), p1 = pt(a, 1.1), p2 = pt(a + 34, 1.1), p3 = pt(a + 34, -1.1);
    if (!p0.behind && !p2.behind) poly(ctx, [p0, p1, p2, p3], ctx.fillStyle);
  }
  // Threshold piano keys at the approach end.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const lat = i * halfW * 0.24;
    const p0 = pt(-halfL + 8, lat - halfW * 0.07), p1 = pt(-halfL + 8, lat + halfW * 0.07);
    const p2 = pt(-halfL + 62, lat + halfW * 0.07), p3 = pt(-halfL + 62, lat - halfW * 0.07);
    if (!p0.behind && !p2.behind) poly(ctx, [p0, p1, p2, p3], 'rgba(245,250,255,0.95)');
  }
  // Edge lights: warm amber rows that read from kilometres out.
  const spacing = 85;
  for (let a = -halfL; a <= halfL; a += spacing) {
    for (const sideSign of [-1, 1]) {
      const p = pt(a, sideSign * (halfW + 3), 1.2);
      if (p.behind || p.sx < -30 || p.sx > W + 30 || p.sy < -30 || p.sy > H + 30) continue;
      const r = clamp(p.scale * 2.7, 2.0, 8.5);
      glowDot(ctx, p.sx, p.sy, r, 'rgba(255,190,80,0.98)', clamp(1.55 - dist / 6000, 0.55, 1));
    }
  }
  // Approach light bar reaching out over the ice toward the pilot.
  for (let i = 1; i <= 6; i++) {
    const p = pt(-halfL - i * 55, 0, 1.4);
    if (p.behind) continue;
    const chase = 0.6 + 0.4 * Math.max(0, Math.sin(time * 4 - i * 0.9));
    glowDot(ctx, p.sx, p.sy, clamp(p.scale * 3.1, 2.2, 9.5), 'rgba(255,240,200,0.98)', chase);
  }
  // PAPI: four boxes left of threshold, red/white by glidepath error.
  const glide = Math.atan2(Math.max(0, (s.y || 0) - 4), Math.max(60, dist - halfL));
  const onPath = 3 * Math.PI / 180;
  for (let i = 0; i < 4; i++) {
    const p = pt(-halfL + 55, -halfW - 10 - i * 7, 1.6);
    if (p.behind) continue;
    const white = glide > onPath + (i - 1.5) * 0.006;
    glowDot(ctx, p.sx, p.sy, clamp(p.scale * 1.7, 1.3, 6),
      white ? 'rgba(255,250,235,0.98)' : 'rgba(255,60,50,0.98)', 0.95);
  }
}

function drawRing(ctx, W, H, view, ring, isCurrent, time) {
  const p = projectPoint(view, W, H, ring.x, ring.y, ring.z);
  if (p.behind) return;
  // Visual hoop runs a little larger than the scoring radius so the gate
  // reads instantly in screenshots and at long range.
  const radius = clamp((ring.r || 26) * p.scale * 1.55, isCurrent ? 14 : 3, H * 0.62);
  if (p.sx < -radius * 2 || p.sx > W + radius * 2 || p.sy < -radius * 2 || p.sy > H + radius * 2) return;
  const pulse = isCurrent ? 1 + Math.sin(time * 3.2) * 0.045 : 1;
  const r = radius * pulse;

  if (isCurrent) {
    // Light pillar to the ice so the gate is findable in a thumbnail.
    const foot = projectPoint(view, W, H, ring.x, 0, ring.z);
    if (!foot.behind) {
      const pillar = ctx.createLinearGradient(0, p.sy, 0, foot.sy);
      pillar.addColorStop(0, 'rgba(255,205,80,0.30)');
      pillar.addColorStop(1, 'rgba(255,205,80,0)');
      ctx.fillStyle = pillar;
      const pw = clamp(r * 0.16, 3, 26);
      ctx.beginPath();
      ctx.moveTo(p.sx - pw, p.sy); ctx.lineTo(p.sx + pw, p.sy);
      ctx.lineTo(foot.sx + pw * 2.2, foot.sy); ctx.lineTo(foot.sx - pw * 2.2, foot.sy);
      ctx.closePath(); ctx.fill();
      glowDot(ctx, foot.sx, foot.sy, clamp(foot.scale * 2.4, 2, 9), 'rgba(255,205,80,0.9)', 0.8);
    }
    // Halo bloom behind the gold hoop.
    const halo = ctx.createRadialGradient(p.sx, p.sy, r * 0.55, p.sx, p.sy, r * 1.65);
    halo.addColorStop(0, 'rgba(255,190,60,0)');
    halo.addColorStop(0.62, 'rgba(255,190,60,0.34)');
    halo.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 1.65, 0, TAU); ctx.fill();
  }

  const colour = ring.hit ? '#3dff8e' : isCurrent ? '#ffc93c' : 'rgba(140,220,255,0.75)';
  // Translucent membrane inside the hoop.
  ctx.save();
  ctx.globalAlpha = ring.hit ? 0.10 : isCurrent ? 0.13 : 0.05;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, TAU); ctx.fill();
  ctx.restore();
  // Hoop: dark under-stroke, bright core, white-hot inner edge when current.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,14,0,0.55)';
  ctx.lineWidth = clamp(r * 0.14, 2.5, 22);
  ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = ring.hit ? 0.85 : isCurrent ? 1 : 0.55;
  ctx.lineWidth = clamp(r * 0.085, 1.8, 14);
  ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 1;
  if (isCurrent) {
    ctx.strokeStyle = 'rgba(255,246,214,0.95)';
    ctx.lineWidth = clamp(r * 0.03, 1, 4.5);
    ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.94, 0, TAU); ctx.stroke();
    // Beacon bulbs marching around the hoop.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + time * 0.55;
      const bx = p.sx + Math.cos(a) * r, by = p.sy + Math.sin(a) * r;
      const lit = 0.45 + 0.55 * Math.abs(Math.sin(time * 4 + i));
      glowDot(ctx, bx, by, clamp(r * 0.045, 1.6, 7), 'rgba(255,214,90,0.98)', lit);
    }
    // Inward chevrons at the cardinal points: "fly through here".
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const cxp = p.sx + Math.cos(a) * r * 0.8, cyp = p.sy + Math.sin(a) * r * 0.8;
      const size = clamp(r * 0.11, 4, 20);
      ctx.save();
      ctx.translate(cxp, cyp); ctx.rotate(a + Math.PI);
      ctx.beginPath();
      ctx.moveTo(size, 0); ctx.lineTo(-size * 0.6, -size * 0.7); ctx.lineTo(-size * 0.6, size * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
}

function drawSettlement(ctx, W, H, view, time) {
  const lights = view.world?.lights || [];
  const s = view.state || {};
  const sorted = [...lights]
    .map((l) => ({ l, d: Math.hypot(l.x - (s.x || 0), l.z - (s.z || 0)) }))
    .filter((e) => e.d < 4200)
    .sort((a, b) => b.d - a.d);
  for (const { l, d } of sorted) {
    const p = projectPoint(view, W, H, l.x, 3, l.z);
    if (p.behind || p.sx < -40 || p.sx > W + 40 || p.sy < -20 || p.sy > H + 40) continue;
    const seed = Math.round(l.x * 3 + l.z * 7);
    // A hut silhouette under some lights: dark walls, snow roof, warm window.
    if (d < 1500 && hash(seed) > 0.45) {
      const w = clamp(p.scale * 13, 3, 64), h = w * 0.62;
      ctx.fillStyle = 'rgba(10,20,38,0.92)';
      ctx.fillRect(p.sx - w / 2, p.sy - h, w, h);
      ctx.fillStyle = 'rgba(205,232,252,0.95)';
      ctx.beginPath();
      ctx.moveTo(p.sx - w * 0.62, p.sy - h);
      ctx.lineTo(p.sx, p.sy - h * 1.55);
      ctx.lineTo(p.sx + w * 0.62, p.sy - h);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = hash(seed + 1) > 0.5 ? '#ffd98a' : '#ffb85c';
      ctx.fillRect(p.sx - w * 0.14, p.sy - h * 0.68, w * 0.28, h * 0.36);
    }
    const flicker = 0.82 + 0.18 * Math.sin(time * 2.3 + seed);
    glowDot(ctx, p.sx, p.sy - clamp(p.scale * 3, 1, 14),
      clamp(p.scale * 1.6, 1.1, 5.5), 'rgba(255,196,96,0.95)', flicker * clamp(1.3 - d / 4200, 0.3, 1));
  }
}

function drawCloudsAndWeather(ctx, W, H, view, time) {
  const s = view.state || {};
  const front = view.front || {};
  // Low cloud wisps drifting across the fjord at ring height.
  for (let i = 0; i < 14; i++) {
    const cellZ = Math.floor((s.z || 0) / 900) + Math.floor(i / 3);
    const seed = cellZ * 41 + i * 13;
    const wx = (s.x || 0) + (hash(seed) - 0.5) * 2200;
    const wz = cellZ * 900 + hash(seed + 1) * 900;
    const wy = 150 + hash(seed + 2) * 190;
    const p = projectPoint(view, W, H, wx, wy, wz);
    if (p.behind) continue;
    const w = clamp(p.scale * 260, 30, W * 0.7);
    ctx.fillStyle = 'rgba(170,205,235,0.10)';
    for (let puff = 0; puff < 4; puff++) {
      ctx.beginPath();
      ctx.ellipse(p.sx + (puff - 1.5) * w * 0.24, p.sy + Math.sin(seed + puff) * w * 0.03,
        w * (0.3 - puff * 0.03), w * 0.075, 0, 0, TAU);
      ctx.fill();
    }
  }
  // Blowing snow: streak count and speed follow icing and airspeed.
  const icing = clamp((s.icing || 0) > 1.5 ? s.icing / 100 : (s.icing || 0), 0, 1);
  const visibility = front.visibility == null ? 1
    : clamp(front.visibility > 1.5 ? front.visibility / 100 : front.visibility, 0, 1);
  const flakes = Math.round(26 + icing * 130 + (1 - visibility) * 90);
  ctx.strokeStyle = 'rgba(235,246,255,0.75)';
  ctx.lineCap = 'round';
  for (let i = 0; i < flakes; i++) {
    const speed = 0.14 + hash(i * 3) * 0.3;
    const fx = ((hash(i * 7) + time * speed * 0.24) % 1.15) * W - W * 0.07;
    const fy = ((hash(i * 11) + time * speed) % 1.1) * H - H * 0.05;
    const len = 5 + hash(i * 13) * 13 + (s.speed || 0) * 0.12;
    ctx.globalAlpha = 0.25 + hash(i * 17) * 0.6;
    ctx.lineWidth = 1 + hash(i * 19) * 1.4;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx - len * 0.55, fy + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Sea-smoke veil: a thin steel-blue band hugging the horizon only.
  // It must never wash out the mid-ground runway lights or the gold ring,
  // so alpha stays low and the band fades out well above the ice foreground.
  if (visibility < 0.92) {
    const fogAlpha = (0.92 - visibility) * 0.34;
    const fog = ctx.createLinearGradient(0, H * 0.34, 0, H * 0.68);
    fog.addColorStop(0, 'rgba(120,155,190,0)');
    fog.addColorStop(0.45, `rgba(115,150,188,${fogAlpha})`);
    fog.addColorStop(0.75, `rgba(105,145,185,${fogAlpha * 0.55})`);
    fog.addColorStop(1, 'rgba(90,130,170,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, H * 0.34, W, H * 0.34);
  }
}

// Full flight scene. Camera 'chase' sits behind/above; 'cockpit' at the nose
// (the aircraft module draws the panel over this same world).
export function drawScene(ctx, W, H, view) {
  const v = view || {};
  const s = v.state || {};
  const time = v.time != null ? v.time : (s.time || 0);
  const cam = cameraFor(v);
  // Sky leans a little with bank and pitch so the horizon feels alive,
  // while projected geometry carries the full roll.
  drawSky(ctx, W, H, time, -(s.roll || 0) * W * 0.05, (s.pitch || 0) * H * 0.35);
  distantRidge(ctx, W, H, H * 0.585 + (s.pitch || 0) * H * 0.3, H * 0.17,
    'rgba(16,40,74,0.6)', 29, -(s.roll || 0) * W * 0.04);
  drawIce(ctx, W, H, v, cam);
  drawPeaks(ctx, W, H, v);
  drawSettlement(ctx, W, H, v, time);
  // Weather and sea-smoke go down before the runway and rings so the
  // light strip and gold hoop always punch through the murk.
  drawCloudsAndWeather(ctx, W, H, v, time);
  drawRunway(ctx, W, H, v, time);
  // Rings far-to-near so the current gold hoop always sits on top.
  const rings = v.world?.rings || [];
  const order = rings.map((ring, i) => ({
    ring, i,
    d: Math.hypot(ring.x - (s.x || 0), ring.z - (s.z || 0)),
  })).sort((a, b) => b.d - a.d);
  for (const { ring, i } of order) {
    drawRing(ctx, W, H, v, ring, i === (s.ringIndex || 0) && !ring.hit, time);
  }
  // Gentle vignette to seat the aircraft and HUD in the frame.
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,10,0)');
  vig.addColorStop(1, 'rgba(0,0,12,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
