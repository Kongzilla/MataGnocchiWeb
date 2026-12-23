# MataGnocchi — Game Specification

A small browser-based virtual pet game inspired by Tamagotchi. The name combines "Tamagotchi", "gnocchi" (the Italian pasta) and "Mata ne!" (Japanese for "see you later").

The player raises one pet at a time, a **MataGnocchi**: a cute gnocchi with small eyes, hands and feet. It moves around on its own with idle animations, has stats that change over time, and reacts to the player's actions. Time keeps passing while the game is closed.

## Index
Section numbers are unchanged; a reference to a section in another file names the file.

| File | Sections | Read it when |
|---|---|---|
| `1-3-core.md` | 1 Platform and technology, 2 Stats, 3 Time and simulation | Touching the architecture, a stat's start value or range, the clock, timers, or the order within a minute |
| `4-passive.md` | 4 Passive rules (4.0 overflow, 4.1–4.9 one stat each, 4.10 the illness, 4.11 fame) | Changing any decay, regen, cap, collapse, sleep and wake rule, the overdraft, lifespan, money, the illness or fame's decay |
| `5-actions.md` | 5 Actions (5.1 general, 5.2 refusals, 5.3–5.9 each category, with what each looks like) | Changing an action's numbers, refusals or rolls, or drawing an action's pose |
| `6-types.md` | 6 Pet types | Anything type-specific: a type's trait or rule changes |
| `7-visuals.md` | 7 Visuals (7.1 art direction, 7.2 visual statuses, 7.3 age traits and the look) | Drawing art, sprite and layer rules, the screen and palette, statuses, haircuts |
| `8-lifecycle.md` | 8 Lifecycle (egg, natural death, death from health, reset and inheritance, birthdays) | The egg, hatching, the farewell, the ghost, reset, the birthday cakes |
| `9-interface.md` | 9 Interface (layout, main screen, stats screen, actions menu, busy indicator, animation clocks, link preview and icons, installed app and updates, minigames) | Touching `src/ui/`: buttons, menu, bars, head shake, busy clock, page layout, the minigame stage; or the offline copy and updates |
| `10-milestones.md` | 10 Milestones | Planning: what each milestone covers |
