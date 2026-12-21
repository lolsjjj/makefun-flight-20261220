// AURORA POST — built in-window 2026-12-20 by builder C (screens, input, audio & main loop).
// Game shell and state machine: sortie board -> flight -> debrief -> hangar,
// with ring threading, landing settlement, feat checks, save persistence and
// deterministic ?shot= staging for screenshots.

import { SORTIES, FEATS, frontById } from './data-sorties.js';
import { REFITS, statsFor } from './data-refits.js';
import {
  createFlight, stepFlight, gradeLanding, speedKt, altitudeFt, headingDeg,
} from './flight-physics.js';
import { terrainHeight, buildWorld } from './terrain-world.js';
import { loadSave, storeSave, checkFeats } from './save-progress.js';
import { drawScene } from './render-scene.js';
import { drawChasePlane, drawCockpit } from './render-aircraft.js';
import { drawHud, drawBanner } from './render-hud.js';
import {
  drawSortieBoard, drawHangar, drawDebrief, drawHelp,
} from './render-screens.js';
import { Input } from './input-controls.js';
import { createAudio } from './audio-engine.js';
import { SHOT_NAMES, stagedSave, stageCover, stagedResult } from './shots.js';

// ---------------------------------------------------------------------------
// Boot, canvas sizing, URL parameters
// ---------------------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const shot = SHOT_NAMES.includes(shotParam) ? shotParam : null;
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const SHOT_TIME = 12.5;

let W = window.innerWidth;
let H = window.innerHeight;
let dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();

const input = new Input(canvas);
const audio = createAudio();
if (!shot) {
  const unlockAudio = () => audio.start();
  window.addEventListener('keydown', unlockAudio);
  window.addEventListener('pointerdown', unlockAudio);
}

// ---------------------------------------------------------------------------
// Persistent state and screen machine
// ---------------------------------------------------------------------------

const save = shot ? stagedSave() : loadSave();
let screen = 'board'; // board | hangar | flight | debrief
let selectedSortie = 0;
let selectedRefit = 0;
let hangarMessage = '';
let helpOpen = false;
let flight = null; // live sortie context, see startFlight
let debrief = null; // { sortie, result, newFeats, creditsEarned }
let clock = 0; // seconds since boot, drives menu animation

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function persist() {
  if (!shot) storeSave(save);
}

// ---------------------------------------------------------------------------
// Flight lifecycle
// ---------------------------------------------------------------------------

function showBanner(title, sub = '', seconds = 3.4) {
  if (!flight) return;
  flight.banner = { title, sub };
  flight.bannerUntil = clock + seconds;
}

function showMessage(message, seconds = 2.6) {
  if (!flight) return;
  flight.message = message;
  flight.messageUntil = clock + seconds;
}

function startFlight(sortieIndex, seedOverride = null) {
  const sortie = SORTIES[sortieIndex];
  const stats = statsFor(save.owned);
  const seed = seedOverride ?? hashSeed(sortie.id);
  const world = buildWorld(sortie, seed);
  const state = createFlight(sortie, stats);
  flight = {
    sortieIndex,
    sortie,
    stats,
    world,
    state,
    front: frontById(sortie.weather),
    camera: 'chase',
    banner: null,
    bannerUntil: 0,
    message: '',
    messageUntil: 0,
    paused: false,
    airborne: false,
    endTimer: null, // counts down to the debrief after a crash
    endCrashed: false,
    maxAltFt: 0,
    maxSpeedKt: 0,
    icingPeak: 0,
    warned: { battery: false, fuel: false, icing: false },
  };
  screen = 'flight';
  helpOpen = false;
  showBanner(
    `LEG 1 — ${sortie.legs[0]?.name || 'Departure'}`,
    `${sortie.from} → ${sortie.to} · ${sortie.cargo}`,
    4,
  );
  showMessage('R throttle up · ↑ rotate at flying speed · thread the rings', 5);
}

const GRADE_RANK = { S: 5, A: 4, B: 3, C: 2, D: 1 };

function finishFlight(crashed) {
  if (!flight || screen !== 'flight') return;
  const { sortie, state, world, stats } = flight;
  const ringTotal = world.rings.length;
  const runway = world.runway;
  const headingErr = ((headingDeg(state) - (runway.heading * 180) / Math.PI + 540) % 360) - 180;
  const touchdownKt = state.touchdownSpeed > 0 ? state.touchdownSpeed * 1.94384 : speedKt(state);

  const graded = gradeLanding({
    sink: state.touchdownSink || 0,
    speedKt: touchdownKt,
    centerM: state.x - runway.x,
    headingErrDeg: headingErr,
    bounces: state.bounces,
    rings: state.ringsHit,
    ringTotal,
    timeSec: state.time,
    parSec: sortie.parSec,
    hull: state.hull,
  });
  const result = {
    ...graded,
    grade: crashed ? 'D' : graded.grade,
    score: crashed ? Math.min(graded.score, 25) : graded.score,
    rings: state.ringsHit,
    ringTotal,
    timeSec: state.time,
    hull: Math.max(0, state.hull),
    crashed,
  };

  const cargoPay = Math.round(
    sortie.reward * 0.4 * (stats.cargoPay || 1) * (ringTotal ? state.ringsHit / ringTotal : 0),
  );
  const creditsEarned = crashed ? 0 : Math.round(sortie.reward * (result.score / 100)) + cargoPay;

  let newFeatIds = [];
  if (!shot) {
    save.credits += creditsEarned;
    save.flights = (save.flights || 0) + 1;
    if (!crashed) {
      save.completed[sortie.id] = true;
      const previous = save.best[sortie.id];
      if (!previous || GRADE_RANK[result.grade] > (GRADE_RANK[previous] || 0)) {
        save.best[sortie.id] = result.grade;
      }
    }
    newFeatIds = checkFeats(save, {
      weather: sortie.weather,
      grade: crashed ? null : result.grade,
      rings: state.ringsHit,
      ringTotal,
      hull: state.hull,
      bounces: state.bounces,
      fuelLeft: state.fuel,
      icingPeak: Math.max(flight.icingPeak, state.icingPeak || 0),
      maxSpeedKt: flight.maxSpeedKt,
      maxAltFt: flight.maxAltFt,
      timeSec: state.time,
      parSec: sortie.parSec,
      completedCount: Object.keys(save.completed).length,
      ownedCount: save.owned.length,
    });
    persist();
  }

  debrief = {
    sortie,
    result,
    creditsEarned,
    newFeats: newFeatIds.map((id) => FEATS.find((feat) => feat.id === id)?.name || id),
  };
  screen = 'debrief';
  audio.setEngine(0, 0, true);
  if (!crashed && GRADE_RANK[result.grade] >= GRADE_RANK.B) audio.fanfare();
  else audio.thud();
}

function buySelectedRefit() {
  const refit = REFITS[selectedRefit];
  if (!refit) return;
  if (save.owned.includes(refit.id)) {
    hangarMessage = `${refit.name} is already fitted.`;
    audio.warning();
    return;
  }
  if (save.credits < refit.cost) {
    hangarMessage = `Not enough credits — ${refit.name} needs ◈ ${refit.cost}, you hold ◈ ${save.credits}. Fly another sortie.`;
    audio.warning();
    return;
  }
  save.credits -= refit.cost;
  save.owned.push(refit.id);
  hangarMessage = `${refit.name} fitted. The night just got a little kinder.`;
  persist();
  audio.chime();
}

// ---------------------------------------------------------------------------
// Per-frame flight simulation: physics, rings, legs, landing, events
// ---------------------------------------------------------------------------

function checkRings(prevZ) {
  const { state, world, sortie, stats } = flight;
  const dirZ = Math.sign(world.runway.z - (world.start?.z ?? 0)) || 1;
  while (state.ringIndex < world.rings.length) {
    const ring = world.rings[state.ringIndex];
    const crossed = dirZ > 0
      ? prevZ < ring.z && state.z >= ring.z
      : prevZ > ring.z && state.z <= ring.z;
    if (!crossed) break;
    const offset = Math.hypot(state.x - ring.x, state.y - ring.y);
    if (offset < ring.r) {
      ring.hit = true;
      state.ringsHit += 1;
      state.battery = Math.min(stats.battery, state.battery + 18);
      audio.chime();
      showBanner('BEACON LIT — WINGS CHARGING', `ring ${state.ringsHit}/${world.rings.length} · battery +18`);
    } else {
      showBanner('BEACON MISSED', 'the heaters will have to sip what is left', 2.4);
      audio.warning();
    }
    state.ringIndex += 1;
    const firstLegRings = sortie.legs[0]?.rings ?? Math.ceil(world.rings.length / 2);
    if (state.leg === 0 && state.ringIndex >= firstLegRings) {
      state.leg = 1;
      showBanner(`LEG 2 — ${sortie.legs[1]?.name || 'Arrival'}`, 'the strip lights are ahead', 3.6);
    }
  }
}

function handleFlightEvents(events) {
  for (const event of events) {
    const type = typeof event === 'string' ? event : event?.type;
    switch (type) {
      case 'liftoff':
        flight.airborne = true;
        showMessage('Airborne — follow the beacon string');
        break;
      case 'touchdown':
        audio.thud();
        showMessage('Touchdown — hold Space to brake');
        break;
      case 'bounce':
        audio.thud();
        showMessage('Bounce! Ease her down, do not force it');
        break;
      case 'hard-landing':
        audio.thud();
        audio.warning();
        showMessage('Hard arrival — the airframe felt that');
        break;
      case 'stall':
        audio.warning();
        showMessage('STALL — nose down, power up');
        break;
      case 'out-of-fuel':
        audio.warning();
        showBanner('FUEL EXHAUSTED', 'glide for the strip, trade height for speed');
        break;
      case 'finished':
        finishFlight(false);
        break;
      case 'crash':
        if (flight.endTimer === null) {
          flight.endTimer = 1.5;
          flight.endCrashed = true;
          audio.thud();
          showBanner('DOWN IN THE SNOW', 'the aurora keeps the wreck’s secret', 2);
        }
        break;
      default:
        break;
    }
    if (screen !== 'flight') return;
  }
}

function checkLanding() {
  const { state, world } = flight;
  if (!flight.airborne || !state.onGround || state.crashed) return;
  const runway = world.runway;
  const onStrip = state.z >= runway.z - 60 && state.z <= runway.z + runway.length + 120;
  const pastStrip = state.z > runway.z + runway.length;
  if ((onStrip || pastStrip) && state.speed < 6) {
    finishFlight(false);
  } else if (state.speed < 2.5 && state.time > 25) {
    // Put down in the snow short of the strip and rolled to a stop.
    finishFlight(false);
  }
}

function updateFlight(dt) {
  if (!flight || flight.paused || helpOpen) return;
  const { state, world, front, stats } = flight;

  if (flight.endTimer !== null) {
    flight.endTimer -= dt;
    audio.setEngine(0, 0, true);
    if (flight.endTimer <= 0) finishFlight(flight.endCrashed);
    return;
  }

  const controls = input.axis();
  state.brake = controls.brake;
  const env = {
    front,
    stats,
    terrainH: (x, z) => terrainHeight(x, z, world.seed),
    worldLength: world.length,
  };

  // Substep so a hitching frame never tunnels through a ring or the ground.
  const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
  const subDt = dt / steps;
  for (let i = 0; i < steps && screen === 'flight'; i += 1) {
    const prevZ = state.z;
    const events = stepFlight(state, controls, subDt, env);
    if (!state.onGround) flight.airborne = true;
    checkRings(prevZ);
    handleFlightEvents(events);
    if (screen === 'flight' && flight.endTimer === null) checkLanding();
  }
  if (screen !== 'flight') return;

  flight.maxAltFt = Math.max(flight.maxAltFt, altitudeFt(state));
  flight.maxSpeedKt = Math.max(flight.maxSpeedKt, speedKt(state));
  flight.icingPeak = Math.max(flight.icingPeak, state.icing);

  audio.setEngine(state.throttle, state.speed, state.onGround);
  if (!state.onGround && (state.icing > 0.72 || state.battery < 14 || state.fuel < 10)) {
    audio.warning(); // internally throttled
  }
  // One clear banner the first time each resource crosses into danger, so the
  // pilot learns the cause instead of just hearing beeps.
  if (!state.onGround && !flight.warned.battery && state.battery < 18) {
    flight.warned.battery = true;
    showBanner('BATTERY LOW', 'thread a beacon ring to recharge the wing heaters');
  } else if (!state.onGround && !flight.warned.icing && state.icing > 0.65) {
    flight.warned.icing = true;
    showBanner('ICING SEVERE', 'stall speed is climbing — keep the heaters fed');
  } else if (!flight.warned.fuel && state.fuel < 15 && state.fuel > 0) {
    flight.warned.fuel = true;
    showBanner('FUEL LOW', 'the strip had better be close');
  }
  if (state.hull <= 0 && flight.endTimer === null) {
    flight.endTimer = 1.2;
    flight.endCrashed = true;
    showBanner('AIRFRAME GONE', 'the mail rides the sled home tonight', 2);
  }
}

// ---------------------------------------------------------------------------
// Keyboard routing per screen
// ---------------------------------------------------------------------------

function handleKeys() {
  if (shot) return;

  if (helpOpen) {
    if (input.pressed('KeyH') || input.pressed('Escape') || input.pressed('Slash')) {
      helpOpen = false;
      input.clearPresses();
    }
    return;
  }
  if (input.pressed('Slash')) {
    helpOpen = true;
    input.clearPresses();
    return;
  }

  if (screen === 'board') {
    if (input.pressed('ArrowUp') || input.pressed('KeyW')) {
      selectedSortie = (selectedSortie + SORTIES.length - 1) % SORTIES.length;
    } else if (input.pressed('ArrowDown') || input.pressed('KeyS')) {
      selectedSortie = (selectedSortie + 1) % SORTIES.length;
    } else if (input.pressed('ArrowLeft')) {
      selectedSortie = Math.max(0, selectedSortie - 7);
    } else if (input.pressed('ArrowRight')) {
      selectedSortie = Math.min(SORTIES.length - 1, selectedSortie + 7);
    } else if (input.pressed('Enter')) {
      startFlight(selectedSortie);
      input.clearPresses();
    } else if (input.pressed('KeyH')) {
      screen = 'hangar';
      hangarMessage = '';
      input.clearPresses();
    }
  } else if (screen === 'hangar') {
    if (input.pressed('ArrowUp') || input.pressed('KeyW')) {
      selectedRefit = Math.max(0, selectedRefit - 1);
    } else if (input.pressed('ArrowDown') || input.pressed('KeyS')) {
      selectedRefit = Math.min(REFITS.length - 1, selectedRefit + 1);
    } else if (input.pressed('ArrowLeft') || input.pressed('KeyA')) {
      selectedRefit = Math.max(0, selectedRefit - 4);
    } else if (input.pressed('ArrowRight') || input.pressed('KeyD')) {
      selectedRefit = Math.min(REFITS.length - 1, selectedRefit + 4);
    } else if (input.pressed('Enter')) {
      buySelectedRefit();
    } else if (input.pressed('KeyB') || input.pressed('Escape')) {
      screen = 'board';
      input.clearPresses();
    }
  } else if (screen === 'flight' && flight) {
    const { state } = flight;
    if (input.pressed('KeyP')) {
      flight.paused = !flight.paused;
    } else if (input.pressed('Escape')) {
      screen = 'board';
      flight = null;
      audio.setEngine(0, 0, true);
      input.clearPresses();
    } else if (input.pressed('KeyH')) {
      helpOpen = true;
      input.clearPresses();
    } else if (!flight.paused && input.pressed('KeyC')) {
      flight.camera = flight.camera === 'chase' ? 'cockpit' : 'chase';
      showMessage(`${flight.camera === 'chase' ? 'Chase' : 'Cockpit'} camera`);
    } else if (!flight.paused && input.pressed('KeyG')) {
      state.flaps = !state.flaps;
      showMessage(state.flaps ? 'Flaps down — slow and steep' : 'Flaps up — clean wing');
    } else if (input.pressed('KeyM')) {
      showMessage(audio.toggleMute() ? 'Sound off' : 'Sound on');
    } else if (
      input.pressed('KeyR')
      && (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight'))
    ) {
      // Plain R is throttle-up in flight; Shift+R reflys the sortie.
      startFlight(flight.sortieIndex);
      input.clearPresses();
    }
  } else if (screen === 'debrief' && debrief) {
    if (input.pressed('Enter') || input.pressed('Escape')) {
      screen = 'board';
      input.clearPresses();
    } else if (input.pressed('KeyH')) {
      screen = 'hangar';
      hangarMessage = '';
      input.clearPresses();
    } else if (input.pressed('KeyR')) {
      startFlight(selectedSortie);
      input.clearPresses();
    }
  }
}

// ---------------------------------------------------------------------------
// Deterministic screenshot staging (?shot=cover|sorties|hangar|debrief)
// ---------------------------------------------------------------------------

function stageShot() {
  if (shot === 'sorties') {
    screen = 'board';
    selectedSortie = 3;
  } else if (shot === 'hangar') {
    screen = 'hangar';
    selectedRefit = 9;
  } else if (shot === 'debrief') {
    selectedSortie = 3;
    const sortie = SORTIES[selectedSortie];
    const result = stagedResult(sortie);
    debrief = {
      sortie,
      result,
      creditsEarned: result.creditsEarned,
      newFeats: result.newFeats,
    };
    screen = 'debrief';
  } else if (shot === 'cover') {
    selectedSortie = 3;
    startFlight(selectedSortie, Number.isFinite(seedParam) ? seedParam : null);
    // Sea smoke thinning on short final: same front, enough visibility
    // for the ice strip's lanterns to read in the cover frame.
    flight.front = { ...flight.front, visibility: Math.max(flight.front.visibility, 0.62) };
    const banner = stageCover(flight.state, flight.world);
    flight.banner = typeof banner === 'string' ? { title: banner, sub: '' } : banner;
    flight.bannerUntil = Number.POSITIVE_INFINITY;
    flight.message = '';
    flight.messageUntil = 0;
    flight.airborne = true;
  }
}
if (shot) stageShot();

// ---------------------------------------------------------------------------
// Rendering and the main loop
// ---------------------------------------------------------------------------

function draw(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#040b1e';
  ctx.fillRect(0, 0, W, H);

  if (screen === 'board') {
    drawSortieBoard(ctx, W, H, { save, selected: selectedSortie, time });
  } else if (screen === 'hangar') {
    drawHangar(ctx, W, H, {
      save,
      selected: selectedRefit,
      time,
      stats: statsFor(save.owned),
      message: hangarMessage,
    });
  } else if (screen === 'flight' && flight) {
    const view = {
      state: flight.state,
      world: flight.world,
      sortie: flight.sortie,
      front: flight.front,
      time,
      camera: flight.camera,
      stats: flight.stats,
      message: clock < flight.messageUntil ? flight.message : '',
      banner: clock < flight.bannerUntil ? flight.banner : null,
    };
    drawScene(ctx, W, H, view);
    if (flight.camera === 'cockpit') {
      drawCockpit(ctx, W, H, flight.state, flight.stats, time);
    } else {
      drawChasePlane(ctx, W, H, flight.state, time);
    }
    drawHud(ctx, W, H, view);
    if (flight.paused) drawBanner(ctx, W, H, 'PAUSED', 'P to resume · Esc to abandon the sortie');
  } else if (screen === 'debrief' && debrief) {
    drawDebrief(ctx, W, H, {
      sortie: debrief.sortie,
      result: debrief.result,
      save,
      time,
      newFeats: debrief.newFeats,
      creditsEarned: debrief.creditsEarned,
    });
  }

  if (helpOpen) drawHelp(ctx, W, H, time);
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  if (!shot) {
    clock += dt;
    handleKeys();
    if (screen === 'flight') updateFlight(dt);
  }
  draw(shot ? SHOT_TIME : clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus?.();
