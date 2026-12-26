import type { Animation, PoseFrame, PropAnchor, Slot } from './animation';
import type { Appearance } from './appearance';
import type { CookedDish, RunningActionId } from '../sim/types';
import { ART_POSES, FAME_LOOKS, SHAKE_CROSS_BESIDE_SULK_LINES } from './constants';
import { RECOLORS } from './palette';
import type { Recolor } from './palette';
import { mirrorAround, mirrorSprite, turnAround, turnSprite } from './sprite';
import type { AnchorName, Point, Sprite, SpriteLibrary, Turn } from './sprite';
import { drinksPose } from './sprites/drinks';
import { restaurantMenu } from './sprites/restaurant';

/**
 * Layers, in draw order (spec 7.1). Action props are split in two: propBack is drawn behind the
 * pet (bed, gaming chair, back of the pot), propFront in front of it (Zzz, front of the pot).
 * `front` goes over the face, haircut and type traits but under the statuses: arms raised in front
 * of the head, and props worn on it (the bath towel). The statuses, the sulk lines included, are
 * part of the pet: a prop in front of it (furniture, the doors) covers them like the rest of it.
 */
export const LAYERS = [
  'propBack',
  'body',
  'eyes',
  'mouth',
  'cheeks',
  'ageTrait',
  'typeTrait',
  'front',
  'status',
  'propFront',
] as const;
export type LayerName = (typeof LAYERS)[number];

/** Layers that belong to the pet itself: the pet's palette swap applies to them, not to props. */
const PET_LAYERS: ReadonlySet<LayerName> = new Set(LAYERS.filter((l) => l !== 'propBack' && l !== 'propFront'));
/** A pet part (palette-swapped, turned when lying down), not a prop, whatever its layer. */
const isPetPart = (req: PartRequest) => !req.prop && PET_LAYERS.has(req.layer);
/** A body part: it provides the anchors. */
const isBodyPart = (req: PartRequest) => !req.prop && (req.layer === 'body' || req.layer === 'front') && !req.slot;

/** A sprite the pet wants drawn: the first id found in the library, attached to an anchor. */
export interface PartRequest {
  layer: LayerName;
  /** Candidates, best first (for example a fit variant, then the normal one). */
  ids: readonly string[];
  /**
   * Body anchor to attach the sprite's origin to, `origin` for the pet origin, or `ground` for
   * the pet's place on the screen, which the frame offset and the head shake don't move.
   */
  anchor: PropAnchor;
  offset?: Point;
  /** The part this request draws, so a pose can hide it (`PoseFrame.hides`). Body and props have none. */
  slot?: Slot;
  /** A prop: never palette-swapped, and stays upright when the pet lies down, whatever its layer. */
  prop?: boolean;
  /**
   * A pet part that stays upright when the pet lies down (the sulk lines): placed like a prop, at
   * the turned anchor plus the offset in screen directions. Still palette-swapped.
   */
  upright?: boolean;
}

export interface DrawCommand {
  layer: LayerName;
  sprite: Sprite;
  /** Top-left corner, in screen pixels. */
  x: number;
  y: number;
  recolor: Recolor | null;
}

/**
 * Every sprite this appearance asks for at this pose frame, in any order. Missing sprites are
 * skipped by composePet, so adding a sprite with one of these ids is enough to make it appear.
 *
 * - Body: the frame's parts, with a `.fit` variant first when fit. A body part marked `prop` (the
 *   guitar, the book) is a prop drawn in that order, between the parts.
 * - Face, traits, statuses: one request per slot. In a side-view frame they ask for `<id>.side`
 *   only (a part with no side sprite is hidden, never drawn facing front). The frame's `hides`
 *   drop slots (the cane while both hands are busy). The sulk lines are the exception: one sprite
 *   for every view, last on the status layer, upright when the pet lies down.
 * - Props: the frame's own props (the bed and Zzz belong to the sleeping pose).
 *
 * A frame with no body parts draws only its props: the egg, the hatching pop, the grave and the
 * ghost (8.1, 8.3), where the pet isn't there.
 */
export function petParts(a: Appearance, frame: PoseFrame): PartRequest[] {
  if (frame.body.length === 0) return frameProps(a, frame);

  const { statuses: st } = a;
  const parts: PartRequest[] = [];

  // Body: the pose's parts, with a fit variant first when fit (7.2: thicker arms).
  for (const p of frame.body) {
    const layer = p.front ? 'front' : 'body';
    if (p.prop) {
      parts.push({ layer, ids: [p.id], anchor: 'origin', offset: p.offset, prop: true });
      continue;
    }
    parts.push({ layer, ids: st.fit ? [`${p.id}.fit`, p.id] : [p.id], anchor: 'origin', offset: p.offset });
  }

  const side = frame.view === 'side';
  const hidden = new Set(frame.hides ?? []);
  const slot = (slotName: Slot, layer: LayerName, ids: string | readonly string[], anchor: AnchorName) => {
    if (hidden.has(slotName)) return;
    const list = typeof ids === 'string' ? [ids] : ids;
    parts.push({ layer, ids: side ? list.map((id) => `${id}.side`) : list, anchor, slot: slotName });
  };

  // Famous, out at the restaurant or the drinks (`FAME_LOOKS`): sunglasses, the only thing over the eyes.
  const sunglasses =
    a.fame >= FAME_LOOKS.sunglassesFrom &&
    a.action !== null &&
    (FAME_LOOKS.sunglassesOn as readonly RunningActionId[]).includes(a.action);

  // Ill (7.2): no smile and no blush, whatever its Happiness. The fever is on the skin, first of its
  // layer, so the eyes, the mouth and the type's own cheeks go over it. In a minigame the illness keeps
  // its marks but not these face rules, so the game's faces read (`illFace`).
  const ill = st.ill !== null;
  const illFace = ill && !a.minigameFace;
  if (st.ill === 'fever') slot('cheeks', 'eyes', 'cheeks.fever', 'cheeks');

  // Face. Shaking its head, the pet shuts its eyes; asleep too. A squint stays a squint (a sneeze in bed).
  const closed =
    (a.asleep && frame.eyes !== 'squint') || frame.eyes === 'closed' || (a.shaking && frame.eyes === 'open');
  // Wired (the coffee rush), the open eyes are 1 px taller (7.2).
  const wide = st.wired && !closed && frame.eyes === 'open';
  slot('eyes', 'eyes', closed ? 'eyes.closed' : wide ? 'eyes.open.wide' : `eyes.${frame.eyes}`, 'eyes');
  const mouth = frame.mouth
    ? `mouth.${frame.mouth}`
    : st.happy && !illFace
      ? ['mouth.smile', 'mouth.neutral']
      : 'mouth.neutral';
  slot('mouth', 'mouth', mouth, 'mouth');
  const cheeks = cheeksSprite(a.petType, st.blush && !illFace);
  if (cheeks) slot('cheeks', 'cheeks', cheeks, 'cheeks');

  // Age traits (7.3).
  if (a.hair) slot('hair', 'ageTrait', `trait.hair.${a.hair}`, 'headTop');
  if (a.mustache) slot('mustache', 'ageTrait', 'trait.mustache', 'mouth');
  if (a.cane) slot('cane', 'ageTrait', 'trait.cane', 'handR');

  // Type trait (6). The depressive type is a palette swap, not a sprite.
  // Wired, the nerd's lenses grow with the eyes, blinking or asleep too, so they never jump.
  // Famous, at the restaurant and the drinks: sunglasses, the nerd's dark lenses in place of its glasses.
  if (sunglasses)
    slot('glasses', 'typeTrait', a.petType === 'nerd' ? 'trait.sunglasses.nerd' : 'trait.sunglasses', 'eyes');
  else if (a.petType === 'nerd')
    slot('glasses', 'typeTrait', st.wired ? 'trait.glasses.wide' : 'trait.glasses', 'eyes');
  if (a.petType === 'active') slot('headband', 'typeTrait', 'trait.headband', 'headTop');
  if (a.petType === 'artistic') {
    slot('beret', 'typeTrait', 'trait.beret', 'headTop');
    slot('eyebrowRing', 'typeTrait', 'trait.eyebrowRing', 'eyes');
  }

  // Status overlays (7.2). Happy and fit are drawn by the mouth and body variants above. The sad
  // eyebrows are on the skin; the pet frowns with them while shaking its head (5.2), while ill, and in a
  // pose that frowns (`brows`).
  if (st.depressed || a.shaking || illFace || frame.brows === 'sad')
    slot('sulk', 'status', 'status.sulk.brows', 'headTop');
  if (st.dirty) slot('dust', 'status', 'status.dust', 'cheeks');
  if (st.tired && !sunglasses) slot('darkCircles', 'status', 'status.darkCircles', 'eyes');
  // The sulk lines, last of the statuses: they float over the head, over the accessories and the
  // raised arms, and stay upright when the pet lies down. A prop in front covers them, as it
  // covers the sad eyebrows and the rest of the pet.
  if (st.depressed && !hidden.has('sulk')) {
    parts.push({
      layer: 'status',
      ids: ['status.sulk.lines'],
      anchor: 'headTop',
      offset: frame.turn ? frame.sulkLines : undefined,
      slot: 'sulk',
      upright: true,
    });
  }
  // The head shake's red cross (5.2), at the upper right, opposite the sulk lines, after them.
  // Upright like them; lying down, beside them on the head-end side.
  if (a.shaking && !hidden.has('shakeCross')) {
    parts.push({
      layer: 'status',
      ids: ['status.shake.cross'],
      anchor: 'headTop',
      offset: frame.turn ? besideSulkLines(frame.sulkLines ?? [0, 0], frame.turn) : undefined,
      slot: 'shakeCross',
      upright: true,
    });
  }

  // Props: the frame's own (they can change from frame to frame).
  parts.push(...frameProps(a, frame));
  // The ill pet's skull (7.2), last of all: it always shows, in front of the props too. It sits in the
  // head shake's cross's place and leaves it to the cross; a pose with something there moves it.
  if (ill && !a.shaking) {
    const place = frame.turn ? besideSulkLines(frame.sulkLines ?? [0, 0], frame.turn) : [0, 0];
    const [dx, dy] = frame.skull ?? [0, 0];
    parts.push({
      layer: 'propFront',
      ids: ['status.illness.skull'],
      anchor: 'headTop',
      offset: [place[0]! + dx, place[1]! + dy],
      prop: true,
    });
  }
  return parts;
}

/** Lying down, the cross (or the skull) goes beside the sulk lines, on the head-end side (5.2). */
function besideSulkLines(sulkLines: Point, turn: Turn): Point {
  const [dx, dy] = SHAKE_CROSS_BESIDE_SULK_LINES[turn];
  return [sulkLines[0] + dx, sulkLines[1] + dy];
}

/**
 * The cheeks: the blush comes with Happiness (7.2). The hyperphagic's puffed cheek has a version
 * without it, and so have the anorexic's hollow cheeks (6).
 */
function cheeksSprite(petType: Appearance['petType'], blush: boolean): string | null {
  if (petType === 'hyperphagic') return blush ? 'cheeks.round' : 'cheeks.round.plain';
  if (petType === 'anorexic') return blush ? 'cheeks.hollow.blush' : 'cheeks.hollow';
  return blush ? 'cheeks.blush' : null;
}

/** The frame's own props, minus those this pet type doesn't get. */
function frameProps(a: Appearance, frame: PoseFrame): PartRequest[] {
  return (frame.props ?? [])
    .filter((p) => !p.skipFor?.includes(a.petType))
    .map((p) => ({ layer: p.layer, ids: [p.id], anchor: p.anchor, offset: p.offset, prop: true }));
}

/** The first candidate the library has, or null. */
export function resolvePart(req: PartRequest, library: SpriteLibrary): Sprite | null {
  for (const id of req.ids) {
    const sprite = library.get(id);
    if (sprite) return sprite;
  }
  return null;
}

/**
 * Turn part requests into draw commands, in layer order (requests of the same layer keep their
 * order). Body parts attach to `origin` and provide the anchors; the other layers attach to those,
 * or to `ground` (furniture: where the pet stands, before any frame offset or head shake).
 * A request with no sprite in the library, or whose anchor no body part provides, is skipped.
 *
 * With a `turn` (lying down), the pet is laid out standing, then turned a quarter around `origin`:
 * pet-layer sprites turn with it; props attached to the pet go to its turned anchor but stay
 * upright, offset included; `ground` props don't move.
 *
 * With `flip` (a side view facing left), the pet is laid out as usual, then everything attached to
 * it (pet parts and props, the upright sulk lines included) is mirrored across the column of
 * `origin`, pixel for pixel; `ground` props don't move. A flip and a turn never go together.
 */
export function composePet(
  requests: readonly PartRequest[],
  library: SpriteLibrary,
  origin: Point,
  recolor: Recolor | null = null,
  ground: Point = origin,
  turn: Turn | null = null,
  flip = false,
): DrawCommand[] {
  if (turn && flip) throw new Error('A frame can be turned or flipped, not both');
  const order = (r: PartRequest) => LAYERS.indexOf(r.layer);
  const sorted = [...requests].sort((a, b) => order(a) - order(b));

  const place = (req: PartRequest, sprite: Sprite, base: Point): DrawCommand => ({
    layer: req.layer,
    sprite,
    x: base[0] + (req.offset?.[0] ?? 0) - sprite.origin[0],
    y: base[1] + (req.offset?.[1] ?? 0) - sprite.origin[1],
    recolor: isPetPart(req) ? recolor : null,
  });

  // First pass: body parts, which define the anchors (a later part overrides an earlier one).
  const anchors: Partial<Record<AnchorName, Point>> = {};
  for (const req of sorted) {
    if (!isBodyPart(req) || req.anchor !== 'origin') continue;
    const sprite = resolvePart(req, library);
    if (!sprite) continue;
    const cmd = place(req, sprite, origin);
    for (const [name, [ax, ay]] of Object.entries(sprite.anchors) as [AnchorName, Point][]) {
      anchors[name] = [cmd.x + ax, cmd.y + ay];
    }
  }

  // Second pass: everything, in layer order.
  const commands: DrawCommand[] = [];
  for (const req of sorted) {
    const sprite = resolvePart(req, library);
    const base = req.anchor === 'origin' ? origin : req.anchor === 'ground' ? ground : anchors[req.anchor];
    if (!sprite || !base) continue;
    // Where the sprite's origin lands untransformed.
    const at: Point = [base[0] + (req.offset?.[0] ?? 0), base[1] + (req.offset?.[1] ?? 0)];
    if (req.anchor === 'ground') {
      commands.push(place(req, sprite, base));
    } else if (flip) {
      // Mirrored across the pet origin, the sprite mirrored with it.
      commands.push(transformed(req, mirrorSprite(sprite), mirrorAround(origin, at)));
    } else if (turn && isPetPart(req) && !req.upright) {
      // Turned around the pet origin, the sprite turned with it.
      commands.push(transformed(req, turnSprite(sprite, turn), turnAround(origin, at, turn)));
    } else if (turn) {
      // Upright: at the turned anchor, plus the offset in screen directions.
      commands.push(place(req, sprite, turnAround(origin, base, turn)));
    } else {
      commands.push(place(req, sprite, base));
    }
  }
  return commands;

  /** A transformed sprite with its (transformed) origin on `at`. */
  function transformed(req: PartRequest, sprite: Sprite, at: Point): DrawCommand {
    return {
      layer: req.layer,
      sprite,
      x: at[0] - sprite.origin[0],
      y: at[1] - sprite.origin[1],
      recolor: isPetPart(req) ? recolor : null,
    };
  }
}

export interface ComposeOptions {
  /** Layers not to draw (the gallery's layer toggles). */
  hidden?: ReadonlySet<LayerName>;
  /** Moves the pet and what it holds, not the furniture (the head shake). */
  shift?: Point;
}

/**
 * Draw commands for an appearance at one frame, with the pet standing on `origin` (screen
 * pixels). The frame offset and `shift` move the pet; `ground` props stay on `origin`. The frame's other
 * gnocchis (`companions`) come after it, each at its own place.
 */
export function composeAppearance(
  a: Appearance,
  frame: PoseFrame,
  library: SpriteLibrary,
  origin: Point,
  { hidden, shift }: ComposeOptions = {},
): DrawCommand[] {
  const requests = hidden ? petParts(a, frame).filter((r) => !hidden.has(r.layer)) : petParts(a, frame);
  const o: Point = [
    origin[0] + (frame.offset?.[0] ?? 0) + (shift?.[0] ?? 0),
    origin[1] + (frame.offset?.[1] ?? 0) + (shift?.[1] ?? 0),
  ];
  const recolor = a.recolor ? RECOLORS[a.recolor] : null;
  return [
    ...composePet(requests, library, o, recolor, origin, frame.turn ?? null, frame.flip ?? false),
    ...(frame.companions ?? []).flatMap((c) => composeAppearance(c.look, c.frame, library, c.at, { hidden })),
  ];
}

/** The pose of each phase but `alive` (8.1-8.3): the egg's wobble, the farewell, the ghost. */
const PHASE_POSES = { egg: 'pose.egg', departed: 'pose.farewell', dead: 'pose.ghost' } as const;

/**
 * The names an action's pose may have, best first: its Art variants the pet has reached, then the plain pose,
 * each after its famous-crowd variant from fame 3 for busking (`FAME_LOOKS`).
 * The restaurant has only its three meals, picked by the moment it started (5.9). The influencer has its
 * setups by fame (5.8): the studio from 4, the ring light and the panels from 2, else at home. A cooked dish has
 * one pose per plate (5.3).
 */
export function actionPoseNames(
  action: RunningActionId,
  art: number,
  startedAt: number,
  fame = 0,
  dish?: CookedDish,
): string[] {
  const base = `pose.${action}`;
  if (dish) return [`${base}.${dish.recipe}.${dish.step}`];
  if (action === 'restaurant') return [`${base}.${restaurantMenu(startedAt)}`];
  if (action === 'influencer') {
    const setups = [FAME_LOOKS.studioFrom, FAME_LOOKS.panelsFrom].filter((n) => fame >= n);
    return [...setups.map((n) => `${base}.fame${n}`), base];
  }
  const byArt = (ART_POSES.actions as readonly RunningActionId[]).includes(action)
    ? ART_POSES.fromArt.filter((n) => art >= n).map((n) => `${base}.art${n}`)
    : [];
  const names = [...byArt, base];
  if (action !== 'busking' || fame < FAME_LOOKS.crowdFrom) return names;
  return names.flatMap((n) => [`${n}.fame${FAME_LOOKS.crowdFrom}`, n]);
}

/**
 * The animation for an appearance: the phase's pose (egg, farewell, ghost), else the action's pose
 * (in its Art variant or its menu, `actionPoseNames`), else the sleeping pose in bed, else idle: with side trips
 * (`pose.idle.trip`), or plain when depressed or ill. A sneezing pet
 * (4.10) sneezes at the trips' stops (the UI asks `idleTripFrame` for them), in bed
 * (`pose.sleep.sneeze`), and depressed where it stays (`pose.idle.sneeze`). Falls back to plain idle when a pose isn't drawn yet.
 * Returns the animation and when it started (the trip's and the sneezes' starts come from the UI's clocks).
 */
export function pickAnimation(
  a: Appearance,
  animations: ReadonlyMap<string, Animation>,
): { animation: Animation; startedAt: number } {
  const idle = animations.get('pose.idle');
  if (!idle) throw new Error('The idle animation is missing');
  if (a.phase !== 'alive') {
    const anim = animations.get(PHASE_POSES[a.phase]);
    if (anim) return { animation: anim, startedAt: 0 };
  }
  if (a.action) {
    const startedAt = a.actionStartedAt ?? 0;
    for (const name of actionPoseNames(a.action, a.art, startedAt, a.fame, a.dish)) {
      const anim = animations.get(name);
      if (!anim) continue;
      // Every evening with friends is a pose of its own (5.9): the one listed is only a sample.
      return { animation: a.action === 'drinks' ? drinksPose(startedAt, a.petType, a.hair) : anim, startedAt };
    }
  }
  if (a.inBed) {
    const anim = (a.sneezing && animations.get('pose.sleep.sneeze')) || animations.get('pose.sleep');
    if (anim) return { animation: anim, startedAt: 0 };
  }
  if (a.statuses.depressed || a.statuses.ill) {
    const still = (a.sneezing && animations.get('pose.idle.sneeze')) || idle;
    return { animation: still, startedAt: 0 };
  }
  return { animation: animations.get('pose.idle.trip') ?? idle, startedAt: 0 };
}
