/** Takes HTML out of the titles and names that publishers leave it in: "<i>Felis catus</i>", "Cats &amp; Naps". */
import { SIGNS } from './latexText';

const TAG = /<\/?(?:i|em|b|strong|u|sub|sup|sc|scp|small|span|tt|p|br|div|font|italic|bold|(?:jats|mml):[\w-]+)(?:\s[^<>]*)?\/?>/gi;

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', deg: '°', micro: 'µ',
};
const LETTER = /&(?:#(\d{1,6})|#x([\da-f]{1,5})|([a-z]+));/gi;

/** "p < .05" stays, and so does "R&D". */
export const withoutHtml = (text: string): string =>
  text
    .replace(/&amp;/gi, '&')
    .replace(LETTER, (all, decimal?: string, hex?: string, name = '') =>
      decimal || hex ? String.fromCodePoint(decimal ? Number(decimal) : parseInt(hex!, 16)) : (NAMED[name.toLowerCase()] ?? SIGNS.get(name) ?? all))
    .replace(TAG, '')
    .replace(/\s+/g, ' ')
    .trim();
