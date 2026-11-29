[![Make the best two-player fighting game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/albar30/pasar-malam-silat-duel/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/albar30/pasar-malam-silat-duel/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Duel Silat Pasar Malam

A two-player pencak silat fighting game for the [make.fun best two-player fighting game bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200).

Two fighters, one screen, at a night market: **Jaka** (Silat Betawi, red — a close-range brawler with a lunging jab, a launching uppercut and the *Pukulan Petir* special) against **Sari** (Silat Minang, blue — a reach zoner with a long sweep, a selendang whip, a thrown keris and the *Tendangan Sabit* special). Best of 3 rounds, 60 seconds a round, block, special meter, hitstop and hit sparks. All art is drawn in code; all sound is synthesised; the game runs offline from static files.

## Play

Serve `game/` and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly from any static server.

| | Player 1 — Jaka | Player 2 — Sari |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Strike 1 | F — Pukulan Kilat | , — Sapuan Sabit |
| Strike 2 | G — Pukulan Langit | . — Selendang Panjang |
| Strike 3 | | / — Lempar Keris |
| Special (50 meter) | H — Pukulan Petir | Right Shift — Tendangan Sabit |

Enter or click starts the match; P pauses. Click also starts and rematches.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/config.js` — tuning and both fighters' move data (reach, damage, frame timings).
- `game/src/fighters.js` — fighter state: stance, walk, jump, block, attack phases, hitstun, KO.
- `game/src/combat.js` — hit resolution, block chip, hitstop, knockback, projectiles, sparks.
- `game/src/rounds.js` — the match: intro, fight, round end, match end, best of 3, 60 s clock.
- `game/src/stage.js` — the pasar malam backdrop: ferris wheel, string lights, stalls, crowd.
- `game/src/render.js` — everything on screen: fighters, HUD, sparks, title/round/winner overlays.
- `game/src/input.js` — keyboard + mouse for two players on one keyboard.
- `game/src/audio.js` — synthesised hit/block/KO sounds (WebAudio, no files).
- `game/src/shots.js` — the four screenshot scenes, played forward by an autopilot.
- `game/src/random.js` — seeded random, so a scene is the same for the same seed.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game (title, mid-fight, blocked uppercut, KO winner), taken with `?shot=…&seed=1` as listed in `shots.json`.

## Screenshots

The screenshots are staged by the game itself: `shots.json` lists each shot and the URL query that stages it. Open the game with `?shot=start&seed=1`, `?shot=play&seed=1`, `?shot=clash&seed=1` or `?shot=end&seed=1` and the game paints that scene and sets `window.__shotReady`.

## License

MIT — see [LICENSE](LICENSE).
