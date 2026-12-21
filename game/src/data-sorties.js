// AURORA POST — built in-window 2026-12-20 by builder A (data & physics).
// Sortie board for the polar-night mail run: 6 weather fronts, 14 sorties
// (28 legs), 28 feats. Pure data — physics and rendering read these tables.

export const WEATHER_FRONTS = [
  {
    id: 'clear-aurora', name: 'Clear Aurora', wind: 2, gust: 1,
    visibility: 1.0, icing: 0.04,
    desc: 'A green curtain over Adventdalen and air like glass. The fjord ice shines for miles; tonight the mail flies itself, almost.',
  },
  {
    id: 'katabatic', name: 'Katabatic Drain', wind: 9, gust: 6,
    visibility: 0.85, icing: 0.12,
    desc: 'Cold air pours off the plateau in a steady river, shoving the tail sideways on every ridge crossing. Keep a wing down into it.',
  },
  {
    id: 'sea-smoke', name: 'Sea Smoke', wind: 4, gust: 2,
    visibility: 0.45, icing: 0.38,
    desc: 'Open water breathes fog that freezes on contact. The wings pick up rime fast low over the fjord; climb or cook the heaters.',
  },
  {
    id: 'blowing-snow', name: 'Blowing Snow', wind: 12, gust: 9,
    visibility: 0.35, icing: 0.22,
    desc: 'Old snow lifted off the ice in white ropes. The beacon rings glow through it like portholes; trust them more than the horizon.',
  },
  {
    id: 'ice-fog', name: 'Ice Fog', wind: 3, gust: 1,
    visibility: 0.22, icing: 0.55,
    desc: 'Diamond dust hangs motionless and plates every leading edge it touches. De-ice boots earn their keep or the stall speed creeps up to meet you.',
  },
  {
    id: 'polar-storm', name: 'Polar Storm', wind: 17, gust: 14,
    visibility: 0.15, icing: 0.7,
    desc: 'The full Svalbard tantrum: crosswind, whiteout and rime in one package. Only fly it because the cargo cannot wait for morning — there is no morning.',
  },
];

export const SORTIES = [
  {
    id: 'adventdalen-hop', name: 'Adventdalen Hop', from: 'Longyearbyen', to: 'Adventdalen',
    cargo: 'Christmas parcels', weather: 'clear-aurora', reward: 60, parSec: 115, distanceKm: 9,
    brief: 'A gentle first run up the valley with a sack of parcels for the mine cabins. Aurora overhead, ice below, nowhere to get lost.',
    legs: [
      { name: 'Valley climb-out', heading: 0, alt: 180, rings: 4, note: 'Follow the beacon string up the frozen river bed.' },
      { name: 'Cabin strip approach', heading: 0, alt: 120, rings: 4, note: 'The last two rings line you up on the ploughed snow strip.' },
    ],
  },
  {
    id: 'colesbukta-letters', name: 'Colesbukta Letters', from: 'Longyearbyen', to: 'Colesbukta',
    cargo: 'Crew letters & film', weather: 'clear-aurora', reward: 75, parSec: 125, distanceKm: 11,
    brief: 'The winter crew at Colesbukta has not seen mail in six weeks. Their letters home ride in the back; their patience rides up front.',
    legs: [
      { name: 'Fjord mouth crossing', heading: 0, alt: 220, rings: 5, note: 'Stay over the fast ice; open leads hide under thin snow.' },
      { name: 'Bay descent', heading: 0, alt: 140, rings: 4, note: 'Sled dogs will scatter from the strip. They always do.' },
    ],
  },
  {
    id: 'grumant-generator', name: 'Grumant Generator Parts', from: 'Barentsburg', to: 'Grumant',
    cargo: 'Generator brushes & belts', weather: 'katabatic', reward: 95, parSec: 130, distanceKm: 12,
    brief: 'Grumant runs on one coughing diesel. The spare brushes in your cargo pod are the difference between heat and a very long night.',
    legs: [
      { name: 'Plateau drain', heading: 0, alt: 260, rings: 5, note: 'Katabatic gusts spill off the plateau — expect a steady left push.' },
      { name: 'Ruins approach', heading: 0, alt: 150, rings: 5, note: 'Thread between the old mine towers; the strip is beyond them.' },
    ],
  },
  {
    id: 'tempelfjorden-plasma', name: 'Tempelfjorden Plasma Run', from: 'Longyearbyen', to: 'Tempelfjorden',
    cargo: 'Blood plasma (chilled)', weather: 'sea-smoke', reward: 120, parSec: 135, distanceKm: 13,
    brief: 'A researcher slipped on the ice and the field medic wants plasma before the next tide. Sea smoke is already boiling off the water.',
    legs: [
      { name: 'Smoke layer entry', heading: 0, alt: 200, rings: 5, note: 'Rime builds fast in the smoke — cycle the wing heaters early.' },
      { name: 'Glacier-front landing', heading: 0, alt: 130, rings: 5, note: 'The strip sits in the glacier shadow; watch for rotor off the ice wall.' },
    ],
  },
  {
    id: 'billefjorden-medicine', name: 'Billefjorden Medicine', from: 'Longyearbyen', to: 'Billefjorden',
    cargo: 'Antibiotics & insulin', weather: 'katabatic', reward: 135, parSec: 140, distanceKm: 14,
    brief: 'Pyramiden\'s caretaker crew is down with fever and the medicine chest is empty. Cold air is draining off Nordenskiöld Land all night.',
    legs: [
      { name: 'Ridge crossing', heading: 0, alt: 300, rings: 6, note: 'Climb through the drain, not along it — the gusts stack at ridge height.' },
      { name: 'Fjord descent', heading: 0, alt: 160, rings: 5, note: 'Sink rate builds in the lee. Carry a little extra speed.' },
    ],
  },
  {
    id: 'pyramiden-post', name: 'Pyramiden Post', from: 'Billefjorden', to: 'Pyramiden',
    cargo: 'Mail, newspapers & yeast', weather: 'blowing-snow', reward: 150, parSec: 145, distanceKm: 15,
    brief: 'The ghost town keeps a skeleton crew and a bakery that refuses to die. Yeast, newsprint and letters, through blowing snow.',
    legs: [
      { name: 'White rope run', heading: 0, alt: 240, rings: 6, note: 'Snow streamers hide the ice; the rings are your only honest horizon.' },
      { name: 'Lenin statue final', heading: 0, alt: 140, rings: 5, note: 'Final passes the statue. He has seen worse landings than yours. Probably.' },
    ],
  },
  {
    id: 'kapp-linne-weather', name: 'Kapp Linné Weather Data', from: 'Longyearbyen', to: 'Kapp Linné',
    cargo: 'Radiosonde batteries', weather: 'sea-smoke', reward: 165, parSec: 150, distanceKm: 16,
    brief: 'The weather station at the fjord mouth launches balloons into the polar night and needs batteries to keep the data flowing south.',
    legs: [
      { name: 'Coastal run', heading: 0, alt: 210, rings: 6, note: 'Sea smoke thickens near open water; heaters on before the rime bites.' },
      { name: 'Station strip', heading: 0, alt: 120, rings: 6, note: 'Crosswind off the sea ice. Crab, then kick straight over the threshold.' },
    ],
  },
  {
    id: 'sveagruva-payroll', name: 'Sveagruva Payroll', from: 'Longyearbyen', to: 'Sveagruva',
    cargo: 'Payroll & spare lamps', weather: 'blowing-snow', reward: 185, parSec: 155, distanceKm: 17,
    brief: 'Miners at Sveagruva get paid in cash and lamp oil, in that order of importance. Blowing snow has closed the scooter route for days.',
    legs: [
      { name: 'Van Mijen crossing', heading: 0, alt: 280, rings: 6, note: 'The fjord is wide and featureless; ring to ring, no shortcuts.' },
      { name: 'Mine strip approach', heading: 0, alt: 150, rings: 6, note: 'Coal dust darkens the strip edges — aim for the lamp line.' },
    ],
  },
  {
    id: 'wijdefjorden-survey', name: 'Wijdefjorden Survey', from: 'Pyramiden', to: 'Wijdefjorden',
    cargo: 'Survey film & theodolite', weather: 'ice-fog', reward: 210, parSec: 160, distanceKm: 18,
    brief: 'A survey team is mapping the longest fjord in the archipelago by starlight. Their film cans come back with you; the theodolite goes out.',
    legs: [
      { name: 'Fog bank climb', heading: 0, alt: 320, rings: 7, note: 'Ice fog plates the wings — de-ice early, de-ice often.' },
      { name: 'North shore descent', heading: 0, alt: 170, rings: 6, note: 'Diamond dust sparkles in the landing light. Pretty, and lying about distance.' },
    ],
  },
  {
    id: 'hornsund-relief', name: 'Hornsund Relief', from: 'Sveagruva', to: 'Hornsund',
    cargo: 'Fresh food & mail', weather: 'ice-fog', reward: 240, parSec: 165, distanceKm: 19,
    brief: 'The Polish station at Hornsund has eaten tinned everything for a month. Fresh bread and letters, through a valley of ice fog.',
    legs: [
      { name: 'Glacier valley', heading: 0, alt: 300, rings: 7, note: 'Fog pools in the valley floor; stay with the rings, not the river.' },
      { name: 'Station final', heading: 0, alt: 140, rings: 6, note: 'The strip hugs the shore. A go-around means another lap in the fog.' },
    ],
  },
  {
    id: 'ny-alesund-science', name: 'Ny-Ålesund Science Run', from: 'Longyearbyen', to: 'Ny-Ålesund',
    cargo: 'Research samples (frozen)', weather: 'katabatic', reward: 275, parSec: 170, distanceKm: 20,
    brief: 'Ice-core samples that must stay frozen and a manifest that must stay dry. The research town at 79°N is waiting with the kettle on.',
    legs: [
      { name: 'Forlandsundet crossing', heading: 0, alt: 340, rings: 7, note: 'Katabatic air funnels through the sound; expect turbulence at mid-crossing.' },
      { name: 'Kings Bay descent', heading: 0, alt: 160, rings: 7, note: 'Reindeer own the strip until the last second. They know the schedule.' },
    ],
  },
  {
    id: 'barentsburg-christmas', name: 'Barentsburg Christmas', from: 'Longyearbyen', to: 'Barentsburg',
    cargo: 'Christmas tree & gifts', weather: 'blowing-snow', reward: 310, parSec: 175, distanceKm: 21,
    brief: 'A two-metre spruce strapped in the cargo pod and gifts for every kid in Barentsburg. Draggy load, blowing snow, zero excuses.',
    legs: [
      { name: 'Tree-drag climb', heading: 0, alt: 260, rings: 7, note: 'The tree adds drag and opinions. Climb shallow, keep the speed up.' },
      { name: 'Town lights final', heading: 0, alt: 150, rings: 7, note: 'Follow the town glow through the snow; the strip is just short of it.' },
    ],
  },
  {
    id: 'sorkapp-storm-mail', name: 'Sørkapp Storm Mail', from: 'Hornsund', to: 'Sørkapp',
    cargo: 'Emergency beacon batteries', weather: 'polar-storm', reward: 380, parSec: 185, distanceKm: 23,
    brief: 'The southern cape beacon is dying as the polar storm arrives. If it goes dark, the supply ship has no mark. You are the mark now.',
    legs: [
      { name: 'Storm wall entry', heading: 0, alt: 300, rings: 8, note: 'Crosswind and rime together. Heaters hot, speed up, hands busy.' },
      { name: 'Cape strip landing', heading: 0, alt: 130, rings: 7, note: 'Whiteout final. Rings, lamps, faith — in that order.' },
    ],
  },
  {
    id: 'last-post-before-dawn', name: 'Last Post Before Dawn', from: 'Ny-Ålesund', to: 'Longyearbyen',
    cargo: 'All the mail there is', weather: 'polar-storm', reward: 500, parSec: 195, distanceKm: 25,
    brief: 'Every letter written in the polar night, one aircraft, one storm between here and home. Deliver it all before the fjord freezes shut.',
    legs: [
      { name: 'The long night leg', heading: 0, alt: 360, rings: 8, note: 'Full storm, full tanks, full cargo pod. Manage ice and battery like money.' },
      { name: 'Home final', heading: 0, alt: 140, rings: 8, note: 'Longyearbyen\'s lamps through the whiteout. Grease it and the season is yours.' },
    ],
  },
];

export const FEATS = [
  { id: 'first-post', name: 'First Post', desc: 'Complete any sortie.', icon: '✉' },
  { id: 'ring-runner', name: 'Ring Runner', desc: 'Thread every beacon ring on a sortie.', icon: '◎' },
  { id: 'ring-half', name: 'Half the String', desc: 'Thread at least half the rings on a sortie.', icon: '◐' },
  { id: 'greased', name: 'Greased It', desc: 'Land with an S grade.', icon: '★' },
  { id: 'smooth-operator', name: 'Smooth Operator', desc: 'Land with an A grade or better.', icon: '✦' },
  { id: 'no-bounce', name: 'One Touch', desc: 'Land with zero bounces and hull above 90.', icon: '⬇' },
  { id: 'storm-rider', name: 'Storm Rider', desc: 'Complete a sortie in a polar storm.', icon: 'ϟ' },
  { id: 'fog-cutter', name: 'Fog Cutter', desc: 'Complete a sortie in ice fog.', icon: '≋' },
  { id: 'snow-blind', name: 'Snow Blind', desc: 'Complete a sortie in blowing snow.', icon: '❄' },
  { id: 'smoke-eater', name: 'Smoke Eater', desc: 'Complete a sortie through sea smoke.', icon: '♨' },
  { id: 'katabatic-kid', name: 'Katabatic Kid', desc: 'Complete a sortie in a katabatic drain.', icon: '⇶' },
  { id: 'aurora-run', name: 'Aurora Run', desc: 'Complete a sortie under a clear aurora.', icon: '☾' },
  { id: 'all-weather', name: 'All-Weather Postie', desc: 'Complete sorties in all 6 weather fronts.', icon: '☂' },
  { id: 'night-owl', name: 'Night Owl', desc: 'Fly 5 sorties in a row without a crash.', icon: '🦉' },
  { id: 'marathon', name: 'Polar Marathon', desc: 'Complete 10 sorties.', icon: '⚑' },
  { id: 'full-board', name: 'Full Board', desc: 'Complete all 14 sorties.', icon: '♛' },
  { id: 'half-board', name: 'Half the Board', desc: 'Complete 7 different sorties.', icon: '⚐' },
  { id: 'fuel-miser', name: 'Fuel Miser', desc: 'Land with more than 60 fuel remaining.', icon: '⛽' },
  { id: 'on-fumes', name: 'On Fumes', desc: 'Land with less than 8 fuel remaining.', icon: '🪫' },
  { id: 'untouched', name: 'Untouched', desc: 'Finish a sortie with a perfect hull.', icon: '🛡' },
  { id: 'ice-breaker', name: 'Ice Breaker', desc: 'Survive peak icing above 70% and still land.', icon: '🧊' },
  { id: 'clean-wings', name: 'Clean Wings', desc: 'Finish a sortie with peak icing under 10%.', icon: '🪽' },
  { id: 'speed-demon', name: 'Speed Demon', desc: 'Exceed 160 knots in flight.', icon: '➤' },
  { id: 'high-post', name: 'High Post', desc: 'Climb above 2,000 feet.', icon: '⛰' },
  { id: 'beat-par', name: 'Beat the Par', desc: 'Finish a sortie faster than par time.', icon: '⏱' },
  { id: 'well-under-par', name: 'Well Under Par', desc: 'Finish 20% faster than par time.', icon: '⏩' },
  { id: 'refit-regular', name: 'Refit Regular', desc: 'Own 7 refits.', icon: '🔧' },
  { id: 'full-workshop', name: 'Full Workshop', desc: 'Own 20 refits.', icon: '🏭' },
];

export function sortieById(id) {
  return SORTIES.find((s) => s.id === id) || SORTIES[0];
}

export function frontById(id) {
  return WEATHER_FRONTS.find((f) => f.id === id) || WEATHER_FRONTS[0];
}
