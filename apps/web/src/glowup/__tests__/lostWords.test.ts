/** Title words that a person colored by hand, on a banner of nearly the same color. */
import { describe, expect, it } from 'vitest';
import type { PosterDoc } from '@postr/shared';
import { sanitizeHtml } from '@/poster/sanitizeHtml';
import { lostWords } from '../lostWords';

const ON_ORANGE = { banner: '#f7a440', title: '#2a1a33' };
const titled = (content: string) => ({ blocks: [{ id: 't', type: 'title', content }] }) as unknown as PosterDoc;

/** The words on a sheet with this title, and with the same words in a text block, that the rule reaches. */
function reachedBy(rule: string, content: string): string[] {
  const sheet = document.createElement('div');
  sheet.innerHTML = `<div data-block-type="title">${content}</div><div data-block-type="text">${content}</div>`;
  const selector = /<style>(.*)\{/.exec(rule)![1]!;
  return [...sheet.querySelectorAll(selector)].map((word) => `${word.closest('[data-block-type]')!.getAttribute('data-block-type')}: ${word.textContent}`);
}

describe('title words colored by hand', () => {
  it.each([
    ['numbers', '<span style="color: rgb(255, 165, 0)">Orange</span> cats'],
    ['numbers without spaces', '<span style="color:rgb(255,165,0)">Orange</span> cats'],
    ['six digits', '<span style="font-weight:700;color:#FFA500">Orange</span> cats'],
    ['three digits', '<span style="color:#fa0">Orange</span> cats'],
    ['after a highlight', '<span style="background-color:#ffffff;color:#ffa500">Orange</span> cats'],
    ['before a highlight', '<span style="color:#ffa500;background-color:#ffffff">Orange</span> cats'],
  ])('that vanish on the banner take the title’s color: %s', (_name, typed) => {
    const content = sanitizeHtml(typed); // as every way into a poster stores it
    const rule = lostWords(titled(content), ON_ORANGE);
    expect(rule).toContain('{color:#2a1a33!important}');
    expect(reachedBy(rule, content)).toEqual(['title: Orange']);
  });

  it('leave a highlight of the same color, and a word in a color that starts alike, as they are', () => {
    const content = sanitizeHtml(
      '<span style="color:#0a0">Lost</span> <span style="background-color:#0a0">Highlighted</span> <span style="color:#0a0000">Alike</span>',
    );
    const rule = lostWords(titled(content), { banner: '#00a000', title: '#000000' });
    expect(reachedBy(rule, content)).toEqual(['title: Lost']);
  });

  it.each([
    ['words that read well there', '<span style="color: #1a1a6a">Blue</span> cats', ON_ORANGE],
    ['a highlight, which is no letter color', '<span style="background-color: #ffa500">Orange</span> cats', ON_ORANGE],
    ['no colored word', 'Orange cats', ON_ORANGE],
    ['no banner', '<span style="color: #ffa500">Orange</span> cats', { title: '#2a1a33' }],
  ])('stay as they are: %s', (_name, content, colors) => {
    expect(lostWords(titled(content), colors)).toBe('');
  });
});
