import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERIOD_MIN, TIMER_UNITS } from '../../src/sim';
import { randomFloat, randomInt } from '../../src/sim/rng';
import { clampStat, changeStat } from '../../src/sim/stats';
import { currentPeriod } from '../../src/sim/conditions';
import { ALL_TIMERS, unitsPerMinute } from '../../src/sim/timers';
import { newborn } from '../helpers';

describe('timer units', () => {
  it('every rule period divides TIMER_UNITS, so progress stays an exact integer', () => {
    for (const [name, period] of Object.entries(PERIOD_MIN)) {
      expect(Number.isInteger(TIMER_UNITS / period), name).toBe(true);
    }
  });

  it('every period a rule can take, cuts included, divides TIMER_UNITS', () => {
    const periods = new Set<number>();
    for (const asleep of [false, true]) {
      for (const hunger of [0, 2]) {
        for (const hygiene of [0, 1.5, 2]) {
          for (const fitness of [0, 5]) {
            for (const happiness of [0, 1.5, 2]) {
              for (const cakes of [0, 1, 2]) {
                for (const rush of [false, true]) {
                  const s = newborn();
                  Object.assign(s.stats, { hunger, hygiene, fitness, happiness });
                  s.inBed = asleep;
                  s.birthdaysCelebrated = cakes;
                  if (rush) s.coffeeRushUntil = s.lastTickAt + 1;
                  for (const key of ALL_TIMERS) {
                    const period = currentPeriod(s, key);
                    if (period !== null) periods.add(period);
                  }
                }
              }
            }
          }
        }
      }
    }
    for (const period of periods) expect(Number.isInteger(TIMER_UNITS / period), `${period} min`).toBe(true);
    // The cut periods of 4.3 and 4.5 are all there, and the regen periods.
    for (const period of [45, 60, 75, 90, 105, 120, 180, 240, 300, 360]) expect(periods).toContain(period);
  });

  it('rejects a period that does not divide TIMER_UNITS', () => {
    expect(() => unitsPerMinute(11)).toThrow();
  });
});

describe('stats', () => {
  it('are clamped to 0–5 in steps of 0.5', () => {
    expect(clampStat(5.5)).toBe(5);
    expect(clampStat(-1)).toBe(0);
    expect(clampStat(2.5)).toBe(2.5);
    expect(clampStat(2.26)).toBe(2.5);
  });

  it('art can never decrease; intelligence can (the Happiness overdraft, and the decay of an old pet, 4.7)', () => {
    const s = newborn();
    s.stats.art = 3;
    changeStat(s, 'art', -0.5);
    expect(s.stats.art).toBe(3);
    changeStat(s, 'art', 0.5);
    expect(s.stats.art).toBe(3.5);
    s.stats.intelligence = 3;
    changeStat(s, 'intelligence', -0.5);
    expect(s.stats.intelligence).toBe(2.5);
  });
});

describe('seeded RNG', () => {
  it('is deterministic for a given seed and advances its stored state', () => {
    const a = { rng: 42 };
    const b = { rng: 42 };
    const seqA = Array.from({ length: 20 }, () => randomFloat(a));
    const seqB = Array.from({ length: 20 }, () => randomFloat(b));
    expect(seqA).toEqual(seqB);
    expect(a.rng).toBe(b.rng);
    expect(new Set(seqA).size).toBe(20);
  });

  it('randomInt covers [min, max] inclusive and nothing else', () => {
    const h = { rng: 7 };
    const seen = new Set<number>();
    for (let i = 0; i < 5000; i++) seen.add(randomInt(h, 30, 120));
    expect(Math.min(...seen)).toBe(30);
    expect(Math.max(...seen)).toBe(120);
    expect(seen.size).toBe(91);
  });
});

describe('simulation core purity', () => {
  it('src/sim never touches the DOM, the real clock, or Math.random', () => {
    const dir = join(__dirname, '../../src/sim');
    const forbidden =
      /\b(Math\.random|Date\.now|new Date|window|document|localStorage|sessionStorage|performance|setTimeout|setInterval)\b/;
    for (const file of readdirSync(dir)) {
      const code = readFileSync(join(dir, file), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(code, file).not.toMatch(forbidden);
    }
  });

  it('src/sim never imports from the render, app or gallery layers', () => {
    const dir = join(__dirname, '../../src/sim');
    const outward = /from\s+['"][^'"]*\/(render|app|gallery)(\/|['"])/;
    for (const file of readdirSync(dir)) {
      expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(outward);
    }
  });
});

describe('render purity', () => {
  it('only src/render/canvas.ts touches the DOM; frames come from a `now` argument, not the clock', () => {
    const dir = join(__dirname, '../../src/render');
    const forbidden =
      /\b(Math\.random|Date\.now|new Date|window|document|HTMLCanvasElement|CanvasRenderingContext2D|requestAnimationFrame|localStorage|performance|setTimeout|setInterval)\b/;
    const files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      if (file === 'canvas.ts') continue;
      const code = readFileSync(join(dir, file), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(code, file).not.toMatch(forbidden);
      expect(code, file).not.toMatch(/from\s+['"]\.\/canvas['"]/);
    }
  });
});
