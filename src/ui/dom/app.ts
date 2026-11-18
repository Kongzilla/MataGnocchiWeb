import { PixelScreen } from '../../render/canvas';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../render/constants';
import { fitScale } from '../../render/layout';
import {
  AUTOSAVE_MS,
  CONTROLS_WIDTH_PX,
  NARROW_SCREEN_HEIGHT_SHARE,
  SCREEN_BG,
  SCREEN_CHROME_PX,
  WIDE_LAYOUT_MIN_WIDTH,
} from '../constants';
import type { GameController, Press } from '../controller';
import { barRecolor } from '../bars';
import type { ControlsView, StatsView } from '../view';
import { barCanvas, iconCanvas } from './icons';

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
  root.append(
    el('main', { className: 'game' }, [
      el('div', { className: 'screen-box' }, [canvas]),
      el('div', { className: 'controls' }, [buttons, panel]),
    ]),
  );

  // ----- layout: the largest integer scale that fits (7.1) -----
  function layout(): void {
    const wide = window.innerWidth >= WIDE_LAYOUT_MIN_WIDTH;
    const availW = window.innerWidth - SCREEN_CHROME_PX - (wide ? CONTROLS_WIDTH_PX : 0);
    const availH = wide ? window.innerHeight - SCREEN_CHROME_PX : window.innerHeight * NARROW_SCREEN_HEIGHT_SHARE;
    screen.setScale(fitScale(availW, availH, SCREEN_WIDTH, SCREEN_HEIGHT));
    root.classList.toggle('wide', wide);
  }

  // ----- controls -----
  const press = (p: Press) => () => {
    controller.press(p);
    refresh();
  };

  function button(label: Child[], onClick: () => void, opts: { disabled?: boolean; pressed?: boolean; className?: string } = {}) {
    const b = el('button', { type: 'button', onclick: onClick, disabled: opts.disabled ?? false, className: opts.className ?? '' }, label);
    if (opts.pressed !== undefined) b.setAttribute('aria-pressed', String(opts.pressed));
    return b;
  }

  function renderButtons(view: ControlsView): Node[] {
    const out: Node[] = [];
    const { chart, primary } = view.buttons;
    if (chart) out.push(button([iconCanvas('icon.chart'), 'Stats'], press({ kind: 'chart' }), { pressed: view.open === 'stats' }));
    if (primary?.kind === 'actions') {
      out.push(button(['Actions'], press({ kind: 'actions' }), { disabled: !primary.enabled, pressed: view.open === 'menu' }));
    }
    if (primary?.kind === 'cancel') out.push(button(['Cancel'], press({ kind: 'cancel' }), { className: 'cancel' }));
    return out;
  }

  function renderStats(stats: StatsView): Node[] {
    const rows = stats.rows.map((r) =>
      el('div', { className: 'stats-row', title: r.label }, [
        iconCanvas(r.icon),
        el('span', { textContent: r.label }),
        barCanvas(r.segments, barRecolor(r.stat)),
      ]),
    );
    return [
      ...rows,
      el('div', { className: 'stats-row' }, [el('span'), el('span', { textContent: 'Age' }), el('span', { textContent: `${stats.ageYears} years` })]),
      el('div', { className: 'stats-row' }, [
        iconCanvas('icon.coin'),
        el('span', { textContent: 'Money' }),
        el('span', { textContent: `${stats.money} coins` }),
      ]),
    ];
  }

  function renderPanel(view: ControlsView): Node[] {
    const p = view.panel;
    if (p === null) return [];
    switch (p.kind) {
      case 'stats':
        return renderStats(p);
    }
  }

  // The controls are rebuilt only when their structure changes, so a click never lands on a
  // button that was replaced between mouse down and mouse up.
  let lastKey = '';
  function renderControls(): void {
    const view = controller.view();
    const key = JSON.stringify(view);
    if (key === lastKey) return;
    lastKey = key;
    buttons.replaceChildren(...renderButtons(view));
    panel.replaceChildren(...renderPanel(view));
  }

  // ----- game screen -----
  function draw(): void {
    screen.clear(SCREEN_BG);
    screen.draw(controller.scene());
  }

  function toScreen(e: MouseEvent): [number, number] {
    const r = canvas.getBoundingClientRect();
    return [
      Math.floor(((e.clientX - r.left) / r.width) * SCREEN_WIDTH),
      Math.floor(((e.clientY - r.top) / r.height) * SCREEN_HEIGHT),
    ];
  }
  canvas.addEventListener('click', (e) => {
    if (controller.clickScreen(...toScreen(e))) refresh();
  });
  canvas.addEventListener('mousemove', (e) => {
    canvas.style.cursor = controller.isGhostAt(...toScreen(e)) ? 'pointer' : '';
  });

  // ----- loop -----
  function refresh(): void {
    controller.update();
    draw();
    renderControls();
  }

  function frame(): void {
    refresh();
    requestAnimationFrame(frame);
  }

  return {
    refresh,
    start(): void {
      layout();
      window.addEventListener('resize', layout);
      // Saves (spec 3.1): after every state change (controller), every 30 s, when hidden or left.
      // The interval also keeps the simulation going in a background tab, where frames stop.
      setInterval(() => {
        controller.update();
        controller.save();
      }, AUTOSAVE_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') controller.save();
        else refresh(); // catch-up as soon as the tab is visible again
      });
      window.addEventListener('pagehide', () => controller.save());
      frame();
    },
  };
}
