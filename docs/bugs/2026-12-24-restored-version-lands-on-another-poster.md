---
summary: A slow answer (a restored version, a pasted list, a picture) changed the poster that was open when it arrived, or put back what the person had changed meanwhile.
status: fixed
---

# A restored version lands on another poster

## What happens

The person clicks Restore in the Versions tab, confirms, and goes on to another poster while the version is still on its
way. The version then replaced the content of that other poster, and autosave stored it there. The poster it belongs to
stayed as it was.

Five more places had the same fault. Two of them also touch people who stay on their poster: a reference or an author
typed in by hand while a pasted list was being read was gone when the list arrived, and so were words typed in the first
seconds of a poster whose pictures were still stored inside it.

**To see it:** `cd apps/web && node scripts/keep-work-check.mjs --only V` on the code before the fix (969cc9f). Each
scenario holds the answer back until the person has gone on. In daily use it takes a connection slower than the person,
so it is rare.

## Attempts

### Attempt 1

- **Hypothesis:** the restore reads which poster is open before its two requests, and changes whichever is open after
  them.
- **Method:** Restore on poster A with the version held back for 1.5 seconds, then poster B opened from the dashboard, in
  the real editor over a database in memory.
- **Result:** confirmed. B showed the words of A, and its row was written twice.
- **Fixed:** still open.

### Attempt 2

- **Hypothesis:** everything in the editor that waits and then changes the poster has one of two faults: it changes the
  poster that is open by then, or it writes back a list it read before the wait.
- **Method:** every wait in `poster`, `components`, `charts`, `glowup`, `hooks` and `pages/Editor.tsx` read one by one,
  and one browser scenario for each suspect (V1 to V8), before and after the fix.
- **Result:** six places had it. MEASURED on 2026-12-24 in Chromium, Firefox and Safari's engine; the column "before" is
  Chromium:

| What the person does while the answer is on its way | Before | After |
| --- | --- | --- |
| V1 Restores a version of A and opens B | B shows A's words, 2 writes to B's row | B as it was, 0 writes |
| V3 Restores a version and types on | the words are missing from "Before restore" | they are in it, and one Undo brings them back |
| V4 Types while a picture moves from the poster to storage | the words are gone from the sheet and the row | they stay, also after Undo and Redo, and the picture moves |
| V5 Adds a reference by hand while a pasted list is read | the one typed by hand is gone | both are there |
| V6 Adds an author by hand while a pasted list is read | the one typed by hand is gone | both are there, with the institution |
| V7 Pastes references on A and opens B | B gets them, 2 writes to its row | B as it was, 0 writes; the list waits in A's box |
| V8 Chooses a picture on A and opens A's copy | the copy gets the picture | the copy as it was |
| V2 Restores and stays (control) | restored, one Undo step | restored, one Undo step |

- **Fixed:** yes.

## Cause

The answer was applied with what was known before the wait: `restoreVersion` and `updateBlock` in
`apps/web/src/poster/PosterEditor.tsx` changed the poster that was open by then, the pasted lists in
`apps/web/src/poster/Sidebar.tsx` were added to the lists of the last drawing before the wait, and
`migrateBase64ToStorage` in `apps/web/src/pages/Editor.tsx` put back every block as it was when the poster opened.

**Same cause elsewhere:** the search of attempt 2. These name their poster or change only what they brought (INSPECTED):
pictures pasted or dropped on the canvas, copied blocks, Duplicate, "Save version", the charts, the comments, and the
first click on Glow up, which was repaired with `apps/web/src/glowup/__tests__/slowDrawings.test.tsx`. Import over an
open poster (`ImportPosterModal`) has the fault and is switched off (`IMPORT_ENABLED`).

## Fix

One rule: an answer that had to wait goes to the poster it was asked for, as that poster is by then.

- `apps/web/src/poster/openPosterDoc.ts` answers the question behind the rule: what does this poster hold right now, if
  it is still open?
- `restoreVersion` asks it after each of its two requests, so "Before restore" also holds what was typed meanwhile.
- `updateBlock` changes blocks of the poster it was made for alone (pictures, and logos looked up at Wikipedia).
- The small picture for the dashboard is taken of the sheet on screen, after the account was looked up. `useAutosave`
  takes it while its own poster is open (found by reading; the test below shows it).
- A pasted list joins the lists as they are when the answer is there. When its poster was left, the text stays in its box.
- Pictures on their way to storage go through `settleCopiedFiles`, which copied blocks use already: only the picture
  changes, on the sheet and in every step of Undo and Redo.

**Guarded by:** `apps/web/src/poster/__tests__/lateAnswers.test.tsx`, for example `a version to restore, which also makes
no "Before restore" and reports nothing`, and three tests in `apps/web/src/pages/__tests__/EditorOwnership.test.tsx`, for
example `words typed meanwhile stay, also after Undo and Redo, and the image is the stored one`, and
`a poster opened while the user is looked up gives no picture to the one that was left` in
`apps/web/src/hooks/__tests__/useAutosaveOwner.test.ts`. Of these tests 13 are red on the code before the fix, and the
rest are controls. 19 planted mistakes: a test noticed 18, and the last one
changes only a line in the browser's console.

## Still open

- An answer that arrives after its poster was left is dropped: the person restores the version again, chooses the picture
  again, and sends the pasted list again from its box.
- Import over an open poster, when it is switched on again (`docs/fixes/29-mvp-simplify.md`).

## Lesson

After every wait, ask again which document is open and what it holds; what was read before the wait is history.
