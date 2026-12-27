import { ACTION_IDS, HAIR_STYLES, PET_TYPES, RECIPES } from '../sim/types';
import { plateOffers } from '../sim/actions';
import { createGame } from '../sim/lifecycle';
import { hungerMaxAt } from '../sim/stats';
import type {
  ActionId,
  BarStat,
  CookedDish,
  HairStyle,
  PetType,
  Phase,
  PlateOffer,
  RunningActionId,
} from '../sim/types';
import { frameAt, frameIndex, sceneryOf } from '../render/animation';
import type { Animation, PoseFrame } from '../render/animation';
import { ageTraits, birthdayAppearance, gameFaceAppearance, petRecolor, shownStatuses } from '../render/appearance';
import type { AgeStage, Appearance, GameFace, Look, VisualStatuses } from '../render/appearance';
import { PixelScreen } from '../render/canvas';
import { LAYERS, composeAppearance, petParts, pickAnimation, resolvePart } from '../render/compose';
import type { LayerName } from '../render/compose';
import {
  ART_POSES,
  FAME_LOOKS,
  FRAME_MS,
  PET_SCREEN_ORIGIN,
  PROP_MAX,
  SCREEN_HEIGHT,
  SCREEN_LIGHTS,
  SCREEN_WIDTH,
  STAGE_SCENE,
} from '../render/constants';
import type { IllLook } from '../render/constants';
import { fitScale } from '../render/layout';
import { litEdges } from '../render/light';
import { PALETTE, PALETTE_KEYS, RECOLORS } from '../render/palette';
import type { RecolorName } from '../render/palette';
import { sceneryCommands } from '../render/scenery';
import type { Scenery } from '../render/scenery';
import type { Point, Sprite } from '../render/sprite';
import { ALL_ANIMATIONS, ALL_SCENERIES, ALL_SPRITES, ANIMATIONS, LIBRARY, SCENERIES } from '../render/sprites';
import { TERRACES, drinksParty } from '../render/friends';
import { RESTAURANT_MENUS, restaurantMenu } from '../render/sprites/restaurant';
import { headShakeOffset, isHeadShaking } from '../ui/effects';
import { pieSprite } from '../ui/pie';
import type { BarCaps } from '../ui/bars';
import { BAR_OFFSET, BAR_SEGMENTS, BAR_SEGMENT_STEP, ICON_SIZE, STAGE_SIZE } from '../ui/constants';
import type { Orientation } from '../ui/constants';
import { startCooking } from '../ui/minigame/cooking';
import { gameStarter, stageGame } from '../ui/minigame/game';
import type { StageGame } from '../ui/minigame/game';
import { GUESS_RULES } from '../ui/minigame/guessScene';
import { COOKING_RULES } from '../ui/minigame/kitchenScene';
import { RECIPE_STEPS } from '../ui/minigame/recipes';
import type { KitchenRecipe } from '../ui/minigame/recipes';
import { MATH_RULES } from '../ui/minigame/mathScene';
import { RPS_RULES } from '../ui/minigame/rpsScene';
import { stagePixel } from '../ui/minigame/stage';
import { TTT_RULES } from '../ui/minigame/tttScene';
import { trackPointer } from '../ui/minigame/pointer';
import type { RawPointer } from '../ui/minigame/pointer';
import { barCommands } from '../ui/scene';

// Sprite gallery (spec 7.1): development only. Not part of the production build.

type Background = 'light' | 'dark' | 'checker';
const AUTO_SCALE = 6;

/** Pose previews (animation cards, matrix): room for the biggest prop around the pet. */
const PREVIEW_W = PROP_MAX[0];
const PREVIEW_H = PROP_MAX[1] + 4;
const PREVIEW_ORIGIN: Point = [PROP_MAX[0] / 2, PROP_MAX[1]];
/** Long poses (sub-sequences) only show their first frames in the filmstrip. */
const MAX_FILMSTRIP = 24;
const NO_STATUS: VisualStatuses = {
  depressed: false,
  happy: false,
  blush: false,
  fit: false,
  dirty: false,
  tired: false,
  wired: false,
  ill: null,
};
const DEFAULT_LOOK: Look = { hair: 'crew', mustache: false };

const view = {
  scale: 'auto' as 'auto' | number,
  background: 'checker' as Background,
  anchors: false,
  recolor: null as RecolorName | null,
};

const composer = {
  petType: 'regular' as PetType,
  ageStage: 'young' as AgeStage,
  /** The look rolled for the pet (7.3), shown from the adult stage. */
  hair: DEFAULT_LOOK.hair as HairStyle,
  mustache: DEFAULT_LOOK.mustache,
  /** The pet's fame (milestone 10), for the busking crowd and the sunglasses (`FAME_LOOKS`). */
  fame: 0,
  statuses: {
    depressed: false,
    happy: false,
    blush: false,
    fit: false,
    dirty: false,
    tired: false,
    wired: false,
    ill: null,
  } as VisualStatuses,
  hidden: new Set<LayerName>(),
};

/**
 * The pose player shared by the composer and the matrix: which pose, and the time in it.
 * Playing: the time runs from `anchor` (real time). Paused: it stays at `pausedAt`.
 */
const player = {
  pose: 'pose.idle',
  playing: true,
  anchor: 0,
  pausedAt: 0,
  /** Real time of the last head shake (9.3), or null. */
  shakeAt: null as number | null,
};

function playerTime(now: number): number {
  return player.playing ? now - player.anchor : player.pausedAt;
}

/** What the pet is doing in each pose: the pose list of the picker. */
interface PoseChoice {
  name: string;
  label: string;
  /** The pose it plays, when `name` isn't its name (the evenings with friends, 5.9). */
  pose?: string;
  phase: Phase;
  action: RunningActionId | null;
  /** What it eats of its own cooking (5.3). */
  dish?: CookedDish;
  inBed: boolean;
  /** The pet's Art, for the poses that change with it (`ART_POSES`). */
  art?: number;
  /** When its action started, for the poses that moment picks (the restaurant, 5.9). */
  startedAt?: number;
  /** Played as it is, whatever the state would pick (the hatching, from an effect; plain idle). */
  direct?: boolean;
}
/** An action's Art variants (5.6, 5.8), lowest first, listed under its plain pose. */
function artVariants(id: ActionId): PoseChoice[] {
  if (!(ART_POSES.actions as readonly ActionId[]).includes(id)) return [];
  return [...ART_POSES.fromArt].reverse().map((art) => ({
    name: `pose.${id}.art${art}`,
    label: `${id} (Art ${art}+)`,
    phase: 'alive',
    action: id,
    inBed: false,
    art,
  }));
}

/** The three restaurants (5.9), each with a start that picks it. */
const RESTAURANT_CHOICES: PoseChoice[] = RESTAURANT_MENUS.map((menu) => {
  let startedAt = 0;
  while (restaurantMenu(startedAt) !== menu) startedAt++;
  const label = `restaurant (${menu})`;
  return { name: `pose.restaurant.${menu}`, label, phase: 'alive', action: 'restaurant', inBed: false, startedAt };
});

/** Every plate of every cooked dish (5.3). */
const DISH_CHOICES: PoseChoice[] = RECIPES.flatMap((recipe) =>
  ([1, 2, 3] as const).map((step) => ({
    name: `pose.cookedMeal.${recipe}.${step}`,
    label: `cooked ${recipe} (plate ${step})`,
    phase: 'alive' as const,
    action: 'cookedMeal' as const,
    inBed: false,
    dish: { recipe, step },
  })),
);

/** The evenings with friends (5.9): two on each terrace, with other friends and drinks. */
const DRINKS_CHOICES: PoseChoice[] = TERRACES.flatMap((terrace) => {
  const starts: number[] = [];
  // The terrace doesn't depend on the pet, only who comes does.
  for (let at = 0; starts.length < 2; at++) if (drinksParty(at, 'regular', null).terrace === terrace) starts.push(at);
  return starts.map((startedAt, i) => ({
    name: `pose.drinks.${terrace}.${i + 1}`,
    label: `drinks (${terrace}, evening ${i + 1})`,
    pose: 'pose.drinks',
    phase: 'alive' as const,
    action: 'drinks' as const,
    inBed: false,
    startedAt,
  }));
});

const POSE_CHOICES: PoseChoice[] = [
  // Plain idle as it is (a depressed pet's); the trips as the game plays them from an idle start at 0.
  { name: 'pose.idle', label: 'idle', phase: 'alive', action: null, inBed: false, direct: true },
  { name: 'pose.idle.trip', label: 'idle with side trips (7.1)', phase: 'alive', action: null, inBed: false },
  {
    name: 'pose.idle.sneeze',
    label: 'sneezing, depressed (4.10; on the trips it sneezes at each stop)',
    phase: 'alive',
    action: null,
    inBed: false,
    direct: true,
  },
  { name: 'pose.sleep', label: 'asleep in bed', phase: 'alive', action: null, inBed: true },
  { name: 'pose.sleep.sneeze', label: 'sneezing in bed', phase: 'alive', action: null, inBed: true, direct: true },
  ...ACTION_IDS.flatMap((id) =>
    id === 'restaurant'
      ? RESTAURANT_CHOICES
      : id === 'drinks'
        ? DRINKS_CHOICES
        : [{ name: `pose.${id}`, label: id, phase: 'alive' as const, action: id, inBed: false }, ...artVariants(id)],
  ),
  ...DISH_CHOICES,
  { name: 'pose.egg', label: 'egg (8.1)', phase: 'egg', action: null, inBed: false },
  { name: 'pose.hatch', label: 'hatching (8.1)', phase: 'alive', action: null, inBed: false, direct: true },
  // Played by the UI when a birthday is waiting (8.5), with only the smile and the blush.
  { name: 'pose.birthday', label: 'birthday cake (8.5)', phase: 'alive', action: null, inBed: false, direct: true },
  { name: 'pose.farewell', label: 'farewell (8.2)', phase: 'departed', action: null, inBed: false },
  { name: 'pose.ghost', label: 'grave and ghost (8.3)', phase: 'dead', action: null, inBed: false },
];

/** The situation fields of an appearance for a pose name (any pose not in the list: idle). */
function situation(
  poseName: string,
): Pick<Appearance, 'phase' | 'action' | 'actionStartedAt' | 'inBed' | 'asleep' | 'art' | 'dish'> {
  const choice = POSE_CHOICES.find((c) => c.name === poseName);
  const action = choice?.action ?? null;
  const inBed = choice?.inBed ?? false;
  const phase = choice?.phase ?? 'alive';
  return {
    phase,
    action,
    actionStartedAt: action ? (choice?.startedAt ?? 0) : null,
    inBed,
    asleep: inBed || action === 'powerNap',
    art: choice?.art ?? 0,
    dish: choice?.dish,
  };
}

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
    hair: null,
    mustache: false,
    cane: false,
    statuses: {
      depressed: false,
      happy: false,
      blush: false,
      fit: false,
      dirty: false,
      tired: false,
      wired: false,
      ill: null,
    },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
  };
}

/** A pet of this type, age, statuses and look, doing what `poseName` shows. */
function petAppearance(
  petType: PetType,
  ageStage: AgeStage,
  statuses: VisualStatuses,
  poseName: string,
  look: Look = DEFAULT_LOOK,
  shaking = false,
): Appearance {
  const shown = { ...shownStatuses(situation(poseName).phase, statuses) };
  const a: Appearance = {
    ...baseAppearance(),
    petType,
    recolor: petRecolor(petType, shown.ill),
    ageStage,
    ...ageTraits(ageStage, statuses.fit, look),
    ...situation(poseName),
    statuses: shown,
    shaking,
  };
  return poseName === 'pose.birthday' ? birthdayAppearance(a) : a;
}

function composerAppearance(now: number): Appearance {
  const look = { hair: composer.hair, mustache: composer.mustache };
  const shaking = isHeadShaking(player.shakeAt, now);
  const a = petAppearance(composer.petType, composer.ageStage, composer.statuses, player.pose, look, shaking);
  return { ...a, fame: composer.fame };
}

/** The pose actually played for an appearance (idle when its pose isn't drawn yet). */
function playedAnimation(a: Appearance): Animation {
  const direct = POSE_CHOICES.find((c) => c.name === player.pose && c.direct);
  return (direct && ANIMATIONS.get(direct.name)) || pickAnimation(a, ANIMATIONS).animation;
}

function drawPet(
  st: Stage,
  a: Appearance,
  frame: PoseFrame,
  origin: Point,
  options: { hidden?: Set<LayerName>; shift?: Point } = {},
): void {
  st.screen.clear();
  st.screen.draw(composeAppearance(a, frame, LIBRARY, origin, options));
}

/**
 * Everything the game screen shows for a pose at `elapsedMs`: its scenery behind, the pet with
 * its props, its scenery in front (src/ui/scene.ts draws the same, plus the bars on top).
 */
function drawScene(
  st: Stage,
  a: Appearance,
  anim: Animation,
  elapsedMs: number,
  options: { hidden?: Set<LayerName>; shift?: Point } = {},
): void {
  const frame = frameAt(anim, 0, elapsedMs);
  const name = sceneryOf(anim, frame);
  const scenery: Scenery | undefined = name ? SCENERIES.get(name) : undefined;
  st.screen.clear();
  if (scenery) st.screen.draw(sceneryCommands(scenery, 'back', elapsedMs, LIBRARY));
  const pet = composeAppearance(a, frame, LIBRARY, PET_SCREEN_ORIGIN, options);
  st.screen.draw(pet);
  if (scenery) st.screen.draw(sceneryCommands(scenery, 'front', elapsedMs, LIBRARY));
  if (frame.light) {
    st.screen.multiply(SCREEN_LIGHTS[frame.light].filter);
    st.screen.drawSprite(litEdges(pet, LIBRARY.get(scenery?.lit ?? '') ?? null, frame.light), 0, 0);
  }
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
      textContent: `${name}: ${Object.entries(map)
        .map(([from, to]) => `${from} → ${to}`)
        .join(', ')}`,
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
  [
    'UI icons, bar segments and font (9)',
    (n) => n.startsWith('icon.') || n.startsWith('bar.') || n.startsWith('font.'),
  ],
  [
    'Egg, hatching, grave and ghost (8.1, 8.3; never palette-swapped)',
    (n) => n === 'egg' || n.startsWith('egg.') || ['fx.pop', 'grave', 'ghost'].includes(n),
  ],
  [
    'Statuses (7.2), type traits (6), age traits (7.3)',
    (n) =>
      n.startsWith('status.') || n.startsWith('trait.') || ['mouth.smile', 'cheeks.round', 'cheeks.hollow'].includes(n),
  ],
  ['Props (never palette-swapped)', (n) => n.startsWith('prop.')],
  [
    'Board games stage (milestone 11; never palette-swapped)',
    (n) => /^(boardGames|ticTacToe|digits|numberGuessing|mentalMath)\./.test(n),
  ],
  ['Scenery (never palette-swapped)', (n) => n.startsWith('scenery.')],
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
    el(
      'div',
      { className: 'grid' },
      [1, 0.75, 0.5, 0.25, 0.05, 0].map((f) => spriteCard(pieSprite(f))),
    ),
  ]);
}

/** Capped bars (9.1, 9.2): a hard cap hides the segments above it, a conditional one greys them. */
const CAPPED_BARS: { title: string; stat: BarStat; caps: BarCaps; values: number[] }[] = [
  { title: 'Energy, Happiness ≥ 2: cap 5', stat: 'energy', caps: { hard: 5 }, values: [5, 3.5] },
  { title: 'Energy, Happiness 1.5: cap 4.5', stat: 'energy', caps: { hard: 4.5 }, values: [4.5, 4, 2] },
  { title: 'Energy, Happiness 1: cap 4', stat: 'energy', caps: { hard: 4 }, values: [4, 1.5] },
  { title: 'Energy, Happiness 0.5: cap 3.5', stat: 'energy', caps: { hard: 3.5 }, values: [3.5, 3, 0] },
  { title: 'Energy, Happiness 0: cap 3', stat: 'energy', caps: { hard: 3 }, values: [3, 0.5] },
  { title: 'Anorexic Hunger, Happiness ≤ 2: cap 2', stat: 'hunger', caps: { hard: 2 }, values: [2, 1.5] },
  { title: 'Anorexic Hunger, Happiness 2.5 / 4.5', stat: 'hunger', caps: { hard: 2.5 }, values: [2.5, 1] },
  { title: '', stat: 'hunger', caps: { hard: 4.5 }, values: [4.5, 3] },
  { title: 'Depressive Happiness: cap 3', stat: 'happiness', caps: { soft: 3 }, values: [0.5, 2.5, 3, 3.5, 4.5] },
  { title: 'Hyperphagic Happiness: cap 4', stat: 'happiness', caps: { soft: 4 }, values: [2, 3.5, 4, 4.5, 5] },
];

function cappedBarsSection(): HTMLElement {
  const width = BAR_OFFSET[0] + (BAR_SEGMENTS - 1) * BAR_SEGMENT_STEP + 6;
  const card = (stat: BarStat, caps: BarCaps, value: number) => {
    const st = stage(width, ICON_SIZE);
    const redraw = () => {
      st.screen.clear();
      st.screen.draw(barCommands(stat, value, 0, 0, caps));
    };
    spriteRedraws.push(redraw);
    redraw();
    return el('div', { className: 'card' }, [st.box, el('div', { className: 'caption', textContent: `${value}` })]);
  };
  return el('section', {}, [
    el('h2', { textContent: 'Capped bars (9.1, 9.2)' }),
    el('p', {
      className: 'muted',
      textContent:
        'Hard caps (Energy by Happiness, the anorexic Hunger): the segments above the cap are not drawn, a cap at x.5 ends ' +
        'with a half-wide segment. Conditional caps (the depressive and hyperphagic Happiness gains): the empty part above ' +
        'the cap is grey.',
    }),
    ...CAPPED_BARS.flatMap(({ title, stat, caps, values }) => [
      ...(title ? [el('h3', { textContent: title })] : []),
      el(
        'div',
        { className: 'grid' },
        values.map((v) => card(stat, caps, v)),
      ),
    ]),
  ]);
}

const animationTicks: ((now: number) => void)[] = [];

/** A pose with its props, the regular pet, playing on its own; a filmstrip of every frame below. */
function animationCard(anim: Animation): HTMLElement {
  const a = petAppearance('regular', 'young', { ...NO_STATUS }, anim.name);
  const live = stage(PREVIEW_W, PREVIEW_H);
  const counter = el('div', { className: 'caption' });
  const long = anim.frames.length > MAX_FILMSTRIP;
  // Its sceneries: the animation's, or each frame's (the farewell changes place).
  const sceneries = [...new Set(anim.frames.map((f) => sceneryOf(anim, f)).filter((n) => n !== undefined))];
  const strip = anim.frames.slice(0, MAX_FILMSTRIP).map((frame, i) => {
    const st = stage(PREVIEW_W, PREVIEW_H, () => 2);
    spriteRedraws.push(() => drawPet(st, a, frame, PREVIEW_ORIGIN));
    drawPet(st, a, frame, PREVIEW_ORIGIN);
    return el('div', {}, [st.box, el('div', { className: 'caption', textContent: `frame ${i}` })]);
  });
  animationTicks.push((now) => {
    drawPet(live, a, frameAt(anim, 0, now), PREVIEW_ORIGIN);
    counter.textContent = `frame ${frameIndex(anim.frames.length, now)} / ${anim.frames.length}, ${FRAME_MS} ms each`;
  });
  return el('div', { className: 'card' }, [
    el('div', {
      className: 'title',
      textContent: `${anim.name}${sceneries.length ? ` (scenery: ${sceneries.join(', ')})` : ''}`,
    }),
    live.box,
    counter,
    el('div', { className: 'filmstrip' }, strip),
    ...(long ? [el('div', { className: 'caption', textContent: `first ${MAX_FILMSTRIP} frames only` })] : []),
  ]);
}

function animationsSection(): HTMLElement {
  return el('section', {}, [
    el('h2', { textContent: `Animations (${ALL_ANIMATIONS.length})` }),
    el('p', {
      className: 'muted',
      textContent: 'Each pose with its props, on the regular pet. The composer plays them with any look and scenery.',
    }),
    el('div', { className: 'grid' }, ALL_ANIMATIONS.map(animationCard)),
  ]);
}

/** The pose player's controls: pose picker, play/pause, time scrubber, head shake. */
function playerControls(onChange: () => void): { box: HTMLElement; tick: (now: number) => void } {
  const scrub = el('input', { type: 'range', min: '0', step: String(FRAME_MS), value: '0' });
  const time = el('span', { className: 'muted' });
  const note = el('div', { className: 'muted' });
  const playButton = el('button', { textContent: 'pause' });

  const setTime = (t: number, now: number) => {
    if (player.playing) player.anchor = now - t;
    else player.pausedAt = t;
  };
  playButton.onclick = () => {
    const now = Date.now();
    const t = playerTime(now);
    player.playing = !player.playing;
    setTime(t, now);
    playButton.textContent = player.playing ? 'pause' : 'play';
  };
  // Scrubbing pauses the player on the chosen frame.
  scrub.oninput = () => {
    player.playing = false;
    player.pausedAt = Number(scrub.value);
    playButton.textContent = 'play';
  };
  const shake = el('button', { textContent: 'head shake' });
  shake.onclick = () => (player.shakeAt = Date.now());

  const picker = select<string>(
    POSE_CHOICES.map((c) => [c.name, `${c.label}${ANIMATIONS.has(c.pose ?? c.name) ? '' : ' (not drawn yet)'}`]),
    player.pose,
    (v) => {
      player.pose = v;
      setTime(0, Date.now());
      onChange();
    },
  );

  const tick = (now: number) => {
    const anim = playedAnimation(composerAppearance(now));
    const cycle = anim.frames.length * FRAME_MS;
    const t = playerTime(now);
    scrub.max = String(cycle - FRAME_MS);
    scrub.value = String(Math.max(0, t) % cycle);
    time.textContent = `${(t / 1000).toFixed(1)} s · frame ${frameIndex(anim.frames.length, t)} / ${anim.frames.length}`;
    const pose = POSE_CHOICES.find((c) => c.name === player.pose)?.pose ?? player.pose;
    note.textContent = anim.name === pose ? '' : `${pose} isn't drawn yet: showing ${anim.name} (as the game does).`;
  };
  const box = el('fieldset', {}, [
    el('legend', { textContent: 'Pose player (time from the pose start, ×1)' }),
    el('label', {}, ['pose', picker]),
    playButton,
    shake,
    el('div', {}, [scrub, ' ', time]),
    note,
  ]);
  return { box, tick };
}

function composerSection(): HTMLElement {
  const screenBox = el('div', { className: 'screen-box' });
  const st = stage(SCREEN_WIDTH, SCREEN_HEIGHT, () =>
    fitScale(screenBox.clientWidth || SCREEN_WIDTH * 4, window.innerHeight * 0.7, SCREEN_WIDTH, SCREEN_HEIGHT),
  );
  screenBox.append(st.box);
  const partsTable = el('table');

  function renderParts(a: Appearance, frame: PoseFrame): void {
    const rows = petParts(a, frame).map((req) => {
      const sprite = resolvePart(req, LIBRARY);
      const hidden = composer.hidden.has(req.layer);
      const result = hidden ? 'hidden' : sprite ? `drawn: ${sprite.name}` : 'not drawn yet';
      return el('tr', {}, [
        el('td', { textContent: req.slot ? `${req.layer} (${req.slot})` : req.layer }),
        el('td', { textContent: req.ids.join(' | ') }),
        el('td', { textContent: req.anchor }),
        el('td', { className: sprite && !hidden ? 'drawn' : 'missing', textContent: result }),
      ]);
    });
    const hides = frame.hides?.length
      ? [
          el('tr', {}, [
            el('td', {
              colSpan: 4,
              className: 'missing',
              textContent: `hidden by this frame: ${frame.hides.join(', ')}`,
            }),
          ]),
        ]
      : [];
    partsTable.replaceChildren(
      el(
        'tr',
        {},
        ['Layer (slot)', 'Sprite ids (best first)', 'Anchor', 'Result'].map((t) => el('th', { textContent: t })),
      ),
      ...rows,
      ...hides,
    );
  }

  let lastKey = '';
  const refreshParts = () => (lastKey = '');
  const playerUi = playerControls(refreshParts);
  animationTicks.push((now) => {
    const a = composerAppearance(now);
    const anim = playedAnimation(a);
    const t = playerTime(now);
    drawScene(st, a, anim, t, { hidden: composer.hidden, shift: [headShakeOffset(player.shakeAt, now), 0] });
    playerUi.tick(now);
    const key = `${anim.name}:${frameIndex(anim.frames.length, t)}:${a.shaking}`;
    if (key !== lastKey) {
      lastKey = key;
      renderParts(a, frameAt(anim, 0, t));
    }
  });

  type Checked = Exclude<keyof VisualStatuses, 'ill'>;
  const statusBoxes = (Object.keys(composer.statuses) as (keyof VisualStatuses)[])
    .filter((k): k is Checked => k !== 'ill')
    .map((k) =>
      checkbox(k, composer.statuses[k], (v) => {
        composer.statuses[k] = v;
        refreshParts();
      }),
    );
  const illness = select<'healthy' | IllLook>(
    [
      ['healthy', 'not ill'],
      ['green', 'ill: green'],
      ['fever', 'ill: fever'],
    ],
    'healthy',
    (v) => {
      composer.statuses.ill = v === 'healthy' ? null : v;
      refreshParts();
    },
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
        select(
          PET_TYPES.map((t) => [t, t]),
          composer.petType,
          (v) => {
            composer.petType = v;
            refreshParts();
          },
        ),
      ]),
      el('label', {}, [
        'age',
        select<AgeStage>(
          [
            ['young', 'young (< 20)'],
            ['adult', 'adult (20–50)'],
            ['old', 'old (> 50)'],
          ],
          composer.ageStage,
          (v) => {
            composer.ageStage = v;
            refreshParts();
          },
        ),
      ]),
      el('label', {}, [
        'haircut (from 20)',
        select(
          HAIR_STYLES.map((h) => [h, h]),
          composer.hair,
          (v) => {
            composer.hair = v;
            refreshParts();
          },
        ),
      ]),
      checkbox('rare mustache (from 20)', composer.mustache, (v) => {
        composer.mustache = v;
        refreshParts();
      }),
      el('label', {}, [
        'fame',
        select<number>(
          [
            [0, '0'],
            [FAME_LOOKS.panelsFrom, `${FAME_LOOKS.panelsFrom} (streams with the ring light and the panels)`],
            [FAME_LOOKS.crowdFrom, `${FAME_LOOKS.crowdFrom} (the busking crowd notices it)`],
            [FAME_LOOKS.studioFrom, `${FAME_LOOKS.studioFrom} (streams in the studio)`],
            [FAME_LOOKS.sunglassesFrom, `${FAME_LOOKS.sunglassesFrom} (sunglasses at the restaurant and the drinks)`],
          ],
          composer.fame,
          (v) => {
            composer.fame = v;
            refreshParts();
          },
        ),
      ]),
    ]),
    playerUi.box,
    el('fieldset', {}, [el('legend', { textContent: 'Visual statuses (7.2)' }), ...statusBoxes, illness]),
    el('fieldset', {}, [el('legend', { textContent: 'Layers (draw order)' }), ...layerBoxes]),
    partsTable,
  ]);

  return el('section', {}, [
    el('h2', { textContent: 'Composer' }),
    el('p', {
      className: 'muted',
      textContent: `The game screen (${SCREEN_WIDTH}×${SCREEN_HEIGHT}) with the composed pet, its props and its scenery. Sprites that don't exist yet are skipped, as in the game. The head shake moves the pet and what it holds, not the furniture.`,
    }),
    el('div', { className: 'composer' }, [screenBox, controls]),
  ]);
}

/** Looks the matrix compares, one column each (the pet type is the row). */
const MATRIX_PRESETS: { label: string; ageStage: AgeStage; statuses: Partial<VisualStatuses>; look?: Look }[] = [
  { label: 'plain', ageStage: 'young', statuses: {} },
  {
    label: 'all statuses',
    ageStage: 'young',
    statuses: {
      depressed: true,
      happy: true,
      blush: true,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    },
  },
  {
    label: 'happy, adult (side sweep)',
    ageStage: 'adult',
    statuses: { happy: true, blush: true },
    look: { hair: 'sideSweep', mustache: false },
  },
  {
    label: 'blushing, adult (side ponytail, mustache)',
    ageStage: 'adult',
    statuses: { blush: true },
    look: { hair: 'sidePonytail', mustache: true },
  },
  { label: 'depressed, dirty, tired', ageStage: 'young', statuses: { depressed: true, dirty: true, tired: true } },
  {
    label: 'wired, tired, adult (bob, mustache)',
    ageStage: 'adult',
    statuses: { wired: true, tired: true },
    look: { hair: 'bob', mustache: true },
  },
  {
    label: 'ill: green, adult (side part)',
    ageStage: 'adult',
    statuses: { ill: 'green' },
    look: { hair: 'sidePart', mustache: false },
  },
  {
    label: 'ill: fever, depressed, tired, adult (top bun, mustache)',
    ageStage: 'adult',
    statuses: { ill: 'fever', depressed: true, tired: true },
    look: { hair: 'topBun', mustache: true },
  },
  { label: 'old (spikes, cane)', ageStage: 'old', statuses: {}, look: { hair: 'spikes', mustache: false } },
  {
    label: 'old, fit (top bun, no cane)',
    ageStage: 'old',
    statuses: { fit: true },
    look: { hair: 'topBun', mustache: false },
  },
];

/**
 * Every pet type × a few looks, at the pose and time of the pose player, to check trait and
 * status combinations (glasses + dark circles + reading, béret + bath towel...).
 */
function matrixSection(): HTMLElement {
  const cells: { st: Stage; type: PetType; preset: (typeof MATRIX_PRESETS)[number] }[] = [];
  const header = el('tr', {}, [el('th'), ...MATRIX_PRESETS.map((p) => el('th', { textContent: p.label }))]);
  const rows = PET_TYPES.map((type) =>
    el('tr', {}, [
      el('th', { textContent: type }),
      ...MATRIX_PRESETS.map((preset) => {
        const st = stage(PREVIEW_W, PREVIEW_H, () => 2);
        cells.push({ st, type, preset });
        return el('td', {}, [st.box]);
      }),
    ]),
  );
  let lastKey = '';
  spriteRedraws.push(() => (lastKey = ''));
  animationTicks.push((now) => {
    const t = playerTime(now);
    const shift: Point = [headShakeOffset(player.shakeAt, now), 0];
    const key = `${player.pose}:${Math.floor(t / FRAME_MS)}:${shift[0]}`;
    if (key === lastKey) return;
    lastKey = key;
    for (const { st, type, preset } of cells) {
      const statuses = { ...NO_STATUS, ...preset.statuses };
      const a = petAppearance(
        type,
        preset.ageStage,
        statuses,
        player.pose,
        preset.look,
        isHeadShaking(player.shakeAt, now),
      );
      const anim = playedAnimation(a);
      drawPet(st, a, frameAt(anim, 0, t), PREVIEW_ORIGIN, { shift });
    }
  });
  return el('section', {}, [
    el('h2', { textContent: 'Combinations' }),
    el('p', {
      className: 'muted',
      textContent:
        'Every type (depressive: pale swap) × a few looks, at the pose and time of the pose player above. Props are drawn, scenery is not.',
    }),
    el('div', { className: 'stage-table' }, [el('table', { className: 'matrix' }, [header, ...rows])]),
  ]);
}

/** Each scenery playing on the game screen, with the idle pet between its back and front. */
function scenerySection(): HTMLElement {
  const idle = ANIMATIONS.get('pose.idle')!;
  const cards = ALL_SCENERIES.map((scenery) => {
    const st = stage(SCREEN_WIDTH, SCREEN_HEIGHT, () => 3);
    const a = baseAppearance();
    animationTicks.push((now) => {
      st.screen.clear();
      st.screen.draw(sceneryCommands(scenery, 'back', now, LIBRARY));
      st.screen.draw(composeAppearance(a, frameAt(idle, 0, now), LIBRARY, PET_SCREEN_ORIGIN));
      st.screen.draw(sceneryCommands(scenery, 'front', now, LIBRARY));
    });
    const scrolling = scenery.layers.filter((l) => (l.pxPerFrame ?? 0) > 0);
    return el('div', { className: 'card' }, [
      el('div', { className: 'title', textContent: scenery.name }),
      st.box,
      el('div', {
        className: 'caption',
        textContent: `${scenery.layers.length} layers, ${scrolling.length} scrolling (${scrolling
          .map((l) => `${l.depth} ${l.pxPerFrame} px / frame, loop ${l.loopWidth} px`)
          .join('; ')})`,
      }),
    ]);
  });
  return el('section', {}, [
    el('h2', { textContent: `Scenery (${ALL_SCENERIES.length})` }),
    cards.length
      ? el('div', { className: 'grid' }, cards)
      : el('p', {
          className: 'muted',
          textContent: 'No scenery yet (milestone 5: park in 5e, busking in 5f, supermarket in 5g).',
        }),
  ]);
}

/** The board games (milestone 11): the stage in both orientations, playable, the game faces and the reactions. */
function boardGamesSection(): HTMLElement {
  const ORIENTATIONS: readonly Orientation[] = ['upright', 'sideways'];
  const FACES: readonly GameFace[] = ['neutral', 'depressed', 'happy', 'tired', 'wired'];
  const ILLS: readonly (IllLook | null)[] = [null, 'green', 'fever'];
  const GAMES = {
    rockPaperScissors: { name: 'rock paper scissors', start: gameStarter(RPS_RULES), keys: '1-3, the arrows' },
    ticTacToe: { name: 'tic tac toe', start: gameStarter(TTT_RULES), keys: '1-9, the arrows' },
    numberGuessing: { name: 'number guessing', start: gameStarter(GUESS_RULES), keys: '1-9, 0 for 10, the arrows' },
    mentalMath: { name: 'mental math', start: gameStarter(MATH_RULES), keys: 'the arrows' },
    cooking: {
      name: 'cooking',
      start: (seed: number, now: number) =>
        stageGame(COOKING_RULES, startCooking(seed, now, settingsOffers(), settings.recipe)),
      keys: 'Enter, left and right',
    },
  };
  /** What the plates give and cost at this age, with this money (5.3). */
  const settingsOffers = (): PlateOffer[] => {
    const s = createGame(1, 0);
    s.birthdaysCelebrated = settings.adult ? 1 : 0;
    s.stats.money = settings.money;
    return plateOffers(s);
  };
  type GameId = keyof typeof GAMES;
  const settings = {
    game: 'rockPaperScissors' as GameId,
    recipe: 'spaghetti' as KitchenRecipe,
    petType: 'regular' as PetType,
    mustache: false,
    ill: null as IllLook | null,
    seed: 1,
    solution: false,
    adult: false,
    hunger: 1,
    money: 5,
  };
  const newGame = () => GAMES[settings.game].start(settings.seed, Date.now());
  let game = newGame();
  let cancelled = false;
  const played = (next: StageGame | 'cancel') => {
    if (next === 'cancel') cancelled = true;
    else game = next;
  };
  const status = el('div', { className: 'caption' });
  const ending = (now: number): string => {
    const over = game.over(now);
    return over === null ? 'playing' : typeof over === 'string' ? over : `eats the ${over.recipe}, step ${over.step}`;
  };

  const look = (petType: PetType = settings.petType, ill: IllLook | null = settings.ill): Appearance => ({
    ...baseAppearance(),
    petType,
    recolor: petRecolor(petType, ill),
    ageStage: settings.mustache ? 'adult' : 'young',
    hair: settings.mustache ? 'sidePart' : null,
    mustache: settings.mustache,
    statuses: { ...NO_STATUS, ill },
  });
  const restart = () => {
    game = newGame();
    cancelled = false;
  };

  // The keys (decision 14): 1-3, the arrows and Enter or Space play; Escape or Backspace cancels. Not while typing in a field.
  document.addEventListener('keydown', (e) => {
    if (cancelled || (e.target instanceof HTMLElement && e.target.closest('input, select, textarea'))) return;
    if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();
      cancelled = true;
      return;
    }
    const next = game.key(e.key, Date.now());
    if (next !== game) e.preventDefault();
    played(next);
  });

  // The stage, both orientations side by side, sharing one game.
  const stageCards = ORIENTATIONS.map((orientation) => {
    const [width, height] = STAGE_SIZE[orientation];
    const st = stage(width, height, () => 3);
    const { canvas } = st.screen;
    canvas.style.touchAction = 'none';
    let held: number | null = null;
    const pointer = (kind: RawPointer['kind']) => (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const layout = { orientation, width, height, scale: rect.width / width };
      const [x, y] = [e.clientX - rect.left, e.clientY - rect.top];
      const raw = { kind, id: e.pointerId, primary: e.isPrimary, button: e.button, buttons: e.buttons, x, y };
      const { held: now, input } = trackPointer(held, raw, layout);
      held = now;
      if (cancelled || input?.kind === 'key') return;
      if (input?.kind === 'down') {
        canvas.setPointerCapture(e.pointerId);
        played(game.tap(layout, input.x, input.y, Date.now()));
      } else if (input) played(game.hold(layout, input, Date.now()));
      if (!cancelled && kind !== 'cancel') played(game.hover(layout, stagePixel(layout, x, y), Date.now()));
    };
    canvas.addEventListener('pointerdown', pointer('down'));
    canvas.addEventListener('pointermove', pointer('move'));
    canvas.addEventListener('pointerup', pointer('up'));
    canvas.addEventListener('pointercancel', pointer('cancel'));
    canvas.addEventListener('lostpointercapture', pointer('cancel'));
    animationTicks.push((now) => {
      st.screen.clear(PALETTE[STAGE_SCENE.fill].hex);
      const max = hungerMaxAt(settings.petType, 0);
      st.screen.draw(
        game.commands({
          layout: { orientation, width, height, scale: 3 },
          pet: look(),
          realNow: now,
          hunger: { value: Math.min(settings.hunger, max), max },
        }),
      );
      if (orientation === 'upright')
        status.textContent = cancelled
          ? 'Cancelled (Back was tapped). Press Play to start again.'
          : `${ending(now)}${settings.solution ? `, solution: ${game.solution(now)}` : ''}`;
    });
    return el('div', { className: 'card' }, [el('div', { className: 'title', textContent: orientation }), st.box]);
  });

  // The faces: every type × illness, the five faces side by side on the standing pose.
  const stand = ANIMATIONS.get('pose.boardGames.stand')!.frames[0]!;
  const CELL = 40;
  const faceRows = PET_TYPES.flatMap((petType) =>
    ILLS.map((ill) => {
      const st = stage(CELL * FACES.length, 44, () => 3);
      spriteRedraws.push(() => {
        st.screen.clear();
        FACES.forEach((face, i) => {
          st.screen.draw(
            composeAppearance(gameFaceAppearance(look(petType, ill), face), stand, LIBRARY, [i * CELL + 20, 38]),
          );
        });
      });
      return el('tr', {}, [el('td', { textContent: `${petType}${ill ? `, ${ill}` : ''}` }), el('td', {}, [st.box])]);
    }),
  );

  // The reactions, looping, for the look picked above.
  const reactions = (['happy', 'sad'] as const).map((reaction) => {
    const anim = ANIMATIONS.get(`pose.boardGames.${reaction}`)!;
    const st = stage(64, 52, () => 4);
    animationTicks.push((now) => {
      st.screen.clear();
      st.screen.draw(composeAppearance(gameFaceAppearance(look(), null), frameAt(anim, 0, now), LIBRARY, [32, 46]));
    });
    return el('div', { className: 'card' }, [el('div', { className: 'title', textContent: anim.name }), st.box]);
  });

  const redrawFaces = () => {
    for (const r of spriteRedraws) r();
  };
  const seedInput = el('input', { type: 'number', value: String(settings.seed), min: '0' });
  seedInput.onchange = () => {
    settings.seed = Math.max(0, Math.floor(Number(seedInput.value) || 0));
  };
  const playButton = el('button', { textContent: 'Play' });
  playButton.onclick = restart;
  const controls = el('div', { className: 'toolbar' }, [
    el('label', {}, [
      'game',
      select<GameId>(
        (Object.keys(GAMES) as GameId[]).map((id): [GameId, string] => [id, `${GAMES[id].name} (${GAMES[id].keys})`]),
        settings.game,
        (v) => {
          settings.game = v;
          restart();
        },
      ),
    ]),
    el('label', {}, [
      'pet type',
      select<PetType>(
        PET_TYPES.map((t): [PetType, string] => [t, t]),
        settings.petType,
        (v) => {
          settings.petType = v;
        },
      ),
    ]),
    checkbox('mustache (and a haircut)', settings.mustache, (v) => {
      settings.mustache = v;
      redrawFaces();
    }),
    el('label', {}, [
      'illness',
      select<string>(
        [
          ['none', 'none'],
          ['green', 'green'],
          ['fever', 'fever'],
        ],
        'none',
        (v) => {
          settings.ill = v === 'none' ? null : (v as IllLook);
        },
      ),
    ]),
    el('label', {}, ['seed', seedInput]),
    playButton,
    el('label', {}, [
      'cooking: recipe',
      select<KitchenRecipe>(
        (Object.keys(RECIPE_STEPS) as KitchenRecipe[]).map((r): [KitchenRecipe, string] => [r, r]),
        settings.recipe,
        (v) => {
          settings.recipe = v;
          restart();
        },
      ),
    ]),
    checkbox('cooking: adult prices', settings.adult, (v) => {
      settings.adult = v;
      restart();
    }),
    el('label', {}, [
      'cooking: Hunger',
      select<string>(
        [0, 0.5, 1, 2, 3, 4, 5].map((n): [string, string] => [String(n), String(n)]),
        String(settings.hunger),
        (v) => {
          settings.hunger = Number(v);
        },
      ),
    ]),
    el('label', {}, [
      'cooking: coins',
      select<string>(
        [1, 2, 5].map((n): [string, string] => [String(n), String(n)]),
        String(settings.money),
        (v) => {
          settings.money = Number(v);
          restart();
        },
      ),
    ]),
    checkbox('show the solution', settings.solution, (v) => {
      settings.solution = v;
    }),
  ]);

  return el('section', {}, [
    el('h2', { textContent: 'Board games (milestone 11) and cooking (milestone 12)' }),
    el('p', {
      className: 'muted',
      textContent:
        'The board games on the minigame stage: tap what blinks, or use the keys of each game with Enter or Space; the Back button, Escape or Backspace cancels. In the kitchen, drag what blinks onto its target, or rub back and forth. Choosing a game starts it. Both orientations play the same game.',
    }),
    controls,
    el('div', { className: 'grid' }, stageCards),
    status,
    el('h3', { textContent: 'The reactions (2 s each)' }),
    el('div', { className: 'grid' }, reactions),
    el('h3', { textContent: 'The game faces: neutral, depressed, happy, tired, wired' }),
    el('div', { className: 'stage-table' }, [el('table', { className: 'matrix' }, faceRows)]),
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
    boardGamesSection(),
    composerSection(),
    matrixSection(),
    animationsSection(),
    scenerySection(),
    cappedBarsSection(),
    spritesSection(),
    paletteSection(),
  );

  player.anchor = Date.now();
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
