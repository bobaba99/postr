/**
 * A word in the title that somebody colored by hand can vanish on a banner of
 * nearly the same color. While the look is on, such words take the title's color.
 */
import type { PosterDoc } from '@postr/shared';
import { READABLE, contrast } from './drawing/colors';
import type { BlockColors } from './drawing/lookLayer';

/** A letter color as sanitizeHtml.ts and the browser write it. It holds digits and commas only, so it is safe inside a rule. */
const HAND_COLOR = /(?:^|[\s;"'])(color: (#[0-9a-f]{3,8}|rgba?\(\d+, ?\d+, ?\d+[\d\s.,]*\)))/gi;

/** A style element for the layer, or '' where every word reads well. */
export function lostWords(doc: PosterDoc, { banner, title }: BlockColors): string {
  if (!banner || !title) return '';
  const html = doc.blocks.find((block) => block.type === 'title')?.content ?? '';
  const written = new Map([...html.matchAll(HAND_COLOR)].map(([, declaration = '', color = '']) => [declaration, color]));
  const lost = [...written].filter(([, color]) => isLostOn(banner, color));
  if (!lost.length) return '';
  const words = lost.flatMap(([declaration]) => stylesWith(declaration)).map((style) => `[data-block-type="title"] ${style}`);
  return `<style>${words.join(',')}{color:${title}!important}</style>`;
}

/** True for a letter color that is hard to read on the banner. */
export const isLostOn = (banner: string, color: string): boolean => contrast(hexOf(color), banner) < READABLE;

/** The declaration alone, first, last and in the middle: a highlight of the same color ("background-color: …") is another one. */
const stylesWith = (declaration: string): string[] =>
  [`="${declaration}"`, `^="${declaration};"`, `$="; ${declaration}"`, `*="; ${declaration};"`].map((match) => `[style${match}]`);

function hexOf(color: string): string {
  const parts = color.startsWith('#') ? hexParts(color.slice(1)) : (color.match(/\d+/g) ?? []).slice(0, 3).map((part) => Math.min(255, Number(part)));
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** Three or four digits stand for a pair each; the pair for transparency is left out. */
const hexParts = (digits: string): number[] => {
  const pairs = digits.length < 6 ? [...digits].map((digit) => digit + digit).join('') : digits;
  return [0, 2, 4].map((start) => parseInt(pairs.slice(start, start + 2), 16));
};
