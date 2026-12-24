# ai-best-open-world-game-20261224

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/arisasmara/ai-best-open-world-game-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/arisasmara/ai-best-open-world-game-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Sundrift Vale — Lanterns of the Nine Roads.** A complete open-world game in plain
canvas JavaScript: one hand-built vale with 12 named landmarks, gold roads between
them, a parchment map and minimap, and a six-quest story. Cross the world on foot,
on horseback from the Nine Roads Stable, or by boat across Mirror Lake. Gather
lantern shards, deliver the miller's parcel, light three beacons, best the Stone
Warden in the ruins, and bring the festival home — through a full day/night cycle
with rain, synthesized music, slimes, NPC dialogue and touch controls.

- **Move** WASD / arrows · **Sprint** Shift · **Talk / ride / sail** E
- **Sword** Space or click · **Map** M · **Zoom** mouse wheel · **Pause** P · **Sound** N

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network requests;
any static HTTP server can host it. `main.ts` hands the entry in: it copies
`game/` and `screenshots/` to the output folder and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pw8p8er1&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
