---
summary: In a PowerPoint file, highlighted words stood on a color 2.5 to 3 times as strong as on the poster, bold names were thin, turned names and references stood upright, and the caption of an empty figure was missing; the file follows the poster now
status: fixed
---

# Colors behind words differ in PowerPoint files

## What happens

Somebody highlights a few words with the toolbar, sets the names in bold, or turns the block with the references, and
saves the poster as a PowerPoint file. The person expects what the poster shows. An independent review of the export
compared both sides, part by part, and found eleven differences:

| On the poster | In the file |
| --- | --- |
| A highlight has 33 to 40 percent of its color: the yellow is a pale one, `#FFF7B1` | The full color, `#FFEB3B` |
| A color that a style lays behind every title, heading or text (posters from before the highlighter) | White |
| The first row of a table has a pale tint | White |
| Names set to 600 or 700 are bold | Thin |
| Institutions stand alone while nobody is named | They have numbers, bold, on lines farther apart |
| Turned names and turned references | Upright |
| `Figure 1.` with its caption, while the figure still waits for its picture | Missing |
| Ten lists inside each other | A tenth depth, which the format forbids |
| A heading in a block of 2 or 3 units, in a box or beside a bar | A frame with a height below zero |
| A block that is more than 1,000 units wide or away | A length with a fraction, which the format forbids |
| Every object is one of its own | A table has the number of another object |

**To see it:** from `apps/web`, with the settings of `.env.example` in the environment, `node
scripts/glow-up-pptx-words.mjs texts-on-colors texts-styles-with-colors texts-styles-with-colors-boxed texts-turned-lists --plain`.
It exports four practice posters with the editor's buttons and compares every word of the file with the same word on the
sheet: its place, its letters and the color behind it. The last four rows are read from the file itself, by the tests
below.

## Attempts

### Attempt 1

- **Hypothesis:** the file takes a color's six digits and leaves out how much of it covers the paper. The other
  differences are settings that the sheet has and the writer never asked for.
- **Method:** the check above learned to compare the color behind the letters, and to read turned names and lone
  captions. It ran on the code from before and on the code with the fixes. Expected colors in the tests were worked out
  by plain arithmetic, apart from the app.
- **Result:** MEASURED on the four posters, plain:

  | | Before | After |
  | --- | --- | --- |
  | Words that are missing or have a number too many | 11 | 0 |
  | Parts out of place, of 27 | 7, the farthest by 84 units | 0 |
  | Parts with other letters or another color behind them | 15 | 0 |

  The same four posters in the looks Day and Night: 0, 0 and 0. The tests for the last four rows were red before and are
  green now.
- **Fixed:** yes, in every PowerPoint file.

## Cause

`cssColorToHex6` in `apps/web/src/export/richText.ts` reads `#FFEB3B66` as `FFEB3B`, and `runOptions` in
`export/pptx/words.ts` wrote that behind the words. The rest are single settings that `addAuthors`, `addReferences`,
`addImage` and `addTable` in `export/pptx/writer.ts` left out.

**Same cause elsewhere:** see-through letters, as a paste can bring them, came out in the full color too; fixed here. The
lines of tables already mixed their colors with the paper.

## Fix

`colorOnPaper` in `richText.ts` mixes a see-through color with what lies below it: the poster's color, the banner of a
Glow up, or the tint of a heading or of a table's first row. PowerPoint itself has only full colors behind words.

**Guarded by:** `is as pale as on the white sheet: %s`, `lets the paper through, whatever its color, and the banner behind the title`,
`lies on the tint of a filled heading, and of the first row of a table`,
`of a style lies behind the whole block, as tall as the sheet draws it: %s`, `are as heavy as their style says: %d`,
`leave the numbers of the institutions out while nobody is named`, `%s turn with their block, around its middle`,
`that still waits for its picture has its caption` and `as a table has the pale tint of its first row, a 25th of the accent color`
in `apps/web/src/export/__tests__/pptxAsOnSheet.test.ts`, each for a plain poster and for one with Glow up; the last four
rows by `ten lists deep stays within the nine depths that PowerPoint has, and its words as far in as on the sheet`,
`has whole numbers for a block that stands or reaches more than 100 inches away, still off the slide` and
`has a number of its own for every object on the slide` there, and by the test on narrow frames in
`docs/bugs/2026-12-25-empty-layouts-with-a-height-below-zero.md`. Mistakes planted on purpose: 32, each noticed; one
slipped through at first, and its test is stricter now.

## Still open

- The caption and the note of a turned picture stay upright.
- The number of a list item takes the bold or the slant of the item's first word.
- A turned text with ten or more list items stands 1.5 units beside its place.
- A color that a style lays behind its texts reaches one unit farther on each side than on the poster.

## Lesson

A check that compares two sides has to see everything a person sees. Ours read a highlight's color on the poster and
dropped its strength, as the file did, so both sides agreed on the wrong color.
