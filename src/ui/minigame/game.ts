import type { CookedDish } from '../../sim';
import type { Appearance } from '../../render/appearance';
import type { Point } from '../../render/sprite';
import { STAGE_TIMES } from '../constants';
import type { SceneAssets, ScreenCommand } from '../scene';
import type { Sides, StageLayout } from './stage';
import type { StageFrame } from './stageScene';

// What every minigame is for the session and the controller (milestone 11, part 2). A game is a pure set
// of rules over its own play (the seed, the inputs and when they came); they never know which one runs.

export type GameResult = 'success' | 'failure';

/**
 * What every board game ends on (5.6), `ms` after its last round: "YAY!" over a happy pet, or "AWW" over a still one.
 * Nothing is left once the word has shown: the game is done.
 */
export function lastWord(result: GameResult, ms: number): Pick<StageFrame, 'word' | 'reaction' | 'reactionMs'> {
  if (ms >= STAGE_TIMES.endWordMs) return { word: null, reaction: null, reactionMs: 0 };
  if (result === 'failure') return { word: 'aww', reaction: null, reactionMs: 0 };
  return { word: 'yay', reaction: 'happy', reactionMs: ms };
}

/** What a game needs to draw itself, whatever it is. */
export interface StageDraw {
  layout: StageLayout;
  /** How far the wall and the floor go on around the stage, in stage pixels (none by default). */
  around?: Sides;
  /** The pet as it looks outside the game: the stage shows only the game's face on it. */
  pet: Appearance;
  /** The pet's Hunger now and its hard cap, for a plate's bar. */
  hunger?: { value: number; max: number };
  /** Real elapsed time. */
  realNow: number;
  assets?: SceneAssets;
}

/** What the pointer that tapped does next, in stage pixels: it may leave the stage. `cancel`: the browser took it away. */
export type HoldEvent = { kind: 'move' | 'up'; x: number; y: number } | { kind: 'cancel' };

/** The rules of one game. `P` is its play: what happened so far, never changed in place. */
export interface GameRules<P> {
  start(seed: number, realNow: number): P;
  /** The result once the last word has shown, or the dish the player chose to eat; null while it goes on. */
  over(play: P, realNow: number): GameResult | CookedDish | null;
  /** A key (its `KeyboardEvent.key`). The same play when it does nothing. */
  key(play: P, key: string, realNow: number): P | 'cancel';
  /** A tap at stage pixel (x, y). The same play when it does nothing. */
  tap(play: P, layout: StageLayout, x: number, y: number, realNow: number): P | 'cancel';
  /** The pointer moves or is let go after a tap: for the games with something to drag or rub. */
  hold?(play: P, layout: StageLayout, e: HoldEvent, realNow: number): P;
  /** The pointer is at this stage pixel, pressed or not; null: a mouse has left the stage. For the look only. */
  hover?(play: P, layout: StageLayout, at: Point | null, realNow: number): P;
  /** A tap at stage pixel (x, y) would do something. */
  isTarget(play: P, layout: StageLayout, x: number, y: number, realNow: number): boolean;
  /** Everything on the stage, back to front. */
  commands(play: P, draw: StageDraw): ScreenCommand[];
  /** For the debug panel; '' when there is nothing to tell. */
  solution(play: P, realNow: number): string;
}

/** A game being played, whatever it is. Never changes: an input gives another one, or itself when it does nothing. */
export interface StageGame {
  over(realNow: number): GameResult | CookedDish | null;
  key(key: string, realNow: number): StageGame | 'cancel';
  tap(layout: StageLayout, x: number, y: number, realNow: number): StageGame | 'cancel';
  hold(layout: StageLayout, e: HoldEvent, realNow: number): StageGame;
  hover(layout: StageLayout, at: Point | null, realNow: number): StageGame;
  isTarget(layout: StageLayout, x: number, y: number, realNow: number): boolean;
  commands(draw: StageDraw): ScreenCommand[];
  solution(realNow: number): string;
}

export function stageGame<P>(rules: Omit<GameRules<P>, 'start'>, play: P): StageGame {
  const game: StageGame = {
    over: (realNow) => rules.over(play, realNow),
    key: (key, realNow) => after(rules.key(play, key, realNow)),
    tap: (layout, x, y, realNow) => after(rules.tap(play, layout, x, y, realNow)),
    hold: (layout, e, realNow) => (rules.hold ? played(rules.hold(play, layout, e, realNow)) : game),
    hover: (layout, at, realNow) => (rules.hover ? played(rules.hover(play, layout, at, realNow)) : game),
    isTarget: (layout, x, y, realNow) => rules.isTarget(play, layout, x, y, realNow),
    commands: (draw) => rules.commands(play, draw),
    solution: (realNow) => rules.solution(play, realNow),
  };
  const played = (next: P): StageGame => (next === play ? game : stageGame(rules, next));
  const after = (next: P | 'cancel'): StageGame | 'cancel' => (next === 'cancel' ? 'cancel' : played(next));
  return game;
}

/** Starts a game from its seed. */
export type GameStarter = (seed: number, realNow: number) => StageGame;

export function gameStarter<P>(rules: GameRules<P>): GameStarter {
  return (seed, realNow) => stageGame(rules, rules.start(seed, realNow));
}
