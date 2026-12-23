// Where the keyboard is on the stage, for every board game: on one of the things to pick, or on the Back
// button, or nowhere until a first arrow.

export interface KeyboardPlace {
  /** What the keyboard points at, once an arrow was pressed; it stays between rounds. */
  cursor?: number;
  /** The keyboard is on the Back button (up arrow); down goes back to where it was. */
  onBack?: boolean;
}

export const isEnter = (key: string) => key === 'Enter' || key === ' ';

/**
 * The keys of the Back button, at any step: up goes to it, down comes back, Enter or Space on it cancels.
 * Down shows the cursor at `first` when it has no place yet (null: nothing to point at now). Null for any
 * other key, or when the button has nothing to do with it.
 */
export function backKey<P extends KeyboardPlace>(play: P, key: string, first: number | null): P | 'cancel' | null {
  if (key === 'ArrowUp') return play.onBack ? play : { ...play, onBack: true };
  if (!play.onBack) return null;
  if (key === 'ArrowDown') {
    const cursor = play.cursor ?? first;
    return cursor === null ? { ...play, onBack: false } : { ...play, onBack: false, cursor };
  }
  return isEnter(key) ? 'cancel' : null;
}

/** The keys that move the cursor back or forward along the cards, round the ends. */
const ROW_MOVES: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

/**
 * A key on `count` cards in a row: left or right shows the cursor on the middle card, then moves it, and Enter
 * or Space picks the card under it, while the cards are `waiting` for a pick; `backKey` does the rest.
 * `{ pick }` is the card chosen. Any other key gives the same play.
 */
export function cardRowKey<P extends KeyboardPlace>(
  play: P,
  key: string,
  count: number,
  waiting: boolean,
): P | { pick: number } | 'cancel' {
  const middle = Math.floor(count / 2);
  const back = backKey(play, key, waiting ? middle : null);
  if (back !== null) return back;
  if (!waiting || play.onBack) return play;
  const move = ROW_MOVES[key];
  if (move !== undefined) {
    return { ...play, cursor: play.cursor === undefined ? middle : (play.cursor + move + count) % count };
  }
  return isEnter(key) && play.cursor !== undefined ? { pick: play.cursor } : play;
}
