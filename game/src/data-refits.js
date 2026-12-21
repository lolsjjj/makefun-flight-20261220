// AURORA POST — built in-window 2026-12-20 by builder A (data & physics).
// Refit catalogue: 7 categories x 4 tiers = 28 upgrades for the mail plane.
// mods are additive deltas on BASE_STATS; drag/stall deltas are negative
// when they improve the aircraft (less drag, lower stall speed).

export const REFIT_CATEGORIES = [
  'Engine', 'Wing', 'De-ice', 'Fuel & Battery',
  'Lights & Instruments', 'Skis & Airframe', 'Cargo',
];

// Baseline aircraft (a tired but honest ski-plane):
// thrust/drag/lift/turn/deice/lights/grip/climb/cargoPay are dimensionless
// multipliers around 1. fuel/battery/hull are 0..100 unit pools.
// stall is a multiplier on the 26 m/s reference stall speed.
export const BASE_STATS = {
  thrust: 1.0, drag: 1.0, lift: 1.0, turn: 1.0,
  fuel: 100, battery: 100, deice: 1.0, hull: 100,
  lights: 1.0, grip: 1.0, stall: 1.0, climb: 1.0, cargoPay: 1.0,
};

export const REFITS = [
  // --- Engine -------------------------------------------------------------
  { id: 'engine-tune', name: 'Magneto Tune-Up', cat: 'Engine', tier: 1, cost: 60,
    desc: 'Fresh plugs, timed magnetos, and an exhaust that finally seals. The old flat-six remembers it has six cylinders.',
    mods: { thrust: 0.06, climb: 0.04 } },
  { id: 'engine-prop', name: 'Three-Blade Prop', cat: 'Engine', tier: 2, cost: 140,
    desc: 'A composite three-blade that bites cold dense air instead of stirring it. Shorter take-off roll on rough ice.',
    mods: { thrust: 0.09, climb: 0.07, drag: -0.02 } },
  { id: 'engine-turbo', name: 'Turbo-Normalizer', cat: 'Engine', tier: 3, cost: 280,
    desc: 'Sea-level power at fjord-top altitude. The turbo whines like a kettle and pulls like a sled team.',
    mods: { thrust: 0.14, climb: 0.12 } },
  { id: 'engine-overhaul', name: 'Full Overhaul', cat: 'Engine', tier: 4, cost: 520,
    desc: 'Zero-time engine, balanced crank, new everything. It starts on the first blade at minus thirty and means it.',
    mods: { thrust: 0.2, climb: 0.16, drag: -0.03 } },

  // --- Wing ---------------------------------------------------------------
  { id: 'wing-vortex', name: 'Vortex Generators', cat: 'Wing', tier: 1, cost: 55,
    desc: 'Rows of tiny vanes that keep airflow attached at high angles. The stall arrives later and apologizes.',
    mods: { lift: 0.05, stall: -0.06 } },
  { id: 'wing-tips', name: 'Drooped Wing Tips', cat: 'Wing', tier: 2, cost: 130,
    desc: 'STOL tips that tame the tip vortex and let you float over the threshold slower, with the ailerons still alive.',
    mods: { lift: 0.07, stall: -0.05, turn: 0.04 } },
  { id: 'wing-slats', name: 'Leading-Edge Slats', cat: 'Wing', tier: 3, cost: 260,
    desc: 'Automatic slats that pop out as you slow down. Approach speeds drop; so does the drama on short snow strips.',
    mods: { lift: 0.1, stall: -0.1 } },
  { id: 'wing-extension', name: 'Wing Extension Kit', cat: 'Wing', tier: 4, cost: 480,
    desc: 'Two extra metres of span and a laminar glove. She climbs like a glider and sips fuel at cruise.',
    mods: { lift: 0.13, stall: -0.08, drag: -0.06, climb: 0.05 } },

  // --- De-ice -------------------------------------------------------------
  { id: 'deice-boots', name: 'Pneumatic Boots', cat: 'De-ice', tier: 1, cost: 70,
    desc: 'Rubber boots that crack rime off the leading edges in pulses. Crude, loud, and far better than prayer.',
    mods: { deice: 0.35 } },
  { id: 'deice-heaters', name: 'Heated Leading Edges', cat: 'De-ice', tier: 2, cost: 170,
    desc: 'Electric mats under the skin keep the wing clean in sea smoke — as long as the battery holds out.',
    mods: { deice: 0.55, battery: 10 } },
  { id: 'deice-prop', name: 'Heated Prop & Intake', cat: 'De-ice', tier: 3, cost: 300,
    desc: 'Slings ice off the prop and keeps the intake breathing in ice fog. No more mystery power loss mid-fjord.',
    mods: { deice: 0.45, thrust: 0.05 } },
  { id: 'deice-full', name: 'Full Electro-Thermal Suite', cat: 'De-ice', tier: 4, cost: 560,
    desc: 'Wings, tail, prop, pitot — everything heated, everything monitored. Polar storm icing becomes a line item, not a verdict.',
    mods: { deice: 0.9, battery: 15, drag: -0.02 } },

  // --- Fuel & Battery -----------------------------------------------------
  { id: 'fuel-bladder', name: 'Aux Fuel Bladder', cat: 'Fuel & Battery', tier: 1, cost: 65,
    desc: 'A flexible tank in the cargo pod. Twenty more units of go-juice for headwinds and go-arounds.',
    mods: { fuel: 20 } },
  { id: 'battery-lithium', name: 'Lithium Battery Pack', cat: 'Fuel & Battery', tier: 2, cost: 150,
    desc: 'Half the weight, twice the patience. Wing heaters can run through a whole fog bank without dimming the panel.',
    mods: { battery: 35, drag: -0.01 } },
  { id: 'fuel-tip-tanks', name: 'Tip Tanks', cat: 'Fuel & Battery', tier: 3, cost: 290,
    desc: 'Streamlined tanks on the wing tips. Range for the long northern legs and a steadier ride in gusts.',
    mods: { fuel: 35, turn: 0.03 } },
  { id: 'power-plant', name: 'APU & Dual Alternators', cat: 'Fuel & Battery', tier: 4, cost: 540,
    desc: 'A small auxiliary power unit recharges the heaters in flight. Battery anxiety becomes a story you tell new pilots.',
    mods: { battery: 50, fuel: 15, deice: 0.2 } },

  // --- Lights & Instruments ----------------------------------------------
  { id: 'lights-led', name: 'LED Landing Lights', cat: 'Lights & Instruments', tier: 1, cost: 50,
    desc: 'Twin LED bars that turn blowing snow into a tunnel of light. Beacon rings pop out of the white.',
    mods: { lights: 0.4 } },
  { id: 'instruments-gps', name: 'GPS & Moving Map', cat: 'Lights & Instruments', tier: 2, cost: 145,
    desc: 'A heated GPS that knows every fjord bend. Rings, runway and terrain on one glowing screen.',
    mods: { lights: 0.3, turn: 0.03 } },
  { id: 'instruments-radar', name: 'Weather Radar Pod', cat: 'Lights & Instruments', tier: 3, cost: 275,
    desc: 'Paints icing cells and storm cores ahead of the nose. Pick the soft edge of the front instead of its teeth.',
    mods: { lights: 0.45, deice: 0.15 } },
  { id: 'lights-search', name: 'Searchlight & FLIR', cat: 'Lights & Instruments', tier: 4, cost: 500,
    desc: 'A gimballed searchlight and thermal camera. The ice strip glows through whiteout like a runway in a dream.',
    mods: { lights: 0.8, grip: 0.05 } },

  // --- Skis & Airframe ----------------------------------------------------
  { id: 'skis-wax', name: 'Waxed Wide Skis', cat: 'Skis & Airframe', tier: 1, cost: 55,
    desc: 'Wider skis, fresh wax, less ploughing through soft snow. Take-off roll shrinks; dignity improves.',
    mods: { grip: 0.15, drag: -0.02 } },
  { id: 'airframe-spar', name: 'Reinforced Spar', cat: 'Skis & Airframe', tier: 2, cost: 160,
    desc: 'A beefier wing spar and gear legs that shrug off the landing you swore was smoother than it looked.',
    mods: { hull: 25, grip: 0.05 } },
  { id: 'skis-retract', name: 'Retractable Skis', cat: 'Skis & Airframe', tier: 3, cost: 285,
    desc: 'Skis that tuck up in cruise and drop for the ice. Cleaner airframe, faster legs, happier fuel gauge.',
    mods: { drag: -0.08, grip: 0.1 } },
  { id: 'airframe-kevlar', name: 'Kevlar Belly & Cage', cat: 'Skis & Airframe', tier: 4, cost: 530,
    desc: 'An armoured belly pan and roll cage. Pressure ridges and hard arrivals become anecdotes instead of endings.',
    mods: { hull: 45, grip: 0.12 } },

  // --- Cargo --------------------------------------------------------------
  { id: 'cargo-rack', name: 'Cargo Rack & Nets', cat: 'Cargo', tier: 1, cost: 60,
    desc: 'Proper tie-downs and a flat floor. Parcels arrive unshaken and the postmaster pays the careful rate.',
    mods: { cargoPay: 0.08 } },
  { id: 'cargo-pod', name: 'Belly Cargo Pod', cat: 'Cargo', tier: 2, cost: 155,
    desc: 'A streamlined pod under the fuselage swallows the bulky sacks. More mail per flight, more kroner per landing.',
    mods: { cargoPay: 0.14, drag: 0.02 } },
  { id: 'cargo-coldchain', name: 'Cold-Chain Locker', cat: 'Cargo', tier: 3, cost: 295,
    desc: 'A temperature-logged locker for plasma and medicine. Medical runs pay premium when the chain never breaks.',
    mods: { cargoPay: 0.2, battery: 10 } },
  { id: 'cargo-express', name: 'Express Post Contract', cat: 'Cargo', tier: 4, cost: 550,
    desc: 'The official night-post contract: priority sacks, guaranteed rates, and your name painted by the door.',
    mods: { cargoPay: 0.32 } },
];

export function refitById(id) {
  return REFITS.find((r) => r.id === id) || null;
}

// Merge owned refit mods onto the baseline. Unknown ids are ignored so an
// old save can never crash the hangar.
export function statsFor(ownedIds) {
  const stats = { ...BASE_STATS };
  for (const id of ownedIds || []) {
    const refit = refitById(id);
    if (!refit) continue;
    for (const [key, delta] of Object.entries(refit.mods)) {
      if (key in stats) stats[key] += delta;
    }
  }
  // Keep every stat in a sane physical range no matter the combination.
  stats.thrust = Math.max(0.5, stats.thrust);
  stats.drag = Math.max(0.55, stats.drag);
  stats.lift = Math.max(0.6, stats.lift);
  stats.turn = Math.max(0.5, stats.turn);
  stats.deice = Math.max(0.2, stats.deice);
  stats.lights = Math.max(0.4, stats.lights);
  stats.grip = Math.max(0.5, stats.grip);
  stats.stall = Math.max(0.6, stats.stall);
  stats.climb = Math.max(0.5, stats.climb);
  stats.cargoPay = Math.max(0.5, stats.cargoPay);
  // Round off float dust so the hangar UI shows 0.78, not 0.7799999999999999.
  for (const key of Object.keys(stats)) {
    stats[key] = Math.round(stats[key] * 1000) / 1000;
  }
  return stats;
}
