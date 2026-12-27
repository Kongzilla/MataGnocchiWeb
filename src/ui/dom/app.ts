import { PixelScreen } from '../../render/canvas';
import type { Recolor } from '../../render/palette';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../render/constants';
import {
  AUTOSAVE_MS,
  GOODBYE_LABEL,
  HTML_ICON_SCALE,
  HTML_ICON_SCALE_SMALL,
  INSTALL_ICON_SCALE,
  MENU_TITLE,
  MENU_TITLE_ICON_SCALE,
  PAGE_PADDING,
  TILE_COIN_SCALE,
  TILE_ILL_SCALE,
} from '../constants';
import type { GameController, Press } from '../controller';
import { barRecolor } from '../bars';
import { formatMoney } from '../format';
import { INSTALL_ADD, INSTALL_SHARE, INSTALL_TITLE, INSTALL_WARNING } from '../installCard';
import { pageLayout } from '../layout';
import { infoParts } from '../menu';
import type { MenuItemView } from '../menu';
import { showsQueue } from '../queue';
import type { PlaceView, QueueView } from '../queue';
import { ILL_BADGE } from '../view';
import type { CategoriesView, ControlsView, ItemsView, PanelView, StatBadge, StatsView } from '../view';
import { barCanvas, birthdayBarCanvas, iconCanvas } from './icons';
import { mountMinigame } from './minigame';
import { currentTheme } from './theme';
import type { Theme } from './theme';

// DOM glue of the main UI: the game screen canvas, the HTML controls and the loop. Everything it
// shows is decided by the controller and the pure modules of src/ui. main.ts tells it when the page
// is hidden, shown or closed.

type Child = Node | string;

/** Back and Close are black, hard to see on the dark page's buttons: there they are white. */
const DARK_PAGE_ICON: Recolor = { k: 'w' };

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export interface AppHandle {
  /** Start the loop (catch-up first). */
  start(): void;
  /** The page is hidden or closed: mark the player away, save, stop the loop. */
  suspend(): void;
  /** The page is shown again: mark the player present (catch-up first), start the loop. */
  resume(): void;
  /** Stop the loop, without saving. */
  stop(): void;
  /** Run one update and redraw everything now. */
  refresh(): void;
}

export function mountApp(root: HTMLElement, controller: GameController): AppHandle {
  const canvas = el('canvas', { className: 'screen' });
  const screen = new PixelScreen(canvas, SCREEN_WIDTH, SCREEN_HEIGHT);
  const buttons = el('div', { className: 'buttons' });
  const queue = el('div', { className: 'queue' });
  const panel = el('div', { className: 'panel' });
  const card = el('div', { className: 'card-place' });
  const game = el('main', { className: 'game' }, [
    el('div', { className: 'screen-box' }, [canvas]),
    el('div', { className: 'controls' }, [buttons, queue, panel, card]),
  ]);
  root.append(game);
  // Over the game while a minigame runs (9.8).
  const minigame = mountMinigame(root, controller, refresh);

  // ----- layout: the largest scale that leaves room for the controls (7.1, 9.0) -----
  let compactStats = false;
  /** The room kept for the queue frame (9.1): it comes with the adult cake and goes with the next egg. */
  let queueRoom = false;
  function layout(): void {
    // The page's own size, not the window's: `innerWidth` changes with a two-finger zoom on iPhone.
    // The padding holds the safe areas (notch, home bar), on top of the page's own padding.
    const style = getComputedStyle(game);
    const px = (value: string) => parseFloat(value) || 0;
    const sidePadding = root.classList.contains('beside') ? 2 * PAGE_PADDING : 0;
    const safeX = px(style.paddingLeft) + px(style.paddingRight) - sidePadding;
    const safeY = px(style.paddingTop) + px(style.paddingBottom) - 2 * PAGE_PADDING;
    const ratio = window.devicePixelRatio;
    queueRoom = showsQueue(controller.state);
    const page = pageLayout(px(style.width) - safeX, px(style.height) - safeY, ratio, queueRoom);
    root.classList.toggle('beside', page.beside);
    canvas.classList.toggle('no-side-borders', !page.sideBorders);
    screen.setScale(page.scale, ratio);
    compactStats = page.compactStats;
    game.style.setProperty('--tile-height', `${page.tileHeight}px`);
    game.style.setProperty('--category-columns', String(page.categoryColumns));
    minigame.layout();
  }

  /** Resizing the canvas clears it, so everything is redrawn at once. */
  function relayout(): void {
    layout();
    draw();
    renderControls();
  }

  /** The display's pixel ratio changed (another monitor, the browser's zoom): not always a resize. */
  function watchPixelRatio(): void {
    const same = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const changed = () => {
      relayout();
      watchPixelRatio();
    };
    same.addEventListener('change', changed, { once: true });
  }

  // ----- controls -----
  const press = (p: Press) => () => {
    controller.press(p);
    refresh();
  };

  function button(
    label: Child[],
    onClick: () => void,
    opts: { disabled?: boolean; pressed?: boolean; className?: string } = {},
  ) {
    const b = el(
      'button',
      { type: 'button', onclick: onClick, disabled: opts.disabled ?? false, className: opts.className ?? '' },
      label,
    );
    if (opts.pressed !== undefined) b.setAttribute('aria-pressed', String(opts.pressed));
    return b;
  }

  function renderButtons(view: Omit<ControlsView, 'queue'>): Node[] {
    const out: Node[] = [];
    const { chart, primary } = view.buttons;
    if (chart)
      out.push(
        button([iconCanvas('icon.chart'), 'Stats'], press({ kind: 'chart' }), { pressed: view.open === 'stats' }),
      );
    if (primary?.kind === 'actions') {
      out.push(
        button(['Actions'], press({ kind: 'actions' }), { disabled: !primary.enabled, pressed: view.open === 'menu' }),
      );
    }
    if (primary?.kind === 'goodbye') {
      out.push(button([GOODBYE_LABEL], press({ kind: 'goodbye' }), { disabled: !primary.enabled }));
    }
    if (primary?.kind === 'cancel') {
      const text = primary.question ?? (view.busy ? `Cancel ${view.busy.label}` : 'Cancel');
      const what = view.busy ? [iconCanvas(view.busy.icon), text] : [text];
      out.push(button(what, press({ kind: 'cancel' }), { className: 'cancel' }));
    }
    return out;
  }

  /**
   * The queue frame (9.1): the running action under Stats, then a place per action that can wait under
   * Actions. Icons only; the names are for screen readers.
   */
  function renderQueue(view: QueueView, theme: Theme): Node[] {
    const { startedAt, confirm, joined } = view;
    const place = (v: PlaceView, p: Press, question: string | null = null, hops = false): Node => {
      if (v.kind === 'empty') return el('span', { className: 'place empty' });
      if (v.kind === 'add') {
        const add = button([el('span', { className: 'plus' })], press({ kind: 'add' }), { className: 'place empty' });
        return named(add, 'Add an action');
      }
      const icon = iconCanvas(v.icon);
      if (hops) icon.classList.add('hop');
      if (question) return named(button([icon, question], press(p), { className: 'place asking' }), question);
      const cross = iconCanvas('icon.close', 1, theme === 'dark' ? DARK_PAGE_ICON : null);
      return named(button([icon, cross], press(p), { className: 'place' }), v.name);
    };
    return [
      el('div', { className: 'now' }, [place(view.current, { kind: 'cancel', startedAt }, confirm)]),
      el(
        'div',
        { className: 'next' },
        view.waiting.map((v, index) => place(v, { kind: 'unqueue', index, startedAt }, null, index === joined)),
      ),
    ];
  }

  /** An icon button's name, for screen readers and as a tooltip. */
  function named(b: HTMLButtonElement, name: string): Node {
    b.setAttribute('aria-label', name);
    b.title = name;
    return b;
  }

  /** A running effect's icon, named for screen readers and as a tooltip (9.2, 9.3). */
  function badge(b: StatBadge, scale: number): Node {
    const icon = iconCanvas(b.icon, scale);
    icon.title = b.label;
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', b.label);
    return icon;
  }

  /** The skull on a tile that heals the ill pet (4.10, 9.3): a phone has no mouse, so a tooltip isn't enough. */
  function illMark(): Node {
    const mark = badge(ILL_BADGE, TILE_ILL_SCALE) as HTMLElement;
    mark.classList.add('ill');
    return mark;
  }

  function renderStats(stats: StatsView, theme: Theme): Node[] {
    const scale = compactStats ? HTML_ICON_SCALE_SMALL : HTML_ICON_SCALE;
    const line = () => el('div', { className: 'line' });
    const cells: Node[] = [];
    for (const r of stats.rows) {
      const bar = barCanvas(r.segments, barRecolor(r.stat), scale);
      const label: Node[] = [el('span', { textContent: r.label })];
      if (r.badges.length > 0)
        label.push(
          el(
            'span',
            { className: 'badges' },
            r.badges.map((b) => badge(b, scale)),
          ),
        );
      cells.push(iconCanvas(r.icon, scale), el('div', { className: 'label' }, label), bar);
      if (r.lineAfter) cells.push(line());
    }
    cells.push(line());
    for (const r of stats.counts) {
      const value: Node[] = [el('span', { textContent: r.value })];
      // The birthday bar under the Age number (9.2).
      if (r.birthday !== null) value.push(birthdayBarCanvas(r.birthday, theme, scale));
      cells.push(
        iconCanvas(r.icon, scale),
        el('span', { textContent: r.label }),
        el('div', { className: 'value' }, value),
      );
    }
    return [scroll(el('div', { className: compactStats ? 'stats-grid compact' : 'stats-grid' }, cells))];
  }

  /** How to install the game, under the waiting egg on an iPhone or iPad (9.7). */
  function renderInstallCard(): Node {
    return el('div', { className: 'install-card' }, [
      el('h2', { textContent: INSTALL_TITLE }),
      el('p', {}, [INSTALL_SHARE[0], iconCanvas('icon.share', INSTALL_ICON_SCALE), INSTALL_SHARE[1]]),
      el('p', { textContent: INSTALL_ADD }),
      el('p', { className: 'why', textContent: INSTALL_WARNING }),
    ]);
  }

  /** The part of the panel that scrolls when it doesn't fit (9.0). */
  function scroll(content: Node): Node {
    return el('div', { className: 'scroll' }, [content]);
  }

  /** A pixel-art button of the title row (9.3): Back or Close. */
  function titleButton(icon: string, label: string, p: Press, theme: Theme): Node {
    const recolor = theme === 'dark' ? DARK_PAGE_ICON : null;
    const b = button([iconCanvas(icon, MENU_TITLE_ICON_SCALE, recolor)], press(p));
    b.setAttribute('aria-label', label);
    return b;
  }

  function renderCategories(view: CategoriesView, theme: Theme): Node[] {
    const tiles = view.categories.map((c) => {
      const name = el('span', { className: 'name', textContent: c.label });
      const label = [iconCanvas(c.icon), name, ...(c.ill ? [illMark()] : [])];
      return button(label, press({ kind: 'category', id: c.id }), { disabled: !c.enabled });
    });
    return [
      el('div', { className: 'title-row' }, [
        el('div', { className: 'title' }, [el('h2', { textContent: MENU_TITLE })]),
        titleButton('icon.close', 'Close', { kind: 'close' }, theme),
      ]),
      scroll(el('div', { className: 'tiles categories' }, tiles)),
    ];
  }

  /** The information line of a tile (9.3): level, price, countdown. Empty, it keeps its height. */
  function infoLine(item: MenuItemView): Node {
    const parts = infoParts(item).map((part) => {
      const span = el('span', { className: part.kind, textContent: part.text });
      if (part.kind === 'price') span.append(iconCanvas('icon.coin', TILE_COIN_SCALE));
      // Updated in place every second, see renderControls.
      if (part.kind === 'countdown') countdowns.set(item.id, span);
      return span;
    });
    return el('span', { className: 'info' }, parts);
  }

  function renderItems(view: ItemsView, theme: Theme): Node[] {
    const tiles = view.items.map((item) => {
      const name = el('span', { className: 'name', textContent: item.label });
      const label = [iconCanvas(item.icon), name, infoLine(item), ...(item.ill ? [illMark()] : [])];
      return button(label, press({ kind: 'item', id: item.id }), {
        disabled: item.state.kind !== 'enabled',
      });
    });
    const title: Node[] = [el('h2', {}, [iconCanvas(view.category.icon, MENU_TITLE_ICON_SCALE), view.category.label])];
    if (view.balance !== null) {
      // The money before Close (9.3), amount then coin like the prices below. It wraps under the
      // title when there is no room.
      const money = formatMoney(view.balance);
      title.push(
        el('span', { className: 'balance', title: `${money} coins` }, [
          el('span', { textContent: money }),
          iconCanvas('icon.coin', MENU_TITLE_ICON_SCALE),
        ]),
      );
    }
    return [
      el('div', { className: 'title-row' }, [
        titleButton('icon.back', 'Back', { kind: 'back' }, theme),
        el('div', { className: 'title' }, title),
        titleButton('icon.close', 'Close', { kind: 'close' }, theme),
      ]),
      scroll(el('div', { className: 'tiles' }, tiles)),
    ];
  }

  /** Which panel is open: the same one after a rebuild keeps its scroll position. */
  function panelId(p: PanelView): string {
    return p === null ? '' : p.kind === 'items' ? `items ${p.category.label}` : p.kind;
  }

  function renderPanel(view: Omit<ControlsView, 'queue'>, theme: Theme): Node[] {
    const p = view.panel;
    if (p === null) return [];
    switch (p.kind) {
      case 'stats':
        return renderStats(p, theme);
      case 'categories':
        return renderCategories(p, theme);
      case 'items':
        return renderItems(p, theme);
    }
  }

  // The controls are rebuilt only when their structure changes, so a click never lands on a
  // button that was replaced between mouse down and mouse up. Countdowns change every second:
  // they are left out of the comparison and updated in place. The theme and the stats screen's
  // size are part of it: what is drawn follows them.
  let lastKey = '';
  let lastPanel = '';
  let lastQueue = '';
  const countdowns = new Map<string, HTMLElement>();
  function renderControls(): void {
    const { queue: frame, ...view } = controller.view();
    const theme = currentTheme();
    updateQueue(frame, theme);
    const structure = JSON.stringify(view, (k, v: unknown) => (k === 'countdown' ? undefined : v));
    const key = `${theme} ${compactStats} ${structure}`;
    if (key === lastKey) {
      if (view.panel?.kind === 'items') {
        for (const item of view.panel.items) {
          const span = countdowns.get(item.id);
          if (span && item.state.kind === 'cooldown') span.textContent = item.state.countdown;
        }
      }
      return;
    }
    lastKey = key;
    countdowns.clear();
    // Rebuilt with the same panel open (a cooldown ended, the money changed): the list keeps its place.
    const shown = panelId(view.panel);
    const scrollTop = shown === lastPanel ? (panel.querySelector('.scroll')?.scrollTop ?? 0) : 0;
    lastPanel = shown;
    // The keyboard focus stays on Cancel: a cooked meal's asks first, then takes a second press (9.1).
    const onCancel = document.activeElement?.matches('.buttons > .cancel') ?? false;
    buttons.replaceChildren(...renderButtons(view));
    if (onCancel) buttons.querySelector<HTMLElement>('.cancel')?.focus({ preventScroll: true });
    panel.replaceChildren(...renderPanel(view, theme));
    card.replaceChildren(...(view.installCard ? [renderInstallCard()] : []));
    const list = panel.querySelector('.scroll');
    if (list) list.scrollTop = scrollTop;
  }

  /**
   * The queue frame is rebuilt on its own, so its icon's hop isn't cut short by the menu. The keyboard
   * focus stays on its place: the running action is pressed twice (9.1).
   */
  function updateQueue(view: QueueView | null, theme: Theme): void {
    const key = `${theme} ${JSON.stringify(view)}`;
    if (key === lastQueue) return;
    lastQueue = key;
    const focused = [...queue.querySelectorAll('.place')].indexOf(document.activeElement!);
    queue.replaceChildren(...(view ? renderQueue(view, theme) : []));
    if (focused >= 0) queue.querySelectorAll<HTMLElement>('.place')[focused]?.focus({ preventScroll: true });
  }

  // ----- game screen -----
  function draw(): void {
    const { background, world, filter, glow, overlay } = controller.sceneLayers();
    screen.clear(background);
    screen.draw(world);
    if (filter) screen.multiply(filter);
    screen.draw(glow);
    screen.draw(overlay);
    minigame.draw();
    // Nothing under the stage can be pressed, nor anything while the game is stopped.
    game.inert = !running || !minigame.element.hidden;
    minigame.element.inert = !running;
  }

  /** A pointer position in game-screen pixels (inside the canvas border). */
  function toScreen(e: MouseEvent): [number, number] {
    const r = canvas.getBoundingClientRect();
    return [
      Math.floor(((e.clientX - r.left - canvas.clientLeft) / canvas.clientWidth) * SCREEN_WIDTH),
      Math.floor(((e.clientY - r.top - canvas.clientTop) / canvas.clientHeight) * SCREEN_HEIGHT),
    ];
  }
  canvas.addEventListener('click', (e) => {
    if (controller.clickScreen(...toScreen(e))) refresh();
  });
  canvas.addEventListener('mousemove', (e) => {
    const at = toScreen(e);
    canvas.style.cursor = controller.isGhostAt(...at) || controller.isEggAt(...at) ? 'pointer' : '';
  });

  // ----- loop -----
  function refresh(): void {
    controller.update();
    // The frame appears or goes away: the controls need another amount of room.
    if (showsQueue(controller.state) !== queueRoom) layout();
    draw();
    renderControls();
  }

  // The next frame is asked for first, so an error in one frame doesn't stop the loop.
  let nextFrame = 0;
  let running = false;
  function frame(): void {
    nextFrame = requestAnimationFrame(frame);
    refresh();
  }

  // Saves (spec 3.1): after every state change (controller), and every 30 s.
  let autosave: ReturnType<typeof setInterval> | undefined;
  function run(): void {
    running = true;
    autosave = setInterval(() => {
      controller.update();
      controller.save();
    }, AUTOSAVE_MS);
    frame();
  }

  function stop(): void {
    running = false;
    cancelAnimationFrame(nextFrame);
    clearInterval(autosave);
    // Nothing may change the state until it runs again, not even a button.
    game.inert = true;
    minigame.pause();
  }

  return {
    refresh,
    stop,
    start(): void {
      layout();
      window.addEventListener('resize', relayout);
      watchPixelRatio();
      // Away (4.5): the player is away while the page is hidden or closed. A save from a closed page
      // says away (or is old enough that it should have: the browser crashed), so loading catches up
      // as away, then marks the player present (unless the page was hidden while starting).
      controller.open(document.visibilityState === 'visible');
      run();
    },
    suspend(): void {
      stop();
      controller.setAway(true);
      controller.save();
    },
    resume(): void {
      controller.setAway(false); // catches up as away first
      run();
    },
  };
}
