---
summary: While a PowerPoint file was made, a look at another sidebar tab could lead to a second file for a second credit, and another poster that was opened got into the first one's file
status: fixed
---

# A second PowerPoint file for a second credit

## What happens

Somebody presses PowerPoint in the Export tab and looks at another tab of the sidebar while the file is being made. Back
in the Export tab the button is ready again, as if nothing had been pressed. A second press makes a second file and takes
a second credit. The notes about the first file ("Fonts are referenced by name…") are gone too.

**To see it:** in the editor, with 3 credits: PowerPoint, the Layout tab, the Export tab, PowerPoint. A poster with
several charts, or a slow connection, leaves time for it.

## Attempts

### Attempt 1

- **Hypothesis:** the running export is a state of the buttons (`useState` in `EditableExportButtons.tsx`), and the
  sidebar takes the buttons off the page with their tab. The export itself runs on.
- **Method:** a test in the whole editor with drawings that arrive late: press, change the tab, come back, look at the
  button, press again.
- **Result:** the button was ready to press while the export was running.
- **Fixed:** yes. With the state outside of the buttons, the button stays busy, and one file and one credit come out of
  it.

### Attempt 2 (2026-12-25, found in the last review)

- **Hypothesis:** the export reads the open poster once more when the writer is loaded, so that a block that moved in the
  meantime is in the file. Where somebody opened another poster by then, it reads that one.
- **Method:** the whole editor with a writer that arrives late: PowerPoint on one poster, back to the dashboard, another
  poster, and then the writer.
- **Result:** the file had the first poster's name and the second one's words, for one credit: with a look, with a chart,
  and plain.
- **Fixed:** yes. The export remembers which poster was clicked. A plain poster comes as it was then. One with a look or
  with charts has to be copied from its sheet, so there is no file, the credit stays, and the Export tab says "The poster
  was closed before its file was ready, so nothing was exported."

### Attempt 3 (2026-12-25, found in the review of attempt 2)

- **Hypothesis:** the state outside of the buttons is one for all posters. The notes, a failure and "busy" of the first
  poster's export show in the Export tab of the poster that is open then.
- **Method:** the same clicks, with a look at the Export tab of the other poster while the file is made and after it, and
  then at that of the first one.
- **Result:** the other poster's tab was busy, and it showed the notes, or "Something went wrong", about the first one's file.
- **Fixed:** yes. The state is kept for each poster. The notes wait on the Export tab of the poster they are about.

## Cause

`apps/web/src/poster/sidebar/EditableExportButtons.tsx` kept "busy", the notes and the outcome in the component, and took
"the open poster" for "the poster that was clicked".

**Same cause elsewhere:** INSPECTED (`grep -rn "consumeExportCredit\|unlockGlowUp" apps/web/src` for what spends a credit,
`grep -rn "setBusy" apps/web/src/poster` for the pattern). The other button that spends one saves a PDF with Glow up; the
server unlocks a poster once, so a second press costs nothing. `PostrExportButton.tsx` keeps its state the same way and is
free: a second press saves a second copy.

## Fix

The state of each poster's export lives in a small store beside the component. Buttons that go off the page clear their
poster's once its export is over, so the next visit starts fresh.

**Guarded by:** `a look at another tab changes nothing: one file, one credit, and its notes are there on the way back`,
`has nothing to do with it: %s has to be copied from its sheet, so there is no file, and the credit stays`,
`does not get into the file of a plain poster, which comes as it was clicked, and the notes about it wait on its own Export tab`
and `hears nothing of a failure either` in `apps/web/src/glowup/save/__tests__/powerPointLoading.test.tsx`, red before the
fix and green after.

## Still open

Everything is closed.

## Lesson

Something that costs money keeps its "busy" outside of a component that a click elsewhere can remove, and it remembers
what was clicked: after a wait, "the open one" may be another, and so may the page that shows the outcome.
