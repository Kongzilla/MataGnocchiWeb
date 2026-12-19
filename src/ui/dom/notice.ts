// A one-line notice shown instead of the game (spec 9.0): the save comes from a newer version of
// the game, or the game is open in another tab or window. index.html styles `.notice` for both themes.

import { RELOAD_LABEL } from '../constants';

/** Replace root's children with the notice, and a Reload button if asked. */
export function showNotice(root: HTMLElement, text: string, opts: { reload?: boolean } = {}): void {
  const box = document.createElement('div');
  box.className = 'notice';
  const line = document.createElement('p');
  line.textContent = text;
  box.append(line);
  if (opts.reload) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = RELOAD_LABEL;
    button.onclick = () => location.reload();
    box.append(button);
  }
  root.replaceChildren(box);
}
