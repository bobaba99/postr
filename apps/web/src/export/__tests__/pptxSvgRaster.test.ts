/**
 * Regression: pptxgenjs cannot embed an SVG data URI — its image
 * loader throws `image.onerror` and `pptx.write()` rejects, failing
 * the entire export. This bit every poster carrying an SVG image
 * block, most commonly the seeded acknowledgement mark, which surfaced
 * only as the generic "Something went wrong".
 *
 * The writer now rasterizes SVG assets to PNG before embedding. These
 * tests pin that: an SVG asset is converted (not passed through), the
 * export succeeds, and nothing SVG reaches `ppt/media/`. jsdom has no
 * real canvas, so the rasterizer is injected — which also covers the
 * failure path (rasterizer returns null → placeholder, never a throw).
 */
import { describe, expect, it, vi } from 'vitest';
import { unzipSync } from 'fflate';
import { NOT_MEASURED, type PlacesOnSheet } from '../pptx/placesOnSheet';
import { pixelsFor } from '../pptx/rasterizeSvg';
import { exportPosterPptx } from '../pptx/writer';
import { makeFixtureDoc, baseBlock, TINY_PNG_BYTES } from './fixtures';

const SVG_BYTES = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="16" fill="#6b7280"/></svg>',
);

/** A doc with exactly one image block, resolved to SVG bytes below. */
function docWithSvgImage() {
  return makeFixtureDoc({
    blocks: [
      baseBlock({
        id: 'fig-svg',
        type: 'image',
        x: 20,
        y: 120,
        w: 80,
        h: 80,
        imageSrc: 'data:image/svg+xml;base64,anything',
      }),
    ],
  });
}

describe('exportPosterPptx — SVG rasterization', () => {
  it('does not throw when a resolved asset is SVG', async () => {
    const rasterizeSvg = vi.fn(async () => TINY_PNG_BYTES);
    await expect(
      exportPosterPptx(docWithSvgImage(), {
        fetcher: async () => SVG_BYTES,
        rasterizeSvg,
      }),
    ).resolves.toBeDefined();
  });

  it('rasterizes the SVG to PNG rather than passing it through', async () => {
    const rasterizeSvg = vi.fn(async () => TINY_PNG_BYTES);
    const { bytes } = await exportPosterPptx(docWithSvgImage(), {
      fetcher: async () => SVG_BYTES,
      rasterizeSvg,
    });

    // The rasterizer ran, for a block of 8 by 8 inches at 300 dots an inch.
    expect(rasterizeSvg).toHaveBeenCalledTimes(1);
    expect(rasterizeSvg).toHaveBeenCalledWith(SVG_BYTES, 2400, 2400, 'image/svg+xml');

    // No SVG part survives into the media folder — pptxgenjs would
    // reject it. PNG media is present instead.
    const names = Object.keys(unzipSync(bytes));
    expect(names.some((n) => /ppt\/media\/.*\.svg$/i.test(n))).toBe(false);
    expect(names.some((n) => n.startsWith('ppt/media/image'))).toBe(true);
  });

  it.each([
    ['as large as the sheet draws the figure', { w: 80, h: 80 }, { 'fig-svg': { body: [20, 125, 80, 170], caption: null, note: null, rows: [] } }, [1800, 1350]],
    ['with fewer dots for a figure as large as a poster', { w: 480, h: 360 }, {}, [4730, 3547]],
  ] satisfies [string, { w: number; h: number }, PlacesOnSheet['figures'], [number, number]][])('draws it %s', async (_how, size, figures, [w, h]) => {
    const rasterizeSvg = vi.fn(async () => TINY_PNG_BYTES);
    const { blocks } = docWithSvgImage();
    const places = { ...NOT_MEASURED, figures };
    await exportPosterPptx(makeFixtureDoc({ blocks: blocks.map((block) => ({ ...block, ...size })) }), { fetcher: async () => SVG_BYTES, rasterizeSvg, places });
    expect(rasterizeSvg).toHaveBeenCalledWith(SVG_BYTES, w, h, 'image/svg+xml');
  });

  it.each([
    ['a figure of matplotlib, 6.4 by 4.8 inches of the screen', { w: 614, h: 461 }, { w: 4500, h: 3375 }, { w: 4495, h: 3375 }],
    ['a small mark', { w: 64, h: 64 }, { w: 135, h: 135 }, { w: 135, h: 135 }],
    ['a wide logo in a room of other proportions', { w: 200, h: 60 }, { w: 3000, h: 2000 }, { w: 3000, h: 900 }],
    ['one that says no size', { w: 0, h: 0 }, { w: 300, h: 200 }, { w: 300, h: 200 }],
  ])('has as many dots as its room, in its own proportions: %s', (_what, own, room, drawn) => {
    expect(pixelsFor(own, room)).toEqual(drawn);
  });

  it('falls back to a placeholder (never throws) when rasterization fails', async () => {
    // Rasterizer returns null — the browser path does this on any
    // canvas/decode failure. The asset is dropped, the export still
    // succeeds, and a "missing image" placeholder warning is emitted.
    const rasterizeSvg = vi.fn(async () => null);
    const result = await exportPosterPptx(docWithSvgImage(), {
      fetcher: async () => SVG_BYTES,
      rasterizeSvg,
    });

    expect(result.bytes.length).toBeGreaterThan(0);
    const names = Object.keys(unzipSync(result.bytes));
    expect(names.some((n) => /ppt\/media\/.*\.svg$/i.test(n))).toBe(false);
    expect(
      result.warnings.some((w) => w.toLowerCase().includes('could not be loaded')),
    ).toBe(true);
  });

  const firstBytes = (words: string) => Uint8Array.from([...words.padEnd(16, '\0')].map((letter) => letter.charCodeAt(0)));
  const exportOf = async (bytes: Uint8Array, imageSrc: string) => {
    const rasterizeSvg = vi.fn(async () => TINY_PNG_BYTES);
    const { blocks } = docWithSvgImage();
    const file = await exportPosterPptx(makeFixtureDoc({ blocks: blocks.map((block) => ({ ...block, imageSrc })) }), { fetcher: async () => bytes, rasterizeSvg });
    const [picture] = Object.keys(unzipSync(file.bytes)).filter((name) => name.startsWith('ppt/media/image')); // the second is Postr's mark
    return { rasterizeSvg, picture };
  };

  it.each([
    ['PNG', TINY_PNG_BYTES, 'png'],
    ['JPEG', firstBytes('\xff\xd8\xff\xe0'), 'jpe?g'],
    ['GIF', firstBytes('GIF89a'), 'gif'],
  ])('leaves a %s as it is, whatever its name says', async (_type, bytes, ending) => {
    const { rasterizeSvg, picture } = await exportOf(bytes, 'storage://user/poster/figure.webp');
    expect(rasterizeSvg).not.toHaveBeenCalled();
    expect(picture).toMatch(new RegExp(`\\.${ending}$`));
  });

  it.each([
    ['WebP, which PowerPoint 2019 and older leave empty', 'RIFF1234WEBP', 'figure.webp'],
    ['AVIF', '\0\0\0 ftypavif', 'figure.avif'],
    ['AVIF, saved under another name', '\0\0\0 ftypavif', 'figure.png'],
    ['HEIC, as an iPhone saves photos', '\0\0\0 ftypheic', 'IMG_0001.heic'],
    ['BMP', 'BM', 'figure.bmp'],
  ])('has any other picture as the browser draws it: %s', async (_type, start, name) => {
    const bytes = firstBytes(start);
    const { rasterizeSvg, picture } = await exportOf(bytes, `storage://user/poster/${name}`);
    expect(rasterizeSvg).toHaveBeenCalledTimes(1);
    expect(rasterizeSvg.mock.calls[0]).toEqual([bytes, 2400, 2400, expect.not.stringContaining('svg')]);
    expect(picture).toMatch(/\.png$/);
  });
});
