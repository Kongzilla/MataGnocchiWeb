// The page's light or dark theme: the system's choice (`prefers-color-scheme`), unless the debug
// panel forces one with `data-theme` on <html> (index.html has the colors of both). The pixel-art
// pieces that change with the theme (the birthday bar) ask `currentTheme()` when they are drawn.

export type Theme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The theme forced by the debug panel, or null to follow the system. */
export function forcedTheme(): Theme | null {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : null;
}

/** Force a theme (debug), or follow the system again with null. */
export function forceTheme(theme: Theme | null): void {
  if (theme === null) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

/** The theme the page shows right now. */
export function currentTheme(): Theme {
  return forcedTheme() ?? (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');
}
