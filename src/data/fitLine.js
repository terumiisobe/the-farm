export const FIT_START = 34;
export const FIT_MIN = 9;
export const FIT_STEP = 0.5;
export const NAME_SCALE = 1.3;

/**
 * Largest font size (start, start - step, ... down to min) at which the line fits.
 * @param {(size: number) => boolean} fits
 */
export function fitLine(fits, { start = FIT_START, min = FIT_MIN, step = FIT_STEP } = {}) {
  let size = start;
  while (size > min && !fits(size)) size -= step;
  size = Math.max(size, min);
  return { size, nameSize: size * NAME_SCALE };
}
