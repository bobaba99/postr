---
summary: A plain poster's PowerPoint file differs from the poster (looser lines, thin heading lines, names across a long title, low tables, notes over the next heading); fixed for files with Glow up
status: open
---

# A plain poster's PowerPoint file differs from the poster

## What happens

Somebody saves a plain poster as a PowerPoint file. The lines of the title, the names, the headings and the body text lie
a fifth further apart than on the poster, and those of the references a quarter, so a full column runs into what stands
below it. In captions, notes and tables the lines lie closer together than there. The title and the headings sit lower in
their places. The line under or beside a heading, and the box around one, are much thinner than on the poster, and the
words touch the bar at their side.

Below a title that needs more lines than its block, the poster pushes everything down. The file has all of it where it was
saved, so the names lie across the title and the headings cut into the text above them. That is the poster every new
account starts with. Tables are 40 % as tall as on the poster, with letters a tenth smaller, and the note under a table
lies on the next heading. The lines of a table are about seven times as thin as on the poster. A logo in a block that
somebody dragged wider is stretched to the block. In a file at half size (a poster over 56 inches), the margins stay at
full size.

Where a numbered heading needs two lines, the second one begins under the number, about an inch further left than on the
poster. In a narrow column, a long word of a heading leaves its number alone on the first line. The words of a list stand
further left than on the poster, close to the text above and below, and LibreOffice counts every item of a numbered list
as "1.". The 2 of H₂O hangs so low that LibreOffice pushes the next line down. A picture with its caption at its side is
drawn about 1.6 times too wide. On an older poster with a turned text, the text stands beside its place.

**To see it:** make a poster with eight lines of text in a block, press PowerPoint in the Export tab, open the file and
put it next to the poster.

MEASURED 2026-12-24 in LibreOffice 26.2, on the practice poster `study-long-words`, 48 × 36 inches, with Arial on the
sheet and Liberation Sans, whose letters are as wide, in the file's drawing:

| | On the poster | In the file |
| --- | --- | --- |
| Distance between two lines of body text, 36 pt, line height 1.55 | 55.8 pt | 66.95 pt (+20 %) |
| Eight lines of body text | 446 pt | 536 pt |
| Line under a heading | 10.8 pt | 1 pt |
| Thick line under a heading, and the bar at its side | 21.6 pt | 2.4 and 2.5 pt |
| Box around a heading | 7.2 pt | 1 pt |
| Lines of a table: thin, under its first row, first and last | 5.76 pt at a third of their color, 7.2 and 10.8 pt | 0.75, 1 and 1.5 pt |

MEASURED 2026-12-25 with `node scripts/glow-up-pptx-words.mjs --plain` (from `apps/web`), which compares every word of
the file with the sheet: in 34 files of practice posters, 361 of 435 parts begin more than 0.2 inches away from their
place, and in 9 files words of two parts lie on each other. 83 parts, captions and reference lists among them, have words
in another color, weight, slant or size than on the sheet. The same posters with Glow up: 0, 0 and 0.

## Attempts

### Attempt 1

- **Hypothesis:** The writer hands the poster's line height to PowerPoint as it is. The poster counts it from the size
  of the letters; PowerPoint counts it from its own single spacing, about 1.2 times that size.
- **Method:** In files with Glow up the line height is divided by 1.2 (`lineSpacing` in `export/pptx/shapeKit.ts`), and
  the same poster is saved again.
- **Result:** 55.70 pt between two lines, against 55.8 pt on the poster. The words stand level with the look's icons.
- **Fixed:** in files with Glow up, which are new. Plain files wait for the owner's yes, because their text moves.

### Attempt 2 (2026-12-25)

- **Hypothesis:** the writer works from the saved blocks, and the sheet from what it draws: the height of the title, of a
  heading, of a table's rows and of a caption. Where the two differ, the file takes the wrong one.
- **Method:** the sheet is measured when the file is made (`glowup/measure.ts`, `placesOf` in `glowup/dress.ts`), and the
  writer takes places, heights and margins from there. The check above, before and after, for files with Glow up.
- **Result:** 90 parts out of place in 13 of 23 files before, 0 after: in every look, with the look's
  heading lines and with the poster's own, and on 72 × 48 inches.
- **Fixed:** in files with Glow up.

### Attempt 3 (2026-12-25)

- **Hypothesis:** the check above looked at the first and the last word of each part and skipped words that found no partner,
  7.2 % of them, so it missed what goes wrong between them: a reviewer found the headings of two lines, the lists and the
  stretched pictures with a comparison of their own.
- **Method:** in files with Glow up, a tab and a hanging indent at the place where the sheet has the words of a heading,
  and a frame as wide as these words need; the sheet's indent for lists, and its room above and below them; lowered
  letters as low as there; a picture's own proportions; the middle of a turned text where the sheet has it; and each
  paragraph's settings once (`tidied` in `export/pptx/look/slidePatch.ts`). The check now compares every word, list
  numbers and turned words included, and has eleven more posters with these cases.
- **Result:** on 12 posters with these cases, the stricter check finds 45 of 130 parts out of place before, and 79 words
  or list marks that are missing or besides; after, 0 and 0. All 34 posters in four looks, 30,040 words: 0 missing, 0 parts
  out of place, 0 on each other, 0 in another style. Two lines that are full to within half a percent of their room break
  one word apart (user-long, texts-lists).
- **Fixed:** in files with Glow up.

## Cause

In `export/pptx/`, `styleOptions` (`shapeKit.ts`) and `addAuthors` (`writer.ts`) pass on a CSS line height as
`lineSpacingMultiple`, and the references get a fixed 1.2 where the sheet has 1.15. `addHeading` (`headingShape.ts`) takes
widths in points that the poster has in tenths of an inch: 1, 2.4 and 2.5 pt for 1.5, 3 and 3 units (`headingBorderStyle`
in `poster/blocks.tsx`). The writer also reads every block's saved place and height, which the sheet corrects when it
draws (`effectiveTop` in `poster/blockGeometry.ts` for the title that pushes the rest).

**Same cause elsewhere:** `masters.ts` hands on the same line heights for the layouts that empty slides start from.

## Fix

Files with Glow up have it already: everything behind `ctx.look` in `export/pptx/writer.ts`, `shapeKit.ts` and
`headingShape.ts`. For plain files: measure the sheet for them too, and take the same way.

## Still open

- The owner's yes for plain files.
- The library writes a paragraph's settings before every run of that paragraph; the file format has them once, at its
  start, as files with Glow up do. PowerPoint's reaction is UNVERIFIED; the library is in wide use.

## Lesson

A line height is a share of the letters' size on the web and a share of single spacing in PowerPoint: divide by 1.2. And
an export that works from saved boxes needs a check that compares every word with the screen, and that fails on each word
it misses: a check that skips those hides exactly the faults that move them.
