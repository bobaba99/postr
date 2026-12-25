---
summary: A version restored on a slow connection replaces the poster that is open by the time it arrives.
status: open
---

# A restored version lands on another poster

## What happens

The person clicks Restore in the Versions tab, confirms, and goes on to another poster while the version is still on its
way. The version then replaces the content of that other poster, and autosave stores it there. The poster it belongs to
stays as it was.

**To see it:** MEASURED 2026-12-24 on `origin/main` (8d4531b), in the real editor and dashboard over a database in
memory, with the version held back for 1.5 seconds: Restore on poster A, then open poster B. B's title became
"Old words of A", and its row was written once. It takes a connection slower than the walk from one poster to the next,
so it is rare.

## Attempts

### Attempt 1

- **Hypothesis:** the restore reads which poster is open before its two requests, and changes whichever is open after
  them.
- **Method:** the run above.
- **Result:** confirmed.
- **Fixed:** still open.

## Cause

`apps/web/src/poster/PosterEditor.tsx`, `restoreVersion`: `usePosterStore.getState().restoreVersion(…)` runs after
`loadVersion` and `saveVersion` for the poster that is open at that moment.

**Same cause elsewhere:** the first click on Glow up waited for its drawings in the same way. That one is repaired and
has a test (`apps/web/src/glowup/__tests__/slowDrawings.test.tsx`). Duplicate and "Save version" name their poster in the
request itself (INSPECTED).

## Fix

Proposed: go on only while `usePosterStore.getState().posterId` is still the poster the version belongs to.

## Still open

The repair, until the owner says yes.
