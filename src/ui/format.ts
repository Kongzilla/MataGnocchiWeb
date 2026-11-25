const MINUTE_MS = 60_000;

/**
 * The pet's money as shown in the UI: on the stats screen's Money row (9.2) and in the title of a
 * menu with priced items (9.3), so both always read the same.
 */
export function formatMoney(money: number): string {
  return String(money);
}

/** A job's level on its menu button (9.3): "Lv 4". */
export function formatJobLevel(level: number): string {
  return `Lv ${level}`;
}

/** The minutes left beside the busy clock (9.4): whole minutes, rounded down, then "m". Null under a minute. */
export function minutesLeft(remainingMs: number): string | null {
  const minutes = Math.floor(remainingMs / MINUTE_MS);
  return minutes >= 1 ? `${minutes}m` : null;
}

/**
 * A cooldown countdown (5.2), rounded up to the second: "2h 05m" from one hour on, "4:59" below.
 * Zero or less is "0:00".
 */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}h ${pad(m)}m` : `${m}:${pad(s)}`;
}
