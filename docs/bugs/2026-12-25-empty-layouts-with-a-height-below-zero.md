---
summary: The PowerPoint file of a low plain poster (a slide under 24.5 inches) offered empty layouts with boxes of a height below zero, which the format forbids; the layouts fit the slide of every file now
status: fixed
---

# Empty layouts with a height below zero in PowerPoint files

## What happens

A PowerPoint file from Postr brings five empty layouts for new slides, in the poster's fonts and colors. Somebody makes
a poster of 36 by 24 inches, of A1 on its side, or of 72 by 48 inches, and saves it as a PowerPoint file. In the layout
"Billboard", three boxes for text have a height below zero. On a lower poster, "2-Col Wide Figure" and "Sidebar + Focus"
have one each, and ten boxes begin below the slide's lower edge. The file format forbids a height below zero, so a strict
program may offer to repair the file or leave the layout out. The poster's own slide is drawn apart from these layouts.

Postr takes a slide's size from the poster, and half of it when a side is longer than 56 inches. The boxes fall below
zero on a slide lower than 24.5 inches. All eight sizes on Postr's list are higher; the Custom Size fields take a height
from 10 inches on.

**To see it:** from `apps/web`, with the settings of `.env.example` in the environment,
`node scripts/glow-up-pptx-words.mjs welcome@36x24 --plain --out /tmp/low`, then
`unzip -p /tmp/low/*.pptx 'ppt/slideLayouts/*.xml' | grep -o 'cy="-[0-9]*"'`. The practice poster hangs over the edge of
such a sheet, so the word check of that command ends with "CONTROLS FAILED"; the file is written all the same.

MEASURED December 25, 2026, on files of the plain practice poster `welcome`. Each file has seven layouts, the
library's own among them:

| Poster, inches | Slide, inches | Boxes below zero | Layouts with such a box | Boxes that begin below the slide |
| --- | --- | --- | --- | --- |
| 36 × 24 | 36 × 24 | 3 | 1 | 0 |
| 34 × 23 | 34 × 23 | 3 | 1 | 0 |
| 72 × 48 | 36 × 24 | 3 | 1 | 0 |
| 24 × 18 | 24 × 18 | 5 | 3 | 10 |
| 60 × 36 | 30 × 18 | 5 | 3 | 10 |

With Glow up, seven posters from 24 × 18 to 60 × 40 inches: 0 and 0. On a plain poster of 10 by 57 inches, one box is
0 inches wide.

## Attempts

### Attempt 1

- **Hypothesis:** the layouts are drawn with fixed inches, a title band of 8 and headings of 2, and what is left for text
  falls below zero on a low slide.
- **Method:** a test that saves a poster of six sizes and reads every box of every layout; the same for three sizes from
  Postr's list. The first repair drew the layouts for a slide of 24 by 33 inches and made both sides smaller by one factor.
- **Result:** the six small sizes fail before and pass after, the three from the list pass. A review then swept the sizes
  that people can type and found one drawback: a narrow, high sheet lost height it did not lack. At 1,536 of the 22,388
  sizes whose old layouts were fine, some box no longer held one line (MEASURED, half-inch steps).

### Attempt 2

- **Hypothesis:** each side needs its own factor.
- **Method:** the same sweep over 32,761 sizes from 10 × 10 to 100 × 100 inches and all five heading styles, and two new
  tests: a low slide keeps the widths, a narrow one keeps the heights.
- **Result:** 0 of 22,388 sizes lose a line. In 7,338,464 boxes, 0 lie off the slide, 0 have a side of zero or below,
  and 0 lie on each other. The same check on the old code finds the heights below zero of the table above.
- **Fixed:** in files with Glow up, which are new.

### Attempt 3 (2026-12-25, plain files)

- **Hypothesis:** plain files need the same layouts.
- **Method:** `buildMasters` is the fitting one for every poster; the five posters of the table above, saved plain.
- **Result:** 52 boxes in each file, 0 with a height or a width below zero, 0 that begin below the slide (MEASURED).
- **Fixed:** yes, in every file.

## Cause

`buildMasters` in `apps/web/src/export/pptx/masters.ts` took the title band, the headings and the gaps as fixed inches
and gave the text what remains of the height: in the layout "Billboard", 0.58 of the slide's height less 14.2 inches.

**Same cause elsewhere:** what remains after a subtraction fell below zero in three more places, all fixed here:

- The frame of a heading takes 2 or 3 units of its width and of its height. In a block of 1 or 2 units, which an imported
  PowerPoint file can bring, the frame got a side of up to 0.2 inches below zero. It keeps one unit now.
- A wide picture can be dragged so small that no height is left. The sheet shows nothing of it, and the file had it 1 by
  1 inch large, or 0.001 inches below zero in width. It has a side of 0.001 inches now.
- A turned figure with its caption at the side, in a block narrower than the gap between the two: the gap takes a tenth
  of such a block at most.

The slides of paper-to-slides have one fixed size (INSPECTED).

## Fix

`buildMasters` draws the layouts for a slide of at least 24 by 33 inches, about the smallest sides on Postr's list, then
makes them smaller along the side that is short of room. At the sizes on the list the boxes are where they were.

**Guarded by:** `lie on the slide with all their boxes, each with a width and a height: %s` and
`are made smaller only along the side that is short of room: %s` in `apps/web/src/export/__tests__/pptxMasters.test.ts`;
`keeps a width above zero in each of its parts where its block is narrower than the frame: %s, %s wide`,
`keeps a height above zero in each of its parts where its block is flatter than the frame, and nobody could measure the sheet: %s, %s tall`,
`a picture that %s on the sheet is so in the file too` and
`that somebody turned, in a block narrower than the gap beside its caption, keeps a width above zero` in
`pptxAsOnSheet.test.ts`.

## Still open

- What PowerPoint itself says about such a file: UNVERIFIED.
- The letters in the layouts keep the poster's own size. On a slide under about 19 inches high, some boxes are lower than
  one line of them.

## Lesson

A program that reads a file kindly, such as LibreOffice, shows nothing of a value that the format forbids. Reading every
part of the file against the published schema does, with a few mistakes planted on purpose to see that the check works.
