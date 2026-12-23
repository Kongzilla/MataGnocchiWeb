// The phone's back gesture and the browser's back button during a minigame (spec 9.8): they close the game
// and stay on the page. A running game has its own history entry, which the browser takes away on back.

/** The state of a running game's history entry. */
const ENTRY = { minigame: true };

function isEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'minigame' in state;
}

export class MinigameHistory {
  /** A running game has its entry. */
  private entered = false;
  /** Our own `back()` is on its way: browsers go back later, then send `popstate`. */
  private leaving = false;

  constructor(
    private readonly history: Pick<History, 'state' | 'pushState' | 'back'>,
    /** The player went back during a game. */
    private readonly onBack: () => void,
  ) {}

  /** At load: leave the entry of a game that a reload cut short, or the next back would do nothing. */
  clean(): void {
    if (isEntry(this.history.state)) this.leave();
  }

  /** Called at every draw: a game that starts adds its entry, one that ends takes it away. */
  sync(playing: boolean): void {
    // An entry added now would be the one our `back()` takes away.
    if (this.leaving || playing === this.entered) return;
    this.entered = playing;
    if (playing) this.history.pushState(ENTRY, '');
    else this.leave();
  }

  /** The page's `popstate`, with the state of the entry it landed on. */
  popped(state: unknown): void {
    if (this.leaving) {
      this.leaving = false;
    } else if (this.entered) {
      this.entered = false;
      this.onBack();
    } else if (isEntry(state)) {
      // The browser's forward button, onto the entry of a closed game.
      this.leave();
    }
  }

  private leave(): void {
    this.leaving = true;
    this.history.back();
  }
}
