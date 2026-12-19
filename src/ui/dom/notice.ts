// A one-line notice shown instead of the game (spec 9.0): the save comes from a newer version of
// the game, or the game is open in another tab or window. index.html styles `.notice` for both themes.

import { LOADING_LABEL, RELOAD_LABEL } from '../constants';

/** Replace root's children with the notice. With `reload`, a Reload button: it runs it, then reloads. */
export function showNotice(root: HTMLElement, text: string, opts: { reload?: () => Promise<void> } = {}): void {
  const box = document.createElement('div');
  box.className = 'notice';
  const line = document.createElement('p');
  line.textContent = text;
  box.append(line);
  const { reload } = opts;
  if (reload) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = RELOAD_LABEL;
    button.onclick = () => {
      button.disabled = true;
      button.textContent = LOADING_LABEL;
      void reload().finally(() => location.reload());
    };
    box.append(button);
  }
  root.replaceChildren(box);
}
