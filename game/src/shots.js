// AURORA POST — built in-window 2026-12-20 by builder C (screens, input, audio & main loop).
// Deterministic staging for ?shot= screenshots: a rich mid-career save, a
// final-approach cover scene and an S-grade debrief, identical on every load.

import { SORTIES, FEATS } from './data-sorties.js';
import { REFITS } from './data-refits.js';

export const SHOT_NAMES = ['cover', 'sorties', 'hangar', 'debrief'];

/** A veteran mail pilot's save: 1,840 credits, 16 refits fitted, 9 sorties
 *  flown with grades on the board and 17 of 28 feats in the logbook. */
export function stagedSave() {
  const grades = ['S', 'A', 'A', 'B', 'S', 'B', 'A', 'C', 'B'];
  const completed = {};
  const best = {};
  SORTIES.slice(0, grades.length).forEach((sortie, i) => {
    completed[sortie.id] = true;
    best[sortie.id] = grades[i];
  });
  return {
    credits: 1840,
    owned: REFITS.slice(0, 16).map((refit) => refit.id),
    completed,
    best,
    feats: FEATS.slice(0, 17).map((feat) => feat.id),
    flights: 23,
    // Fronts already survived, matching the live save shape so feat counting
    // and the board header behave identically in staged and real saves.
    weathers: ['clear-aurora', 'katabatic', 'sea-smoke', 'blowing-snow'],
  };
}

/**
 * Park the aircraft on short final for the cover shot: 330 m before the
 * penultimate beacon ring, descending in landing configuration a touch
 * below its centre, with the lantern-lit ice strip in frame beyond it.
 * Returns the banner the HUD should be showing.
 */
export function stageCover(state, world) {
  const rings = world?.rings || [];
  const total = rings.length;
  const target = rings[Math.max(0, total - 2)] || { x: 0, y: 120, z: 600, r: 30 };
  const startZ = world?.start?.z ?? 0;
  const runwayZ = world?.runway?.z ?? target.z + 800;
  const dirZ = Math.sign(runwayZ - startZ) || Math.sign((rings[total - 1]?.z ?? 1) - (rings[0]?.z ?? 0)) || 1;

  rings.forEach((ring, i) => {
    ring.hit = i < total - 2;
  });

  state.x = target.x;
  state.y = Math.max(38, target.y - 10);
  state.z = target.z - dirZ * 330;
  state.heading = dirZ > 0 ? 0 : Math.PI;
  state.touchdownSink = 0;
  state.touchdownSpeed = 0;
  state.speed = 52;
  state.throttle = 0.48;
  state.pitch = -0.03;
  state.roll = 0.04;
  state.vspeed = -1.8;
  state.fuel = 82;
  state.battery = 76;
  state.icing = 0.18;
  state.hull = 94;
  state.flaps = true;
  state.brake = false;
  state.onGround = false;
  state.bounces = 0;
  state.time = 84;
  state.ringIndex = Math.max(0, total - 2);
  state.ringsHit = Math.max(0, total - 2);
  state.leg = 1;
  state.finished = false;
  state.crashed = false;
  state.stalling = false;

  return {
    title: 'BEACON LIT — WINGS CHARGING',
    sub: 'final approach · one ring to the strip',
  };
}

/** An S-grade debrief ledger for the debrief screenshot. */
export function stagedResult(sortie) {
  const reward = sortie?.reward ?? 420;
  const parSec = sortie?.parSec ?? 150;
  const ringTotal = (sortie?.legs || []).reduce((sum, leg) => sum + (leg.rings || 0), 0) || 14;
  return {
    grade: 'S',
    score: 94,
    rows: [
      { label: 'Touchdown sink', value: '0.6 m/s — feather', points: 24, max: 25 },
      { label: 'Centreline', value: '2 m off the lights', points: 19, max: 20 },
      { label: 'Approach speed', value: '61 kt over the fence', points: 14, max: 15 },
      { label: 'Beacon rings', value: `${ringTotal - 1}/${ringTotal} threaded`, points: 18, max: 20 },
      { label: 'Schedule', value: '18 s inside par', points: 10, max: 10 },
      { label: 'Airframe', value: 'hull 94% · no bounces', points: 9, max: 10 },
    ],
    newFeats: FEATS.slice(16, 18).map((feat) => feat.name),
    creditsEarned: Math.round(reward * 0.94) + 120,
    rings: ringTotal - 1,
    ringTotal,
    timeSec: Math.max(60, parSec - 18),
    hull: 94,
    crashed: false,
  };
}
