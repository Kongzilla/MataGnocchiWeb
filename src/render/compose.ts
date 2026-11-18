import type { Animation, PoseFrame } from './animation';
import type { Appearance } from './appearance';
import { RECOLORS } from './palette';
import type { Recolor } from './palette';
import type { AnchorName, Point, Sprite, SpriteLibrary } from './sprite';

/**
 * Layers, in draw order (spec 7.1). Action props are split in two: propBack is drawn behind the
 * pet (bed, gaming chair, back of the pot), propFront in front of it (Zzz, front of the pot).
 */
export const LAYERS = [
  'propBack',
  'body',
  'eyes',
  'mouth',
  'cheeks',
  'ageTrait',
  'typeTrait',
  'status',
  'propFront',
] as const;
export type LayerName = (typeof LAYERS)[number];

/** Layers that belong to the pet itself: the pet's palette swap applies to them, not to props. */
const PET_LAYERS: ReadonlySet<LayerName> = new Set(LAYERS.filter((l) => l !== 'propBack' && l !== 'propFront'));

/** A sprite the pet wants drawn: the first id found in the library, attached to an anchor. */
export interface PartRequest {
  layer: LayerName;
  /** Candidates, best first (for example a fit variant, then the normal one). */
  ids: readonly string[];
  /** Body anchor to attach the sprite's origin to, or `origin` for the pet origin. */
  anchor: AnchorName | 'origin';
  offset?: Point;
}

export interface DrawCommand {
  layer: LayerName;
  sprite: Sprite;
  /** Top-left corner, in screen pixels. */
  x: number;
  y: number;
  recolor: Recolor | null;
}

const at = (layer: LayerName, ids: string | readonly string[], anchor: PartRequest['anchor']): PartRequest => ({
  layer,
  ids: typeof ids === 'string' ? [ids] : ids,
  anchor,
});

/**
 * Every sprite this appearance asks for, in any order. Most of them don't exist yet (milestone 5):
 * composePet skips them. Adding a sprite with one of these ids is enough to make it appear.
 */
export function petParts(a: Appearance, frame: PoseFrame): PartRequest[] {
  if (a.phase === 'egg') return [at('body', 'egg', 'origin')];
  if (a.phase === 'dead') return [at('propBack', 'grave', 'origin'), at('body', 'ghost', 'origin')];

  const { statuses: st } = a;
  const parts: PartRequest[] = [];

  // Body: the pose's parts, with a fit variant first when fit (7.2: thicker arms).
  for (const p of frame.body) {
    parts.push({ layer: 'body', ids: st.fit ? [`${p.id}.fit`, p.id] : [p.id], anchor: 'origin', offset: p.offset });
  }

  // Face.
  parts.push(at('eyes', a.asleep || frame.eyes === 'closed' ? 'eyes.closed' : 'eyes.open', 'eyes'));
  parts.push(at('mouth', st.happy ? ['mouth.smile', 'mouth.neutral'] : 'mouth.neutral', 'mouth'));
  const cheeks =
    a.petType === 'hyperphagic' ? 'cheeks.round' : a.petType === 'anorexic' ? 'cheeks.hollow' : null;
  parts.push(at('cheeks', cheeks ? [cheeks, 'cheeks.blush'] : 'cheeks.blush', 'cheeks'));

  // Age traits (7.3).
  if (a.mustache) parts.push(at('ageTrait', 'trait.mustache', 'mouth'));
  if (a.cane) parts.push(at('ageTrait', 'trait.cane', 'handR'));

  // Type trait (6). The depressive type is a palette swap, not a sprite.
  if (a.petType === 'nerd') parts.push(at('typeTrait', 'trait.glasses', 'eyes'));
  if (a.petType === 'active') parts.push(at('typeTrait', 'trait.headband', 'headTop'));
  if (a.petType === 'artistic') parts.push(at('typeTrait', 'trait.curlyHair', 'headTop'));

  // Status overlays (7.2). Happy and fit are drawn by the mouth and body variants above.
  if (st.depressed) parts.push(at('status', 'status.sulk', 'headTop'));
  if (st.dirty) parts.push(at('status', 'status.dust', 'cheeks'));
  if (st.tired) parts.push(at('status', 'status.darkCircles', 'eyes'));

  // Props: the bed while sleeping in bed, otherwise the action's own props.
  const prop = a.inBed ? 'bed' : a.action;
  if (prop) {
    parts.push(at('propBack', `prop.${prop}.back`, 'origin'));
    parts.push(at('propFront', `prop.${prop}.front`, 'origin'));
  }
  if (a.inBed) parts.push(at('propFront', 'prop.zzz', 'headTop'));
  return parts;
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
 * order). Body parts attach to `origin` and provide the anchors; the other layers attach to those.
 * A request with no sprite in the library, or whose anchor no body part provides, is skipped.
 */
export function composePet(
  requests: readonly PartRequest[],
  library: SpriteLibrary,
  origin: Point,
  recolor: Recolor | null = null,
): DrawCommand[] {
  const order = (r: PartRequest) => LAYERS.indexOf(r.layer);
  const sorted = [...requests].sort((a, b) => order(a) - order(b));

  const place = (req: PartRequest, sprite: Sprite, base: Point): DrawCommand => ({
    layer: req.layer,
    sprite,
    x: base[0] + (req.offset?.[0] ?? 0) - sprite.origin[0],
    y: base[1] + (req.offset?.[1] ?? 0) - sprite.origin[1],
    recolor: PET_LAYERS.has(req.layer) ? recolor : null,
  });

  // First pass: body parts, which define the anchors (a later part overrides an earlier one).
  const anchors: Partial<Record<AnchorName, Point>> = {};
  for (const req of sorted) {
    if (req.layer !== 'body' || req.anchor !== 'origin') continue;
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
    const base = req.anchor === 'origin' ? origin : anchors[req.anchor];
    if (sprite && base) commands.push(place(req, sprite, base));
  }
  return commands;
}

/** Draw commands for an appearance at one frame, with the pet's origin at `origin`. */
export function composeAppearance(
  a: Appearance,
  frame: PoseFrame,
  library: SpriteLibrary,
  origin: Point,
  hidden: ReadonlySet<LayerName> = new Set(),
): DrawCommand[] {
  const requests = petParts(a, frame).filter((r) => !hidden.has(r.layer));
  const o: Point = [origin[0] + (frame.offset?.[0] ?? 0), origin[1] + (frame.offset?.[1] ?? 0)];
  return composePet(requests, library, o, a.recolor ? RECOLORS[a.recolor] : null);
}

/**
 * The animation for an appearance: the action's pose, else the sleeping pose in bed, else idle.
 * Falls back to idle when a pose isn't drawn yet. Returns the animation and when it started.
 */
export function pickAnimation(
  a: Appearance,
  animations: ReadonlyMap<string, Animation>,
): { animation: Animation; startedAt: number } {
  const idle = animations.get('pose.idle');
  if (!idle) throw new Error('The idle animation is missing');
  if (a.action) {
    const anim = animations.get(`pose.${a.action}`);
    if (anim) return { animation: anim, startedAt: a.actionStartedAt ?? 0 };
  }
  if (a.inBed) {
    const anim = animations.get('pose.sleep');
    if (anim) return { animation: anim, startedAt: 0 };
  }
  return { animation: idle, startedAt: 0 };
}
