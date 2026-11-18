/** The largest integer scale at which a `width`×`height` image fits in the available space (at least 1). */
export function fitScale(availableWidth: number, availableHeight: number, width: number, height: number): number {
  return Math.max(1, Math.floor(Math.min(availableWidth / width, availableHeight / height)));
}
