/** Tells whether two `#rrggbb` are one color: topics write theirs in capitals, and picked colors are saved in small letters. */
export const isSameColor = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
