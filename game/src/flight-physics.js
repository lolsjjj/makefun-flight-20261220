// AURORA POST — built in-window 2026-12-20 by builder A (data & physics).
// Arcade-true flight model: thrust/drag equilibrium, lift & stall, banked
// turns, icing vs heated wings on a battery budget, ground roll, touchdown
// quality and bounces. Units: metres, seconds, m/s; heading 0 = +z (north),
// positive heading turns toward +x (east). Pure functions, no rendering.

const G = 9.81;
const GEAR_H = 2.0;          // fuselage reference height above surface (m)
const STALL_REF = 26;        // reference stall speed (m/s) at stats.stall = 1
const MAX_THRUST_ACCEL = 9;  // m/s^2 at full throttle, stats.thrust = 1
const DRAG_K = 0.0016;       // quadratic drag: full throttle balances ~75 m/s
const MAX_ROLL = 0.95;       // rad of bank at full stick
const MAX_PITCH = 0.42;      // rad nose-up limit
const MIN_PITCH = -0.38;     // rad nose-down limit

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerpRate = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createFlight(sortie, stats) {
  return {
    x: 0, y: GEAR_H, z: 0,
    heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vspeed: 0,
    fuel: stats.fuel, battery: stats.battery,
    icing: 0, hull: stats.hull,
    flaps: false, brake: false, onGround: true,
    bounces: 0, time: 0,
    ringIndex: 0, ringsHit: 0, leg: 0,
    finished: false, crashed: false, stalling: false,
    // bookkeeping the debrief and feat checks read afterwards
    touchdownSink: 0, touchdownSpeed: 0,
    maxAltM: 0, maxSpeedMs: 0, icingPeak: 0,
    sortieId: sortie ? sortie.id : null,
    _wasStalling: false, _fuelWarned: false, _airborneOnce: false,
  };
}

// Stall speed rises with ice on the wing and falls with lift refits.
export function stallSpeedMs(state, stats) {
  return STALL_REF * stats.stall * (1 + 0.6 * state.icing) / Math.sqrt(stats.lift);
}

export function stepFlight(state, controls, dt, env) {
  const events = [];
  if (state.crashed || state.finished || dt <= 0) return events;
  dt = Math.min(dt, 0.05);
  const { front, stats, terrainH, worldLength } = env;
  state.time += dt;

  // --- throttle -----------------------------------------------------------
  state.throttle = clamp(state.throttle + (controls.throttleDelta || 0) * dt, 0, 1);
  state.brake = !!controls.brake;
  const hasFuel = state.fuel > 0;
  if (!hasFuel && !state._fuelWarned) {
    state._fuelWarned = true;
    events.push('out-of-fuel');
  }
  if (hasFuel) {
    // Burn rises superlinearly with throttle; cruise (~0.65) sips, climb gulps.
    state.fuel = Math.max(0, state.fuel - Math.pow(state.throttle, 1.3) * 0.55 * dt);
  }

  // --- icing vs heated wing ----------------------------------------------
  // Rime accretes in cloud/fog at the front's rate; heaters melt it faster
  // than it forms but drain the battery — beacon rings recharge it (game loop).
  if (!state.onGround) {
    state.icing = clamp(state.icing + front.icing * 0.02 * dt, 0, 1);
  }
  const heatersOn = state.icing > 0.02 && state.battery > 0;
  if (heatersOn) {
    // Base heaters out-melt sea smoke and just hold ice fog, but a polar
    // storm still gains slowly — de-ice refits (or a dead battery) decide it.
    state.icing = clamp(state.icing - 0.013 * stats.deice * dt, 0, 1);
    state.battery = Math.max(0, state.battery - 0.9 * (0.7 + 0.3 * stats.deice) * dt);
  }
  // Alternator trickle at power; never enough alone in a storm.
  state.battery = clamp(state.battery + state.throttle * 0.15 * dt, 0, stats.battery);
  state.icingPeak = Math.max(state.icingPeak, state.icing);

  // --- attitude -----------------------------------------------------------
  const gustT = Math.sin(state.time * 1.7) * 0.6 + Math.sin(state.time * 4.3 + 1.3) * 0.4;
  const turbulence = state.onGround ? 0 : front.gust * 0.006;
  const targetRoll = clamp(controls.bank || 0, -1, 1) * MAX_ROLL;
  state.roll += (targetRoll - state.roll) * lerpRate(2.6 * stats.turn, dt);
  state.roll += gustT * turbulence * dt * 8;

  const pitchInput = clamp(controls.pitch || 0, -1, 1);
  if (state.onGround) {
    // Nose stays planted until flying speed, then rotation is allowed.
    const canRotate = state.speed > stallSpeedMs(state, stats) * 0.92;
    const targetPitch = canRotate ? clamp(pitchInput, 0, 1) * 0.24 : 0;
    state.pitch += (targetPitch - state.pitch) * lerpRate(3.2, dt);
  } else {
    state.pitch = clamp(state.pitch + pitchInput * 0.55 * dt, MIN_PITCH, MAX_PITCH);
    state.pitch += gustT * turbulence * dt * 3;
    // Gentle pitch stability toward the trimmed cruise attitude.
    state.pitch += (0.03 - state.pitch) * lerpRate(0.35, dt);
  }

  // --- longitudinal forces --------------------------------------------------
  const flapDrag = state.flaps ? 1.35 : 1;
  const iceDrag = 1 + 0.85 * state.icing;
  const turnDrag = 1 + Math.abs(Math.sin(state.roll)) * 0.45;
  const thrustAccel = hasFuel ? state.throttle * MAX_THRUST_ACCEL * stats.thrust : 0;
  const dragAccel = DRAG_K * state.speed * state.speed * stats.drag * flapDrag * iceDrag * turnDrag;
  // Gravity along the flight path: climbing bleeds speed, diving gains it.
  const gravityAccel = state.onGround ? 0 : -G * Math.sin(state.pitch) * 0.72;
  let accel = thrustAccel - dragAccel + gravityAccel;

  if (state.onGround) {
    // Rolling resistance, ski grip and brakes; soft snow punishes low grip.
    accel -= 0.55 / stats.grip;
    if (state.brake) accel -= 3.4 * stats.grip;
    if (state.speed <= 0 && accel < 0) accel = 0;
  }
  state.speed = Math.max(0, state.speed + accel * dt);
  state.maxSpeedMs = Math.max(state.maxSpeedMs, state.speed);

  // --- stall ----------------------------------------------------------------
  const vStall = stallSpeedMs(state, stats) * (state.flaps ? 0.88 : 1);
  state.stalling = !state.onGround && state.speed < vStall;
  if (state.stalling && !state._wasStalling) events.push('stall');
  state._wasStalling = state.stalling;
  if (state.stalling) {
    // Nose drops, wing quits: sink builds until speed recovers.
    state.pitch = Math.max(MIN_PITCH, state.pitch - 0.5 * dt);
  }

  // --- turn -------------------------------------------------------------------
  if (!state.onGround) {
    const turnRate = (G * Math.tan(clamp(state.roll, -1.1, 1.1)) / Math.max(state.speed, 22)) * stats.turn;
    state.heading += turnRate * dt;
  } else if (state.speed > 4) {
    // Rudder steering on the ice, authority grows with speed.
    state.heading += clamp(controls.bank || 0, -1, 1) * 0.16 * stats.grip * dt;
  }

  // --- vertical motion ----------------------------------------------------------
  const groundY = terrainH(state.x, state.z) + GEAR_H;
  if (state.onGround) {
    state.y = groundY;
    state.vspeed = 0;
    // Liftoff needs rotation, or so much speed she flies off flat. After a
    // touchdown the weight-on-wheels latch demands a deliberate rotation,
    // otherwise a fast arrival porpoises straight back into the air.
    if (state.speed < vStall) state._groundLatch = false;
    const rotated = state.pitch > 0.05;
    const liftOffSpeed = vStall * (rotated ? 1.02 : 1.45);
    const mayLift = rotated || !state._groundLatch;
    if (mayLift && state.speed > liftOffSpeed) {
      state.onGround = false;
      state._airborneOnce = true;
      state.vspeed = Math.max(1.2, state.speed * Math.sin(Math.max(state.pitch, 0.06)));
      events.push('liftoff');
    }
  } else {
    const liftFactor = clamp(state.speed / Math.max(vStall, 1), 0, 1.15);
    const climbScale = stats.climb * (1 - 0.45 * state.icing);
    let targetVspeed = state.speed * Math.sin(state.pitch) * liftFactor * climbScale;
    if (state.stalling) targetVspeed -= (vStall - state.speed) * 0.55 + 2.2;
    // Banked flight without back-pressure sinks; ice makes it worse.
    targetVspeed -= Math.abs(Math.sin(state.roll)) * 1.6 * (1 + state.icing);
    state.vspeed += (targetVspeed - state.vspeed) * lerpRate(1.9, dt);
    state.y += state.vspeed * dt;
    state.maxAltM = Math.max(state.maxAltM, state.y);

    if (state.y <= groundY) {
      // Touchdown: judge the arrival before deciding what happens next.
      const sink = Math.max(0, -state.vspeed);
      state.y = groundY;
      const slopeHit = terrainH(state.x, state.z) > 26; // flew into a mountainside
      if (slopeHit && state.speed > 18) {
        state.crashed = true;
        state.hull = 0;
        events.push('crash');
        return events;
      }
      if (sink > 9.5 || (sink > 6.5 && Math.abs(state.roll) > 0.5)) {
        state.crashed = true;
        state.hull = Math.max(0, state.hull - 70);
        state.touchdownSink = sink;
        state.touchdownSpeed = state.speed;
        events.push('crash');
        return events;
      }
      if (sink > 3.6 && state.speed > vStall * 1.05) {
        // Bounce: gear springs her back into the air, hull pays a little.
        state.bounces += 1;
        state.hull = Math.max(0, state.hull - (sink - 3) * 4);
        state.vspeed = sink * 0.42;
        state.y = groundY + 0.4;
        events.push('bounce');
      } else {
        state.onGround = true;
        state._groundLatch = true;
        state.touchdownSink = sink;
        state.touchdownSpeed = state.speed;
        if (sink > 3.2) {
          state.hull = Math.max(0, state.hull - (sink - 3) * 7);
          events.push('hard-landing');
        }
        state.vspeed = 0;
        state.pitch = Math.min(state.pitch, 0.05);
        events.push('touchdown');
      }
    }
  }

  // --- horizontal motion + wind drift --------------------------------------------
  const vx = Math.sin(state.heading) * state.speed;
  const vz = Math.cos(state.heading) * state.speed;
  const driftX = state.onGround ? 0 : front.wind * 0.35 + gustT * front.gust * 0.3;
  state.x += (vx + driftX) * dt;
  state.z += vz * dt;
  // Keep the mail plane inside the valley walls' soft boundary.
  state.x = clamp(state.x, -1400, 1400);
  state.z = clamp(state.z, -300, worldLength + 600);

  // --- arrival ---------------------------------------------------------------------
  const nearFarStrip = state.z > worldLength - 1350;
  if (state.onGround && state._airborneOnce && state.speed < 3.5 && nearFarStrip && state.time > 25) {
    state.finished = true;
    events.push('finished');
  }
  if (state.hull <= 0 && !state.crashed) {
    state.crashed = true;
    events.push('crash');
  }
  return events;
}

// Landing debrief: 7 scored rows summing to 100. S demands a greased,
// centred, on-time arrival with every ring threaded.
export function gradeLanding(m) {
  const rows = [];
  const add = (label, value, points, max) =>
    rows.push({ label, value, points: Math.round(clamp(points, 0, max) * 10) / 10, max });

  add('Touchdown sink', `${m.sink.toFixed(1)} m/s`,
    25 * clamp(1 - Math.max(0, m.sink - 0.6) / 4.4, 0, 1), 25);
  add('Touchdown speed', `${Math.round(m.speedKt)} kt`,
    15 * clamp(1 - Math.abs(m.speedKt - 58) / 42, 0, 1), 15);
  add('Centreline offset', `${Math.abs(m.centerM).toFixed(0)} m`,
    15 * clamp(1 - Math.abs(m.centerM) / 30, 0, 1), 15);
  add('Heading alignment', `${Math.abs(m.headingErrDeg).toFixed(0)}°`,
    10 * clamp(1 - Math.abs(m.headingErrDeg) / 22, 0, 1), 10);
  add('Bounces', `${m.bounces}`,
    10 - Math.min(10, m.bounces * 5), 10);
  add('Beacon rings', `${m.rings}/${m.ringTotal}`,
    m.ringTotal > 0 ? 15 * clamp(m.rings / m.ringTotal, 0, 1) : 15, 15);
  // Full marks at 85% of par, ~6 at par, zero at 125% of par.
  add('Time vs par', `${Math.round(m.timeSec)}s / ${m.parSec}s`,
    10 * clamp((1.25 - m.timeSec / Math.max(m.parSec, 1)) / 0.4, 0, 1), 10);

  let score = rows.reduce((sum, r) => sum + r.points, 0);
  // Airframe damage caps the grade no matter how pretty the final was.
  if (m.hull < 55) score = Math.min(score, 54);
  else if (m.hull < 78) score = Math.min(score, 74);
  score = Math.round(clamp(score, 0, 100));

  const grade = score >= 92 ? 'S' : score >= 80 ? 'A' : score >= 65 ? 'B'
    : score >= 48 ? 'C' : 'D';
  return { grade, score, rows };
}

export const speedKt = (state) => state.speed * 1.94384;
export const altitudeFt = (state) => state.y * 3.28084;
export function headingDeg(state) {
  return ((state.heading * 180 / Math.PI) % 360 + 360) % 360;
}
