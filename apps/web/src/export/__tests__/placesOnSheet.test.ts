/** What the PowerPoint file takes over from the sheet, by the id of each block. The words themselves: scripts/glow-up-pptx-words.mjs. */
import { describe, expect, it } from 'vitest';
import { placesOn } from '../pptx/placesOnSheet';
import { makeFixtureDoc } from './fixtures';

const measured = (id: string, type: 'title' | 'authors' | 'heading' | 'text' | 'image', h: number, turnedHeight?: number) => ({
  id, type, x: 0, y: 0, w: 100, h, lines: [], underline: null, ...(turnedHeight && { turnedHeight }),
});
const placesWith = (...blocks: ReturnType<typeof measured>[]) => placesOn({ sheet: { width: 480, height: 360 }, blocks } as unknown as Parameters<typeof placesOn>[0], makeFixtureDoc());

describe('the heights that the file takes over', () => {
  it('are those of every title, heading and text, and of whatever is turned', () => {
    const { heights } = placesWith(
      measured('title1', 'title', 41), measured('head1', 'heading', 19), measured('text1', 'text', 57),
      measured('authors1', 'authors', 20), measured('img1', 'image', 90), measured('turned', 'authors', 120, 17),
    );
    expect(heights).toEqual({ title1: 41, head1: 19, text1: 57, turned: 17 });
  });
});
