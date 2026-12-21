// AURORA POST — built in-window 2026-12-20 by builder A (data & physics).
// Pilot logbook persistence: credits, owned refits, completed sorties, best
// grades and unlocked feats in localStorage, with total tolerance for a
// missing/corrupt save (a fresh logbook beats a crashed hangar).

import { FEATS } from './data-sorties.js';

const SAVE_KEY = 'aurora-post-save-v1';

export function freshSave() {
  return {
    credits: 120,
    owned: [],
    completed: {},
    best: {},
    feats: [],
    flights: 0,
    weathers: [],   // fronts the pilot has completed a sortie in
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    // Merge over a fresh save so older saves gain new fields gracefully.
    const save = { ...freshSave(), ...parsed };
    if (!Array.isArray(save.owned)) save.owned = [];
    if (!Array.isArray(save.feats)) save.feats = [];
    if (!Array.isArray(save.weathers)) save.weathers = [];
    if (typeof save.completed !== 'object' || !save.completed) save.completed = {};
    if (typeof save.best !== 'object' || !save.best) save.best = {};
    if (!Number.isFinite(save.credits)) save.credits = 120;
    if (!Number.isFinite(save.flights)) save.flights = 0;
    return save;
  } catch {
    return freshSave();
  }
}

export function storeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;   // private mode / quota: fly on, just don't persist
  }
}

// Evaluate all 28 feats against one finished flight's context. Newly earned
// ids are appended to save.feats (never duplicated) and returned so the UI
// can toast them. Missing ctx fields simply mean "not earned this time".
export function checkFeats(save, ctx = {}) {
  if (ctx.weather && !save.weathers.includes(ctx.weather)) {
    save.weathers.push(ctx.weather);
  }
  const grade = ctx.grade;
  const landed = grade !== undefined && grade !== null;
  const rings = ctx.rings ?? 0;
  const ringTotal = ctx.ringTotal ?? 0;
  const hull = ctx.hull ?? 0;
  const completed = ctx.completedCount ?? Object.keys(save.completed).length;
  const owned = ctx.ownedCount ?? save.owned.length;

  const earned = {
    'first-post': completed >= 1 || landed,
    'ring-runner': ringTotal > 0 && rings >= ringTotal,
    'ring-half': ringTotal > 0 && rings * 2 >= ringTotal,
    'greased': grade === 'S',
    'smooth-operator': grade === 'S' || grade === 'A',
    'no-bounce': landed && hull > 90 &&
      (ctx.bounces === 0 || (ctx.bounces === undefined && hull >= 98)),
    'storm-rider': landed && ctx.weather === 'polar-storm',
    'fog-cutter': landed && ctx.weather === 'ice-fog',
    'snow-blind': landed && ctx.weather === 'blowing-snow',
    'smoke-eater': landed && ctx.weather === 'sea-smoke',
    'katabatic-kid': landed && ctx.weather === 'katabatic',
    'aurora-run': landed && ctx.weather === 'clear-aurora',
    'all-weather': save.weathers.length >= 6,
    'night-owl': (ctx.nightStreak ?? 0) >= 5,
    'marathon': completed >= 10,
    'full-board': completed >= 14,
    'half-board': completed >= 7,
    'fuel-miser': landed && (ctx.fuelLeft ?? 0) > 60,
    'on-fumes': landed && ctx.fuelLeft !== undefined && ctx.fuelLeft < 8,
    'untouched': landed && hull >= 100,
    'ice-breaker': landed && (ctx.icingPeak ?? 0) > 0.7,
    'clean-wings': landed && ctx.icingPeak !== undefined && ctx.icingPeak < 0.1,
    'speed-demon': (ctx.maxSpeedKt ?? 0) > 160,
    'high-post': (ctx.maxAltFt ?? 0) > 2000,
    'beat-par': landed && ctx.timeSec !== undefined && ctx.parSec !== undefined &&
      ctx.timeSec < ctx.parSec,
    'well-under-par': landed && ctx.timeSec !== undefined && ctx.parSec !== undefined &&
      ctx.timeSec < ctx.parSec * 0.8,
    'refit-regular': owned >= 7,
    'full-workshop': owned >= 20,
  };

  const unlocked = [];
  for (const feat of FEATS) {
    if (earned[feat.id] && !save.feats.includes(feat.id)) {
      save.feats.push(feat.id);
      unlocked.push(feat.id);
    }
  }
  return unlocked;
}
