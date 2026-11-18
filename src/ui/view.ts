import type { GameState } from '../sim';
import { mainButtons } from './nav';
import type { MainButtons, Nav } from './nav';

// What the HTML controls show (the buttons under the screen and the open panel), as plain data.
// The DOM glue renders it; the tests read it.

export type PanelView = null;

export interface ControlsView {
  buttons: MainButtons;
  /** Which of the main buttons is open, for its pressed look. */
  open: 'stats' | 'menu' | null;
  panel: PanelView;
}

export function controlsView(s: GameState, nav: Nav, _now: number): ControlsView {
  return {
    buttons: mainButtons(s),
    open: nav.screen === 'main' ? null : nav.screen,
    panel: null,
  };
}
