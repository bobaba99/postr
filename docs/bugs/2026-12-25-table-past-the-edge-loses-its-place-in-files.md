---
summary: A table that reaches over the left or the upper edge of the poster stood in another place in the PowerPoint file, whose number for that place was larger than the format allows; it stands where the poster has it now
status: fixed
---

# A table past the edge loses its place in the PowerPoint file

## What happens

Somebody selects a few blocks and pulls them larger by the upper left corner of the group, or drags a table a little over
the edge. The table begins left of the poster or above it, and the poster shows the rest of it. In the PowerPoint file
the same table begins at the edge, so its hidden first column shows and everything in it stands farther right. The number
for its place is larger than the format allows, so a strict program may offer to repair the file or refuse it. Texts,
pictures and shapes past the edge keep their places.

**To see it:** from `apps/web`, with the settings of `.env.example` in the environment, `node
scripts/glow-up-pptx-words.mjs texts-over-the-edge --plain --out /tmp/edge`, then
`unzip -p /tmp/edge/*.pptx ppt/slides/slide1.xml | grep -o '<p:xfrm><a:off[^>]*>'`.

## Attempts

### Attempt 1

- **Hypothesis:** the library that writes the file, pptxgenjs, takes every number below 100 for inches. It asks that
  question three times for the place of a table. A place on the slide is a large number after the first time and stays; a
  negative one is multiplied by 914,400 each time.
- **Method:** the library's code (`getSmartParseNumber`, twice in `addTable`, once more where the slide is written), and
  the practice poster above on the code from before and on the new code.
- **Result:** MEASURED December 25, 2026, for a table whose body begins 2.5 inches left of the poster:

  | | Before | After |
  | --- | --- | --- |
  | Its place in the file, in units of 1/914,400 inch | −1,911,387,144,960,000,000 | −2,286,000 |
  | The most that the format allows | 27,273,042,316,900 | the same |
  | Words that the poster hides and the drawn file shows | 4 | 0 |
  | How far the table stands from its place | 25 units (2.5 inches) | 0 |

  The first number divided by 914,400 twice is −2,286,000, which is −2.5 inches. In the looks Day and Night: 0 and 0.
- **Fixed:** yes, for plain posters and with Glow up.

## Cause

`addTable` in pptxgenjs turns inches into units of the file and asks the same number again later. The library takes a
place as a share of the slide too, and turns the result once more in the same way.

**Same cause elsewhere:** texts, pictures and shapes are turned once (INSPECTED in the library, and the text of the
practice poster that begins 0.05 inches left of the sheet stands in its place). Postr writes tables in one place,
`addTable` in `apps/web/src/export/pptx/writer.ts`.

## Fix

`withTablesInPlace` in `apps/web/src/export/pptx/finishFile.ts` divides a table's negative place by 914,400 twice, together with the
other habits of the library that are put right there.

**Guarded by:** `as a table that reaches over the left or the upper edge does so in the file: %d, %d` in
`apps/web/src/export/__tests__/pptxAsOnSheet.test.ts`, for a plain poster and for one with Glow up, measured and without a
sheet. It was red before.

## Still open

- What Microsoft PowerPoint makes of a file from before the fix is untested. A new export has the right place.

## Lesson

A library that guesses the unit of a number from its size guesses wrong at the border: for zero, for tiny and for
negative numbers. Try those three on every place and size that it takes.
