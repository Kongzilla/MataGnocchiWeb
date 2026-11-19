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
