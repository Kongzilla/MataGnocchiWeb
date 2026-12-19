// The install card under the waiting egg (spec 9.7). On iPhone and iPad the installed app has its own
// storage, so a pet can't move there once hatched: the card says so in time. Elsewhere the app and the
// browser share the pet, and no card is needed.

/** What a browser says about itself. */
export interface Browser {
  userAgent: string;
  maxTouchPoints: number;
  /** The game runs as an installed app. */
  standalone: boolean;
}

/** The browsers built into other apps, which can't install anything. */
const IN_APP = /Instagram|FBAN\/|FBAV\/|LinkedInApp|Snapchat|TikTok|musical_ly|Line\//;

/** An iPhone or iPad browser that can install the game. */
export function needsInstallCard({ userAgent, maxTouchPoints, standalone }: Browser): boolean {
  // An iPad says it is a Mac, but no Mac has a touch screen.
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1);
  return apple && !standalone && !IN_APP.test(userAgent);
}

export const INSTALL_TITLE = 'Want it as an app?';
/** The two steps. The Share symbol is drawn where the text is cut. `\u00a0`: ⋯ never alone on a line. */
export const INSTALL_SHARE = ['1. Tap ', ' Share (it may be behind\u00a0⋯)'] as const;
export const INSTALL_ADD = '2. Add to Home Screen';
export const INSTALL_WARNING = "Do it before your pet hatches: it can't move there later.";
