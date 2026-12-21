# AURORA POST — fly the night mail under the aurora across Svalbard before the polar-night storm seals the fjords

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/lolsjjj/makefun-flight-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/lolsjjj/makefun-flight-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Polar night has closed over Svalbard and the storm is sealing the fjords
one by one. You fly the last ski-plane mail run under the aurora:
**14 sorties, 28 legs, 28 refits, 28 feats, 6 weather fronts**, graded
S-to-D landings on lantern-lit ice runways, from Longyearbyen to
Ny-Alesund — every beacon ring you thread charges your heated wings and
lights the next stretch of ice, and the icing never stops building.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step, no network, no libraries — canvas and
WebAudio only.

- **↑↓ / W S** pitch · **←→ / A D** bank to turn · **R / F** throttle
- **G** flaps · **Space** brake · **C** chase/cockpit · **P** pause · **M** mute
- Mouse or touch drag steers; the wheel works the throttle.
- **Enter** fly the selected sortie · **H** hangar · **B** back to the board

Thread the gold beacon rings to charge the wing heaters, watch fuel,
battery, icing and hull, then land slow, wings level and on the
centreline. Touchdown sink, speed, centreline, heading and bounces grade
every landing from S to D; credits buy refits that really change the
aeroplane — engine, wing, de-ice, fuel and battery, lights and
instruments, skis and airframe, cargo rigging. Progress, best grades and
feats are saved between visits.

## Layout

- `game/` — the playable game (`index.html` + `src/` modules, one job each:
  sortie book, refit book, flight model, world builder, scene/aircraft/HUD/
  screen renderers, input, audio, save, screenshot scenes)
- `screenshots/` — four real frames: cover flight, sortie board, hangar, debrief
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `shots.json` — the screenshot scenes behind `?shot=cover|sorties|hangar|debrief`

MIT licensed. Original idea, art, names and sound; Svalbard place names are
geography.
