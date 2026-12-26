---
summary: The reference list on the poster shows a journal's name between underscores in place of italics
status: fixed
---

# Underscores around journal names in the reference list

## What happens

Somebody adds a reference with a journal. The list on the poster reads "Keyboard proximity in sibling cats. _Feline
Behavioral Research Letters_." with both underscores to be seen, on screen and on paper. They expect the journal's name
in italics, as the PowerPoint file shows it.

**To see it:** open a poster, add a reference with a journal in the Refs tab in the style APA 7, and look at the
References block. MEASURED
2026-12-25 on the practice poster `study-cats` in `apps/web/scripts/lib/glowUpPosters.mjs`.

## Attempts

### Attempt 1

- **Hypothesis:** the citation styles mark italics with underscores, and the poster prints the marks. Then one list, drawn by
  the old code and by code that hands out pieces of text, differs in exactly those marks.
- **Method:** the same three saved references, drawn on the sheet by the code of `241192d` and by this change.
- **Result:** `_Feline Behavioral Research Letters, 14(3), 88-91_` before; the journal and the volume in italics after.
  MEASURED on December 25, 2026
- **Fixed:** yes

## Cause

`poster/citations.ts` returned one line of text, with `_` on both sides of what should be italic. The PowerPoint and LaTeX
writers turned the marks into italics, and the poster printed them. One text had to say two things, the words and their
look, so in both files underscores that belong to a DOI could be read as marks, too.

**Same cause elsewhere:** the References tab printed the same line. IEEE and Harvard, whose menu is hidden, marked the
journal the same way.

## Fix

The styles hand out pieces of text, each upright or italic, and the poster, the tab and both files draw those pieces.
The marks are gone from the code. The rest of APA 7 came with it: `docs/features/2026-12-25-references-in-apa-7.md`.

**Guarded by:** `apps/web/src/poster/__tests__/referencesTab.test.tsx`: "puts a finished article on the poster, with volume,
issue, pages and DOI"; `apps/web/src/export/__tests__/pptxAsOnSheet.test.ts`: "have the italics of the poster, and a DOI
with its underscores".

## Still open

Everything is closed.

## Lesson

Text and its look belong in separate fields: a mark inside the text shows up wherever somebody forgets to read it, and
clashes with the same sign in the content.
