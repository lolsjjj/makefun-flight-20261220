// AURORA POST — built in-window 2026-12-20 by builder B (scene, aircraft & HUD).
// The mail plane herself: big chase view for the cover shot, plus a warm-lit
// cockpit whose needles all read the live flight state.

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const frac = (v) => clamp(v == null ? 0 : (v > 1.5 ? v / 100 : v), 0, 1);

const CREAM = '#f3ead6';
const CREAM_SHADE = '#d9c9a8';
const POST_RED = '#8e1f2f';
const POST_RED_DARK = '#641423';
const INK = '#17202e';

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lamp(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 4, 0, TAU); ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, TAU); ctx.fill();
  ctx.restore();
}

// Rear three-quarter chase view: tail and fin nearest the camera at the
// bottom centre, fuselage foreshortening away to a smaller nose and prop
// disc, main wing spanning the middle. The plane is the cover hero.
export function drawChasePlane(ctx, W, H, state, time) {
  const s = state || {};
  const t = time != null ? time : (s.time || 0);
  const span = W * 0.36;                 // wingspan on screen
  const u = span / 100;                  // design unit: 100 = full span
  const bob = Math.sin(t * 2.1) * u * 0.7 + Math.sin(t * 5.7) * u * 0.18;
  const cx = W / 2 - (s.roll || 0) * W * 0.012;
  const cy = H * 0.635 + (s.pitch || 0) * H * 0.085 + bob;
  const icing = frac(s.icing);
  const throttle = frac(s.throttle);

  // Perspective anchors along the fuselage axis: the tail (near) sits low
  // and slightly left, the nose (far) higher, smaller and right — the
  // classic over-the-shoulder chase framing, not a plan view.
  const nose = { x: u * 3.2, y: -u * 19 };
  const cabin = { x: u * 1.2, y: -u * 7 };
  const tail = { x: -u * 1.2, y: u * 16.5 };
  const wingY = -u * 7.5;                // wing root centre height
  const tipY = -u * 13.5;                // dihedral lifts the tips

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((s.roll || 0) * 0.92);

  // Soft shadow blob on the ice when low, grounding the plane in the shot.
  if ((s.y || 0) < 90) {
    ctx.save();
    ctx.rotate(-(s.roll || 0) * 0.92);
    ctx.globalAlpha = clamp(0.4 - (s.y || 0) / 300, 0.08, 0.4);
    ctx.fillStyle = '#04101f';
    ctx.beginPath();
    ctx.ellipse(u * 3, u * 31 + (s.y || 0) * u * 0.22, span * 0.34, u * 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Exhaust vapour streaming back toward the camera, past the tail.
  for (let i = 0; i < 9; i++) {
    const life = ((t * (0.7 + throttle)) + i / 9) % 1;
    const px = u * 7 + life * u * 13 + Math.sin(t * 3 + i * 2.4) * u * 1.5;
    const py = -u * 15 + life * u * 34;
    const pr = u * (1.8 + life * 6.5);
    ctx.globalAlpha = (1 - life) * (0.10 + throttle * 0.22);
    ctx.fillStyle = '#e8f2fb';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Propeller disc at the far nose: smaller than the wing, elliptical,
  // and about to be partly occluded by cowling and cabin drawn over it.
  const propR = u * 11.5;
  const propSpin = t * (14 + throttle * 46);
  ctx.save();
  ctx.translate(nose.x, nose.y);
  ctx.scale(1, 0.8);
  const disc = ctx.createRadialGradient(0, 0, propR * 0.1, 0, 0, propR);
  disc.addColorStop(0, 'rgba(200,220,240,0.05)');
  disc.addColorStop(0.78, 'rgba(200,220,240,0.13)');
  disc.addColorStop(0.96, 'rgba(230,242,255,0.30)');
  disc.addColorStop(1, 'rgba(230,242,255,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(0, 0, propR, 0, TAU); ctx.fill();
  for (let b = 0; b < 3; b++) {
    ctx.save();
    ctx.rotate(propSpin + b * TAU / 3);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#2a2118';
    ctx.beginPath();
    ctx.ellipse(0, -propR * 0.55, u * 1.35, propR * 0.46, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.ellipse(0, -propR * 0.93, u * 1.25, propR * 0.09, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Ski undercarriage below the fuselage, boards running away from the
  // camera so their near ends (bottom) read wider than their tips.
  for (const side of [-1, 1]) {
    const skiNearX = side * u * 15.5, skiNearY = u * 23;
    const skiFarX = side * u * 11, skiFarY = u * 1;
    ctx.strokeStyle = '#3c4656';
    ctx.lineCap = 'round';
    ctx.lineWidth = u * 1.2;
    ctx.beginPath(); ctx.moveTo(side * u * 5.5, u * 6); ctx.lineTo(side * u * 13.5, u * 15); ctx.stroke();
    ctx.lineWidth = u * 0.85;
    ctx.beginPath(); ctx.moveTo(side * u * 6.5, -u * 1); ctx.lineTo(skiFarX, skiFarY + u * 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * u * 4, u * 10); ctx.lineTo(side * u * 14.5, u * 20); ctx.stroke();
    // Ski board: tapered plank, upturned tip at the far (front) end.
    ctx.fillStyle = POST_RED_DARK;
    ctx.beginPath();
    ctx.moveTo(skiNearX - u * 2.1, skiNearY);
    ctx.lineTo(skiNearX + u * 2.1, skiNearY);
    ctx.lineTo(skiFarX + u * 1.15, skiFarY + u * 1.5);
    ctx.quadraticCurveTo(skiFarX + u * 0.9, skiFarY - u * 2.6, skiFarX - side * u * 0.4, skiFarY - u * 3.6);
    ctx.quadraticCurveTo(skiFarX - u * 1.5, skiFarY - u * 1.8, skiFarX - u * 1.15, skiFarY + u * 1.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = u * 0.55;
    ctx.beginPath();
    ctx.moveTo(skiNearX, skiNearY - u * 0.6);
    ctx.lineTo(skiFarX, skiFarY + u * 1.2);
    ctx.stroke();
  }

  // Fuselage: wide and tall at the near tail/cabin, pinching away to the
  // small cowling behind the prop disc.
  const bodyGrad = ctx.createLinearGradient(-u * 10, 0, u * 10, 0);
  bodyGrad.addColorStop(0, CREAM_SHADE);
  bodyGrad.addColorStop(0.3, CREAM);
  bodyGrad.addColorStop(0.52, '#fffaf0');
  bodyGrad.addColorStop(1, '#c9b48c');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(nose.x - u * 3.4, nose.y + u * 1);
  ctx.bezierCurveTo(nose.x - u * 6.5, nose.y + u * 6, cabin.x - u * 9.2, cabin.y - u * 2,
    cabin.x - u * 8.6, cabin.y + u * 6);
  ctx.bezierCurveTo(tail.x - u * 6.8, tail.y - u * 7, tail.x - u * 4.6, tail.y - u * 1.5,
    tail.x - u * 3.4, tail.y + u * 2.2);
  ctx.quadraticCurveTo(tail.x, tail.y + u * 4.4, tail.x + u * 3.4, tail.y + u * 2.2);
  ctx.bezierCurveTo(tail.x + u * 5.2, tail.y - u * 3, cabin.x + u * 8.8, cabin.y + u * 7,
    cabin.x + u * 8.9, cabin.y + u * 1);
  ctx.bezierCurveTo(cabin.x + u * 8.6, cabin.y - u * 5, nose.x + u * 6.2, nose.y + u * 5.5,
    nose.x + u * 3.4, nose.y + u * 1);
  ctx.quadraticCurveTo(nose.x, nose.y - u * 1.6, nose.x - u * 3.4, nose.y + u * 1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,25,18,0.35)';
  ctx.lineWidth = u * 0.35;
  ctx.stroke();
  // Spine highlight running away from the camera along the roofline.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = u * 0.8;
  ctx.beginPath();
  ctx.moveTo(tail.x - u * 0.6, tail.y - u * 4);
  ctx.quadraticCurveTo(cabin.x - u * 1.4, cabin.y - u * 3, nose.x - u * 0.8, nose.y + u * 2.5);
  ctx.stroke();
  // Cowling front + spinner, occluding the middle of the prop disc.
  ctx.fillStyle = POST_RED;
  ctx.beginPath(); ctx.ellipse(nose.x, nose.y + u * 0.6, u * 3.6, u * 2.9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a8263c';
  ctx.beginPath(); ctx.ellipse(nose.x, nose.y - u * 0.4, u * 1.9, u * 1.55, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(nose.x - u * 0.7, nose.y - u * 1, u * 0.65, u * 0.45, -0.5, 0, TAU); ctx.fill();

  // Deep-red cheatlines converging with perspective toward the nose.
  for (const side of [-1, 1]) {
    ctx.fillStyle = POST_RED;
    ctx.beginPath();
    ctx.moveTo(nose.x + side * u * 2.6, nose.y + u * 3.4);
    ctx.bezierCurveTo(cabin.x + side * u * 8.7, cabin.y + u * 0.5,
      tail.x + side * u * 6.4, tail.y - u * 6, tail.x + side * u * 3.6, tail.y + u * 1.6);
    ctx.lineTo(tail.x + side * u * 2.2, tail.y + u * 0.6);
    ctx.bezierCurveTo(tail.x + side * u * 4.6, tail.y - u * 6.5,
      cabin.x + side * u * 6.9, cabin.y + u * 0.8, nose.x + side * u * 1.7, nose.y + u * 4.6);
    ctx.closePath(); ctx.fill();
  }

  // Cabin windows down both flanks, shrinking toward the nose.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const f = i / 3;                       // 0 near tail, 1 near nose
      const wy = lerp(u * 7.5, -u * 3.4, f);
      const wx = lerp(tail.x, cabin.x, f) + side * lerp(u * 6.1, u * 7.6, f);
      const ww = lerp(u * 2.9, u * 2.1, f), wh = lerp(u * 3.6, u * 2.6, f);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(side * 0.05);
      rounded(ctx, -ww / 2, -wh / 2, ww, wh, u * 0.7);
      ctx.fillStyle = i === 0 ? '#7d5a33' : '#ffd98a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,20,0.65)';
      ctx.lineWidth = u * 0.3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(-ww / 2, wh * 0.18); ctx.lineTo(-ww * 0.05, -wh / 2);
      ctx.lineTo(ww * 0.28, -wh / 2); ctx.lineTo(-ww * 0.22, wh * 0.18);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // Windshield ahead of the wing, aurora-green glass, seen over the cabin.
  const glass = ctx.createLinearGradient(cabin.x - u * 6, 0, cabin.x + u * 6, 0);
  glass.addColorStop(0, '#123a4d');
  glass.addColorStop(0.45, '#2e7d8c');
  glass.addColorStop(0.62, '#9fe8d8');
  glass.addColorStop(1, '#0f2c40');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cabin.x - u * 5.6, -u * 10.2);
  ctx.quadraticCurveTo(cabin.x + u * 0.8, -u * 14.6, cabin.x + u * 6.4, -u * 10.6);
  ctx.quadraticCurveTo(cabin.x + u * 5.2, -u * 8.2, cabin.x + u * 0.6, -u * 8.8);
  ctx.quadraticCurveTo(cabin.x - u * 4.4, -u * 8, cabin.x - u * 5.6, -u * 10.2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,36,0.8)';
  ctx.lineWidth = u * 0.45;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cabin.x + u * 0.7, -u * 13.6); ctx.lineTo(cabin.x + u * 0.6, -u * 8.8);
  ctx.stroke();

  // Mail door on the right rear flank + canvas sack on the left.
  ctx.strokeStyle = 'rgba(60,45,30,0.55)';
  ctx.lineWidth = u * 0.32;
  rounded(ctx, tail.x + u * 3.4, u * 4.2, u * 3.8, u * 8.4, u * 0.8);
  ctx.stroke();
  ctx.save();
  ctx.translate(tail.x - u * 8.3, u * 8.6);
  ctx.rotate(0.1);
  ctx.fillStyle = '#a98a5b';
  ctx.beginPath();
  ctx.moveTo(-u * 2.5, -u * 3.7);
  ctx.quadraticCurveTo(0, -u * 5, u * 2.5, -u * 3.7);
  ctx.quadraticCurveTo(u * 3.4, u * 2, u * 1.8, u * 4.6);
  ctx.quadraticCurveTo(0, u * 5.7, -u * 1.8, u * 4.6);
  ctx.quadraticCurveTo(-u * 3.4, u * 2, -u * 2.5, -u * 3.7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,52,30,0.7)';
  ctx.lineWidth = u * 0.3;
  ctx.stroke();
  ctx.strokeStyle = POST_RED;
  ctx.lineWidth = u * 0.55;
  ctx.beginPath(); ctx.moveTo(-u * 2.6, -u * 2.8); ctx.lineTo(u * 2.6, -u * 2.8); ctx.stroke();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = u * 0.34;
  ctx.strokeRect(-u * 1.6, -u * 0.6, u * 3.2, u * 2.3);
  ctx.beginPath();
  ctx.moveTo(-u * 1.6, -u * 0.6); ctx.lineTo(0, u * 0.85); ctx.lineTo(u * 1.6, -u * 0.6);
  ctx.stroke();
  ctx.restore();

  // Wing struts from the lower fuselage up to the wing underside.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#4a4238';
    ctx.lineCap = 'round';
    ctx.lineWidth = u * 1.0;
    ctx.beginPath();
    ctx.moveTo(side * u * 5.8, u * 6.5);
    ctx.lineTo(side * span * 0.30, lerp(wingY, tipY, 0.6) + u * 2.4);
    ctx.stroke();
    ctx.lineWidth = u * 0.65;
    ctx.beginPath();
    ctx.moveTo(side * u * 6.4, u * 1);
    ctx.lineTo(side * span * 0.30, lerp(wingY, tipY, 0.6) + u * 1.4);
    ctx.stroke();
  }

  // Landing-light beams spearing away from the camera toward the horizon.
  const beamAlpha = clamp(0.3 - (s.y || 0) / 1000, 0.08, 0.3);
  for (const side of [-1, 1]) {
    const lx = cabin.x + side * span * 0.2;
    const ly = lerp(wingY, tipY, 0.4) + u * 1.8;
    const beam = ctx.createLinearGradient(lx, ly, lx - side * u * 9, ly - u * 30);
    beam.addColorStop(0, `rgba(255,232,170,${beamAlpha})`);
    beam.addColorStop(1, 'rgba(255,232,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx - u * 1.7, ly);
    ctx.lineTo(lx + u * 1.7, ly);
    ctx.lineTo(lx - side * u * 4, ly - u * 30);
    ctx.lineTo(lx - side * u * 13, ly - u * 30);
    ctx.closePath(); ctx.fill();
  }

  // Main wing across the middle: shallow chord (foreshortened), dihedral,
  // red tips, rib lines, flap hinge, heated leading edge, ice crust.
  const chordRoot = u * 6.4, chordTip = u * 3.9;
  for (const side of [-1, 1]) {
    const tipX = cabin.x + side * span / 2;
    const wingGrad = ctx.createLinearGradient(0, wingY - chordRoot / 2, 0, wingY + chordRoot / 2);
    wingGrad.addColorStop(0, '#fffaf0');
    wingGrad.addColorStop(0.55, CREAM);
    wingGrad.addColorStop(1, CREAM_SHADE);
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(cabin.x + side * u * 3, wingY - chordRoot / 2);
    ctx.lineTo(tipX - side * u * 2.4, tipY - chordTip / 2);
    ctx.quadraticCurveTo(tipX, tipY - chordTip * 0.25, tipX, tipY);
    ctx.quadraticCurveTo(tipX, tipY + chordTip * 0.4, tipX - side * u * 2.6, tipY + chordTip / 2);
    ctx.lineTo(cabin.x + side * u * 3, wingY + chordRoot / 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,25,18,0.4)';
    ctx.lineWidth = u * 0.35;
    ctx.stroke();
    // Red tip cap.
    ctx.fillStyle = POST_RED;
    ctx.beginPath();
    ctx.moveTo(cabin.x + side * (span / 2 - u * 10), lerp(wingY, tipY, 0.8) - lerp(chordRoot, chordTip, 0.8) / 2);
    ctx.lineTo(tipX - side * u * 2.4, tipY - chordTip / 2);
    ctx.quadraticCurveTo(tipX, tipY - chordTip * 0.25, tipX, tipY);
    ctx.quadraticCurveTo(tipX, tipY + chordTip * 0.4, tipX - side * u * 2.6, tipY + chordTip / 2);
    ctx.lineTo(cabin.x + side * (span / 2 - u * 10), lerp(wingY, tipY, 0.8) + lerp(chordRoot, chordTip, 0.8) / 2);
    ctx.closePath(); ctx.fill();
    // Rib lines + flap/aileron hinge along the trailing (lower) edge.
    ctx.strokeStyle = 'rgba(90,72,48,0.35)';
    ctx.lineWidth = u * 0.26;
    for (let rib = 1; rib <= 6; rib++) {
      const f = rib / 7;
      const rx = cabin.x + side * lerp(u * 5, span / 2 - u * 3, f);
      const ry = lerp(wingY, tipY, f);
      const rc = lerp(chordRoot, chordTip, f) / 2;
      ctx.beginPath(); ctx.moveTo(rx, ry - rc); ctx.lineTo(rx, ry + rc); ctx.stroke();
    }
    const flapDrop = frac(s.flaps) * u * 1.4;
    ctx.strokeStyle = 'rgba(60,45,30,0.6)';
    ctx.lineWidth = u * 0.4;
    ctx.beginPath();
    ctx.moveTo(cabin.x + side * u * 8, wingY + chordRoot * 0.28 + flapDrop * 0.4);
    ctx.lineTo(cabin.x + side * (span / 2 - u * 6), tipY + chordTip * 0.28 + flapDrop);
    ctx.stroke();
    // Heated leading edge (upper edge from this angle): warm wire glow.
    const heat = clamp(frac(s.battery) * 1.2, 0, 1);
    ctx.strokeStyle = `rgba(255,${Math.round(150 + heat * 60)},70,${0.25 + heat * 0.55})`;
    ctx.lineWidth = u * (0.5 + heat * 0.5);
    ctx.beginPath();
    ctx.moveTo(cabin.x + side * u * 3.4, wingY - chordRoot / 2 + u * 0.35);
    ctx.lineTo(tipX - side * u * 2.6, tipY - chordTip / 2 + u * 0.3);
    ctx.stroke();
    // Ice crust feathering back from the leading edge as icing builds.
    if (icing > 0.04) {
      ctx.fillStyle = `rgba(240,250,255,${0.35 + icing * 0.6})`;
      ctx.beginPath();
      const crust = u * (0.6 + icing * 2.6);
      ctx.moveTo(cabin.x + side * u * 3.4, wingY - chordRoot / 2);
      ctx.lineTo(tipX - side * u * 2.4, tipY - chordTip / 2);
      for (let tooth = 8; tooth >= 0; tooth--) {
        const f = tooth / 8;
        const tx = cabin.x + side * lerp(u * 3.4, span / 2 - u * 2.6, f);
        const ty = lerp(wingY - chordRoot / 2, tipY - chordTip / 2, f)
          + crust * (0.55 + 0.45 * Math.abs(Math.sin(tooth * 2.7 + side)));
        ctx.lineTo(tx, ty);
      }
      ctx.closePath(); ctx.fill();
    }
    // Landing light in each wing root.
    lamp(ctx, cabin.x + side * span * 0.2, lerp(wingY, tipY, 0.4) + u * 1.8,
      u * 1.0, 'rgba(255,238,190,0.98)', 0.95);
  }
  // Airline titles split across the two wing panels, following dihedral.
  ctx.font = `800 ${u * 3.0}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillStyle = POST_RED_DARK;
  ctx.save();
  ctx.translate(cabin.x - span * 0.245, lerp(wingY, tipY, 0.49) + u * 1.05);
  ctx.rotate(Math.atan2(tipY - wingY, -span / 2));
  ctx.textAlign = 'center';
  ctx.fillText('AURORA', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(cabin.x + span * 0.245, lerp(wingY, tipY, 0.49) + u * 1.05);
  ctx.rotate(Math.atan2(tipY - wingY, span / 2));
  ctx.textAlign = 'center';
  ctx.fillText('POST', 0, 0);
  ctx.restore();
  // Centre-section skylight strip above the cabin.
  ctx.fillStyle = 'rgba(70,160,175,0.85)';
  rounded(ctx, cabin.x - u * 4.4, wingY - chordRoot / 2 + u * 0.6, u * 8.8, u * 1.7, u * 0.7);
  ctx.fill();

  // Tailplane: nearest flying surface, broad span low in the frame.
  const tailSpan = span * 0.54, tailY = tail.y - u * 1.5;
  for (const side of [-1, 1]) {
    const tipX = tail.x + side * tailSpan / 2;
    const tipTy = tailY - u * 3.2;
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.moveTo(tail.x + side * u * 1.6, tailY - u * 3.1);
    ctx.lineTo(tipX - side * u * 1.8, tipTy - u * 2.1);
    ctx.quadraticCurveTo(tipX + side * u * 0.8, tipTy, tipX - side * u * 1.6, tipTy + u * 2.3);
    ctx.lineTo(tail.x + side * u * 1.6, tailY + u * 3.4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,25,18,0.4)';
    ctx.lineWidth = u * 0.32;
    ctx.stroke();
    ctx.fillStyle = POST_RED;
    ctx.beginPath();
    ctx.moveTo(tail.x + side * (tailSpan / 2 - u * 5.2), lerp(tailY, tipTy, 0.8) - u * 2.3);
    ctx.lineTo(tipX - side * u * 1.8, tipTy - u * 2.1);
    ctx.quadraticCurveTo(tipX + side * u * 0.8, tipTy, tipX - side * u * 1.6, tipTy + u * 2.3);
    ctx.lineTo(tail.x + side * (tailSpan / 2 - u * 5.2), lerp(tailY, tipTy, 0.8) + u * 2.6);
    ctx.closePath(); ctx.fill();
    // Elevator hinge line.
    ctx.strokeStyle = 'rgba(60,45,30,0.55)';
    ctx.lineWidth = u * 0.34;
    ctx.beginPath();
    ctx.moveTo(tail.x + side * u * 3, tailY + u * 1.7);
    ctx.lineTo(tipX - side * u * 3.4, tipTy + u * 1.2);
    ctx.stroke();
  }
  // Tail ski under the rear fuselage.
  ctx.strokeStyle = '#3c4656';
  ctx.lineWidth = u * 0.9;
  ctx.beginPath(); ctx.moveTo(tail.x, tail.y + u * 3); ctx.lineTo(tail.x, tail.y + u * 6.4); ctx.stroke();
  ctx.fillStyle = POST_RED_DARK;
  ctx.beginPath(); ctx.ellipse(tail.x, tail.y + u * 7.2, u * 1.7, u * 2.7, 0, 0, TAU); ctx.fill();

  // Vertical fin: closest structure, rising from the tailplane toward the
  // wing, broad enough to carry the roundel and registration.
  const finTop = tail.y - u * 16.5;
  const finGrad = ctx.createLinearGradient(tail.x - u * 4, 0, tail.x + u * 4, 0);
  finGrad.addColorStop(0, '#a8263c');
  finGrad.addColorStop(0.55, POST_RED);
  finGrad.addColorStop(1, POST_RED_DARK);
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(tail.x - u * 3.1, tail.y + u * 2.6);
  ctx.bezierCurveTo(tail.x - u * 3.9, tail.y - u * 7, tail.x - u * 3.2, finTop + u * 3.4,
    tail.x - u * 0.6, finTop);
  ctx.bezierCurveTo(tail.x + u * 2.4, finTop + u * 0.4, tail.x + u * 3.8, tail.y - u * 8,
    tail.x + u * 3.3, tail.y + u * 2.6);
  ctx.quadraticCurveTo(tail.x, tail.y + u * 4.2, tail.x - u * 3.1, tail.y + u * 2.6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,8,10,0.5)';
  ctx.lineWidth = u * 0.35;
  ctx.stroke();
  // Rudder hinge + trim tab.
  ctx.strokeStyle = 'rgba(30,8,12,0.55)';
  ctx.lineWidth = u * 0.34;
  ctx.beginPath();
  ctx.moveTo(tail.x + u * 1.7, finTop + u * 2.2);
  ctx.lineTo(tail.x + u * 2.1, tail.y + u * 2.4);
  ctx.stroke();
  // Aurora ribbons painted up the fin.
  for (const [off, col] of [[0, 'rgba(70,255,180,0.9)'], [1.4, 'rgba(90,220,255,0.8)'], [2.8, 'rgba(180,130,255,0.75)']]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = u * 0.8;
    ctx.beginPath();
    ctx.moveTo(tail.x - u * 2 + off * u * 0.55, tail.y - u * 1.5);
    ctx.bezierCurveTo(tail.x - u * 0.8, tail.y - u * 7 - off * u * 0.4,
      tail.x - u * 1.1, tail.y - u * 11 - off * u * 0.3, tail.x - u * 0.2, finTop + u * 2.6 + off * u * 0.5);
    ctx.stroke();
  }
  // Envelope roundel + registration on the fin, readable in the cover shot.
  ctx.save();
  ctx.translate(tail.x - u * 0.1, tail.y - u * 8.6);
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath(); ctx.arc(0, 0, u * 2.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = POST_RED_DARK;
  ctx.lineWidth = u * 0.36;
  ctx.strokeRect(-u * 1.55, -u * 1.05, u * 3.1, u * 2.1);
  ctx.beginPath();
  ctx.moveTo(-u * 1.55, -u * 1.05); ctx.lineTo(0, u * 0.3); ctx.lineTo(u * 1.55, -u * 1.05);
  ctx.stroke();
  ctx.restore();
  ctx.font = `800 ${u * 2.15}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,12,8,0.55)';
  ctx.fillText('LN-AUR', tail.x + u * 0.22, tail.y - u * 3.1);
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('LN-AUR', tail.x, tail.y - u * 3.35);
  // Aerial wire from cabin roof back to the fin top.
  ctx.strokeStyle = 'rgba(15,20,28,0.65)';
  ctx.lineWidth = u * 0.22;
  ctx.beginPath();
  ctx.moveTo(cabin.x + u * 0.6, -u * 13.8);
  ctx.quadraticCurveTo(u * 0.4, -u * 8.5, tail.x - u * 0.4, finTop + u * 0.8);
  ctx.stroke();

  // Navigation lamps: port red, starboard green, tail white strobe,
  // red anti-collision beacon on the fin top.
  const strobe = (t % 1.4) < 0.09 ? 1 : 0.25;
  lamp(ctx, cabin.x - span / 2, tipY, u * 1.15, 'rgba(255,45,45,0.95)', 0.95);
  lamp(ctx, cabin.x + span / 2, tipY, u * 1.15, 'rgba(45,255,120,0.95)', 0.95);
  lamp(ctx, tail.x, tail.y + u * 3.6, u * 0.95, 'rgba(255,255,255,0.98)', strobe);
  lamp(ctx, tail.x - u * 0.4, finTop + u * 0.5, u * 0.85, 'rgba(255,70,60,0.9)',
    0.35 + 0.65 * Math.abs(Math.sin(t * 2.6)));

  ctx.restore();
}

// One round gauge with warm backlight, ticks, numerals and a live needle.
function gauge(ctx, x, y, r, label, value01, numerals, needleColour) {
  const face = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  face.addColorStop(0, '#3d2f1c');
  face.addColorStop(0.75, '#241b10');
  face.addColorStop(1, '#120d07');
  ctx.fillStyle = '#0b0e14';
  ctx.beginPath(); ctx.arc(x, y, r * 1.09, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a6f42';
  ctx.lineWidth = Math.max(1.2, r * 0.045);
  ctx.beginPath(); ctx.arc(x, y, r * 1.05, 0, TAU); ctx.stroke();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  const startA = Math.PI * 0.78, sweep = Math.PI * 1.44;
  ctx.font = `700 ${r * 0.3}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < numerals.length; i++) {
    const a = startA + sweep * (i / (numerals.length - 1));
    const tx = x + Math.cos(a) * r * 0.8, ty = y + Math.sin(a) * r * 0.8;
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.lineTo(x + Math.cos(a) * r * 0.99, y + Math.sin(a) * r * 0.99);
    ctx.stroke();
    ctx.fillStyle = '#ffe9bb';
    ctx.fillText(numerals[i], tx, ty);
  }
  const na = startA + sweep * clamp(value01, 0, 1);
  ctx.strokeStyle = needleColour || '#ffb03a';
  ctx.lineWidth = Math.max(1.6, r * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(na) * r * 0.18, y - Math.sin(na) * r * 0.18);
  ctx.lineTo(x + Math.cos(na) * r * 0.86, y + Math.sin(na) * r * 0.86);
  ctx.stroke();
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.arc(x, y, r * 0.11, 0, TAU); ctx.fill();
  ctx.font = `700 ${r * 0.27}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.fillStyle = '#ffcf87';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.textBaseline = 'alphabetic';
}

// Cockpit overlay: pillars, glareshield, lit panel, yoke and frosted glass.
export function drawCockpit(ctx, W, H, state, stats, time) {
  const s = state || {};
  const t = time != null ? time : (s.time || 0);
  const icing = frac(s.icing);
  const panelY = H * 0.615;

  // Windshield pillars and header, leaning with the airframe.
  ctx.save();
  ctx.translate(W / 2, H * 0.55);
  ctx.rotate((s.roll || 0) * 0.35);
  ctx.translate(-W / 2, -H * 0.55);
  ctx.fillStyle = '#141a24';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W * 0.085, 0); ctx.lineTo(W * 0.155, panelY); ctx.lineTo(0, H * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W * 0.915, 0); ctx.lineTo(W * 0.845, panelY); ctx.lineTo(W, H * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(W * 0.492, 0, W * 0.016, panelY - H * 0.06);
  ctx.fillRect(0, 0, W, H * 0.045);
  ctx.fillStyle = 'rgba(255,190,90,0.16)';
  ctx.fillRect(W * 0.492, 0, W * 0.0035, panelY - H * 0.06);
  ctx.restore();

  // Frost creeping in from the glass edges as icing builds.
  if (icing > 0.03) {
    for (const [fx, fy, fr] of [[0.06, 0.1, 0.3], [0.94, 0.08, 0.34], [0.1, 0.52, 0.24], [0.9, 0.5, 0.26], [0.5, 0.02, 0.2]]) {
      const r = Math.min(W, H) * fr * (0.35 + icing * 0.85);
      const g = ctx.createRadialGradient(W * fx, H * fy, 0, W * fx, H * fy, r);
      g.addColorStop(0, `rgba(235,248,255,${0.5 * icing + 0.12})`);
      g.addColorStop(1, 'rgba(235,248,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(W * fx, H * fy, r, 0, TAU); ctx.fill();
    }
  }

  // Glareshield lip catching warm panel light.
  const shield = ctx.createLinearGradient(0, panelY - H * 0.035, 0, panelY + H * 0.03);
  shield.addColorStop(0, '#2a3242');
  shield.addColorStop(0.5, '#171e2a');
  shield.addColorStop(1, '#0c1119');
  ctx.fillStyle = shield;
  ctx.beginPath();
  ctx.moveTo(W * 0.045, H);
  ctx.lineTo(W * 0.1, panelY);
  ctx.quadraticCurveTo(W / 2, panelY - H * 0.045, W * 0.9, panelY);
  ctx.lineTo(W * 0.955, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,96,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.1, panelY);
  ctx.quadraticCurveTo(W / 2, panelY - H * 0.045, W * 0.9, panelY);
  ctx.stroke();

  // Panel plate with rivets and a maker's plate.
  const px = W * 0.115, pw = W * 0.77, py = panelY + H * 0.028, ph = H - py;
  const plate = ctx.createLinearGradient(0, py, 0, H);
  plate.addColorStop(0, '#232c3b');
  plate.addColorStop(1, '#10161f');
  rounded(ctx, px, py, pw, ph + 12, 14);
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(210,220,235,0.5)';
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(px + 14 + i * (pw - 28) / 13, py + 11, 2.1, 0, TAU);
    ctx.fill();
  }

  const speedKt = (s.speed || 0) * 1.94384;
  const altFt = (s.y || 0) * 3.28084;
  const headingDeg = ((s.heading || 0) * 180 / Math.PI % 360 + 360) % 360;
  const gy = py + ph * 0.42;
  const gr = Math.min(W * 0.052, ph * 0.34);

  gauge(ctx, W * 0.225, gy, gr, 'KNOTS', speedKt / 160, ['0', '40', '80', '120', '160']);
  gauge(ctx, W * 0.355, gy, gr, 'ALT FT', (altFt % 10000) / 10000, ['0', '2', '4', '6', '8'],
    '#8fe8ff');
  // Compass card: rotating rose under a fixed lubber line.
  const compX = W * 0.5, compY = gy, compR = gr * 1.12;
  ctx.fillStyle = '#0b0e14';
  ctx.beginPath(); ctx.arc(compX, compY, compR * 1.09, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a6f42';
  ctx.lineWidth = Math.max(1.2, compR * 0.045);
  ctx.beginPath(); ctx.arc(compX, compY, compR * 1.05, 0, TAU); ctx.stroke();
  const compFace = ctx.createRadialGradient(compX, compY, compR * 0.1, compX, compY, compR);
  compFace.addColorStop(0, '#2e3a2a');
  compFace.addColorStop(1, '#121a10');
  ctx.fillStyle = compFace;
  ctx.beginPath(); ctx.arc(compX, compY, compR, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(compX, compY);
  ctx.rotate(-(s.heading || 0));
  ctx.font = `800 ${compR * 0.34}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [label, deg, col] of [['N', 0, '#ffdf8a'], ['E', 90, '#d8f2d0'], ['S', 180, '#d8f2d0'], ['W', 270, '#d8f2d0']]) {
    const a = deg * Math.PI / 180 - Math.PI / 2;
    ctx.fillStyle = col;
    ctx.fillText(label, Math.cos(a) * compR * 0.68, Math.sin(a) * compR * 0.68);
  }
  ctx.strokeStyle = 'rgba(220,245,210,0.7)';
  for (let d = 0; d < 360; d += 30) {
    const a = d * Math.PI / 180 - Math.PI / 2;
    ctx.lineWidth = d % 90 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * compR * 0.86, Math.sin(a) * compR * 0.86);
    ctx.lineTo(Math.cos(a) * compR * 0.97, Math.sin(a) * compR * 0.97);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.moveTo(compX, compY - compR * 0.99);
  ctx.lineTo(compX - compR * 0.11, compY - compR * 0.8);
  ctx.lineTo(compX + compR * 0.11, compY - compR * 0.8);
  ctx.closePath(); ctx.fill();
  ctx.font = `700 ${compR * 0.3}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bb';
  ctx.fillText(String(Math.round(headingDeg)).padStart(3, '0') + '°', compX, compY + compR * 0.42);

  gauge(ctx, W * 0.645, gy, gr, 'FUEL', frac(s.fuel), ['E', '1/2', 'F'],
    frac(s.fuel) < 0.22 ? '#ff5040' : '#ffb03a');
  gauge(ctx, W * 0.775, gy, gr, 'DE-ICE', frac(s.battery), ['0', '1/2', 'MAX'],
    frac(s.battery) < 0.22 ? '#ff5040' : '#7dffb0');

  // Icing annunciator strip under the gauges, segments lighting with ice.
  const stripX = W * 0.335, stripW = W * 0.33, stripY = py + ph * 0.8;
  ctx.font = `700 ${Math.max(11, H * 0.017)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffcf87';
  ctx.fillText('WING ICE', stripX - 10, stripY + H * 0.014);
  for (let i = 0; i < 12; i++) {
    const on = icing * 12 > i;
    ctx.fillStyle = on ? (i > 8 ? '#ff5040' : i > 5 ? '#ffb03a' : '#8fe8ff') : 'rgba(120,140,165,0.28)';
    rounded(ctx, stripX + i * (stripW / 12), stripY, stripW / 12 - 4, H * 0.02, 3);
    ctx.fill();
  }
  // Heated-wing switch lamp: green while battery can feed the wires.
  const heatOn = frac(s.battery) > 0.05;
  lamp(ctx, W * 0.775, stripY + H * 0.01, Math.max(4, H * 0.008),
    heatOn ? 'rgba(80,255,150,0.95)' : 'rgba(255,70,55,0.95)', heatOn ? 0.9 : 0.5 + 0.5 * Math.abs(Math.sin(t * 5)));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf87';
  ctx.fillText(heatOn ? 'HEAT ON' : 'HEAT DEAD', W * 0.775 + 16, stripY + H * 0.014);

  // Throttle quadrant on the left, lever riding the live throttle.
  const quadX = W * 0.15, quadY = py + ph * 0.86;
  ctx.strokeStyle = '#5a6a80';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(quadX, quadY); ctx.lineTo(quadX + W * 0.085, quadY - H * 0.045); ctx.stroke();
  const leverT = frac(s.throttle);
  const leverX = lerp(quadX, quadX + W * 0.085, leverT);
  const leverY = lerp(quadY, quadY - H * 0.045, leverT);
  ctx.strokeStyle = '#2c3542';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(leverX, leverY + H * 0.03); ctx.lineTo(leverX, leverY - H * 0.018); ctx.stroke();
  ctx.fillStyle = POST_RED;
  ctx.beginPath(); ctx.arc(leverX, leverY - H * 0.024, Math.max(7, H * 0.013), 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.arc(leverX - 3, leverY - H * 0.03, Math.max(2.4, H * 0.0045), 0, TAU); ctx.fill();
  ctx.font = `700 ${Math.max(11, H * 0.016)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcf87';
  ctx.fillText('THROTTLE', quadX, quadY + H * 0.045);

  // Yoke: column and ram's-horn wheel turning with bank, pushing with pitch.
  const yokeX = W / 2, yokeY = H * 0.965 - (s.pitch || 0) * H * 0.05;
  ctx.strokeStyle = '#232b38';
  ctx.lineWidth = Math.max(9, W * 0.011);
  ctx.beginPath(); ctx.moveTo(yokeX, H + 6); ctx.lineTo(yokeX, yokeY); ctx.stroke();
  ctx.save();
  ctx.translate(yokeX, yokeY);
  ctx.rotate(clamp(s.roll || 0, -1, 1) * 0.85);
  ctx.strokeStyle = '#39465a';
  ctx.lineWidth = Math.max(8, W * 0.0095);
  ctx.beginPath();
  ctx.arc(0, 0, W * 0.052, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * W * 0.052, -H * 0.004);
    ctx.lineTo(side * W * 0.058, H * 0.026);
    ctx.stroke();
    ctx.fillStyle = '#4a5a72';
    ctx.beginPath(); ctx.arc(side * W * 0.058, H * 0.03, Math.max(6, W * 0.0075), 0, TAU); ctx.fill();
  }
  ctx.fillStyle = POST_RED;
  ctx.beginPath(); ctx.arc(0, -H * 0.006, Math.max(9, W * 0.011), 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = `800 ${Math.max(10, W * 0.0105)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('AP', 0, -H * 0.006 + Math.max(3.5, W * 0.0038));
  ctx.restore();

  // Warning lamps along the glareshield edge.
  const warnings = [
    ['STALL', !!s.stalling, '#ff4030'],
    ['ICE', icing > 0.55, '#ffb03a'],
    ['FUEL', frac(s.fuel) < 0.2, '#ff4030'],
    ['BATT', frac(s.battery) < 0.2, '#ffb03a'],
  ];
  ctx.font = `800 ${Math.max(11, H * 0.017)}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  warnings.forEach(([label, on, col], i) => {
    const wx = W * (0.36 + i * 0.093), wy = panelY - H * 0.012;
    const blink = on ? (Math.sin(t * 9) > -0.2 ? 1 : 0.25) : 0.14;
    rounded(ctx, wx - W * 0.04, wy - H * 0.017, W * 0.08, H * 0.034, 5);
    ctx.fillStyle = on ? col : 'rgba(40,50,66,0.85)';
    ctx.globalAlpha = blink;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,220,170,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#1a0d05' : 'rgba(200,214,230,0.55)';
    ctx.fillText(label, wx, wy + H * 0.006);
  });

  // Maker's plate, bottom right of the panel.
  ctx.textAlign = 'right';
  ctx.font = `700 ${Math.max(10, H * 0.015)}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = 'rgba(255,207,135,0.75)';
  ctx.fillText('AURORA POST · LN-AUR', px + pw - 16, H - 12);
  void stats;
}
