---
summary: In a PowerPoint file, a photo from a phone held upright lay on its side, a figure saved as SVG was a small blurred picture, an AVIF or HEIC picture was gone, and the first row of a table covered the picture below it; the file shows every picture as the poster does now
status: fixed
---

# Pictures differ in PowerPoint files

## What happens

Somebody uploads a photo from a phone, or a figure that R or Python saved as SVG, and saves the poster as a PowerPoint
file. The person expects the pictures of the poster. A third independent review drew both sides and compared them as
pictures:

| On the poster | In the file |
| --- | --- |
| A photo that the phone held upright stands upright | It lies on its side, squeezed into the same frame |
| A figure or a logo saved as SVG is sharp at any size | A picture with 14 to 42 dots an inch; charts made in Postr have 300 |
| An AVIF picture, or a HEIC one, which Safari shows | An empty frame |
| A picture below a table shows through its first row | A nearly white bar |

**To see it:** from `apps/web`, with the settings of `.env.example` in the environment, `node
scripts/glow-up-pptx-words.mjs pictures --plain`. It exports a practice poster with eight pictures through the editor's
buttons, draws the file with LibreOffice, and compares every picture with the same place on the sheet.

## Attempts

### Attempt 1

- **Hypothesis:** the file gets the bytes of an upload as they came. A browser does three things with them before anybody
  sees the picture: it turns a photo by the note of the camera, draws an SVG as large as its room, and reads formats that
  PowerPoint shows empty.
- **Method:** the check above learned to compare pictures, 1,600 points in each, and to count the dots of an inch. It ran
  on the code from before (`89e01ea7`) and on the new one.
- **Result:** MEASURED, the share of each picture that looks different:

  | Picture | Before | After |
  | --- | --- | --- |
  | Photo whose note says "a quarter to the right" | 32.3 % | 0.0 % |
  | Photo that is mirrored and turned, filling its frame | 38.7 % | 0.0 % |
  | Photo upside down, in a block that is turned by half | 44.4 % | 0.0 % |
  | Figure as Python saves it | 49.7 %, 42 dots an inch | 0.0 %, 300 dots |
  | Logo as SVG | 0.0 %, 14 dots an inch | 0.8 %, 300 dots |
  | WebP | 0.0 % | 0.0 % |
  | AVIF | 100 % | 0.2 % |
  | Panel with a table on it | 12.4 %, 14 dots an inch | 0.0 %, 300 dots |

  Each picture beside itself upside down counts as another one, so the comparison notices a turned picture.
- **Fixed:** yes, in every PowerPoint file.
- **After it:** the tests on GitHub ran until their time was up. `powerPointFile.test.tsx` gave a block a made-up picture of
  three bytes, the export now asks the browser to draw such a picture, and jsdom, the browser of the tests, stays silent
  about it. Real browsers answer: MEASURED in Chromium, Firefox and WebKit with three zero bytes, no bytes, words
  named SVG and half a PNG, each reported as broken within 64 ms. The test has a real picture now, and the 2,579 tests of
  the export and of Glow up pass in 76 files.

## Cause

`addImage` in `apps/web/src/export/pptx/writer.ts` wrote each upload as it came. For an SVG,
`export/pptx/rasterizeSvg.ts` drew the picture with the size that the file names for a screen, 614 dots for a figure of
Python. `addTable` mixed the pale tint of the first row with the color of the paper.

**Same cause elsewhere:** the PDF comes from the browser, which does all of this itself. The two exports that are hidden,
LaTeX and slides, take the bytes as they come as well (INSPECTED); they stay as they are.

## Fix

- `export/pptx/photo.ts` reads the note of a photo and turns the frame, as PowerPoint does when somebody inserts such a
  photo. The dots of the photo stay as they are, and its note says "as it lies" from then on.
- An SVG is drawn with 300 dots for each inch of its room on the sheet, up to 16.8 million in all, like a chart
  (`pixelsFor` in `rasterizeSvg.ts`).
- PNG, JPEG and GIF go into the file as they came. Every other picture is drawn by the browser first, WebP among them,
  which PowerPoint shows since 2021. A picture that the browser finds unreadable, too, leaves its frame and a message, as
  before.
- The tint of a table's first row stays see-through.

**Guarded by:** `stands as on the sheet: note %d, %s`, `turns with its block on top of that`,
`keeps every byte but its note, which says "as it lies", so that no program turns it twice` and `that %s lies as it is` in
`apps/web/src/export/__tests__/pptxPhotos.test.ts`; `draws it %s`, `has as many dots as its room, in its own proportions: %s`,
`leaves a %s as it is, whatever its name says` and `has any other picture as the browser draws it: %s` in
`pptxSvgRaster.test.ts`; `as a table has the pale tint of its first row, a 25th of the accent color, which lets a picture under the table through`
in `pptxAsOnSheet.test.ts`. The browser's own drawing by the claim PICTURE of `scripts/glow-up-pptx-words.mjs`. Mistakes
planted on purpose, here and in the marks of lists: 45, each noticed; five of them slipped through at first and have a test
of their own now, and one needless condition is gone.

## Still open

- A photo with a color profile keeps it. Whether every program shows such a photo in the poster's colors is UNVERIFIED.
- LibreOffice draws a hairline at the edge of a turned photo. How PowerPoint draws that edge is UNVERIFIED.

## Lesson

A browser does more than show the bytes of a picture: it turns, scales and decodes them. Whatever leaves the browser has to
do the same. And a check that compares words is blind for pictures: this fault was older than every check of the export.
