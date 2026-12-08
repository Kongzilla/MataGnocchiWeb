## 6. Pet types

- The first pet is always **Regular**. Every later pet is drawn at random, by the age (in whole years) the previous pet reached when it died, from old age or from Health (8.4, `8-lifecycle.md`):
  - **Under 72 years:** Active, Artistic or Nerd, with equal chance. Regular and the three hardest types are left out.
  - **72 years or more** (the pet kept at least one lifespan bonus, 4.8, `4-passive.md`): any of the 7 types, the three hardest slightly more often: Regular, Active, Artistic and Nerd 13% each; Hyperphagic, Depressive and Anorexic 16% each.
- The types are listed from the easiest to the hardest, in the table below and everywhere types are listed.
- The type is decided when the egg appears, and is shown only by a small physical trait (no text label).
- Rules below override the base rules.

| Type | Trait | Rule changes |
|---|---|---|
| Regular | None | None |
| Active | White sweatband with a blue stripe across the forehead | Working out takes 3 min, costs no Energy (at any Fitness), and gives +0.5 Happiness. Refuses reading, video games and arts while Energy > 3 (head shake) |
| Artistic | Mini black French artist's béret, tilted to the right and slightly to the front, and a small silver ring through its left eyebrow | Arts: 15 min, 1.5 h cooldown, and a single roll that gives both +0.5 Art and +0.5 Happiness (neither if it fails; the Happiness even at Art 5), at the arts chance + 20 points, at most 100% (100% up to Art 1, 60% at Art 4, 55% at 4.5 and 5; 5.6, `5-actions.md`). No coins, no Intelligence. Desk job and manual labor cost −1 Happiness (busking doesn't), which can overdraw Happiness and take Intelligence (4.3, `4-passive.md`). Can't play video games (head shake). Can still do arts and busking at Hygiene 0 (4.4, `4-passive.md`) |
| Nerd | Round glasses | Every activity takes 5 min longer (reading 17, video games 11, working out 15, arts 13, walk 8; cooldowns unchanged), before the Happiness pace (5.6, `5-actions.md`). Every completed activity has an extra 10% roll for +0.5 Intelligence. Video games: its own roll gives 10% +2 Happiness, 60% +1.5, 30% +1 (instead of 40% +1.5, 60% +1). Walk: the single walk roll r gives +1 Happiness if r < p, −0.5 Happiness if p ≤ r < p + 30%, and otherwise the failed walk's +0.5, at most once per 3 h (5.6, `5-actions.md`; p = the walk chance). Manual labor costs −0.5 Happiness. Both losses can overdraw Happiness and take Intelligence (4.3, `4-passive.md`) |
| Hyperphagic | One puffed cheek (a slight arc at the end of a longer mouth line) | When awake with Happiness < 3, Hunger decays every 36 min. Happiness gains are capped at 4 (4.3, `4-passive.md`), except therapy and the hunger overflow: a meal pushing Hunger above 5 by any amount gives +0.5 Happiness (4.2, `4-passive.md`) |
| Depressive | Slightly paler | Happiness gains are capped at 3 (4.3, `4-passive.md`), except therapy, walks and the extra activity roll. Therapy gives +2.5 Happiness. Every completed activity (reading, video games, working out, arts, walk; never work) has an extra 15% roll for +0.5 Happiness, exempt from the cap |
| Anorexic | Slightly hollowed cheeks, never any blush | Starts with Happiness 3. Hunger can't exceed its cap, the Happiness but never below 2 (4.2, `4-passive.md`): a hard cap, so a Happiness drop cuts Hunger down to it. Food is refused when Hunger ≥ the cap. A meal whose Hunger overflows the cap by any amount costs −0.5 Happiness (4.2, `4-passive.md`); overeating costs Fitness only at Happiness 5 (cap 5). Below Happiness 2.5 the cap keeps Hunger under H1's 2.5 (4.1, `4-passive.md`): no passive Health regen. Its food never takes Intelligence through the Happiness overdraft (4.3, `4-passive.md`); its activities and work still can |

- Extra type rolls are drawn after the action's own roll, and are always drawn, even when they can't change anything (Happiness or Intelligence already 5).
