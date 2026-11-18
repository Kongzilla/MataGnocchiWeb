import { PET_TYPES } from '../sim/types';
import type { PetType } from '../sim/types';
import { frameAt, frameIndex } from '../render/animation';
import type { Animation, PoseFrame } from '../render/animation';
import { ageTraits, petRecolor } from '../render/appearance';
import type { AgeStage, Appearance, VisualStatuses } from '../render/appearance';
import { PixelScreen } from '../render/canvas';
import { LAYERS, composeAppearance, petParts, resolvePart } from '../render/compose';
import type { LayerName } from '../render/compose';
import { FRAME_MS, PET_CELL, PET_ORIGIN, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../render/constants';
import { fitScale } from '../render/layout';
import { PALETTE, PALETTE_KEYS, RECOLORS } from '../render/palette';
import type { RecolorName } from '../render/palette';
import type { Sprite } from '../render/sprite';
import { ALL_ANIMATIONS, ALL_SPRITES, LIBRARY } from '../render/sprites';
import { pieSprite } from '../ui/pie';

// Sprite gallery (spec 7.1): development only. Not part of the production build.

type Background = 'light' | 'dark' | 'checker';
const AUTO_SCALE = 6;

const view = {
  scale: 'auto' as 'auto' | number,
  background: 'checker' as Background,
  anchors: false,
  recolor: null as RecolorName | null,
};

const composer = {
  petType: 'regular' as PetType,
  ageStage: 'young' as AgeStage,
  statuses: { depressed: false, happy: false, fit: false, dirty: false, tired: false } as VisualStatuses,
  inBed: false,
  hidden: new Set<LayerName>(),
};

// ---------- DOM helpers ----------

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function select<T extends string | number>(
  options: [T, string][],
  value: T,
  onChange: (v: T) => void,
): HTMLSelectElement {
  const s = el(
    'select',
    {},
    options.map(([v, label]) => el('option', { value: String(v), textContent: label })),
  );
  s.value = String(value);
  s.onchange = () => onChange(options.find(([v]) => String(v) === s.value)![0]);
  return s;
}

function checkbox(label: string, checked: boolean, onChange: (v: boolean) => void): HTMLLabelElement {
  const input = el('input', { type: 'checkbox', checked });
  input.onchange = () => onChange(input.checked);
  return el('label', {}, [input, label]);
}

/** A canvas in a background box. Every stage is redrawn when the view settings change. */
interface Stage {
  box: HTMLDivElement;
  screen: PixelScreen;
  width: number;
  height: number;
  /** Scale used when the scale selector is "auto" (null: AUTO_SCALE). */
  autoScale?: () => number;
}
const stages: Stage[] = [];

function stage(width: number, height: number, autoScale?: () => number): Stage {
  const canvas = el('canvas');
  const box = el('div', { className: 'stage' }, [canvas]);
  const st: Stage = { box, screen: new PixelScreen(canvas, width, height), width, height, autoScale };
  stages.push(st);
  applyView(st);
  return st;
}

function scaleOf(st: Stage): number {
  if (view.scale !== 'auto') return view.scale;
  return st.autoScale ? st.autoScale() : AUTO_SCALE;
}

function applyView(st: Stage): void {
  const scale = scaleOf(st);
  st.screen.setScale(scale);
  st.box.className = `stage bg-${view.background}`;
  st.box.style.setProperty('--check', `${scale * 4}px`);
}

// ---------- appearance helpers ----------

function baseAppearance(): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'young',
    mustache: false,
    cane: false,
    statuses: { depressed: false, happy: false, fit: false, dirty: false, tired: false },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
  };
}

function composerAppearance(): Appearance {
  const { petType, ageStage, statuses, inBed } = composer;
  return {
    ...baseAppearance(),
    petType,
    recolor: petRecolor(petType),
    ageStage,
    ...ageTraits(ageStage, statuses.fit),
    statuses: { ...statuses },
    asleep: inBed,
    inBed,
  };
}

function drawPet(st: Stage, a: Appearance, frame: PoseFrame, origin: readonly [number, number], hidden?: Set<LayerName>): void {
  st.screen.clear();
  st.screen.draw(composeAppearance(a, frame, LIBRARY, origin, hidden));
}

// ---------- sections ----------

function paletteSection(): HTMLElement {
  const swatches = PALETTE_KEYS.map((k) => {
    const chip = el('div', { className: 'chip' });
    chip.style.background = PALETTE[k].hex;
    return el('div', { className: 'card swatch' }, [
      chip,
      el('div', { className: 'caption', textContent: `'${k}' ${PALETTE[k].name}\n${PALETTE[k].hex}` }),
    ]);
  });
  const recolors = Object.entries(RECOLORS).map(([name, map]) =>
    el('div', {
      className: 'caption',
      textContent: `${name}: ${Object.entries(map).map(([from, to]) => `${from} → ${to}`).join(', ')}`,
    }),
  );
  return el('section', {}, [
    el('h2', { textContent: `Palette (${PALETTE_KEYS.length} colors)` }),
    el('div', { className: 'grid' }, swatches),
    el('h2', { textContent: 'Palette swaps' }),
    ...recolors,
  ]);
}

const spriteRedraws: (() => void)[] = [];

function spriteCard(sprite: Sprite): HTMLElement {
  const st = stage(sprite.width, sprite.height);
  const redraw = () => {
    st.screen.clear();
    st.screen.drawSprite(sprite, 0, 0, view.recolor ? RECOLORS[view.recolor] : null);
    if (view.anchors) {
      st.screen.markPixel(sprite.origin[0], sprite.origin[1], '#e0218a');
      for (const [, [x, y]] of Object.entries(sprite.anchors)) st.screen.markPixel(x, y, '#1e88e5');
    }
  };
  spriteRedraws.push(redraw);
  redraw();
  const anchors = Object.entries(sprite.anchors).map(([n, [x, y]]) => `${n} ${x},${y}`);
  return el('div', { className: 'card' }, [
    el('div', { className: 'title', textContent: sprite.name }),
    st.box,
    el('div', {
      className: 'caption',
      textContent: `${sprite.width}×${sprite.height}   origin ${sprite.origin.join(',')}${
        anchors.length ? `\nanchors: ${anchors.join(', ')}` : ''
      }`,
    }),
  ]);
}

/** Sprite groups, by id. Every sprite lands in exactly one group (the last one catches the rest). */
const SPRITE_GROUPS: [string, (name: string) => boolean][] = [
  ['UI icons and bar segments (9)', (n) => n.startsWith('icon.') || n.startsWith('bar.')],
  ['Placeholders (egg, pop, grave, ghost: redrawn in milestone 5)', (n) => ['egg', 'fx.pop', 'grave', 'ghost'].includes(n)],
  ['Pet', () => true],
];

function spritesSection(): HTMLElement {
  const groups = new Map<string, Sprite[]>(SPRITE_GROUPS.map(([title]) => [title, []]));
  for (const s of ALL_SPRITES) groups.get(SPRITE_GROUPS.find(([, test]) => test(s.name))![0])!.push(s);
  return el('section', {}, [
    el('h2', { textContent: `Sprites (${ALL_SPRITES.length})` }),
    el('p', {
      className: 'muted',
      textContent: 'With "Show anchors": pink = origin, blue = anchors. The recolor selector applies a palette swap.',
    }),
    ...[...groups].flatMap(([title, sprites]) => [
      el('h3', { textContent: `${title}: ${sprites.length}` }),
      el('div', { className: 'grid' }, sprites.map(spriteCard)),
    ]),
    el('h3', { textContent: 'Busy clock (9.4), generated: remaining time 100%, 75%, 50%, 25%, 5%, 0%' }),
    el('div', { className: 'grid' }, [1, 0.75, 0.5, 0.25, 0.05, 0].map((f) => spriteCard(pieSprite(f)))),
  ]);
}

const animationTicks: ((now: number) => void)[] = [];

function animationCard(anim: Animation): HTMLElement {
  const a = baseAppearance();
  const live = stage(PET_CELL, PET_CELL);
  const counter = el('div', { className: 'caption' });
  const strip = anim.frames.map((frame, i) => {
    const st = stage(PET_CELL, PET_CELL, () => 3);
    spriteRedraws.push(() => drawPet(st, a, frame, PET_ORIGIN));
    drawPet(st, a, frame, PET_ORIGIN);
    return el('div', {}, [st.box, el('div', { className: 'caption', textContent: `frame ${i}` })]);
  });
  animationTicks.push((now) => {
    drawPet(live, a, frameAt(anim, 0, now), PET_ORIGIN);
    counter.textContent = `frame ${frameIndex(anim.frames.length, now)} / ${anim.frames.length}, ${FRAME_MS} ms each`;
  });
  return el('div', { className: 'card' }, [
    el('div', { className: 'title', textContent: anim.name }),
    live.box,
    counter,
    el('div', { className: 'filmstrip' }, strip),
  ]);
}

function animationsSection(): HTMLElement {
  return el('section', {}, [
    el('h2', { textContent: `Animations (${ALL_ANIMATIONS.length})` }),
    el('div', { className: 'grid' }, ALL_ANIMATIONS.map(animationCard)),
  ]);
}

function composerSection(): HTMLElement {
  const screenBox = el('div', { className: 'screen-box' });
  const st = stage(SCREEN_WIDTH, SCREEN_HEIGHT, () =>
    fitScale(screenBox.clientWidth || SCREEN_WIDTH * 4, window.innerHeight * 0.7, SCREEN_WIDTH, SCREEN_HEIGHT),
  );
  screenBox.append(st.box);
  const partsTable = el('table');
  const idle = ALL_ANIMATIONS.find((a) => a.name === 'pose.idle')!;

  function renderParts(frame: PoseFrame): void {
    const a = composerAppearance();
    const rows = petParts(a, frame).map((req) => {
      const sprite = resolvePart(req, LIBRARY);
      const hidden = composer.hidden.has(req.layer);
      const result = hidden ? 'hidden' : sprite ? `drawn: ${sprite.name}` : 'not drawn yet';
      return el('tr', {}, [
        el('td', { textContent: req.layer }),
        el('td', { textContent: req.ids.join(' | ') }),
        el('td', { textContent: req.anchor }),
        el('td', { className: sprite && !hidden ? 'drawn' : 'missing', textContent: result }),
      ]);
    });
    partsTable.replaceChildren(
      el('tr', {}, ['Layer', 'Sprite ids (best first)', 'Anchor', 'Result'].map((t) => el('th', { textContent: t }))),
      ...rows,
    );
  }

  let lastIndex = -1;
  animationTicks.push((now) => {
    const frame = frameAt(idle, 0, now);
    drawPet(st, composerAppearance(), frame, PET_SCREEN_ORIGIN, composer.hidden);
    const i = frameIndex(idle.frames.length, now);
    if (i !== lastIndex) {
      lastIndex = i;
      renderParts(frame);
    }
  });
  const refreshParts = () => (lastIndex = -1);

  const statusBoxes = (Object.keys(composer.statuses) as (keyof VisualStatuses)[]).map((k) =>
    checkbox(k, composer.statuses[k], (v) => {
      composer.statuses[k] = v;
      refreshParts();
    }),
  );
  const layerBoxes = LAYERS.map((l) =>
    checkbox(l, true, (v) => {
      if (v) composer.hidden.delete(l);
      else composer.hidden.add(l);
      refreshParts();
    }),
  );

  const controls = el('div', { className: 'controls' }, [
    el('fieldset', {}, [
      el('legend', { textContent: 'Pet' }),
      el('label', {}, [
        'type',
        select(PET_TYPES.map((t) => [t, t]), composer.petType, (v) => {
          composer.petType = v;
          refreshParts();
        }),
      ]),
      el('label', {}, [
        'age',
        select<AgeStage>(
          [
            ['young', 'young (< 30)'],
            ['adult', 'adult (30–50)'],
            ['old', 'old (> 50)'],
          ],
          composer.ageStage,
          (v) => {
            composer.ageStage = v;
            refreshParts();
          },
        ),
      ]),
      checkbox('in bed', composer.inBed, (v) => {
        composer.inBed = v;
        refreshParts();
      }),
    ]),
    el('fieldset', {}, [el('legend', { textContent: 'Visual statuses (7.2)' }), ...statusBoxes]),
    el('fieldset', {}, [el('legend', { textContent: 'Layers (draw order)' }), ...layerBoxes]),
    partsTable,
  ]);

  return el('section', {}, [
    el('h2', { textContent: 'Composer' }),
    el('p', {
      className: 'muted',
      textContent: `The game screen (${SCREEN_WIDTH}×${SCREEN_HEIGHT}) with the composed pet. Layers whose sprites don't exist yet are skipped (milestone 5).`,
    }),
    el('div', { className: 'composer' }, [screenBox, controls]),
  ]);
}

// ---------- page ----------

function start(root: HTMLElement): void {
  const redrawAll = () => {
    for (const st of stages) applyView(st);
    for (const r of spriteRedraws) r();
  };

  const toolbar = el('div', { className: 'toolbar' }, [
    el('label', {}, [
      'scale',
      select<'auto' | number>(
        [['auto', 'auto'], ...[1, 2, 3, 4, 5, 6, 8, 10].map((n): [number, string] => [n, `${n}×`])],
        view.scale,
        (v) => {
          view.scale = v;
          redrawAll();
        },
      ),
    ]),
    el('label', {}, [
      'background',
      select<Background>(
        [
          ['light', 'light'],
          ['dark', 'dark'],
          ['checker', 'checkerboard'],
        ],
        view.background,
        (v) => {
          view.background = v;
          redrawAll();
        },
      ),
    ]),
    el('label', {}, [
      'sprite recolor',
      select<string>([['none', 'none'], ...Object.keys(RECOLORS).map((n): [string, string] => [n, n])], 'none', (v) => {
        view.recolor = v === 'none' ? null : (v as RecolorName);
        redrawAll();
      }),
    ]),
    checkbox('show anchors', view.anchors, (v) => {
      view.anchors = v;
      redrawAll();
    }),
  ]);

  root.append(
    el('h1', { textContent: 'MataGnocchi: sprite gallery' }),
    el('div', { className: 'muted' }, ['Development only. ', el('a', { href: './', textContent: 'Back to the game' })]),
    toolbar,
    composerSection(),
    animationsSection(),
    spritesSection(),
    paletteSection(),
  );

  window.addEventListener('resize', redrawAll);
  const loop = () => {
    const now = Date.now();
    for (const t of animationTicks) t(now);
    requestAnimationFrame(loop);
  };
  redrawAll();
  loop();
}

const root = document.getElementById('gallery');
if (root) start(root);
