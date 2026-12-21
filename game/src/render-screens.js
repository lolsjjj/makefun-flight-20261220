// AURORA POST — built in-window 2026-12-20 by builder C (screens, input, audio & main loop).
// Menu screens: sortie board, hangar refit grid, debrief report and help overlay.
// Pure canvas 2D over the shared aurora backdrop; every layout is proportional
// so the same code reads well from a thumbnail up to a full-screen window.

import { SORTIES, FEATS, frontById } from './data-sorties.js';
import { REFITS, REFIT_CATEGORIES, BASE_STATS } from './data-refits.js';
import { drawBackdrop } from './render-scene.js';

// ---------------------------------------------------------------------------
// Palette & small drawing helpers
// ---------------------------------------------------------------------------

const INK = '#eaf4ff';
const DIM = '#9db8d8';
const FAINT = '#5f7ea6';
const AURORA = '#7fe7c4';
const AURORA_DEEP = '#2fae8a';
const AMBER = '#ffc46b';
const ROSE = '#ff8fa3';
const PANEL = 'rgba(8, 22, 46, 0.82)';
const PANEL_SOFT = 'rgba(10, 28, 56, 0.62)';
const EDGE = 'rgba(127, 231, 196, 0.28)';

const GRADE_COLORS = { S: '#ffd94d', A: '#7fe7c4', B: '#8fd0ff', C: '#ffc46b', D: '#ff8fa3' };

function unit(W, H) {
  return Math.max(0.55, Math.min(W / 1280, H / 720));
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PANEL, edge = EDGE) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(str), x, y);
}

function truncate(ctx, str, maxWidth) {
  let s = String(str ?? '');
  if (ctx.measureText(s).width <= maxWidth) return s;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

function wrapped(ctx, str, x, y, maxWidth, lineHeight, size, color = DIM, maxLines = 6) {
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = String(str ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = trial;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size, color, 500));
  return y + lines.length * lineHeight;
}

function pill(ctx, x, y, label, size, fg, bg) {
  ctx.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
  const w = ctx.measureText(label).width + size * 1.1;
  roundRect(ctx, x, y - size * 0.95, w, size * 1.45, size * 0.72);
  ctx.fillStyle = bg;
  ctx.fill();
  text(ctx, label, x + w / 2, y + size * 0.18, size, fg, 700, 'center');
  return w;
}

function gradeOf(save, sortieId) {
  const best = save?.best?.[sortieId];
  if (!best) return null;
  if (typeof best === 'string') return best;
  return best.grade || null;
}

function isDone(save, sortieId) {
  const c = save?.completed?.[sortieId];
  return Boolean(c) || Boolean(gradeOf(save, sortieId));
}

function screenHeader(ctx, W, u, title, subtitle, rightLines) {
  text(ctx, title, 34 * u, 52 * u, 34 * u, INK, 800);
  text(ctx, subtitle, 36 * u, 78 * u, 15 * u, AURORA, 600);
  rightLines.forEach((line, i) => {
    text(ctx, line.label, W - 34 * u, (40 + i * 24) * u, 15 * u, line.color || DIM, 700, 'right');
  });
  ctx.strokeStyle = 'rgba(127,231,196,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(34 * u, 92 * u);
  ctx.lineTo(W - 34 * u, 92 * u);
  ctx.stroke();
}

function footerHints(ctx, W, H, u, hints) {
  panel(ctx, 34 * u, H - 52 * u, W - 68 * u, 36 * u, PANEL_SOFT, 'rgba(127,231,196,0.16)');
  text(ctx, hints, W / 2, H - 28 * u, 15 * u, DIM, 600, 'center');
}

// ---------------------------------------------------------------------------
// Sortie board — 14 night-mail missions, two columns of seven cards
// ---------------------------------------------------------------------------

export function drawSortieBoard(ctx, W, H, ui) {
  const { save, selected = 0, time = 0 } = ui || {};
  const u = unit(W, H);
  drawBackdrop(ctx, W, H, time);

  const doneCount = SORTIES.filter((s) => isDone(save, s.id)).length;
  screenHeader(ctx, W, u, 'AURORA POST', 'Svalbard night mail · thread the beacons, keep the wings warm', [
    { label: `◈ ${save?.credits ?? 0} credits`, color: AMBER },
    { label: `✦ feats ${save?.feats?.length ?? 0}/${FEATS.length}   ✓ sorties ${doneCount}/${SORTIES.length}` },
  ]);

  const gridX = 34 * u;
  const gridY = 106 * u;
  const gridW = W * 0.615;
  const gridH = H - gridY - 66 * u;
  const cols = 2;
  const rows = Math.ceil(SORTIES.length / cols);
  const gap = 8 * u;
  const cardW = (gridW - gap) / cols;
  const cardH = (gridH - gap * (rows - 1)) / rows;

  SORTIES.forEach((sortie, i) => {
    const col = Math.floor(i / rows);
    const row = i % rows;
    const x = gridX + col * (cardW + gap);
    const y = gridY + row * (cardH + gap);
    const isSel = i === selected;
    const done = isDone(save, sortie.id);
    const front = frontById(sortie.weather);
    const grade = gradeOf(save, sortie.id);

    if (isSel) {
      ctx.save();
      ctx.shadowColor = 'rgba(127,231,196,0.55)';
      ctx.shadowBlur = 18 * u;
      panel(ctx, x, y, cardW, cardH, 'rgba(16, 48, 74, 0.94)', AURORA);
      ctx.restore();
    } else {
      panel(ctx, x, y, cardW, cardH, done ? 'rgba(10, 34, 52, 0.78)' : PANEL_SOFT, 'rgba(120,170,220,0.20)');
    }

    const pad = 12 * u;
    const pulse = isSel ? 0.75 + 0.25 * Math.sin(time * 4) : 1;
    ctx.fillStyle = isSel ? AURORA : FAINT;
    ctx.globalAlpha = pulse;
    ctx.fillRect(x, y + 8 * u, 3.5 * u, cardH - 16 * u);
    ctx.globalAlpha = 1;

    ctx.font = `800 ${16.5 * u}px "Segoe UI", system-ui, sans-serif`;
    const title = truncate(ctx, `${String(i + 1).padStart(2, '0')}  ${sortie.name}`, cardW - pad * 2 - 44 * u);
    text(ctx, title, x + pad, y + 24 * u, 16.5 * u, isSel ? INK : '#cfe2f7', 800);
    if (done) text(ctx, '✓', x + cardW - pad - 34 * u, y + 24 * u, 16 * u, AURORA, 800, 'right');
    if (grade) {
      text(ctx, grade, x + cardW - pad, y + 25 * u, 19 * u, GRADE_COLORS[grade] || DIM, 900, 'right');
    }

    ctx.font = `600 ${13 * u}px "Segoe UI", system-ui, sans-serif`;
    const route = truncate(ctx, `${sortie.from} → ${sortie.to} · ${sortie.cargo}`, cardW - pad * 2);
    text(ctx, route, x + pad, y + 45 * u, 13 * u, DIM, 600);

    const meta = `${front?.name || sortie.weather} · ${sortie.legs?.length ?? 2} legs · ${sortie.distanceKm} km`;
    ctx.font = `600 ${12.5 * u}px "Segoe UI", system-ui, sans-serif`;
    text(ctx, truncate(ctx, meta, cardW - pad * 2 - 74 * u), x + pad, y + cardH - 12 * u, 12.5 * u, FAINT, 600);
    text(ctx, `◈ ${sortie.reward}`, x + cardW - pad, y + cardH - 12 * u, 13.5 * u, AMBER, 800, 'right');
  });

  // Detail rail for the highlighted sortie.
  const sortie = SORTIES[Math.max(0, Math.min(SORTIES.length - 1, selected))] || SORTIES[0];
  const front = frontById(sortie.weather);
  const dx = gridX + gridW + 16 * u;
  const dw = W - dx - 34 * u;
  panel(ctx, dx, gridY, dw, gridH, PANEL, EDGE);
  let cy = gridY + 36 * u;
  text(ctx, 'TONIGHT’S MANIFEST', dx + 18 * u, cy, 12 * u, AURORA_DEEP, 800);
  cy += 30 * u;
  ctx.font = `800 ${23 * u}px "Segoe UI", system-ui, sans-serif`;
  text(ctx, truncate(ctx, sortie.name, dw - 36 * u), dx + 18 * u, cy, 23 * u, INK, 800);
  cy += 26 * u;
  text(ctx, `${sortie.from} → ${sortie.to}`, dx + 18 * u, cy, 15 * u, AURORA, 700);
  cy += 24 * u;
  cy = wrapped(ctx, sortie.brief, dx + 18 * u, cy, dw - 36 * u, 19 * u, 14.5 * u, DIM, 4);
  cy += 10 * u;

  const facts = [
    ['Cargo', sortie.cargo],
    ['Distance', `${sortie.distanceKm} km · par ${Math.floor(sortie.parSec / 60)}:${String(sortie.parSec % 60).padStart(2, '0')}`],
    ['Reward', `◈ ${sortie.reward} + cargo bonus`],
    ['Weather', front ? `${front.name} — wind ${front.wind} · gust ${front.gust}` : sortie.weather],
    ['Icing risk', front ? `${Math.round((front.icing ?? 0) * 100)}% · visibility ${Math.round((front.visibility ?? 0) * 100)}%` : '—'],
  ];
  for (const [label, value] of facts) {
    text(ctx, label.toUpperCase(), dx + 18 * u, cy, 11.5 * u, FAINT, 800);
    ctx.font = `600 ${14 * u}px "Segoe UI", system-ui, sans-serif`;
    text(ctx, truncate(ctx, value, dw - 36 * u), dx + 18 * u, cy + 19 * u, 14 * u, INK, 600);
    cy += 37 * u;
  }
  if (front?.desc) {
    cy = wrapped(ctx, front.desc, dx + 18 * u, cy + 2 * u, dw - 36 * u, 18 * u, 13.5 * u, FAINT, 2);
    cy += 8 * u;
  }

  text(ctx, 'LEGS', dx + 18 * u, cy, 11.5 * u, FAINT, 800);
  cy += 22 * u;
  (sortie.legs || []).forEach((leg, i) => {
    text(ctx, `${i + 1}. ${leg.name}`, dx + 18 * u, cy, 14.5 * u, INK, 700);
    text(ctx, `${leg.rings} rings · ${leg.alt} m · hdg ${leg.heading}°`, dx + dw - 18 * u, cy, 12.5 * u, DIM, 600, 'right');
    cy += 19 * u;
    if (leg.note) {
      ctx.font = `500 ${12.5 * u}px "Segoe UI", system-ui, sans-serif`;
      text(ctx, truncate(ctx, leg.note, dw - 36 * u), dx + 18 * u, cy, 12.5 * u, FAINT, 500);
      cy += 20 * u;
    }
  });

  const grade = gradeOf(save, sortie.id);
  if (grade) {
    pill(ctx, dx + 18 * u, gridY + gridH - 26 * u, `BEST ${grade}`, 13 * u, '#08182e', GRADE_COLORS[grade] || AURORA);
  }

  footerHints(ctx, W, H, u, '↑ ↓  choose sortie      Enter  take off      H  hangar refits      ?  flight manual');
}

// ---------------------------------------------------------------------------
// Hangar — 28 refits in 7 category columns, stats rail on the right
// ---------------------------------------------------------------------------

function categoryGroups() {
  const groups = REFIT_CATEGORIES.map((cat) => {
    const id = typeof cat === 'string' ? cat : cat.id;
    const name = typeof cat === 'string' ? cat : cat.name || cat.label || cat.id;
    const items = REFITS.filter((r) => r.cat === id || r.cat === name);
    return { id, name, items };
  });
  // Fallback if the catalogue tags categories differently: chunk evenly.
  if (groups.some((g) => g.items.length === 0)) {
    const per = Math.ceil(REFITS.length / REFIT_CATEGORIES.length);
    return groups.map((g, i) => ({ ...g, items: REFITS.slice(i * per, (i + 1) * per) }));
  }
  return groups;
}

function prettyKey(key) {
  return String(key)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMod(value) {
  if (typeof value !== 'number') return String(value);
  const sign = value > 0 ? '+' : '';
  const body = Math.abs(value) < 1 && value !== 0 ? value.toFixed(2) : String(Math.round(value * 100) / 100);
  return `${sign}${body}`;
}

export function drawHangar(ctx, W, H, ui) {
  const { save, selected = 0, time = 0, stats = {}, message = '' } = ui || {};
  const u = unit(W, H);
  drawBackdrop(ctx, W, H, time);

  const owned = new Set(save?.owned || []);
  screenHeader(ctx, W, u, 'HANGAR', 'Refit the mail plane — every part earns its weight in the polar night', [
    { label: `◈ ${save?.credits ?? 0} credits`, color: AMBER },
    { label: `installed ${owned.size}/${REFITS.length}` },
  ]);

  const groups = categoryGroups();
  const gridX = 34 * u;
  const gridY = 118 * u;
  const gridW = W * 0.665;
  const gridH = H - gridY - 66 * u;
  const colGap = 7 * u;
  const colW = (gridW - colGap * (groups.length - 1)) / groups.length;
  const headH = 30 * u;
  const rowGap = 7 * u;
  const maxRows = Math.max(...groups.map((g) => g.items.length), 1);
  const cardH = (gridH - headH - rowGap * (maxRows - 1)) / maxRows;
  const selRefit = REFITS[Math.max(0, Math.min(REFITS.length - 1, selected))];

  groups.forEach((group, gi) => {
    const x = gridX + gi * (colW + colGap);
    ctx.font = `800 ${12.5 * u}px "Segoe UI", system-ui, sans-serif`;
    text(ctx, truncate(ctx, String(group.name).toUpperCase(), colW), x + colW / 2, gridY + 16 * u, 12.5 * u, AURORA, 800, 'center');
    ctx.strokeStyle = 'rgba(127,231,196,0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 6 * u, gridY + headH - 6 * u);
    ctx.lineTo(x + colW - 6 * u, gridY + headH - 6 * u);
    ctx.stroke();

    group.items.forEach((refit, ri) => {
      const y = gridY + headH + ri * (cardH + rowGap);
      const isSel = selRefit && refit.id === selRefit.id;
      const isOwned = owned.has(refit.id);
      const affordable = (save?.credits ?? 0) >= refit.cost;
      if (isSel) {
        ctx.save();
        ctx.shadowColor = 'rgba(127,231,196,0.5)';
        ctx.shadowBlur = 14 * u;
        panel(ctx, x, y, colW, cardH, 'rgba(16, 48, 74, 0.95)', AURORA);
        ctx.restore();
      } else {
        panel(ctx, x, y, colW, cardH, isOwned ? 'rgba(12, 44, 48, 0.82)' : PANEL_SOFT, 'rgba(120,170,220,0.20)');
      }
      const pad = 9 * u;
      ctx.font = `700 ${13 * u}px "Segoe UI", system-ui, sans-serif`;
      const nameLines = [];
      let rest = String(refit.name);
      while (rest && nameLines.length < 2) {
        let cut = rest.length;
        while (cut > 1 && ctx.measureText(rest.slice(0, cut)).width > colW - pad * 2) cut -= 1;
        if (cut < rest.length) {
          const space = rest.lastIndexOf(' ', cut);
          if (space > 3) cut = space;
        }
        nameLines.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      nameLines.forEach((line, li) => {
        text(ctx, line, x + pad, y + (20 + li * 16) * u, 13 * u, isOwned ? '#c9f5e4' : INK, 700);
      });
      const stars = '★'.repeat(Math.max(1, Math.min(4, refit.tier || 1)));
      text(ctx, stars, x + pad, y + cardH - 30 * u, 11 * u, AMBER, 700);
      if (isOwned) {
        text(ctx, '✓ fitted', x + pad, y + cardH - 11 * u, 12.5 * u, AURORA, 800);
      } else {
        text(ctx, `◈ ${refit.cost}`, x + pad, y + cardH - 11 * u, 13 * u, affordable ? AMBER : ROSE, 800);
      }
    });
  });

  // Detail + aircraft stats rail.
  const dx = gridX + gridW + 16 * u;
  const dw = W - dx - 34 * u;
  panel(ctx, dx, gridY, dw, gridH, PANEL, EDGE);
  let cy = gridY + 34 * u;
  if (selRefit) {
    const isOwned = owned.has(selRefit.id);
    text(ctx, 'SELECTED REFIT', dx + 18 * u, cy, 12 * u, AURORA_DEEP, 800);
    cy += 30 * u;
    ctx.font = `800 ${21 * u}px "Segoe UI", system-ui, sans-serif`;
    text(ctx, truncate(ctx, selRefit.name, dw - 36 * u), dx + 18 * u, cy, 21 * u, INK, 800);
    cy += 24 * u;
    text(ctx, `${prettyKey(selRefit.cat)} · tier ${'★'.repeat(Math.max(1, Math.min(4, selRefit.tier || 1)))}`, dx + 18 * u, cy, 13.5 * u, DIM, 600);
    cy += 22 * u;
    cy = wrapped(ctx, selRefit.desc, dx + 18 * u, cy, dw - 36 * u, 19 * u, 14 * u, DIM, 4);
    cy += 10 * u;
    const mods = Object.entries(selRefit.mods || {});
    if (mods.length) {
      text(ctx, 'EFFECT', dx + 18 * u, cy, 11.5 * u, FAINT, 800);
      cy += 20 * u;
      for (const [key, value] of mods.slice(0, 5)) {
        text(ctx, prettyKey(key), dx + 18 * u, cy, 13.5 * u, DIM, 600);
        const good = typeof value !== 'number'
          || (key === 'drag' || key === 'stall' ? value <= 0 : value >= 0);
        text(ctx, formatMod(value), dx + dw - 18 * u, cy, 13.5 * u, good ? AURORA : ROSE, 800, 'right');
        cy += 20 * u;
      }
      cy += 4 * u;
    }
    if (isOwned) {
      pill(ctx, dx + 18 * u, cy + 12 * u, '✓ FITTED', 13 * u, '#08182e', AURORA);
    } else {
      const affordable = (save?.credits ?? 0) >= selRefit.cost;
      pill(ctx, dx + 18 * u, cy + 12 * u, `◈ ${selRefit.cost} — ENTER TO FIT`, 13 * u, '#08182e', affordable ? AMBER : ROSE);
    }
    cy += 44 * u;
  }
  if (message) {
    cy = wrapped(ctx, message, dx + 18 * u, cy, dw - 36 * u, 18 * u, 13 * u, ROSE, 2);
    cy += 8 * u;
  }

  text(ctx, 'AIRCRAFT', dx + 18 * u, cy, 11.5 * u, FAINT, 800);
  cy += 18 * u;
  const statEntries = Object.entries(stats || {}).filter(([, v]) => typeof v === 'number' && Number.isFinite(v));
  const shown = statEntries.slice(0, 8);
  const barSpacing = Math.min(24 * u, Math.max(15 * u, (gridY + gridH - 14 * u - cy) / Math.max(shown.length, 1)));
  // Drag and stall speed improve by going DOWN; colour their bars accordingly
  // so a green bar always means "better than the stock aircraft".
  const lowerIsBetter = new Set(['drag', 'stall']);
  for (const [key, value] of shown) {
    const base = typeof BASE_STATS?.[key] === 'number' ? BASE_STATS[key] : value;
    const ceiling = Math.max(Math.abs(base) * 1.9, Math.abs(value), 1e-6);
    const frac = Math.max(0.03, Math.min(1, Math.abs(value) / ceiling));
    const improved = lowerIsBetter.has(key) ? value <= base : value >= base;
    text(ctx, prettyKey(key), dx + 18 * u, cy + 4 * u, 12.5 * u, DIM, 600);
    const barX = dx + dw * 0.46;
    const barW = dw * 0.38;
    roundRect(ctx, barX, cy - 6 * u, barW, 9 * u, 4.5 * u);
    ctx.fillStyle = 'rgba(120,170,220,0.18)';
    ctx.fill();
    roundRect(ctx, barX, cy - 6 * u, barW * frac, 9 * u, 4.5 * u);
    ctx.fillStyle = improved ? AURORA : AMBER;
    ctx.fill();
    text(ctx, formatMod(Math.round(value * 100) / 100).replace(/^\+/, ''), dx + dw - 18 * u, cy + 4 * u, 12.5 * u, INK, 700, 'right');
    cy += barSpacing;
  }

  footerHints(ctx, W, H, u, '← ↑ ↓ →  browse refits      Enter  buy & fit      B / Esc  back to sortie board');
}

// ---------------------------------------------------------------------------
// Debrief — landing grade, score ledger, earnings and fresh feats
// ---------------------------------------------------------------------------

export function drawDebrief(ctx, W, H, ui) {
  const { sortie, result = {}, save, time = 0, newFeats = [], creditsEarned = 0 } = ui || {};
  const u = unit(W, H);
  drawBackdrop(ctx, W, H, time);

  const grade = result.grade || 'D';
  const gradeColor = GRADE_COLORS[grade] || DIM;
  const panelW = Math.min(W - 68 * u, 980 * u);
  const panelH = H - 128 * u;
  const px = (W - panelW) / 2;
  const py = 62 * u;
  panel(ctx, px, py, panelW, panelH, 'rgba(7, 20, 42, 0.9)', EDGE);

  text(ctx, 'DEBRIEF', px + 30 * u, py + 42 * u, 13 * u, AURORA_DEEP, 800);
  ctx.font = `800 ${26 * u}px "Segoe UI", system-ui, sans-serif`;
  text(ctx, truncate(ctx, sortie ? `${sortie.name} · ${sortie.from} → ${sortie.to}` : 'Sortie complete', panelW - 60 * u),
    px + 30 * u, py + 76 * u, 26 * u, INK, 800);
  if (result.crashed) {
    text(ctx, 'The mail did not make it. The aurora keeps the wreck’s secret.', px + 30 * u, py + 102 * u, 14.5 * u, ROSE, 600);
  } else if (sortie?.cargo) {
    text(ctx, `Cargo delivered: ${sortie.cargo}`, px + 30 * u, py + 102 * u, 14.5 * u, DIM, 600);
  }

  // Big grade stamp, left column.
  const stampX = px + 44 * u;
  const stampY = py + 138 * u;
  const stampR = 86 * u;
  ctx.save();
  ctx.shadowColor = gradeColor;
  ctx.shadowBlur = grade === 'S' ? 34 * u : 14 * u;
  ctx.beginPath();
  ctx.arc(stampX + stampR, stampY + stampR, stampR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 30, 58, 0.9)';
  ctx.fill();
  ctx.lineWidth = 3 * u;
  ctx.strokeStyle = gradeColor;
  ctx.stroke();
  ctx.restore();
  const bob = Math.sin(time * 2.2) * 2 * u;
  text(ctx, grade, stampX + stampR, stampY + stampR + 44 * u + bob, 118 * u, gradeColor, 900, 'center');
  text(ctx, `${Math.round(result.score ?? 0)} / 100`, stampX + stampR, stampY + stampR * 2 + 38 * u, 22 * u, INK, 800, 'center');
  const verdict = { S: 'Aurora-grade flying', A: 'Textbook night mail', B: 'Solid polar work', C: 'Delivered, barely', D: 'The tundra wins' }[grade] || '';
  text(ctx, verdict, stampX + stampR, stampY + stampR * 2 + 64 * u, 14 * u, DIM, 600, 'center');

  // Summary chips under the stamp.
  const chips = [];
  if (result.rings != null) chips.push(`rings ${result.rings}/${result.ringTotal ?? '—'}`);
  if (result.timeSec != null) chips.push(`time ${Math.floor(result.timeSec / 60)}:${String(Math.floor(result.timeSec % 60)).padStart(2, '0')}`);
  if (result.hull != null) chips.push(`hull ${Math.round(result.hull)}%`);
  let chipX = stampX;
  const chipY = stampY + stampR * 2 + 104 * u;
  for (const chip of chips) {
    chipX += pill(ctx, chipX, chipY, chip, 12.5 * u, INK, 'rgba(60,110,170,0.45)') + 8 * u;
  }

  // Score ledger, right column.
  const lx = px + panelW * 0.34;
  const lw = panelW * 0.62;
  let ly = py + 140 * u;
  text(ctx, 'SCORE LEDGER', lx, ly, 12 * u, AURORA_DEEP, 800);
  ly += 14 * u;
  const rows = (result.rows || []).slice(0, 8);
  const rowH = Math.min(52 * u, (panelH - 300 * u) / Math.max(rows.length, 1));
  rows.forEach((row, i) => {
    const y = ly + i * rowH;
    if (i % 2 === 0) {
      roundRect(ctx, lx - 10 * u, y, lw + 20 * u, rowH - 6 * u, 8 * u);
      ctx.fillStyle = 'rgba(60,110,170,0.14)';
      ctx.fill();
    }
    text(ctx, row.label, lx, y + 24 * u, 15 * u, INK, 700);
    ctx.font = `600 ${13 * u}px "Segoe UI", system-ui, sans-serif`;
    text(ctx, truncate(ctx, row.value, lw * 0.42), lx + lw * 0.44, y + 24 * u, 13 * u, DIM, 600);
    const frac = row.max > 0 ? Math.max(0, Math.min(1, row.points / row.max)) : 0;
    roundRect(ctx, lx, y + rowH - 20 * u, lw * 0.72, 6 * u, 3 * u);
    ctx.fillStyle = 'rgba(120,170,220,0.18)';
    ctx.fill();
    roundRect(ctx, lx, y + rowH - 20 * u, lw * 0.72 * frac, 6 * u, 3 * u);
    ctx.fillStyle = frac > 0.8 ? AURORA : frac > 0.45 ? AMBER : ROSE;
    ctx.fill();
    text(ctx, `${Math.round(row.points)} / ${row.max}`, lx + lw, y + 24 * u, 14 * u, INK, 800, 'right');
  });

  let fy = py + panelH - 128 * u;
  text(ctx, `◈ +${creditsEarned} credits earned`, lx, fy, 19 * u, AMBER, 800);
  text(ctx, `balance ◈ ${save?.credits ?? 0}`, lx + lw, fy, 14 * u, DIM, 700, 'right');
  fy += 30 * u;
  const featNames = (newFeats || []).map((f) => {
    const found = FEATS.find((feat) => feat.id === f);
    return found ? `${found.icon || '✦'} ${found.name}` : String(f);
  });
  if (featNames.length) {
    text(ctx, 'NEW FEATS', lx, fy, 12 * u, AURORA_DEEP, 800);
    fy += 22 * u;
    featNames.slice(0, 3).forEach((name) => {
      text(ctx, name, lx, fy, 15 * u, AURORA, 700);
      fy += 22 * u;
    });
  } else {
    text(ctx, `Feats ${save?.feats?.length ?? 0}/${FEATS.length} — the night still hides a few.`, lx, fy, 13.5 * u, FAINT, 600);
  }

  footerHints(ctx, W, H, u, 'Enter  sortie board      H  hangar refits      R  refly this sortie');
}

// ---------------------------------------------------------------------------
// Help overlay — the flight manual card
// ---------------------------------------------------------------------------

export function drawHelp(ctx, W, H, time = 0) {
  const u = unit(W, H);
  ctx.fillStyle = 'rgba(3, 8, 20, 0.68)';
  ctx.fillRect(0, 0, W, H);

  const pw = Math.min(W - 80 * u, 760 * u);
  const ph = Math.min(H - 80 * u, 560 * u);
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  panel(ctx, px, py, pw, ph, 'rgba(7, 20, 42, 0.96)', AURORA);

  text(ctx, 'FLIGHT MANUAL', px + 30 * u, py + 46 * u, 26 * u, INK, 800);
  text(ctx, 'AURORA POST · Svalbard night mail', px + 30 * u, py + 72 * u, 14 * u, AURORA, 600);

  const lines = [
    ['↑ ↓ ← → / W A S D', 'pitch and bank (or drag with mouse / touch)'],
    ['R / F · mouse wheel', 'throttle up / down'],
    ['Space', 'wheel brakes — hold after touchdown'],
    ['G', 'toggle flaps for slow, steep approaches'],
    ['C', 'chase camera ⇄ cockpit camera'],
    ['P · M · Esc', 'pause · mute · abandon to sortie board'],
    ['H (in flight)', 'this manual'],
    ['', ''],
    ['Beacon rings', 'thread them to charge the battery that heats your wings'],
    ['Icing', 'builds in cloud and cold — heated wings melt it, charge permitting'],
    ['Fuel · battery · hull', 'three ways to end the night early; watch all three'],
    ['Landing', 'gentle sink, on centreline, into wind — graded S to D'],
    ['Hangar', 'spend credits on 28 refits across 7 systems between sorties'],
  ];
  let cy = py + 112 * u;
  for (const [key, desc] of lines) {
    if (!key) { cy += 14 * u; continue; }
    text(ctx, key, px + 30 * u, cy, 14.5 * u, AMBER, 800);
    text(ctx, desc, px + pw * 0.38, cy, 14.5 * u, DIM, 600);
    cy += 30 * u;
  }
  const blink = 0.55 + 0.45 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'press H or Esc to close', px + pw / 2, py + ph - 26 * u, 14 * u, AURORA, 700, 'center');
  ctx.globalAlpha = 1;
}
