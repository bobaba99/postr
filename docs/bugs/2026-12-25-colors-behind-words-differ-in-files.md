---
summary: In a PowerPoint file, highlighted words stood on a color 2.5 to 3 times as strong as on the poster, bold names were thin, turned names and references stood upright, and the caption of an empty figure was missing; the file follows the poster now, also where one color lies on another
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
| A block that is more than 1,000 units wide or away, or a turned figure there | A length with a fraction, which the format forbids |
| Every object is one of its own | A table has the number of another object |

A second review, of the first fix, found five more:

| On the poster | In the file after attempt 1 |
| --- | --- |
| A highlight on the color of a style, or inside another highlight, shows both | The highlight alone on the paper, or one of the two |
| The see-through color of a style lets the drawings of a Glow up show | A full color that covers them |
| Colors in the forms of other programs, such as `rgba(255, 235, 59, 40%)` and `rgb(255 235 59)` | The full color, or white |
| Pale letters let what is below them through | A paler full color |
| Two institutions, while a row without a name belongs to one of them | That one alone |

A third review found one more: words in a `<mark>`, as other programs write it, are black on yellow in every browser. In the
file they had the color of the words around them, on a dark poster white on yellow.

**To see it:** from `apps/web`, with the settings of `.env.example` in the environment, `node
scripts/glow-up-pptx-words.mjs texts-on-colors texts-styles-with-colors texts-styles-with-colors-boxed texts-turned-lists --plain`.
It exports four practice posters with the editor's buttons and compares every word of the file with the same word on the
sheet: its place, its letters and the color behind it. The last four rows of the first table are read from the file
itself, by the tests below.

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
- **Fixed:** yes, for one color on the paper.

### Attempt 2

- **Hypothesis:** attempt 1 mixes each see-through color with the paper alone, once and for all. So a color on another
  color is wrong again, and a color that was mixed covers what the poster shows through it.
- **Method:** the practice posters got highlighted words on the colors of styles, a color inside another one, pale
  letters, the forms of other programs, and a waiting author who belongs to one of two institutions. The check ran on the
  code after attempt 1 and on the new code. Expected colors in the tests come from plain arithmetic, those of the other
  forms from Chromium.
- **Result:** MEASURED with `node scripts/glow-up-pptx-words.mjs texts-on-colors texts-styles-with-colors
  texts-styles-with-colors-boxed --plain`:

  | | After attempt 1 | Now |
  | --- | --- | --- |
  | Parts with another color behind their words, of 21 | 8 | 0 |
  | Words that are missing | 4, the second institution | 0 |
  | Parts out of place | 1, the first institution, by 26 units | 0 |

  In the looks Day and Night: 0, 0 and 0.
- **Fixed:** yes, in every PowerPoint file.

### Attempt 3

- **Hypothesis:** the reader of the text knows the yellow that browsers lay behind a `<mark>`, and leaves out the black
  that they give its letters.
- **Method:** the check above left the color of such words out, as a blind spot. It compares them now, and
  `texts-on-colors` has one inside green words.
- **Result:** MEASURED: "color 000000 to 1F6F6F" with the code from before, and 0 words with another color now.
- **Fixed:** yes, in every PowerPoint file.

## Cause

`cssColorToHex6` in `apps/web/src/export/richText.ts` reads `#FFEB3B66` as `FFEB3B`, and `runOptions` in
`export/pptx/words.ts` wrote that behind the words. The rest are single settings that `addAuthors`, `addReferences`,
`addImage` and `addTable` in `export/pptx/writer.ts` left out.

**Same cause elsewhere:** see-through letters, as a paste can bring them, came out in the full color too; fixed here. The
lines of tables already mixed their colors with the paper. The hidden LaTeX export takes the six digits of a highlight
as well (`export/latex/writer.ts`); it stays as it is.

## Fix

`readColor` in `richText.ts` reads a color and how much of it covers what lies below, in every form that a poster can
have. In letters and in the box of a block, PowerPoint knows see-through colors, so these stay as they are (`asFill` in
`export/pptx/words.ts`); a heading's tint and the color of its style become one (`onTop`). Behind single words PowerPoint
has only full colors: `colorOnPaper` mixes them with all that lies below, which is the poster's color or the banner of a
Glow up, then the tint of a heading or of a table's first row, then the color of the style.

**Guarded by:** `is as pale as on the white sheet: %s`, `lets the paper through, whatever its color, and the banner behind the title`,
`lies on the tint of a filled heading, and of the first row of a table`,
`of a style lies behind the whole block, as tall as the sheet draws it: %s`, `are as heavy as their style says: %d`,
`leave the numbers of the institutions out while nobody is named`, `%s turn with their block, around its middle`,
`that still waits for its picture has its caption` and
`as a table has the pale tint of its first row, a 25th of the accent color, which lets a picture under the table through`
in `apps/web/src/export/__tests__/pptxAsOnSheet.test.ts`, each for a plain poster and for one with Glow up. The second table by `lies on the color that a style lays behind every word: %s, %s, %s`, `is the one that the sheet shows, with %s`,
`is both where a see-through one lies in another`, `is under letters that are as see-through as on the sheet`,
`the see-through color of a style lets the tint of its headings through (%s, filled: %s)`,
`see-through letters of the title stay so, also on a banner where they read well` and
`list every institution while nobody is named, also when somebody who waits for a name belongs to one of them` there, and
by the tests of `readColor` in `richText.test.ts`; words in a `<mark>` by
`maps mark to the browser's colors: black on yellow, but for words with a color of their own` there. The last four rows of
the first table by `ten lists deep stays within the nine depths that PowerPoint has, and its words as far in as on the sheet`,
`has whole numbers for a block that stands or reaches more than 100 inches away, still off the slide`,
`has whole numbers for a turned figure there, with its caption: %s` and
`has a number of its own for every object on the slide` there, and by the test on narrow frames in
`docs/bugs/2026-12-25-empty-layouts-with-a-height-below-zero.md`. Mistakes planted on purpose: 32 in attempt 1 and
51 in attempt 2, each noticed; one and three of them slipped through at first and have a test of their own now.

## Still open

- The caption and the note of a turned picture stay upright.
- The number or the dot of a list item takes the bold, the slant and the color of the item's first word.
- A color that a style lays behind its texts reaches one unit farther on each side than on the poster. Behind a text of one
  line it is 12 units tall, the least height of a block.
- A highlight on words that stand on a picture is mixed with the paper: PowerPoint has only full colors behind words.

## Lesson

A check that compares two sides has to see everything a person sees. Ours read a highlight's color on the poster and
dropped its strength, as the file did, so both sides agreed on the wrong color. And it needs samples that combine two
things: each color was right by itself, and wrong on another one.
