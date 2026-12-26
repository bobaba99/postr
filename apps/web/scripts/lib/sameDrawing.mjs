/** Whether two readings of a look's layer show the same drawing. Used by glow-up-random-check.mjs. */

const NUMBER = /-?\d*\.?\d+/g;

/**
 * Firefox measures a title of four lines a hair differently each time a poster opens, and the banner's shapes follow by
 * up to a tenth of a poster unit, 0.01 inch. Numbers below 2 are scales and opacities, where a tenth is a lot.
 */
const room = (number) => (Math.abs(number) < 2 ? 0.02 : 0.11);

/** The same shapes in the same colors and sizes, each within a hair of its place. */
export function isSameDrawing(one, other) {
  if (one === null || other === null) return one === other;
  if (one.replace(NUMBER, '#') !== other.replace(NUMBER, '#')) return false;
  const others = other.match(NUMBER) ?? [];
  return (one.match(NUMBER) ?? []).every((number, at) => Math.abs(number - others[at]) <= room(number));
}
