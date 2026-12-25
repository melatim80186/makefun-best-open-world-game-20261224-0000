# TIDEPOST — 6 districts, 48 deliveries, 3 ways to travel: the tide closes the road twice a day, so price every delivery in minutes, fuel, or a wet shortcut

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/melatim80186/makefun-best-open-world-game-20261224-0000/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/melatim80186/makefun-best-open-world-game-20261224-0000/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world courier game on the Kestrel Isles: one dense island, six named
districts (Harbor Steps, Lantern Market, Old Town, Fisher's Row, Terrace Farms,
Signal Hill), a lighthouse islet across a tidal causeway, and a boat-only cay.
You are the island post rider. The tide floods the causeway twice a day, the
wind prices the boat, and the market clogs the coast road at night — so every
one of the 48 deliveries is a route decision with the numbers on screen:
minutes, fuel, risk, pay. No route wins every number — the coast road is safe
and cheap but slow, the causeway is fastest with a rush bonus until the flood
takes it, and the work-boat is steady but thirsty, with the harbor fee out of
your pay.

## How to play

Open `game/index.html` in desktop Chrome (any static server works; no network
needed). **W A S D** drive or walk, **Shift** hurry, **E** ride the scooter /
board the work-boat / step ashore, **1 2 3** choose your priced route,
**M** island map, **F** refuel at Harbor Steps or Fisher's Row, **7 8 9**
save slots (Shift saves), **N** mute, drag the mouse to look around.

Travel three ways — on foot through the market lanes, by post scooter on the
coast road, or by work-boat between the islets. Deliver parcels, passengers,
photographs and beacon repairs; earn money, raise district standing, and watch
the world clock: golden hour, night market, and the tide coming for the road.

The coast ring is dressed like a working harbor street — crates, barrels,
beach umbrellas, bollards and striped awnings line the road, market stalls
carry pitched roofs and hanging lanterns, and the island chart tints each
district in its own colour with pill labels you can read at a glance.

Scene presets used for the screenshots are part of the game:
`game/index.html?scene=cover`, `?scene=market`, `?scene=map`, `?scene=tide`.

## Structure

- `game/src/world-island.js` — terrain, districts, roads, causeway, landmarks
- `game/src/actors-traffic.js` — courier, scooter, boat, pedestrians, traffic, gulls
- `game/src/tasks-routes-tide.js` — tide and wind model, 48 deliveries, route pricing
- `game/src/hud-minimap-map.js` — mission HUD, route panel, minimap, island chart
- `game/src/audio-save.js` — synthesized harbor sound, save slots
- `game/src/main-boot.js` — boot, sky, chase camera, traversal, delivery loop
- `game/vendor/three.min.js` — vendored three.js (MIT)
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`

MIT licensed. All names, art and sounds are original.
