---
summary: The reference list on the poster shows a journal's name between underscores in place of italics
status: open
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

Found while taking pictures of finished posters; the fix waits for the owner's yes.

INSPECTED: in `apps/web/src/poster/citations.ts`, APA 7, IEEE and Harvard mark the journal as `_name_`, and Vancouver
writes the plain name. `RefsBlock` in `apps/web/src/poster/blocks.tsx` prints that text as it is. The PowerPoint writer
turns the marks into italics.

## Still open

- Turn the marks into italics where the list is drawn, for the three styles that write them.
