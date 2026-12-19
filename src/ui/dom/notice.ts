// A one-line notice shown instead of the game (spec 9.0): the save comes from a newer version of
// the game, or the game is open in another tab or window. index.html styles `.notice` for both themes.

import { LOADING_LABEL, PLAY_HERE_LABEL, RELOAD_LABEL } from '../constants';

export interface NoticeOptions {
  /** A Reload button: it runs this, then reloads the page. */
  reload?: () => Promise<void>;
  /** A "Play here" button. */
  playHere?: () => void;
}

/** Replace root's children with the notice. */
export function showNotice(root: HTMLElement, text: string, opts: NoticeOptions = {}): void {
  const box = document.createElement('div');
  box.className = 'notice';
  const line = document.createElement('p');
  line.textContent = text;
  box.append(line);
  const addButton = (label: string): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    box.append(button);
    return button;
  };
  const { reload, playHere } = opts;
  if (playHere) addButton(PLAY_HERE_LABEL).onclick = playHere;
  if (reload) {
    const button = addButton(RELOAD_LABEL);
    button.onclick = () => {
      button.disabled = true;
      button.textContent = LOADING_LABEL;
      void reload().finally(() => location.reload());
    };
  }
  root.replaceChildren(box);
}
