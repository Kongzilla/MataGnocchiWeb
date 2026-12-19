import { PixelScreen } from '../../render/canvas';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../render/constants';
import { AUTOSAVE_MS, HTML_ICON_SCALE, HTML_ICON_SCALE_SMALL, MENU_TITLE_ICON_SCALE, PAGE_PADDING } from '../constants';
import type { GameController, Press } from '../controller';
import { barRecolor } from '../bars';
import { formatJobLevel, formatMoney } from '../format';
import { pageLayout } from '../layout';
import type { CategoriesView, ControlsView, ItemsView, StatsView } from '../view';
import { barCanvas, birthdayBarCanvas, iconCanvas } from './icons';
import { currentTheme } from './theme';
import type { Theme } from './theme';

// DOM glue of the main UI: the game screen canvas, the HTML controls, the loop and the save
// triggers. Everything it shows is decided by the controller and the pure modules of src/ui.

type Child = Node | string;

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
  /** Run one update and redraw everything now. */
  refresh(): void;
}

export function mountApp(root: HTMLElement, controller: GameController): AppHandle {
  const canvas = el('canvas', { className: 'screen' });
  const screen = new PixelScreen(canvas, SCREEN_WIDTH, SCREEN_HEIGHT);
  const buttons = el('div', { className: 'buttons' });
  const panel = el('div', { className: 'panel' });
  const game = el('main', { className: 'game' }, [
    el('div', { className: 'screen-box' }, [canvas]),
    el('div', { className: 'controls' }, [buttons, panel]),
  ]);
  root.append(game);

  // ----- layout: the largest scale that leaves room for the controls (7.1, 9.0) -----
  let compactStats = false;
  function layout(): void {
    // The page's own size, not the window's: `innerWidth` changes with a two-finger zoom on iPhone.
    // The padding holds the safe areas (notch, home bar), on top of the page's own padding.
    const style = getComputedStyle(game);
    const px = (value: string) => parseFloat(value) || 0;
    const sidePadding = root.classList.contains('beside') ? 2 * PAGE_PADDING : 0;
    const safeX = px(style.paddingLeft) + px(style.paddingRight) - sidePadding;
    const safeY = px(style.paddingTop) + px(style.paddingBottom) - 2 * PAGE_PADDING;
    const ratio = window.devicePixelRatio;
    const page = pageLayout(px(style.width) - safeX, px(style.height) - safeY, ratio);
    root.classList.toggle('beside', page.beside);
    canvas.classList.toggle('no-side-borders', !page.sideBorders);
    screen.setScale(page.scale, ratio);
    compactStats = page.compactStats;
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

  function renderButtons(view: ControlsView): Node[] {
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
    if (primary?.kind === 'cancel') {
      const what = view.busy ? [iconCanvas(view.busy.icon), `Cancel ${view.busy.label}`] : ['Cancel'];
      out.push(button(what, press({ kind: 'cancel' }), { className: 'cancel' }));
    }
    return out;
  }

  function renderStats(stats: StatsView, theme: Theme): Node[] {
    const scale = compactStats ? HTML_ICON_SCALE_SMALL : HTML_ICON_SCALE;
    const cells: Node[] = [];
    for (const r of stats.rows) {
      const bar = barCanvas(r.segments, barRecolor(r.stat), scale);
      cells.push(iconCanvas(r.icon, scale), el('span', { textContent: r.label }), bar);
    }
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
    return [scroll(el('div', { className: 'stats-grid' }, cells))];
  }

  /** The part of the panel that scrolls when it doesn't fit (9.0). */
  function scroll(content: Node): Node {
    return el('div', { className: 'scroll' }, [content]);
  }

  function closeButton(): Node {
    return button(['Close'], press({ kind: 'close' }));
  }

  function renderCategories(view: CategoriesView): Node[] {
    const grid = view.categories.map((c) =>
      button([iconCanvas(c.icon), c.label], press({ kind: 'category', id: c.id }), { disabled: !c.enabled }),
    );
    return [scroll(el('div', { className: 'grid' }, grid)), el('div', { className: 'nav' }, [closeButton()])];
  }

  function renderItems(view: ItemsView): Node[] {
    const items = view.items.map((item) => {
      const parts: Child[] = [iconCanvas(item.icon), el('span', { className: 'name', textContent: item.label })];
      // A job's level (5.8, 9.3), display only, after the name.
      if (item.level !== null) parts.push(el('span', { className: 'level', textContent: formatJobLevel(item.level) }));
      if (item.state.kind === 'cooldown') {
        // Greyed out with a countdown (5.2). Updated in place every second, see renderControls.
        parts.push(el('span', { className: 'countdown', textContent: `⏳ ${item.state.countdown}` }));
        countdowns.set(item.id, parts.at(-1) as HTMLElement);
      }
      if (item.price !== null)
        parts.push(el('span', { className: 'price' }, [String(item.price), iconCanvas('icon.coin', 2)]));
      return button(parts, press({ kind: 'item', id: item.id }), { disabled: item.state.kind !== 'enabled' });
    });
    const title: Child[] = [
      iconCanvas(view.category.icon, MENU_TITLE_ICON_SCALE),
      el('span', { className: 'title', textContent: view.category.label }),
    ];
    if (view.balance !== null) {
      // The money at the right of the title (9.3), amount then coin like the prices below. It wraps
      // under the title when there is no room.
      const money = formatMoney(view.balance);
      title.push(
        el('span', { className: 'balance', title: `${money} coins` }, [
          el('span', { textContent: money }),
          iconCanvas('icon.coin', MENU_TITLE_ICON_SCALE),
        ]),
      );
    }
    return [
      el('h2', {}, title),
      scroll(el('div', { className: 'items' }, items)),
      el('div', { className: 'nav' }, [button(['Back'], press({ kind: 'back' })), closeButton()]),
    ];
  }

  function renderPanel(view: ControlsView, theme: Theme): Node[] {
    const p = view.panel;
    if (p === null) return [];
    switch (p.kind) {
      case 'stats':
        return renderStats(p, theme);
      case 'categories':
        return renderCategories(p);
      case 'items':
        return renderItems(p);
    }
  }

  // The controls are rebuilt only when their structure changes, so a click never lands on a
  // button that was replaced between mouse down and mouse up. Countdowns change every second:
  // they are left out of the comparison and updated in place. The theme and the stats screen's
  // size are part of it: what is drawn follows them.
  let lastKey = '';
  const countdowns = new Map<string, HTMLElement>();
  function renderControls(): void {
    const view = controller.view();
    const theme = currentTheme();
    const key =
      `${theme} ${compactStats} ` + JSON.stringify(view, (k, v: unknown) => (k === 'countdown' ? undefined : v));
    if (key === lastKey) {
      if (view.panel?.kind === 'items') {
        for (const item of view.panel.items) {
          const span = countdowns.get(item.id);
          if (span && item.state.kind === 'cooldown') span.textContent = `⏳ ${item.state.countdown}`;
        }
      }
      return;
    }
    lastKey = key;
    countdowns.clear();
    buttons.replaceChildren(...renderButtons(view));
    panel.replaceChildren(...renderPanel(view, theme));
  }

  // ----- game screen -----
  function draw(): void {
    const { background, world, filter, overlay } = controller.sceneLayers();
    screen.clear(background);
    screen.draw(world);
    if (filter) screen.multiply(filter);
    screen.draw(overlay);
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
    draw();
    renderControls();
  }

  // The next frame is asked for first, so an error in one frame doesn't stop the loop.
  function frame(): void {
    requestAnimationFrame(frame);
    refresh();
  }

  return {
    refresh,
    start(): void {
      layout();
      window.addEventListener('resize', relayout);
      watchPixelRatio();
      // Away (4.5): the player is away while the page is hidden or closed. A save from a closed page
      // says away (or is old enough that it should have: the browser crashed), so loading catches up
      // as away, then marks the player present (unless the page opened in a background tab).
      controller.open(document.visibilityState === 'visible');
      // Saves (spec 3.1): after every state change (controller), every 30 s, when hidden or left.
      // The interval also keeps the simulation going in a background tab, where frames stop.
      setInterval(() => {
        controller.update();
        controller.save();
      }, AUTOSAVE_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          controller.setAway(true);
          controller.save();
        } else {
          controller.setAway(false); // catches up as away first
          refresh();
        }
      });
      window.addEventListener('pagehide', () => {
        controller.setAway(true);
        controller.save();
      });
      // Back from the back-forward cache: the page was left, not closed.
      window.addEventListener('pageshow', (e) => {
        if (e.persisted && document.visibilityState === 'visible') {
          controller.setAway(false);
          refresh();
        }
      });
      frame();
    },
  };
}
