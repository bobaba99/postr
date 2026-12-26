---
summary: In the PowerPoint file of a plain poster, the items after an inner list lost their marks, a line break inside an item got a number of its own, and every numbered list began at 1; lists are as on the poster now
status: fixed
---

# Lists lose their marks in PowerPoint files

## What happens

Somebody has a list with another list inside one of its items, as a paste from Word or Google Docs brings it, and saves
the poster as a PowerPoint file. The person expects the list of the poster. The file has:

| On the poster | In the file of a plain poster |
| --- | --- |
| The items after an inner list go on: 1, 2, 3 | They stand there as plain text |
| Inner lists stand further in, with ◦ and ▪ | They stand as far in as the outer one, with • |
| A second line inside an item, after Shift and Enter | It gets a mark or a number of its own |
| A list that begins at 5 | It begins at 1 |
| An empty item keeps its mark | The mark is gone |

**To see it:** give a text `<ol><li>Feed the cat<ul><li>Dry food</li><li>Wet food</li></ul></li><li>Count its naps</li></ol>`
and press PowerPoint in the Export tab. Or, from `apps/web`: `node scripts/glow-up-pptx-words.mjs texts-lists-in-lists --plain`,
which exports a practice poster with eight such lists and compares every word and every mark with the sheet.

MEASURED 2026-12-25 on that poster: of 38 marks on the sheet, 21 are in the file as they are, 10 have another sign or
number, 7 are missing, and 3 more stand beside lines that only go on. With Glow up, all 38 are there.

## Attempts

### Attempt 1

- **Hypothesis:** the reader of the text knows one list at a time. An inner list takes the place of the outer one, and
  when it ends, the outer one is forgotten.
- **Method:** the same eight texts through a reader that keeps the outer lists while an inner one is open, and that says
  for each line how deep it is and whether it goes on with the line before.
- **Result:** the marks of all eight texts are those of the sheet: 38 of 38.
- **Fixed:** in files with Glow up, which are new. Plain files wait for the owner's yes, because their lists change.

### Attempt 2 (2026-12-25, plain files)

- **Hypothesis:** plain files need the same two functions, and nothing else of them.
- **Method:** `wordsOf` takes that way for every poster; the check above on the poster with eight such lists, plain.
- **Result:** 38 of 38 marks are those of the sheet, and 0 of its 10 parts are out of place (MEASURED). Before, 21 marks
  were right.
- **Fixed:** yes, in every PowerPoint file.

## Cause

`oneListAtATime` in `apps/web/src/export/listWalker.ts` (until December 25, 2026 a part of `parseRichText` in
`richText.ts`) has one variable for "the list" and one for "the number", and a line that ends inside an item always gets
the mark of the item. `paragraphsToTextProps` in `export/pptx/words.ts` left out how deep a list is and where it begins; it is gone.

**Same cause elsewhere:** the LaTeX files read lists with the same code (INSPECTED; that export is hidden).

## Fix

`listsAsShown` in the same file reads lists as a browser shows them, and `shownWords` in `export/pptx/words.ts` writes
them with PowerPoint's own levels, numbers and line breaks, so a new item goes on counting there. Every PowerPoint file
uses both since the owner said "fix" on December 25, 2026 (`wordsOf` in `export/pptx/shapeKit.ts`).

**Guarded by:** `%s, is as on the sheet` in `apps/web/src/export/__tests__/pptxAsOnSheet.test.ts`, for a plain poster and
for one with Glow up.

## Still open

- The LaTeX files, an export that is hidden, still read lists the old way (`parseRichText`).
- Two numbered lists directly one after the other: PowerPoint's format goes on counting, so the second one needs a first
  number of its own.
- A list that begins at 0 begins at 1 in the file: PowerPoint's format counts from 1 on.
- LibreOffice writes the first number of a list that begins at 5 beside each of its items (MEASURED). PowerPoint counts on,
  5 and 6 (INSPECTED, Microsoft PowerPoint for Mac 16.115.3).

## Lesson

Something that can hold itself, such as a list in a list, needs a stack: one variable for "the current one" is lost as
soon as the inner one ends.
