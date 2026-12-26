# Fix plan — approved 2026-09-27

Readable version: https://claude.ai/artifact/Uip1hzXaK9ssopFvzwH755 (owner-private).
Every number below was measured in the 2026-09-27 planning round (real editor
in Chromium with the backend faked at the network layer; real matplotlib
3.10.8; Rscript 4.6.0 + ggplot2 4.0.3). Harnesses are committed with the fix
they prove.

**Per-fix process (owner's rule, revised 2026-09-27):**

1. Symptom, reproduced from the user's entry point.
2. Hypotheses stated explicitly, including alternatives to rule out, each with
   the prediction that would confirm or refute it.
3. A reusable, committed script that tests each hypothesis (a vitest file when
   jsdom can observe it, a browser harness in `apps/web/scripts/` when it
   needs layout). Results recorded as numbers.
4. **Two independent reviews confirm the issue exists** before any fix — each
   reviewer uses its own method and scripts, not the author's.
5. Fix. Re-run the hypothesis scripts; falsify (revert the fix, confirm red).
   For a fix with several parts, falsify each part:
   `apps/web/scripts/mutation-check.mjs` with a mutant spec next to the record
   (`docs/fixes/NN-slug.mutants.json`). Every mutant must be killed.
6. Independent review of the fix.
7. An engineering record per fix in `docs/fixes/NN-slug.md`: symptom,
   hypotheses, method, results before, root cause, fix, results after,
   review outcomes, what it does not cover.

One branch per cause.

## Owner decisions

- Poster-size wipe goes before the 13-inch fit problem.
- Changing poster size asks first, then moves existing blocks onto the new sheet.
- Guidelines panel starts closed on small screens.
- Undo is PowerPoint-style: one history, works inside text, large changes too.
- A pasted plot script survives a reload.
- Owner check: undo of deleted text/components works in real Chrome. Redo
  after undoing typing is still unconfirmed (settled by item 12: measured
  in Playwright's Chromium, Firefox and WebKit, record 12; real browsers
  with a physical keyboard are the owner's check, manual flow 29).

## Assumptions accepted with the plan

- Poster gutter 64 px (owner decision; fix 03 measured handles still under the rulers at large fitted zooms, 4 of 12 cases, record 03 section 10). The owner kept the gutter and chose to fix the controls instead: item 19 (2026-09-30).
- "Small screen" = viewport narrower than 1600 px.
- Pasted script saved per poster in this browser (localStorage), not in the poster.
- Undo history 50 -> 100 steps (applied by fix 12, `UNDO_HISTORY_LIMIT`).

## Order

| # | Fix | Effect | Size | Ref |
|---|---|---|---|---|
| 1 | A sidebar change wipes the undo history | loses work | S-M | new |
| 2 | A new poster size replaces the whole poster | loses work | M | new |
| 3 | Fit leaves the far edge cut off (36 px, 64/64 configs) | looks broken | S | F5 |
| 4 | Rulers off by up to 30 in | wrong result | S | new |
| 5 | Printing from Preview runs the title into the authors (up to 1.9 in) | wrong result | S | O1, O3 |
| 6 | Group move/resize can't be undone | looks broken | S | F1 |
| 7 | Leaving the Figure tab loses the pasted script; must survive reload | loses work | M | FR9 |
| 8 | A failed save is treated as saved | loses work | M | F7c |
| 9 | *Moved to the Later list (outside the MVP scope, 2026-09-30).* | | | |
| 10 | *Moved to the Later list (outside the MVP scope, 2026-09-30).* | | | |
| 11 | *Moved to the Later list (outside the MVP scope, 2026-09-30).* | | | |
| 12 | PowerPoint-style undo (text undo goes to the browser today) | looks broken | L | F2 |
| 13 | Checker can't read its own Python fix; per-element rcParams ignored (re-lands 1.0x ticks) | wrong result | M | W1, W2 |
| 14 | seaborn contexts / style sheets misread | wrong result | M | W3 |
| 15 | Check does nothing when it can't tell R from Python (re-lands detection) | dead end | S-M | W4 |
| 16 | R fix attached to print(p) passes but changes nothing | wrong result | M | new |
| 17 | *Moved to the Later list (outside the MVP scope, 2026-09-30).* | | | |
| 18 | *Moved to the Later list (outside the MVP scope, 2026-09-30).* | | | |
| 19 | Block controls (handles, rotate and move) stay one size on screen at every zoom | looks broken | M | fix 03 question |
| 20 | Toolbar buttons show a focus ring only after Tab, not after a mouse click then a key | annoyance | S | fix 03 question |
| 21 | *Parked on the Later list by the owner (2026-09-30).* | | | |
| 22 | *Parked on the Later list by the owner (2026-09-30).* | | | |

**Re-ranked for first users (2026-09-30).** The owner asked for the remaining items to be ranked by their effect on a first visitor's sessions, and for anything outside the MVP scope to move to Later. Real traffic was too small to rank with (59 visitors in 30 days, Vercel Web Analytics, MEASURED), so reach is judgment; each item was re-measured on main first (the ranking evidence, `scratchpad/ranking-evidence/`, MEASURED per item). A Jev screen (jev-1.13.0, unvalidated for this question) was used only to pick which items to argue; a skeptic per disputed item decided from the evidence. Order now: **23** (new, privacy: a visitor could open someone else's shared poster; first), then **13, 15, 7, 12, 19, 14, 20, 16, 5, 6, 8**. Folded rather than dropped: 18's real-R/Python harness becomes the instrument of 13–16; 10's "Try again discards unsaved work" and 11's "a refused save is blamed on the connection" join item 8's scope. Two fixes run at once.

Items 19–22 come from the owner's answers to fix 03's questions (2026-09-30). The goal the owner set: the editor adapts to every screen size and feels smooth. Later the same day the owner parked 21 and 22 on the Later list and kept 19 and 20, while the remaining items are re-ranked by their effect on a first visitor.

## MVP scope and the Later list

The owner's definition of the MVP (2026-09-30): a usable poster editor where
most functionality works well, particularly the normal functions and workflow
people know from PowerPoint: inserting blocks, pasting tables, checking a
plot's code for readability, a working logo, author and reference-list setup,
theme colours, and the editing functions (undo, paste and the rest).

A new finding that does not block that scope goes on the Later list below
(and the fix board's Later section), with its label and who measured it: no
plan item, no skeptic, no owner question. Only a finding that blocks the
scope becomes a plan item or a question for the owner.

### Stopped here (the owner, 2026-10-16: "after fix 4, 20, 35, 37, 38, and 39, stop with fixes, it should be good enough for marketing now")

Not started, moved to Later with the MVP build list's remaining lines (`docs/launch/mvp-editor/bounded-designs.md` §5.2):

- **#13, the block menu on every kind** (right-click: Cut · Copy · Paste · Duplicate · Bring to Front · Send to Back · Delete; today the menu skips title, text, heading, authors and table, and offers one-step Bring Forward / Send Back only). Record 36 found that Esc does not close it (below).
- **#12, the window's 8 tabs** (Design merging Layout and Style, Format for "edit block", the Format-opening rule, the tour's targets renamed).
- **#14, the blocks' rules**: Insert › Logo skips the locked credit mark (it can select the mark and add nothing, INSPECTED by record 35); Insert lists Title and Authors while the poster has none; Tab in a table's last cell adds a row; ~~`.enw` dropped~~ done on 2026-12-25 (`docs/features/2026-12-25-references-in-apa-7.md`).
- **#15, a palette pick clears per-level colours.**
- **The orphan-files clean-up** (948 of 961 poster files on production belong to users who no longer exist; since record 35 each Replace leaves one unused file). Files referenced by any poster's blocks or saved versions are never deleted (record 35, F35-FC-3). A purge script the owner runs.
- **New posters start at the database default's 158.4 pt title** (record 37, R37-1; production's column default confirmed read-only): write a new poster with the editor's own defaults.

### Later

- The sidebar's tabs: a screen reader does not hear which one is open, and
  after a click on a tab the arrow keys and Backspace still act on the picked
  block (INSPECTED, review of the Glow up tab, 2026-12-25; all eleven tabs).
- Where keyboard focus goes after ⌘/ hides the sidebar: typing can edit a
  hidden field (MEASURED in fix 03, record 03 section 10).
- Whether read-only viewers of a shared poster should see the rulers and the
  guidelines panel (an owner question, record 03 section 10).
- The out-of-bounds banner covers the top ruler: 22 of 55 marks hidden at
  1280 × 800 (MEASURED by both of fix 04's confirmers, independently).
- With scrollbars that take space (Windows, or macOS set to always show
  them), the ruler bars cover the first 24 px of the canvas's scrollbars
  (MEASURED by fix 04's confirmer B on emulated scrollbars; native
  UNMEASURED).
- The canvas's own 10 px scrollbar style never applies in Chromium:
  `scrollbar-width: thin` overrides the `::-webkit-scrollbar` rules
  (MEASURED by fix 04's confirmer B).
- The dark workspace grid around the sheet starts at the canvas's corner,
  not at the sheet: its 5-inch lines sit 5.58 px and 10.33 px from the
  sheet's at the default window, up to 76 px across fix 04's scenarios
  (MEASURED from layout and the grid's computed CSS by
  `ruler-check.mjs`'s INFO `grid` reading; paint not read). The same kind
  of cause as fix 04; the rulers' measured sheet position could feed its
  `background-position` (record 04 section 6). Since record 29 the grid is
  not drawn (`ADJUSTMENTS_ENABLED` off; ruler-check's `grid` reading is null
  in every scenario on `ac7d793`, record 04 section 10), so this waits for the
  grid's return.
- At the 20 % zoom floor the rulers draw a mark every 2 px (an inch is
  2 px): a solid band, no labels readable (INSPECTED, from fix 04's
  `zoom-out-to-floor` numbers; not looked at by eye).
- On a wheel scroll the compositor paints the scrolled sheet before the page
  runs any code, so the rulers show the old position for a frame or two
  (main's too; no page code removes it). Painted frames, production build:
  Chromium 8 of 8 events on the fix and on main, Firefox 1 of 8 against
  main's 2 of 8, WebKit 0 of 8 against 4 of 8 (MEASURED by fix 04's second
  step 10 review, its reviewer R3, on main `7f93b5b`; not re-measured on
  `ac7d793`). The other lags this entry used to list (the guidelines panel
  closing, the sidebar hiding) were fix 04's own and its cause C fixed them
  (record 04).
- Fix 04, E-02: leaving Preview after the window grew renders the rulers
  synchronously in one long frame: 597 against 250 ms without that path in
  the dev build (the step 9-F review), 76–95 ms against main's 60–253 ms in
  production (fix 04's second step 10 review, R3), both Chromium at 4× CPU
  (MEASURED on `7f93b5b`; not re-measured since the port).
- Fix 04, the 600 px margin: its unit-test bound lies between 300 (fails)
  and 600; 500 passes and is unmeasured in a browser (TESTED).
- Fix 04, S9C-06: Firefox logs a scroll-linked positioning warning; whether
  it is linked to a wheel scroll's lagging frame (1 of 8 events on the fix
  against 2 of 8 on main, MEASURED by fix 04's second step 10 review, R3) is
  not measured.
- Fix 04, the pinch's cost: each step spends more time in the rulers than on
  main (production, 4× CPU: 8.5 against 6.4 ms per step; a frame over 50 ms in
  5 of 6 runs against 2 of 6; MEASURED by the second step 10 review's critic
  on `7f93b5b`).
- Fix 04, the number of marks grows with how far the content reaches (a block
  1,000 in off the sheet: 1,099 top marks at the fit against 143; MEASURED by
  the second step 10 review's critic).
- Fix 04, R1-F1 of its first step 10 review: with CSS `zoom` on the page (no
  user control sets it), the rulers mix zoomed and unzoomed pixels (MEASURED
  by that reviewer on `7f93b5b`).
- Fix 04's first step 10 review, main's own (MEASURED by its R2 and R3 on
  `7f93b5b`): Zoom in and Zoom out zoom about the scroll origin, not the
  view's centre (R2-02); a pinch over the zoom bar is not default-prevented
  (R2-03); a 5-inch label pops in at a bar's start (R2-04); the text editor's
  focus hint stays behind when the sidebar hides or the window resizes (R3-04).
- Ruler units other than inches (centimetres, points): not offered (fix 04's
  bounded design, record 04 section 11).
- Fix 04's paint judge cannot judge Firefox: its known-answer control (each
  marks' layer moved half a device pixel by a translate) reads 0 of 55 ticks
  smeared there, since Firefox paints the translated layer snapped (MEASURED
  by the review of the port, R1-F2, and by its corrector, record 04 §11.9).
  A control Firefox cannot snap (a layer scaled by a non-integer factor)
  would be needed; until then Firefox's painted ticks are manual-test-flows
  §44's.
- The browser's own File › Print of the editor page (which no key the app
  catches; ⌘P prints the poster) prints the editor page itself: the sidebar,
  the top bar and the canvas (MEASURED under print media by the review of
  fix 04's port, R1-F3: the sidebar laid out and shown). Since that review
  the rulers are hidden there (record 04 §11.9); the rest is main's own. A
  print stylesheet for the editor chrome, or a `beforeprint` that hands over
  to the app's print, would cover it.
- Fix 04 at a browser zoom, beyond Chromium: the painted ticks at ratios 0.9,
  1.1, 1.8 and 2.2 are measured in Chromium only (record 04 §11.9); WebKit's
  and Firefox's at those ratios, and a real Ctrl/Cmd +/− (emulated here as a
  device scale factor), are not run.
- With reduced motion requested (`prefers-reduced-motion`), opening the
  guidelines panel still animates the canvas's width, through 12 distinct
  values (MEASURED by fix 04's step 9 reviewer, round 2,
  `reduced-motion-check.mjs`).
- **Item 9, outside the MVP scope (2026-09-30):** error screens show database
  text and have no way out: 6 of 6 start or load failures on a first visit are
  dead ends, 3 of 5 print backend text (MEASURED, ranking evidence). It breaks
  the product rule that user-facing errors stay generic. Before any workshop or
  class session, check production's anonymous sign-in rate limit (30 per hour
  per IP in the local config): a room on one network would hit this screen.
- The editor's plot checker code box keeps Tab and Shift+Tab (it indents),
  so a keyboard-only user who types code cannot reach ▶ Check or the
  language buttons (WCAG 2.1.2); the public page does not indent. On main
  too (MEASURED by fix 15's round 2 reviewer, 8 of 8 runs in each of three
  engines; INSPECTED in fix 15, record 15 section 10).
- **Item 10, outside the MVP scope (2026-09-30):** the crash screen claims the
  work is safe when it may not be (MEASURED with a synthetic crash only); its
  "Try again discards unsaved work" part moved into item 8.
- **Item 11, outside the MVP scope (2026-09-30):** losing the session mid-edit
  (MEASURED only with a forced refresh refusal; no first-session path found);
  its parts moved into items 8 and 9.
- **Item 17, outside the MVP scope (2026-09-30):** "Copied" when copying
  failed, Scan image silent on an empty placeholder, a stale language label
  (MEASURED). Fix 15 marks a result out of date when the code or its
  reading changes; the label's "Detected:" for a hand-picked language is
  not changed (record 15, section 10).
- **Item 18 as its own item (2026-09-30):** its real-R/Python harness is the
  instrument of items 13–16 instead.
- **Item 21, parked by the owner (2026-09-30):** close the guidelines panel when
  the poster area gets too narrow to use; at windows 640–700 px wide its button
  covers FIT, so FIT cannot be clicked (MEASURED, 4 of 4 widths, fix 04's
  confirmer A and the ranking evidence on main).
- **Item 22, parked by the owner (2026-09-30); fixed by record 36
  (`docs/fixes/36-select-move.md`, 2026-10-16, the MVP design doc §3.4's
  key rule):** with a block selected, keys
  pressed on a focused dropdown reach the poster: Backspace deletes the block
  (7 of 7) and the arrows move it (7 of 7); the Edit tab's Weight dropdown is
  the likeliest path, and ⌘Z restores the block (6 of 6) (MEASURED by the
  ranking evidence on main, 2026-09-30). The cause is one key guard, copied at
  three places (`PosterEditor.tsx` and the table's two Delete / Backspace
  listeners in `blocks.tsx`), that covers text fields but not SELECT; record
  36 gives the three one test (`canvasPaste.ts` `isEditing`, which canvas
  paste already used): Backspace, Delete, → and ⌘D on the Style tab's font
  menu changed the poster in Chromium, Firefox and WebKit before, nothing
  after (MEASURED, `undo-history-check.mjs` K0).
  Fix 12 (review R3-F1) keeps its new Undo and Redo buttons out of it
  (`onHistoryButtons`), and the table's two Delete / Backspace listeners
  from them too; every other control that is not a text field still passes
  the keys (MEASURED by fix 12's harness, B3s before its change: ArrowRight
  on Zoom out moved the block a keyboard press of Undo had selected).
- From fix 07's confirmer (2026-10-06), for items 6 and 12 to settle, not
  re-measured: in Playwright's Chromium and WebKit, ⌘Z with focus outside the
  figure checker's code box undid the pasted script (325 → 0 characters;
  Control+Z and Firefox: no change; real Chrome and Safari UNVERIFIED); and
  after one arrow nudge of an image on the Figure tab a keyboard undo did not
  move it back (x 778 → 785 → 785, 4 of 4, the "Undo" toast showing).
- Fix 07's image scan results (Figure › Check with an image block) are still
  the panel's state: lost on a tab change (2 rows → 0, MEASURED on the fix),
  and a second image shows the first one's rows (the FR8 family, items 15/17).
  A rerun costs an API call. Record 07 section 10.
- On main, from fix 07's round 2 reviewer (2026-10-06, MEASURED by it in
  Chromium, Firefox and WebKit, and on main 735636e in Chromium; the
  corrector read the code, INSPECTED): the editor's plot-checker code box
  traps the keyboard. With focus in it, Tab and Shift+Tab each insert two
  spaces and Escape does nothing, so "▶ Check", which follows the box, cannot
  be reached by keyboard after a paste (WCAG 2.1.2). The panel layout sets
  `tabIndents: true` (`poster/readabilityLayout.ts:52`) and the box's keydown
  handler cancels every Tab, Shift+Tab included (`ReadabilityPanel.tsx:126`).
  The public page does not intercept Tab. For an accessibility item: for
  example Escape leaves the box, or Tab indents only once the user turns it
  on.
- On main, found by fix 07's corrector (2026-10-06, INSPECTED, not run): a
  failed delete on the dashboard shows the raw error text ("Failed to delete
  poster: " and the database's message, `pages/Home.tsx:126-127` showing
  `data/posters.ts:464`), against the rule that user-facing errors stay
  generic.
- ~~**From fix 12 (2026-10-06):** Enter in a text block is not saved as a
  line break~~ **Fixed by fix 27** (`docs/fixes/27-keep-work-safe.md`,
  OF-01, MVP blocker 1): the typing commit now stores the browser's new
  line as a `<br>`, in text blocks, the Content box and table cells, and
  the PowerPoint file keeps a cell's lines (MEASURED in 3 engines).
- From fix 12: the comments panel's fields (hidden with sharing) are not
  marked to keep their own undo; when sharing returns, mark them
  `data-own-undo` (owner decision 2 lists comments) and add a test.
- From fix 12: importing a `.postr` over the open poster ("Replace current
  poster") still loads it with `setPoster`, which wipes the undo history
  (INSPECTED); version restore no longer does. An owner question.
- From fix 12: the Edit tab sets text size per text level (title, heading,
  body), not per block, and body text has no alignment control (headings
  have Style › Headings). The removed toolbar buttons never saved either;
  per-block size or alignment would be a feature (owner).
- From fix 12's review, round 1, for the owner to confirm (choices beyond
  the wording of the decisions, record 12 §10): more fields keep their own
  undo than decision 2 lists (the whole Figure tab, the Authors and
  References paste boxes, References' Manual Entry, the preset and version
  names, the guidelines panel); the palette designer became a modal
  dialog; A+/A− and alignment also left the docked toolbar above the
  Content box (it shares the floating one's buttons); a version restore
  keeps the locked credit mark.
- From fix 12's review, round 2, for the owner (record 12 §9 and §10):
  Undo and Redo pressed from the keyboard (or by assistive technology)
  keep the focus on the button and select nothing, while ⌘Z and a mouse
  click put the caret back in the text (decision 4 and decision 5 met
  here: a press that moved the focus let the next Enter type into the
  poster); a redo selects the redone text, so the next keystroke replaces
  it (decision 4 as written); on a Mac Ctrl+Y is redo (decision 1), so the
  system's Ctrl+K / Ctrl+Y yank no longer works in a text block; in
  Chinese and Japanese each composed word is a step of its own (the space
  rule alone would make a paragraph one step). (The caption-spacing
  slider's steps, asked here too, were settled by the lead on the merge
  review: every drag is one step, record 12 §11.)
- From fix 12's review, round 2 (R2-F3, older than fix 12): the table's
  last cell keeps forward Tab (`blocks.tsx` `onCellKeyDown`: Tab with no
  next cell is cancelled and goes nowhere), so on a poster with a table
  forward Tab never reaches the controls after it, the Undo and Redo
  buttons included; Shift+Tab does (MEASURED, record 12). Tab out of the
  last cell, and Shift+Tab out of the first, should leave the table.
- From fix 12's review, round 2 (R2-I2, INSPECTED, not measured: no
  harness can drive a native text drag): a word dragged within a block is
  probably two undo steps (the browser's deleteByDrag, then its
  insertFromDrop), so one ⌘Z would leave it missing from both places.
  Manual flow 29 checks it; if confirmed, join the two inputs of one drop
  into one step.
- From fix 12's review, round 2 (MEASURED in Chromium): a composition
  cancelled (Escape in an input method) leaves the text as it was, but an
  undo step that changes nothing (the next ⌘Z shows "Undo" and does
  nothing) and drops a redo held before it.
- From fix 12's review, round 3, for the owner (record 12 §10): keys
  pressed on the Undo and Redo buttons are theirs, so where a click focuses
  a button, an arrow or Delete after clicking Undo does nothing until the
  poster is clicked: on the Mac host a click leaves the focus on Undo in
  Chromium and Firefox while there is still something to undo, on the page
  in WebKit (MEASURED, merge review finding 7 and record 12 §11; corrected:
  round 3 had read "off the button in all three", from a click that
  emptied the history and disabled the button); and a press from the
  keyboard now selects no block, so the block whose text it restored is not
  outlined.
- **Table rows and columns cannot be deleted** (from fix 12's merge review,
  2026-10-07; older than fix 12; the owner, 2026-10-07: "For more advanced
  table editing, leave it to later"). (1) With a row or a column selected by
  its strip, Backspace or Delete removes the whole table block, not the row
  or column (MEASURED by the merge reviewer, `table-keys.mjs`: column strip
  then Delete, and row strip then Delete, leave no table, in Chromium,
  Firefox and WebKit at the fit, the column case at the floor too; one ⌘Z
  brings it back with its cells; TESTED in jsdom on main, on fix 12 and on
  the merge by the integrator): the editor's own Delete handler acts on the
  selected block before the table's (item 22's family). (2) The table's
  right-click menu shows its items, but "Insert row below", "Delete column"
  and "Clear cell" do nothing: the table stays 4 × 3, its cell "4.2 (0.8)"
  kept, the menu closes (MEASURED by the reviewer, `ctxmenu.mjs`, Chromium
  and WebKit). Edit block's table editor still removes the last row or
  the last column, not a chosen one (INSPECTED, `Sidebar.tsx` `deleteRowAt`
  / `deleteColAt`).
- From fix 12's merge review (2026-10-07; LOW): in WebKit, with Undo reached
  by Option+Tab and the document's selection left at the start of a text
  block, forward Delete pressed on the focused button deletes a character
  there ("ZQSENT4 …" → "QSENT4 …") and drops the redo, and ArrowRight
  moves the focus into that block (MEASURED by the reviewer,
  `wk-focus.mjs`; Chromium: nothing changes). The engine applies the key to
  the selection, not to the focused button; Safari UNVERIFIED.
- From fix 12's merge review (2026-10-07): the delete / nudge / duplicate
  keys' own dialog guard (`modalDialogOpen` in `PosterEditor.tsx`) has had no
  test since fix 12 moved ⌘Z out of that handler: its mutant survives the
  whole web suite (TESTED by the reviewer, 0 of 3906 tests fail). Add a test
  that presses Delete and an arrow with the size dialog open. **Answered**
  (record 36's review round, 2026-10-16): the guard's mutant
  (`36-select-move.mutants.json` `keys-ignore-dialogs`) is killed by
  record 36's Staples dialog test in 4 of 4 runs (TESTED); record 34's
  R34-7 test (Delete on the feedback dialog's heading) failed with it in 3
  of the 4. The size dialog itself
  (`ConfirmModal`) stops every key in the capture phase, so it never
  reaches this guard.
- From fix 12's merge review (2026-10-07; LOW): Undo pressed while crop mode
  is open puts the crop back in the store and on the picture, but the crop
  frame and its edge handles stay where they were until Apply (MEASURED by
  the reviewer in Chromium, Firefox and WebKit, C3: the stored right crop
  30.4 % → 25.3 % → 0, the edge drawn at 69.3 % from the left throughout).
  Since the merge review's F1 one Undo takes a whole crop drag back, so the
  frame now lags one whole drag (INSPECTED). `CropOverlay` keeps its own
  copy of the crop from when it opened.
- From the independent read of fix 12's merge answer (2026-10-07, a code
  review agent; INSPECTED by it, not measured; record 12 §11): (1) whether a
  touch drag of an Edit-block slider sends `pointercancel` when the browser
  takes the gesture, which would end its undo step early (UNVERIFIED: no
  touch device); (2) an edit that lands while a drag is held (an image
  upload finishing) joins the drag's undo step; (3) older: `CropOverlay`
  keeps its `pointermove` listener after Escape, an unmount, a
  `pointercancel` or a blur, so moves after Cancel keep cropping; (4) the
  sidebar's Show button is drawn left of Undo and Redo in the top bar but
  comes after them in the Tab order (WCAG 2.4.3), and the bar has no
  toolbar role or name.
- **From fix 19 (2026-10-06), the owner's MVP triage of its questions**
  (record 19, section 10; MEASURED with `control-size-check.mjs` on the
  fix, Chromium, at the 1280 × 800 fit unless marked):
  - Q5: a group's members keep drawing their own handles, move, delete
    and rotate, under the group frame and its handles: 10 covered and 14
    overlaps (main: 20 covered, 36 overlaps). Hide them while a group is
    selected, as PowerPoint and Figma do.
  - Q6: crop mode's Cancel / Reset / Apply bar lies on the rotate control
    (407.6 px²), and on a small image the crop edges overlap its corner
    handles (about 75 px²) and each other. Hide rotate while cropping.
  - Q7: a table's row and column strips are drawn when the table is not
    selected (as before) and sit under its n, nw, ne and w handles (11
    overlaps); on rows under 24 px on screen (12.25 px at 100%, 17.05 px at
    the fit) the row strips fail WCAG 2.5.8 by size and by spacing (claim
    Tl, 3 of 44 views), which no control size can change.
  - Q8a: the group frame is placed from the blocks' stored geometry, 95.6
    units below a text block's rendered bottom (133 px at the 1280 fit,
    324.2 px at the 2560 fit; claim Gf, 8 of 8, three engines), with
    record 02's drag guide and record 03's rubber band.
  - Q8b: the floating format toolbar stays where it was after a pinch, 192
    px from its text (191.8 Firefox, 189.3 WebKit; claim Tf).
  - Q9: the ZoomBar's own buttons are under 24 px: 21.3 × 25, 50 × 17.5,
    25 × 16 px.
  - A 44 px size for a coarse pointer (touch, pen).
- **From fix 19's review round 1 (2026-10-06)** (record 19, sections 9 and
  10; `control-size-check.mjs`, three engines, unless marked):
  - Zoomed far out, a selected block's handles, move button or rotate
    control can still lie on another block's centre, so a click there
    selects nothing (review F3's remainder, claim Ns, information): 14 of
    78 clicks at the template's other blocks with its image, title or
    table selected, at the 20% floor and 0.35 (Firefox and WebKit 13; main
    4). None deletes, replaces or crops the selected block any more (claim
    Fd 0 of 78: the lead's rule, under 35% zoom a handle row wider than its
    block draws only its move button, record 19 section 9). Hide the
    handles too on a block small on screen, or keep them.
  - Replace and Crop under 35% zoom (after F3): an image narrower on screen
    than its row of buttons (108 px) has neither until zoomed in to 35%,
    and the Figure tab's crop hint names the ✂︎ button even then
    (`Sidebar.tsx`, CropHint). The 35% threshold is measured on one
    template and poster (the hazard last seen at 30%): another layout may
    need it re-measured (`control-size-check.mjs --only overview-...`).
  - A block turned off the square (10°, ±90°, ±135°, ±170°): its upright
    handle row can lie on one of its own handles, 10 of 21 readings
    (Firefox 8), at ±90° at every zoom; main 21 of 21 (claim Or-tilt). A
    row placed out from the tilted edge by its own width would clear it.
  - A round button's hover glow and focus outline follow its 24 px hit
    area, not its 20 px circle: a dark band between the circle and the
    glow (review I1, cosmetic; the reviewer's screenshots, UNVERIFIED here).
  - Views claim R does not read (review I2, not regressions; the reviewer's
    measurements, UNVERIFIED here): a pinch to 1.63 at 1280 × 800 puts an
    edge image's corner handles 4.35 px out of the canvas (main: buttons up
    to 54 px out); a captioned image flush with a portrait poster's bottom
    edge overruns the sheet by 9 to 12 px and its bottom corner handles
    meet the zoom bar at the fits, as on main. Q3's zoom bar test could
    cover the bottom corner handles.
- ~~On main, found by fix 19 (2026-10-06, MEASURED in Chromium by a scratch
  probe on main `e09c0ea` and on the fix): Save PDF with a block selected
  copies its selection controls into the print document (8 handles, the
  row and the rotate control on main; `printPoster` strips only
  `[data-postr-overlay]`, `PosterEditor.tsx`, where the thumbnail strips
  the selection markers too). Whether they show in the PDF was not
  measured; with fix 19 they are drawn at the editor's zoom of the moment.~~
  FIXED by fix 13c's review round 1 (2026-10-07; finding Q-R5): the print
  copy is stripped as the thumbnail's is (`export/stripEditorChrome.ts`),
  and a selected or out-of-bounds frame prints with a 1 px border
  (MEASURED, `chart-print-size-check.mjs` CHROME 0 of 91 print documents,
  7 on the frozen copy).
- Still in the sheet's units after fix 19, growing with the zoom: a
  selected block's own border (1.5 units: 15 px at 10×; it is the block's
  box, so a thinner one would change where its text wraps) and the crop
  frame's 2-unit line; the Check tab's figure-size corner, the drag
  guides, the rubber band and the comment area's handles (hidden with
  sharing) (record 19, section 10, INSPECTED).
- The comment-mode style hides `[data-postr-rotate-handle]`, which nothing
  carries, so a rotate control would show in comment mode (INSPECTED;
  comments are hidden).
- The "five steps in and five out" zoom test passes on its own when Zoom in
  does nothing; the 10× ceiling test in the same file catches that
  (MEASURED by the step 9 reviewer of 60ca7b3, mutant F6; it predates that
  change).

- **Item 4, the rulers, hidden by the owner (2026-09-30), un-parked on
  2026-10-16 ("start them now"):** finished on `fix/04-rulers` (the parked
  branch `editor/rulers-match-sheet` brought onto main `ac7d793`) and shown
  again, `RULERS_ENABLED = true` (record `docs/fixes/04-rulers-match-sheet.md`,
  section 11): the marks placed by layout, not a transform (CG-1, decided by
  `ruler-paint-check.mjs`, now committed and run), the share scenarios
  skipped while sharing is hidden, and the guidelines panel's while
  `EDITOR_EXTRAS_ENABLED` is off. The ruler items above stay on this list.
- **Fix 13, legend titles** are raised with legend text (fix 13b keeps it:
  `legend.title_fontsize` is set with `legend.fontsize`). Not a class the
  checker lists, so a policy for the owner: f32 at 4 × 3 in crosses 1.394 in²
  with the title raised against 0.208 left at 10 pt (record 13, section 10;
  the same on 13b).
- ~~**Fix 13, one layout pass** and **what counts as out of date**~~ gone
  with part 1's helper (fix 13b): the plain edits set each size where the
  code sets it, and the fixed script measures the same as the layout grid's
  ideal control in each of its 26 stale-layout tags outside the seaborn grids
  the fix sets to the print size (record 13b, section 10).
- **Fix 13b, a seaborn grid smaller than the print size** (an owner
  question): the script sets the grid to the print size, so two texts that
  printed at 15.67 and 17.95 pt at the grid's own size print at 14 (pass to
  pass; c-displot and p2-facetgrid at 14 × 10 in, MEASURED, the gate's L 4).
  Setting the size only when the grid is larger than the print size would
  keep them; not built (a runtime branch, and the re-check could then only
  give a lower bound).
- **Fix 13b, a legend wider than the print size leaves room for** (an owner
  question): f17 at 4 × 3 in, two facets and a legend 2.942 in wide at 14 pt:
  `tight_layout` gives up and the legend covers the plots (2.484 in²,
  MEASURED by the shape harness). Moving such a legend below the plots is
  not built.
- **Fix 13b, rows for text the code does not draw:** a plot title or legend
  the script never makes (Python), or a legend, strip or caption (R), still
  has a row at the default size, unmarked, as on main, and the script sets
  it (harmless; INSPECTED). Since review round 2 a Python row of that kind no
  longer drives the one-number advice.
- **Fix 13b, `ReadabilityPanel.tsx` is 1245 lines** (1208 on main, over the
  800-line rule before 13b); a split is its own change.
- **Fix 13b review round 2, the fit block at a small print size** (R2-12):
  when what a script draws outside its plots is wider than the canvas at the
  sizes needed, the fit stops at a tenth of the canvas and the box cuts the
  rest, and the page cannot know before the script runs, so its ✓ stands
  (py08 at 4 × 3 in: a legend entry cut, MEASURED). The copy now says the
  crop's text is kept when it fits. Re-running the script's own layout
  inside the fit loop, or warning when the fit stops at its floor, is not
  built. Review round 3 (P13B-R3-05) asked again for the ✓ or the all-pass
  line to be withheld for a tight save at a small print size: accepted as is
  (record 13b section 9): the page has no text extents to say "small"; on the
  review's partition 1 of its 5 tight-save scripts cuts a text, at 4 × 3 in
  only (MEASURED with the review's driver), and the shape harness measures 3
  of the 4 corpus tight-save scripts cut at 4 × 3 in, 0 at 6 × 4.5 in.
- **Fix 13b review round 3, an unread `font.size` floored at the largest
  need:** `max(N, float(EXPR))` raises every class that follows it to the
  need of the largest, so a script with no layout call of its own cuts more
  at the canvas edge than the ideal control (0.607 against 0.316 in² at
  6 × 4.5 in, MEASURED, record 13b section 10). Per-key floors after the
  `font.size` line, as for a seaborn context the check cannot read, would
  match the ideal; not built.
- **Fix 13b review round 3, an R theme from outside the script under a name
  that is not `theme_*`** (`+ my_theme()` from a `source()`d file): no complete
  theme is seen, so base 11 is assumed and set at the root
  (`text = element_text(size = 11)`), which lowers the text if that theme
  draws larger (INSPECTED; how common is UNVERIFIED; no corpus script). A theme
  held in a name or a function the script itself defines is read (R15). A
  floor on the root size, or reading the sourced file, is not built.
- **Fix 13b review round 3, a Python `fontdict=` the check cannot see into**
  (a call's result): raised only where it falls short, with a plain
  `fontsize=N` (review round 1's choice), which would lower a larger size the
  dict sets (INSPECTED); where it passes it is left as written and the panel
  says to check it.
- **Fix 13b review round 3, devices the check does not read:** svglite
  (UNVERIFIED: not installed), and a plot drawn with `plot(p)` or
  `grid.draw()`: the page says it found the device but not its plot, and the
  script saves `poster_figure.png` at the size checked.
- **Fix 13b review round 2, several figures in one Python script** (out of
  scope by the owner's design): the first figure's canvas is read for the
  second (py09: 2 false passes and 6 false greens in 9 runs, MEASURED with the
  review's driver), and the page says nothing about it. A warning when a
  script makes more than one figure is not built.
- **Fix 13b review round 2, an R canvas the check cannot read**
  (`ggsave(width = cfg$width)`) is set to the size checked, so text a smaller
  canvas printed larger prints at 1.0 × (the R gate's L 15, every verdict
  kept, no size lowered). `min(cfg$width, W)` would keep the larger print
  but mixes units; not built.
- **Fix 13b review round 1, outside text wider than the canvas:** where what
  a script draws outside its plots (a long legend or suptitle) is wider than
  the canvas at the sizes needed, the fit block cannot fit it: at 4 × 3 in
  three of the four tight-save scripts cut 0.33–0.96 in² of text (MEASURED,
  shape harness); 0 at 6 × 4.5 in. Moving the legend inside or below the
  plots is not built (record 13b, section 10).
- **Fix 13b review round 1, a reset inside an `if`** is read as made: a false
  fail when the branch does not run, and the script writes the reset's size
  (one of the gate's L 5, pass to pass). Reading both branches is not built.
- **Fix 13b review round 1, text grown past a canvas the script fixes** with
  no layout call of its own (an axis title cut at the edge, 13 gate runs, 9
  on main): the size's own cost, equal to the ideal control's in 23 of 23
  runs measured; adding a layout call to the user's script is not built.
- **Fix 13b review rounds 1 and 2, patchwork** (UNVERIFIED, patchwork not
  installed): since round 2 a patchwork of plot names (`p1 | p2`) is read as
  a combined figure and themed in each plot, as cowplot and gridExtra are
  (measured for those two); measure with patchwork installed.
- ~~**Record 24 review round 1, the refund button as an automated decision**~~
  FIXED 2026-10-06 (`fix/refund-review-note`): every refusal the endpoint
  sends (a 409: `window_expired`, `already_used` for a term or a pack,
  `no_pack_purchase`, and `no_subscription`, `no_invoice`, `no_payment`, which
  showed the generic "try again" before and now read "This purchase can’t be
  refunded here.") ends "This answer was given automatically. To have a person
  review it, email support@resila.ai."; a failure that is not a 409 keeps the
  generic message without it (`profile/__tests__/SubscriptionPanel.test.tsx`:
  7 of 13 red on main's component, 13 of 13 after; its one review found the
  three unmapped codes).
  Was (LOW, INSPECTED; the legal reading UNVERIFIED). Privacy §7 and §10 name
  the self-serve refund button as the one decision made only by automated
  processing, with review by a person on request by email. Law 25 s. 12.1
  asks that the person be told so no later than when they are told the
  decision, but the refusal messages (`profile/SubscriptionPanel.tsx:49-58`,
  stream B's Profile copy) say neither that the answer was automatic nor how
  to have a person review it. Owner decides: keep the exception and add a
  line to those messages (for example "This answer was given automatically.
  Email support@resila.ai to have a person review it."), or decide the
  button is not such a decision and drop it from Privacy §7 and §10.
- **Record 24 review round 1, the Terms line on the other sign-up paths**
  (INFO, INSPECTED). Accounts are also created from the editor ("Create
  account" in `poster/SecureWorkModal.tsx`) and from Profile
  (`profile/GuestConversionCard.tsx`); neither shows a Terms line in any
  language, while `/auth` does, in English and French.
- **Record 24 review round 1, the merchant of record** (LOW, UNVERIFIED).
  Under Managed Payments the code's comments call Stripe the merchant of
  record in four places (`apps/api/src/billing.ts:22,305`,
  `billing/refundReconcile.ts:3,21`) and Link in four others
  (`billing.ts:474`, `profile/SubscriptionPanel.tsx:4`,
  `data/billing.ts:146`, `pages/Profile.tsx:642`). The Terms and Privacy now name Stripe's
  merchant-of-record service without naming the seller. Check a sandbox
  receipt, then align the comments (and name the seller if wanted).
- **Record 24 review round 1, found in passing: a failed sign-out after a
  deletion** (LOW, INSPECTED, not measured). `runAccountDeletion` ignores
  the result of `signOut({ scope: 'global' })`; supabase-js 2.103.0 keeps
  the session in localStorage (`sb-<ref>-auth-token`, which holds a copy of
  the account record) when the sign-out request fails with anything but
  401, 403 or 404, a network error included. The Postr entries are cleared
  before it. Whether the next page load drops the dead session was not
  checked.
- **Record 24 review round 2, page counting is on by default** (owner
  decision; the legal reading UNVERIFIED). Vercel Web Analytics loads for
  every visitor whose browser does not send Global Privacy Control
  (MEASURED: a page view on 8 of 8 production page loads without GPC,
  `--live` 2026-10-06; the script on 3 of 3 pages without GPC in G1's
  control on this branch; the round-2 reviewer counted 57 of 57 on the
  production build, its own figure), and Vercel's documentation says it may
  record with each page view an approximate location (country, region,
  city), the device type, operating system and browser. The pages now say so
  (Privacy §6–§8, Cookies §4) instead of listing counting as a private
  default. Whether Law 25 s. 8.1 (a function that locates, off by default)
  or s. 9.1 asks for counting to be off until the visitor agrees is
  counsel's reading; turning it into opt-in (a consent choice before
  `<Analytics>` mounts) is the owner's call.
- ~~**Record 24 review round 2, the crawler copy of the legal pages**~~ FIXED in the
  merge of 24 with 25 (2026-10-06): the six legal entries of `seo/routes.json`
  now summarise the new pages (no region, Resila responsible, recipients in the
  pages' order, GPC, the rights, prices before tax, the 14-day refund, « lot
  d’exportation », « Fondation Wikimedia »; the Cookies entry no longer says the
  referring address is unchanged). Was (MEDIUM,
  INSPECTED; stream B's file). `apps/web/src/seo/routes.json`, which the
  build prerenders into the HTML of `/privacy` and `/privacy/fr` (what search
  engines and a visitor without JavaScript read), still says "Supabase
  (database, sign-in and file storage, in Oregon, United States)" and « en
  Oregon, aux États-Unis », a region the owner dropped (decision 10) and the
  Privacy Policy no longer states; `/privacy/fr` says « la Wikimedia
  Foundation » and `/terms/fr` « pack d’exportation », where the pages now say
  « Fondation Wikimedia » and « lot d’exportation ». Align the crawler copy
  with the pages (no region; the French terms).
- **Record 24 review round 2, after the deploy** (check, not a defect).
  `node scripts/analytics-privacy-check.mjs --live https://www.postr.sh`
  (from `apps/web`) must exit 0 once this branch is live: no analytics under
  GPC (L1), the page view's Referer the origin only (L2). On 2026-10-06,
  before the deploy, it exited 1 (L1 8 of 8, L2 6 of 6, every document
  `Referrer-Policy: strict-origin-when-cross-origin`; record 24, section 9).
- **Record 24 review round 2, for counsel: the Consumer Protection Act
  statements in the Terms** (LOW, UNVERIFIED legal reading). §5.5, §10, §11
  and §13's "continued use means you accept" are now each immediately
  preceded by a bold "The following clause does not apply to consumers in
  Quebec to the extent that Quebec’s Consumer Protection Act prohibits it."
  (s. 19.1, EN and FR). Counsel to confirm the wording ("to the extent")
  and the list: §4 (suspend or terminate "at our sole discretion") and §9
  (change or discontinue "at any time") may need it too; Terms §12 credits
  the CPA with the right to sue in one's own district, where the source is
  arguably the Code of Civil Procedure (art. 42) and the Civil Code
  (art. 3149), CPA s. 11.1 banning its restriction.
- **Record 24 review round 2, the guest button on `/auth`** (INFO,
  INSPECTED). "Start creating — no account needed" starts a guest session
  with no Terms line beside it; Terms §1 makes using the editor without
  signing up acceptance, and the `/auth` footer links the English Terms. The
  same holds for the landing page's way into `/p/new` (stream B). The Terms
  line now on `/auth` sits in the sign-in card, next to "Continue with
  Google".
- **Record 27 review round 1, a save the server holds** (R1-A2, LOW;
  MEASURED by the reviewer with a 45 s hold, and by `keep-work-check.mjs`
  H1 with a 12 s one). One save at a time has no time limit: while a write
  is out, the next save, ⌘S's "Saved" and the sidebar's Duplicate wait for
  it, and the pill says "Saving…" (H1: the second word sent 12.9 s after
  typing, as the held write came back; ⌘S answered nothing for 2 s). The
  work is kept (main lost the newer word in the same case). A client
  timeout would let the timed-out write land after a newer one unless
  writes became conditional (on `updated_at`). A common trigger, found in
  round 2 of the restarted review (N2-F2, LOW; the same on main): the write
  waits inside the Supabase client while it refreshes a token in its last
  90 s (expired, or about to, e.g. after a laptop wakes), retrying under
  its lock, so during an outage no request goes out and the hook sees no
  failure: "Saving…" in 45 of 45 one-second readings, ⌘S silent until the
  network was back, the word stored 5.9–6.1 s after reconnecting
  (MEASURED, `keep-work-check.mjs` H6, a 30 s token, 45 s offline, three
  engines; the reviewer's 75 s outage read the same). Nothing is lost (the
  change pending, the leave warning armed). With a fresh token the same
  outage reads "Not saved — retrying…" (S5). If wanted: say "Not saved —
  retrying…" from the time a write has been out (without aborting it), or
  check `navigator.onLine` before writing; each has a trade-off (a write
  still landing, a browser that misreports offline).
- **Record 27 review round 1, the table note's text** (R1-A8, INFO, an MVP
  field). The note's textarea shows the stored note through a tag
  stripper, so text between a `<` and a later `>` vanishes as it is typed:
  "p < .05; d > 0.5" becomes "p  0.5" (MEASURED in jsdom by the corrector,
  the stripper on that text; in Chromium by the reviewer, the typed note);
  and the canvas draws the note as raw HTML (`dangerouslySetInnerHTML`, a
  pasted note unsanitized until the next keystroke; a self-XSS sink,
  UNVERIFIED, sharing hidden). Store the note as text and escape it on
  render, or sanitize it on commit and on render.
- **Record 27 review round 1, "✨ Format table" joins a cell's lines**
  (corrector, sibling of R1-A1). `autoFormatAPA` strips every tag, the
  `<br>` that Enter now stores in a cell too: "Group ZQE<br>ZQF" becomes
  "Group ZQEZQF" (MEASURED in jsdom, the function the button calls), and
  the button calls such a cell unformatted. Matters only while the button
  is shown: bounded-designs §3.2 takes "✨ Format table/note" out of the
  MVP. On main the cell's `<div>` went the same way.
- **Record 27 review round 2, a retry writes over another device's newer
  save** (R2-A2, MEDIUM as a data-loss class; THE OWNER'S CALL). Every
  write is unconditional (the last one wins). Device A's saves fail while a
  word waits; device B (another browser, the same account) opens the poster
  and saves its own word; when A's network comes back, A's retry writes its
  older poster over B's, with no edit and no warning on either device
  (MEASURED, `keep-work-check.mjs` H2: 1.5 s after A recovers in Chromium,
  Firefox and WebKit, the stored poster then holds A's word, not B's; the
  same in a second tab of one browser, where the two-tab banner shows, by
  the reviewer). On main A's word was never retried and was lost instead,
  and A's next edit would have overwritten B the same way. A fix shared with
  the held save above: make each write conditional on the row's version
  last seen (`updated_at`, which the thumbnail's own write also sets, or a
  version column); 0 rows means the poster changed elsewhere: stop
  retrying, keep the change, and ask (keep mine, or load theirs). That is
  conflict resolution, which the stream's brief left out: the owner
  decides whether the MVP needs it.
- **Record 27 review round 2, the session ends with a change unsaved**
  (R2-A3, LOW; the same on main). A save fails, then the session ends (the
  refresh token refused, the access token expired): the editor closes on
  the account change (fix 23's closed page), the change is only in its
  "Download a copy", and the page neither says so nor warns before leaving
  (MEASURED, `keep-work-check.mjs` H3 in three engines: not stored, the
  copy holds it, no warning). Either the closed page says "Changes made
  after your last save are only in this copy" and warns before leaving
  until it is downloaded, or the pending change is kept per poster in
  sessionStorage, as the drafts are.
- **Record 27 review round 2, paste fidelity** (R2-A6, INFO, older than
  fix 27: the branch and main identical, MEASURED by the reviewer with
  synthetic pastes in Chromium). Word's blank paragraph
  (`<p class=MsoNormal><o:p>&nbsp;</o:p></p>`) is dropped (the paste's trim
  rule uses `trim()`, which strips U+00A0); a web list with newlines
  between its `<li>` draws blank lines between the bullets, and PowerPoint
  writes empty paragraphs there; Google Docs' `<b style="font-weight:
  normal" id="docs-internal-guid-…">` wrapper is stored as `<b>` round the
  whole paste (drawn bold, INSPECTED; **fixed by record 32**: the paste
  unwraps a `<b>` whose style says it is not bold, drawn at the block's
  weight, MEASURED in three engines, `table-paste-check.mjs` F-text-docs).
  Treat an `&nbsp;`-only paragraph as a blank line. (The newlines between
  a web list's items: **fixed by record 32's review round**, which reads a
  paste's source whitespace as HTML draws it: stored `<ul><li>L1</li><li>
  L2</li></ul>`, the first version `<ul><li>L1</li>\n  <li>L2</li>\n</ul>`,
  MEASURED in jsdom, `tablePasteRules.test.ts`; the drawing not measured.) Also seen: the print window spaces table cells (1.0 line
  against 1.25 on the canvas) and lists differently, on main too.
- **Record 27, ⌘S with a Poster name typed and left** (R3-A3, LOW; from
  the first review round 3's probe N1; on main "Version saved" over the
  same draft). A name typed in Layout › Poster name, then a click
  elsewhere, then ⌘S: "Saved" is said of the poster, the name stays a
  draft in its field (kept for the tab) and closing the tab does not warn
  (MEASURED, `keep-work-check.mjs` H4 in three engines). ⌘S saves the name
  only from its own field. Saving every draft field from any focus, or
  committing the name when its field loses the focus, is a wider rule than
  "⌘S saves now". The sheet's width and height are drafts too, until Enter
  or leaving the field asks "Change poster to …?": ⌘S there says "Saved",
  the stored width unchanged, the field keeping its value (MEASURED,
  `keep-work-check.mjs` H7 in three engines; N2-F4).
- **Record 27, Enter in an emptied Poster name field** (LOW; older than fix
  27, the field's `saveTitle` unchanged). Enter commits a blank name, while
  the field's Save button is disabled for it and ⌘S there leaves it (round
  2, R2-A4); the save then writes the title block's words as the
  dashboard's title: the stored title "Untitled Poster" became "Your Poster
  Title" (2 title writes), the field stayed empty with its "required" note,
  and its disabled button read "✓ Saved" (MEASURED, `keep-work-check.mjs`
  H8, Chromium, Firefox and WebKit, the dev server and the production
  build; on main the same in Chromium; round 3 of the restarted review,
  which measured it first in Chromium).
  If wanted: `saveTitle` ignores a blank name, as the button does.

- **Record 27, a list item's `<div>` in a legacy table cell** (N1-F4, INFO;
  round 1 of the restarted review). The export parser now reads `<div>` and
  `<p>` as paragraphs, so `<ul><li><div>x</div></li></ul>` gives the bullet
  "x" and an empty bullet after it (MEASURED in Node on the parser:
  `[["unordered","x"],["unordered",""]]`; two such items, an empty bullet
  after each). No known path stores one (INSPECTED; round 3 of the
  restarted review, N3-F3): a paste never reaches a cell (the table's paste
  handler takes it, N2-F1 below; since record 32 one line of text pasted
  into a cell is inserted there, cleaned by `pasteClean.ts`, and a list
  item copied alone comes in as `<ul><li>x</li></ul>`, no `<div>`,
  INSPECTED); typed text and new cells are sanitized
  since fix 27; before it a typed cell stored its raw HTML, and whether a
  list can be made in a cell has not been checked. Main wrote such markup
  out as text. If wanted: inside a list item, end the item's paragraph at
  `</li>`, not at `</div>` or `</p>`.

- **Record 31, native editable PowerPoint charts** (owner option): charts
  are pictures of the editor's drawing; an editable PowerPoint chart would
  write the chart's data as one (pptxgenjs `addChart` covers some forms,
  not heatmap, dumbbell or box: UNVERIFIED). On request (record 31 §10).
- ~~**Record 31, an image block's caption in the PowerPoint file** is placed
  by the writer's own one-line layout, 0.2 to 1.25 in from where the
  editor draws it (MEASURED, `pptx-export-check.mjs` INFO image-captions)~~
  **and** ~~the "Figure N." label is bold italic grey in the file where the
  editor draws it bold, upright, in the primary colour~~ (R2-I3). **Fixed on
  2026-12-25** (`docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md`:
  every place comes from the sheet). Open from the same note (R2-I3,
  INSPECTED): an image block's picture carries pptxgenjs's default
  alternative text `preencoded.png` (a chart's carries its caption).
- **Record 31 review round 2, a large chart's picture has fewer than 300
  px per printed inch** (R2-F2, LOW): a picture is at most 4096² px, so a
  chart over about 186 sq in gets fewer: a 45.8 × 30 in chart (one filling
  a 48 × 36 in poster) 110.5 (TESTED, `picturePixels`; the reviewer
  measured 110.5 in the file), a 14.7 × 14.8 in chart 277 (MEASURED). Its
  18 pt tick labels at 110 ppi are crisp at native size (INSPECTED, a crop
  of the reviewer's file). If wanted: a note under the PowerPoint button
  when a picture falls under some floor (200 ppi?), or a higher cap in the
  engines that take one (the reviewer drew a 20460 px wide picture in
  Chromium, WebKit and Firefox: UNVERIFIED here).
- **Record 31 review round 2, a picture's side past 32767 px** (a
  hypothesis, UNVERIFIED): the cap is on the area only; Chromium's and
  Firefox's canvases refuse a side past 32767 px (knowledge, not
  measured), which a chart over 109 in wide and under 1.75 in tall would
  ask for (on a poster up to 112 in wide, the button's limit); its picture
  would then be left out with "A chart could not be drawn". Whether a chart
  can be that thin (its text minimums set a least height) is not checked.
  If it can: cap each side too in `picturePixels`.

### Queued by the claims audit (owner decisions, 2026-10-06)

The claims audit of 2026-10-05/06 (report artifact; its findings by claim id
in `audit-summary.json` of that session) found these product defects. The
owner's decisions of 2026-10-06 (record 24, `docs/fixes/24-legal-canada-law25.md`)
send them here: the copy now describes them honestly, and each is a
behaviour fix to rank. Every number below is the audit agent's (labels as
it gave them; not re-measured for this list, so UNVERIFIED here).

- ~~**HIGH — the paid PowerPoint export leaves out charts made in the Figure
  tab, with no warning.** A 15-block poster with and without one chart block
  exports the same slide (18 shapes, 0 pictures, 1 frame), the chart's title
  and caption absent and the warning count unchanged (MEASURED by the audit,
  `g2-export-probe.mjs`; claims g2-…-88, g2-…-79). A paid feature.~~
  FIXED by record 31 (`docs/fixes/31-exports-charts.md`, 2026-10-10): each
  chart block is a picture of the editor's drawing at its box, its caption
  and note as text boxes; reproduced first (0 pictures for 60 of 60 charts
  drawn, MEASURED, `pptx-export-check.mjs`), 60 of 60 after in Chromium,
  Firefox and WebKit.
- **HIGH — no screen to set a new password.** "Forgot password?" sends
  Supabase's recovery email (`Auth.tsx` `resetPasswordForEmail`, no
  `redirectTo`); the app has no `PASSWORD_RECOVERY` handler and no
  `updateUser({ password })` outside guest conversion, so the link at most
  signs the user in once and the password is never reset (INSPECTED by the
  audit; claim g2-…-59). Email accounts only. The /auth copy already says
  "we emailed it a sign-in link".
- **MEDIUM — a replace-import re-arranges the poster.** `ImportPosterModal`
  sets `postr.autoArrangeOnLoad` and the editor runs Auto-Arrange when the
  import lands: a `.postr` replace-import of the 48 × 36 template moved 13 of
  14 blocks (up to 310.9 units, about 31 in), control 0 of 14 (MEASURED by
  the audit, `g5vt/importpos.mjs`; claims g5-…-71, -76, -103). A second
  replace-import in the same editor mount leaves the flag set, which
  re-arranges that poster on its next open, over manual edits; a `.postr`
  backup is therefore not a restore.
- **MEDIUM — billing: pack refunds are pooled.** (The half of this entry
  about terms is closed: `termRefundEligible` reads the day of the latest
  paid export, `last_paid_export_at`.) `packRefundEligible` refuses every pack once any credit of
  any pack is spent, so a second pack bought after the first was used is not
  refundable before its own first export, and a pack holder with an active
  term has no self-serve pack refund (INSPECTED by the audit; claims
  g2-…-09, g2-…-29, g6-…-70, g6-…-72). Money: decide the rule, then make
  code and Terms match.
- **MEDIUM — the EU/UK withdrawal waiver is asked on one path and never
  recorded.** The checkbox is only in the editor's paywall
  (`EditableExportButtons.tsx`); `/pricing` → `/auth?plan=` → Stripe asks
  nothing, and no confirmation is stored (INSPECTED by the audit; claims
  g2-…-82, g6-…-78). Terms §7.2 already says a Pricing-page purchase is not
  asked and that the statutory right then applies regardless of use.
- **MEDIUM — retention clean-ups.** Nothing deletes feedback (kept after
  account deletion with `user_id` set null, including any console log the
  user chose to send, and, when a file was attached, its storage path, which
  starts with the account id: `storage://<account id>/feedback/…`, MEASURED
  in record 24's review round 1 from the feedback form; a deletion step in
  the API could remove that path from the text), the `account_deletions` audit rows, or API logs
  beyond the hosts' own retention; the orphan files of deleted guests are
  already queued (948 of 961 poster files belonged to users who no longer
  exist, MEASURED by the audit). The Privacy Policy states retention as it is
  (§9); a clean-up job would let it state periods.
- **MEDIUM — extend "Download my data".** `export_my_data` returns the
  account snapshot, posters, gallery entries and feedback only: not versions,
  logos, uploaded images, billing records, email choices or which posters a
  credit unlocked for Glow up (`glow_up_unlocks`, 2026-12-24) (INSPECTED by the
  audit; claims g5-…-134, g7-…-58). The Privacy Policy offers the rest by
  email within 30 days (Law 25 s. 27 portability).
- **LOW — paid exports name Postr in their file properties.** The PPTX's
  `docProps/app.xml` Company and `core.xml` Subject say "made with postr.sh
  (https://postr.sh)" (`export/pptx/writer.ts`), while the visible mark is
  gone for paid exports (MEASURED by the audit; claims g2-…-21, -145).
- **Item 13 part 2, the plot checker's misses** (fix 13b reads the sizes
  below and places the R fix after every theme; the two sets of minimums and
  the inserted charts are stream Q's; these are the audit's sub-items): R sizes set with
  `theme(text = element_text(size = …))` and Python sizes set with
  `plt.xlabel(…, fontsize=…)`, `plt.xticks(fontsize=…)` or
  `plt.legend(fontsize=…)` are not read, so a too-small label passes (claims
  g3-…-04, -05); the R fix does nothing when the script's `theme()` comes
  after `theme_*()`; ~~two sets of minimums exist (the code check's 18/14/12 pt
  and the image scan's and inserted charts' 24/18 pt; claims g3-…-07, -30,
  -45); inserted charts with a legend print their text at 14.9–16.8 pt~~
  (these two FIXED by fix 13c, 2026-10-07: one module of minimums, and
  inserted charts at 18/24 pt or, in a box too small for the legend, never
  below 14/18; record `docs/fixes/13c-chart-text-minimums.md`).
- **LaTeX re-enable checklist** (the export is hidden by the owner,
  2026-10-06; stream B's flag). Before switching it back on: it may not
  compile (9 of 12 coloured text arguments contain a paragraph break, which
  `xcolor`'s `\textcolor` does not allow; INSPECTED by the audit, no TeX
  engine was available); it drops Figure-tab charts (MEASURED: 15 text
  blocks with and without a chart, claim g2-…-92); it needs XeLaTeX or
  LuaLaTeX (Overleaf's default is pdfLaTeX); side captions, cover-fit,
  crops and custom table borders are not reproduced (claim g2-…-157); the
  Terms, Privacy and Pricing copy must name it again (record 24 removed it).
- **Fix 25, Stripe's own text (an owner check):** the product names and
  descriptions Stripe shows on Checkout and on receipts come from the Stripe
  Dashboard, not the repo, so no test can read them. Whether they still name
  LaTeX is UNVERIFIED (fix 25's implementer and its round 1 reviewer, B-R1-04;
  `apps/api/src` has 0 strings naming LaTeX and sends no `custom_text`,
  MEASURED). The owner reads them in the Dashboard.

### Queued by fix 26 (the French public pages, 2026-10-06)

Record `docs/fixes/26-french-public-pages.md` section 10 has the detail and
the evidence label of each.

- **Owner checks before the French pages deploy.** (1) Supabase Auth →
  URL Configuration: the Redirect URLs must allow `/auth/fr` (a French
  e-mail sign-up's confirmation link comes back there, and a French Google
  sign-in that is buying a plan comes back to `/auth/fr?plan=…`);
  if they list exact paths, a French visitor lands on the Site URL instead
  (UNVERIFIED: the production setting is not in the repo). (2) Stripe
  Checkout with `locale: 'fr-CA'` under Managed Payments has not been run in
  the sandbox (UNVERIFIED; Stripe refused `custom_text` with Managed
  Payments, so a sandbox checkout from `/auth/fr?plan=term` should be tried
  once). (3) The Stripe Dashboard's product names and descriptions are
  shown on a French Checkout in whatever language they are written.
- **Still English on a French page:** the feedback form (`FeedbackModal`,
  opened from the French footer's « Envoyer une rétroaction » and the French
  About page's buttons), which the editor shares; Supabase's own error
  messages beyond the six the French sign-in page translates (others show a
  generic French line).
- **Out of the owner's scope for now (English only):** the editor and its
  panels, the dashboard, the profile, the emails Supabase, Stripe and the API
  send, and Stripe's own pages beyond the Checkout locale.
- **Owner question:** whether the French pages should say the editor is in
  English for now (they do not: fix 26 adds no claim the English pages do
  not make).
- **Found in passing, English pages (unchanged by fix 26):** at 320 px the
  English header wraps "Sign in" onto two lines and the wordmark touches the
  menu button (0 px apart on main and on the branch, in Chromium, Firefox
  and WebKit, English and French; 11.4 px French and 29.1 px English at
  360 px: review round 1, R1-10, the reviewer's measurement, not re-run);
  the crawler h1 of `/about` ("About Postr") and `/why-posters` ("Why
  poster sessions matter") is not the page's h1 (the French records use the
  page's h1).
  Below about 389 px the English landing's "Get started" and "Try as guest"
  shrink side by side and each label takes two lines (main's layout, kept:
  R1-01); stacking them is a design choice for the owner.
- **From review round 1 (record 26 section 9), not changed here:**
  (1) and (2) FIXED in the merge of 26 (2026-10-06): the French Terms §7.2
  now name the pricing page « Tarifs », as the French page is titled (R1-07),
  and the `/terms/fr` and `/cookies/fr` crawler copy says « facturation » and
  « fonctionnalités », as the French Terms do (R1-03); (3) on main already: when Supabase answers an e-mail
  sign-up with the user and `is_anonymous: false` but no session (a pending
  confirmation, if GoTrue sends that field), `Auth.tsx` skips « Check your
  inbox » and sends one create-checkout request with no session (R1-09,
  the reviewer's measurement against a faked response, not re-run here; the
  production payload is UNVERIFIED): decide "pending" by `session === null` for
  sign-up, after checking a real sign-up response.
- **`poster/ReadabilityPanel.tsx` is 1,208 lines** (1,202 on main): splitting
  it (the result table and the fix box) is left for a change that can
  re-run fixes 07 and 15's mutant specs in full.

### Queued by fix 13c (Postr's own charts, 2026-10-07)

Record `docs/fixes/13c-chart-text-minimums.md` section 10 has the detail and
the evidence label of each.

- ~~**Category labels that do not fit their band meet**~~ and ~~**charts
  smaller than 6 × 4.5 in can still print under the minimum**~~: FIXED by the
  review round 1 corrections (labels never wider than their room, each band
  holding its label's lines; a chart too small for its text at the
  minimums grows its block): tick labels whose glyphs meet 0 of 1706
  chart-sizes, now a gate; below the range (4 × 3, 5 × 7) 0 of 138 under
  the minimum (MEASURED, Chromium).
- **Insert places a chart by its stored size**: its frame, with the caption
  now shown, is 12.8 to 18.2 units taller, so on the 3-column template the
  caption covers another block in 7 of 7 inserts (MEASURED, INFO
  INSERT-COVER; ISSUES counts it). Images with captions do the same on main.
  An older poster's captioned chart grows the same way when opened. Since
  review round 1 a chart whose text at the minimums does not fit its
  block's height also grows (a long legend or long category labels at 6 ×
  4.5 to 8 × 6: 96 of 757 pasted chart-sizes, by up to 5.35 in, median
  0.9 in; 3 of the chooser's 949, by 0.07 in), and may cover the block under
  it the same way. Placing by the drawn size, or telling the user the
  chart needs more room (an owner's choice: the lead's decision 6 asked
  for the legend inside the block's height).
- **A caption made from an upper-case column name lower-cases its first
  letter** ("Mean sCORE … by cONDITION"; `captionFor`'s `lower()` in
  `charts/buildSpec.ts`; review Q-R9, INSPECTED, on main too).
- **Answered in the merge of 13c into 13b (record 13b section 11):** the
  code check's row status used a literal 0.85 where the image scan reads
  `FIGURE_TEXT_WARN_RATIO` (review Q-R8); `readability.ts` now judges
  each row with `figureTextStatus`, and 13b's element tables
  (`readabilityTypes.ts`) take `minPt` from the shared module.
- **Found in passing, on main:** an out-of-bounds text block's white editor
  text (`blocks.tsx` `txtStyle`, `color: isOutOfBounds ? '#ffffff'`) is
  copied into the print document; the part on the sheet prints white
  (INSPECTED; the print copy now resets only the frame's border).
- ~~**Charts are not in the PPTX export** (no chart case in
  `export/pptx/writer.ts`; INSPECTED, on main too).~~ FIXED by record 31
  (above, in the claims audit's queue).
### Queued by record 28 (Auto-Arrange and the reading order, 2026-10-07)

Record `docs/fixes/28-auto-arrange.md` section 10 has the detail and the
evidence label of each. The function is the owner-approved prototype's;
these are what it does that a user may not expect, for the owner to rank.
Review round 1's LOW and INFO findings that were not changed are here too
(record section 9).

- **Owner and lead decision: the refinement.** After review round 1 the
  column widths are refined in 0.05 in steps within ±0.5 in of the ¼ in
  grid's best set, on the owner's "finding the minimal" (the welcome poster
  ends 24.4 in² past the margin in Chromium, not 30.4, and 24.6 and 23.8
  in² in Firefox and WebKit; MEASURED). This departs from the prototype's function: to
  confirm, or to turn off (`REFINE_RADIUS = 0` in `arrangeColumns.ts`).
- **A heading can end a column**, its text at the top of the next one: 8 of
  16 arranged posters in Chromium (MEASURED, `auto-arrange-check.mjs`'s
  foot-heading read). Keeping a heading with the block under it is out of
  the approved function's scope.
- **Owner question: an empty column.** On a crowded poster of figures the
  lowest score can leave a column empty (6 figures on a 48 × 24 sheet: all in
  one 13.65 in column, the other 31.75 in wide and empty; the editor and the
  brute force agree, MEASURED in jsdom on stored heights,
  `sheetSize.test.tsx`); the prototype allows it too. A second press would
  then arrange the poster in one column fewer (review finding B-R10,
  UNVERIFIED in a browser).
- **Owner question: the untouched 3-column template.** With the template's
  short sample text the figure placeholder takes a 23.85 in middle column
  and the side columns are 10.20 and 10.75 in (MEASURED, Chromium): the
  score fills columns, and only the figure can grow.
- **Wide blocks become one column wide** (the 2-Col Wide Figure's Key Results
  heading and figure: 460 → 137 and 460 → 318 units; the Billboard's key
  finding and figure: 430 and 460 → 239): figure spanning is Later.
- **A drag after Auto-Arrange can move a block sideways** (B-R4): column
  edges are off the ½ in grid, so a block dragged straight down snaps up to
  0.25 in out of line with its column (2.5 units on the 3-column template,
  MEASURED). A drag that keeps a block's left edge when it moves straight
  down, or column edges on the grid.
- **Large 4-column sheets are slow** (B-R5): four columns on 72 × 48 take
  0.5 to 0.7 s to the new layout (MEASURED, read not gated); the width search
  is bounded only from 5 columns. Bound or coarsen it from 4 columns, or run
  it off the click's frame.
- **The welcome poster opens with an Issues row** (B-R6): 26.2 in² past the
  bottom margin before any press (MEASURED), true of the shipped seed. A seed
  that fits.
- **The web font after an import** (B-R8, INSPECTED): Auto-Arrange after an
  import runs right after mount without waiting for the poster's web font;
  main does the same. Reproduce with a slow font, then wait for it.
- **One very wide table** (B-R9): a table wider than 1.6 × an equal column
  turns the width search off for every column (the prototype's rule); give
  its minimum only to the column that holds it.
- **Not handled:** logos placed inside the body (they stay where they are,
  and a column may run over them), rotated blocks, more than 4 columns beyond
  20,000 width sets (equal widths then; time not measured past 4 columns), a
  narrow footer (a title or authors block in the bottom half ends the body
  for every column).
- **Owner check:** Auto-Arrange in Safari on a real Mac (Playwright's WebKit:
  138 ms at most to the new layout on the 3-column template).

### Queued by record 29 (the minimal editor, 2026-10-07)

Record `docs/fixes/29-mvp-simplify.md` section 10 has the detail and the
evidence label of each. The three switches (`IMPORT_ENABLED`,
`ADJUSTMENTS_ENABLED`, `EDITOR_EXTRAS_ENABLED`) hide; what turning each back
on needs is in its header comment in `config/features.ts`.

- **Harnesses that drive hidden controls: done in the merge with main**
  (record 29 §11): `keep-work-check`, `undo-history-check`,
  `control-size-check`, `fit-check`, `sidebar-history-check`,
  `figure-script-check` and `print-path-check` skip what a switch hides
  ("skipped (switch off)", `lib/editorHarness.mjs switchesOff`) and exit 0
  on the merged tree but `figure-script-check` (K4, below). Running them
  found two of record 29's defects, fixed there: Auto-Arrange measured
  outside `#poster-canvas`, so empty blocks were placed without their
  prompt; and the image row without crop broke record 19's overview
  threshold (now an empty slot keeps its width).
- **K4: a first visitor's untouched poster gets new block ids on reload**
  (`figure-script-check` "image check, image again"; record 29 §11): the
  template is hydrated in memory (`pages/Editor.tsx hydrateIfEmpty`) and
  stored only on the first edit, so the plot checker's kept result for the
  image reads as another figure's after a reload (MEASURED: ids differ, no
  image in the stored row). Not from records 29 or 30 (MEASURED with their
  parts swapped out); on main `21e6671` UNVERIFIED. Fix later: store the
  hydrated poster, or key the kept result on something a reload keeps.
- **The closed poster's "Download a copy"** still saves a `.postr` file,
  which nothing in the app can import while `IMPORT_ENABLED` is off (the
  page no longer says it can be imported). Owner: keep it as the way out,
  or offer the PDF instead.
- **The handle row keeps room for the hidden crop button** on images and
  logos, so far out of zoom it is cut to its move button a little sooner
  than it needs (INSPECTED, `selectionLayout.ts handleRowWidth`). Since the
  merge with main (record 29 §11) the room is drawn too, an empty inert
  slot at the row's end (`data-postr-row-slot`): without it the centred row
  moved 14 px and at 0.35 a 3 in image's Replace sat over the blocks beside
  it (control-size-check Fd 2 of 78, Fh 1 of 42; MEASURED). The slot leaves
  the visible buttons 14 px left of the block's centre.
- **At 24 × 36 in the fresh 3-column table meets the heading below it**
  (MEASURED, `simplify-check.mjs` T12, three engines): the same with the
  old sample table (MEASURED, its control mutant), so older than record 29.
- **Save PDF prints the editor's own hints** in an empty authors, image or
  references block ("Add authors in sidebar →", "+ Upload figure", "Add
  references in Refs tab →"): MEASURED in the print window's text,
  `simplify-check.mjs` T7 `printEditorHints`, 3 of 3 on main `21e6671` and
  on record 29 (Chromium; review round 1, R1-02, read them in a printed
  PDF); not in the PowerPoint file. Older than record 29, the same family as
  its template text (editor guidance reaching the PDF). Issues already lists
  each of those blocks. Fix later: draw them as non-printing prompts (the
  `data-placeholder` rule) or strip them in `export/stripEditorChrome.ts`.
- **The dashboard thumbnail draws the grey prompts** (review round 1,
  R1-03, measured by the reviewer; INSPECTED here: `data/thumbnails.ts`
  draws `#poster-canvas` with html-to-image, which copies pseudo-elements).
  It is a picture of the canvas, not a print or export path: no change.
  Preview no longer draws them (R1-01, MEASURED, T13: 6 drawn before, 0 after, three engines).
- **Owner note: a new poster's Issues tab shows 8** where main shows 4 (the
  four empty template text blocks add one "Empty block" suggestion each;
  `docs/launch/owner-followups.md` §4).
- **`tsc -b` in a worktree whose `node_modules` points at another tree**
  reads that tree's `packages/shared`, so the new `Block.prompt` is missing
  there (14 errors in this worktree, all "Property 'prompt' does not exist";
  0 against the tree's own package, MEASURED). With `node_modules` resolving
  `@postr/shared` to the tree's own package, `npm run build` exits 0
  (MEASURED in a scratch copy, record 29 §8; review round 1, R1-05): an artefact of the worktree.
- **Not in record 29 (other items):** A−/A+, the slash menu, paste and keys
  (bounded-designs.md §5.2 items 7, 10, 11, 12), and `.enw` in the
  references file picker (item 14; done on 2026-12-25,
  `docs/features/2026-12-25-references-in-apa-7.md`). The top bar's Save
  PDF is record 30 (below).
### Queued by record 30 (one print path, 2026-10-10)

Record `docs/fixes/30-one-print-path.md` section 10 has the detail and the
evidence label of each.

- **Owner check: Firefox's and Safari's print dialogs.** Not driven by the
  instruments. Firefox printing silently to its PDF printer at its default
  settings makes a Letter page (11 × 8.5 in, the poster's orientation),
  whatever the poster's size (MEASURED, `print-dialog-check.mjs`). Its
  dialog calls the PDF printer "Save to PDF" (its strings, MEASURED; the
  print window's step 1 says so since review round 1) and lists A5 to A0,
  B5, B4, JIS-B5, JIS-B4, US Letter, US Legal and Tabloid; its print code
  hides the paper size and uses the page's size with Save to PDF when
  `print.save_as_pdf.use_page_rule_size_as_paper_size.enabled` is on
  (INSPECTED), and Firefox 148's silent print follows that setting's
  default as it follows true (MEASURED): so its dialog probably makes the
  poster's size, UNVERIFIED there; Safari's page size UNVERIFIED. **For the
  owner:** what step 3 ("Paper size, if it shows one") should say when a
  dialog lists only other sizes. A PDF made without the dialog is out of
  scope (§3.10).
- **⌘P under Chrome's and Safari's popup blockers** (UNVERIFIED): Firefox's
  is measured since review round 1 (its blocker on, ⌘P's window opens, no
  alert; `print-path-check.mjs` blocker); Playwright's Chromium and WebKit
  open even a window the page opens by itself, so theirs cannot be read
  there. Keydown is a user activation in the HTML standard, so the window
  should pass; a blocked one shows the alert.
- ~~**WebKit drops an empty placeholder's dashed border in print** (R1-X1,
  record 30 §9; on main too). React's `all: 'unset'` then `border: …`
  is serialised by WebKit with the logical border unset after the physical
  border, so the copy made from `outerHTML` loses the border: an empty
  figure's hint broke into 3 lines in print against 4 in the editor after a
  size change (MEASURED), the empty logo the same pattern (INSPECTED).
  Goes with the placeholders below (they should not print), or the two
  buttons stop using `all: 'unset'`. `print-path-check.mjs` in WebKit exits
  1 on it (key+resized) until then.~~ Gone with record 31: the placeholder
  no longer prints, and `print-path-check.mjs` in WebKit exits 0 (73
  documents; MEASURED 2026-10-10). The buttons still use `all: 'unset'`,
  which matters only if they print again.
- **⌘P for read-only viewers** (record 30 §10): the shortcut is installed
  for viewers too (no top bar for them). Nobody reaches the editor
  read-only today (fix 23); the owner decides when sharing returns.
- ~~**Placeholders print:** an empty references block prints "Add references
  in Refs tab →" (in the editor's own font, DM Sans, which the print window
  does not load) and an empty figure "+ Upload figure / click to browse ·
  drag to move" (MEASURED in the print document, 7 of 14 posters). The
  starting-text work (blocker 3) and Issues own them.~~ FIXED by record 31:
  every hint inside a block (these two, "+ Logo", "Add authors in sidebar
  →", a chart's loading and failure message) carries `data-postr-editor-ui`
  and the copy drops it; `print-path-check.mjs` HINT gates it.
- **The Staples help keeps its own dialog sentence** (Background graphics,
  layout): hidden by record 29 (`EDITOR_EXTRAS_ENABLED`); bring it in line
  if it comes back.
- **A rule added to index.css that matches the sheet** must be restated in
  `export/printSheetBase.ts`; `print-path-check.mjs` BASE fails until it is
  (on the dev server and, since review round 2, on the build; since round 3
  the build run exits 0 when nothing is lost).
- **A control added inside a block's content** (a hover button, a strip, a
  grip) must carry `data-postr-editor-ui`, or the print copy and the
  dashboard thumbnail carry it (review round 2, R2-F1: the table's hover
  "Add column" bar printed as a 0.3 in accent bar from ⌘P).
  `print-path-check.mjs` INFO ui-copied lists what reaches the printed
  sheet: nothing since record 31 (it was an empty figure's placeholder);
  an editor hint added later must carry the marker too (HINT gates the
  known ones).
- **Owner check: ⌘P inside a real input method's composition** (review
  round 2, R2-F3): the key does nothing there and the browser's own print
  is kept away, measured with DevTools' simulated composition in Chromium;
  whether a macOS input method hands ⌘P to the page while text is marked
  is UNVERIFIED (manual flow §35).
- **Chromium's print window script is not exercised by the harness**
  (review round 2, R2-F4): under Playwright's routing the popup's font
  stylesheet request never completes, so its auto-print, its wait for the
  fonts and its buttons run in Firefox and WebKit only. The reviewer ran
  them in Chromium with local servers and host-resolver rules (its probe
  r2fonts3: print waited for the font, the PDF embedded it); fold that in
  if the print window's script changes.
- **Firefox's and WebKit's rule weights on a high-density screen**
  (review round 2, R2-F6): the PDF draws the editor's whole-unit rules
  (APA rules all 0.1 in, as the editor draws them in Chromium); Firefox and
  WebKit draw borders to device pixels on a Retina screen, so their editors
  may show thinner rules than the print: UNVERIFIED (their PDFs are not
  read here).
- **A chart printed within about 30 ms of a size change** is copied as
  drawn for the old size (review round 2, R2-F7; faster than a person
  acts): a scripted scenario that changes a chart poster's size and
  prints at once must wait for the redraw.

### Queued by record 31 (exports: charts and editor hints, 2026-10-10)

Record `docs/fixes/31-exports-charts.md` section 10 has the detail and the
evidence label of each.

- **Owner option: native, editable PowerPoint charts.** Charts are
  pictures of the editor's drawing (the lead's bounded design); a chart a
  user can restyle in PowerPoint would need its data written as a
  PowerPoint chart (pptxgenjs has `addChart` for some forms, not every
  form Postr draws: heatmap, dumbbell, box UNVERIFIED). Later, on request.
- ~~**An image block's caption in the PowerPoint file is placed by the
  writer's own one-line layout**~~ **Fixed on 2026-12-25**
  (`docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md`).
  Before, `captionSplit` placed it, not where the editor
  draws it: the welcome poster's two-line caption 1.3 in higher than in
  the editor, the figures poster's 0.2 to 0.44 in off (MEASURED,
  `pptx-export-check.mjs` INFO image-captions, Chromium, Firefox and
  WebKit), so a long caption can run over its picture (inferred from the
  offsets, not looked at in PowerPoint). A sibling of the
  chart defect's cause (the writer guessing what the editor lays out);
  `chartPicture.ts`'s reading of a block's boxes could serve image blocks.
- **Owner question: an empty figure's "Figure N." and an empty heading's
  number.** The caption number of a figure with no image still prints over
  the empty space in the PDF (it is the caption, not a hint), while the
  PowerPoint file leaves a fully empty figure out, so its later numbers
  skip one; an empty heading prints its section number ("1.") in the PDF
  and the PowerPoint file (review round 2, R2-F3; MEASURED,
  `pptx-export-check.mjs` INFO empty-printed: "Figure 4." and "1." in the
  PDF, "1." in the file). Print them, or leave them out?
- ~~**Opening Preview while Export › PowerPoint waits** wrote a paid file
  with no charts, spent the credit and said the charts "could not be
  drawn"~~ (review round 2, R2-F1, MEDIUM; MEASURED 2 → 1 credit, 0 of 2
  pictures; the browser's Back to the dashboard the same). FIXED in the
  same record: the export copies the charts only from the poster as the
  editor shows it, waiting up to 10 s while Preview hides it (back within
  the wait, the file comes); past that, or with the editor left, nothing
  is written or spent, and the Export tab says "The poster was hidden in
  Preview, so it could not be copied and nothing was exported. Try
  again." (`pptx-export-check.mjs` preview-export, preview-return-export,
  preview-slow-export, leave-export).
- ~~**A chart still loading when the user exports** is left out of the file,
  with the note "A chart could not be drawn, so the PowerPoint file leaves
  it out." (INSPECTED; a chart draws within about a second of opening).
  Exporting again draws it. Waiting for it is not built.~~ Corrected by
  review round 1 (R1-F2: it also spent the pack holder's credit, MEASURED
  2 → 1): Export › PowerPoint waits for a chart still drawing (a redraw
  too), up to 10 s; past that it writes nothing, spends nothing and says
  "A chart is still drawing, so nothing was exported. Try again in a
  moment." (`pptx-export-check.mjs` loading-export, loading-past-wait).
- **The free PDF prints a chart still drawing as an empty box** (found
  while correcting review round 1; the same cause as R1-F2, in record 30's
  print function): Save PDF with the charts still drawing (Observable
  Plot's chunk held) wrote both chart blocks into the print document with
  0 of 2 drawings (2 of 2 once drawn; MEASURED, `pptx-export-check.mjs`
  INFO print-while-drawing). Before record 31 the box printed "Rendering
  chart…"; the hints rule now drops that. The print window must open
  inside the click (popup blockers), so the PowerPoint export's wait does
  not carry over: a fix would write a "a chart is still drawing" page into
  the opened window and copy the sheet once the charts are drawn (≤ 10 s),
  with record 30's R2-F7 (a chart printed within about 30 ms of a redraw
  is copied as drawn for its old size) in the same change. For the lead
  and the owner: rank it, or accept it (a print within the first second or
  so after the editor opens, on a slow network).
- **An edit made while Export › PowerPoint waits for a chart** (up to 10 s)
  reaches the charts' pictures and boxes (read when the wait ends) but not
  the rest of the file, which is the poster as it was at the click
  (INSPECTED, `EditableExportButtons.tsx`: the writer is given the doc of
  the click). Not changed: taking the store's doc after the wait would
  write another poster's doc if the user left the editor meanwhile.
- **Owner check: half-size posters' chart captions in PowerPoint** (review
  round 1, R1-I2): in LibreOffice's PDFs no chart caption runs past its
  text box (MEASURED with the reviewer's probe on the correction's 21
  files: 0 chart captions; the 1 caption past its box is an image block's,
  above), but the half-size poster's 6 captions end exactly at their box's
  bottom (0.000 in to spare), PowerPoint's default text insets included;
  PowerPoint itself was not run (manual flow §36).
- **The gallery's capture copies the sheet without the hints rule**
  (review round 1, R1-I1; INSPECTED): `components/PublishGalleryModal.tsx`
  `captureAt` draws `#poster-canvas` itself with html-to-image, not through
  `stripEditorChrome`, so the editor's hints and selection would reach a
  published gallery image. The gallery is hidden (`GALLERY_PUBLIC_ENABLED`
  is false): on its re-enable list (`config/features.ts`), capture through
  the same copy-and-strip as `data/thumbnails.ts`.
- **PowerPoint itself, Keynote and Google Slides are not driven** by the
  instruments: LibreOffice's PDF (positions and captions), Quick Look's
  thumbnail (ink in each chart's box) and the app's own reader are
  (MEASURED). An owner check: open an exported file with charts in
  PowerPoint (manual flow §36). On 2026-12-25 ten files, three of them with
  charts, were opened by hand in PowerPoint for Mac 16.115.3: no message
  about repairs, and the charts and captions stand as on the poster
  (INSPECTED).
- **Production's font fetch is UNVERIFIED here**: the picture fetches the
  poster font's Google Fonts stylesheet and files again from the page
  (CORS); the harness serves a local stand-in. On failure the picture is
  drawn in another font and the export says so.
- **A picture past 4096² px is drawn with fewer than 300 px per inch**: a
  14.7 × 14.8 in chart at 277 (MEASURED); every engine's canvas takes that
  size. Since review round 2 (R2-F2) the docs say so: 300 up to about 186
  sq in, a chart filling a 48 × 36 in poster about 110 (on the Later
  list, with a side-length hypothesis).
### Queued by record 32 (pasting into a table and into text, 2026-10-10)

Record `docs/fixes/32-table-paste.md` section 10 has the detail and the
evidence label of each.

- **A stored table cell is drawn as stored HTML** (security hardening,
  older than record 32; the lead's and the owner's call). The cell writes
  its stored value into the page as it is (`TableCellEditor.tsx` `asIs`;
  text blocks are drawn through `sanitizeHtml`). Before record 32 a paste
  stored a cell's text as markup, and an `<img onerror>` pasted as text
  ran (MEASURED in three engines, `table-paste-check.mjs` X); since, the
  paste stores text (X 0/2 in each). A cell stored with markup before the
  fix still runs it each time the poster opens (INSPECTED); no other path
  in the shipped editor stores a cell's raw HTML (the importers and
  "✨ Format table" are hidden; INSPECTED). If wanted: draw a stored cell
  through `sanitizeTyped(value, true)`, which keeps a legacy `<div>` line
  as a line (INSPECTED).
- **Formatting a source sets by style is not kept on paste** (rule 3
  keeps tags only): Google Docs' and Sheets' bold and italic are `style`
  on a `<span>` or a `<td>`, so a bold Sheets header comes in plain
  (MEASURED on the shape, `T-sheets-html`). If wanted: turn font-weight
  600 or more, italic, underline and vertical-align super/sub into tags
  before the style goes.
- **A paste over cells selected by dragging** (out of the rule table).
  Chromium pastes nothing (the focus is on the page); Firefox fills from
  the cell the drag began in, WebKit from the cell it ended in, which may
  write outside the selection (MEASURED, `table-paste-check.mjs`
  I-drag-range: cells 3, 4, 6, 7 and 7, 8, 10, 11 for a selection of 3,
  4, 6, 7); on main Firefox and WebKit replaced the whole table. If
  wanted: a paste while a range is selected starts at its top-left cell.
- **Two lines with no tab pasted into a cell make two rows** (the rule's
  design call, the lead's default: a line break makes a grid). PowerPoint
  keeps such text in one cell (knowledge, UNVERIFIED). The owner may
  prefer: lines with no tab go into the cell. The review round (R1-F6,
  INFO) adds: any tab or line break in the plain text makes a grid, also
  for text that is not a table (a paragraph from a PDF, broken at every
  line; a Word caption with a tab; indented code), which then overwrites
  the cells below or to the right (one ⌘Z brings them back; MEASURED as
  the rule says, `table-paste-check.mjs` T-lines-only, three engines); when the grid is read from the
  plain text, the HTML's bold and italic are lost. If wanted: read a grid
  only from an HTML table or from tab-separated rows of equal width, and
  keep other multi-line text in the cell.
- **One copied spreadsheet cell replaces the cell's text** (R1-F4, LOW;
  rule 2: any HTML table is a grid). A one-cell HTML table pasted into a
  cell replaces its text (MEASURED, `table-paste-check.mjs`
  T-one-cell-html, three engines; one ⌘Z restores it; the reviewer's probe,
  "Mean = " typed and then one Google Sheets cell pasted, the same,
  UNVERIFIED by me). The table tip now says so ("a single
  copied cell replaces that cell's text"). The owner may prefer: a one-cell
  HTML table goes in at the caret (rule 1). PowerPoint's behaviour is
  UNVERIFIED.
- **A paragraph copied with a triple-click keeps its paragraph end in a
  text block** (a trailing `<br>` from the engine's
  `Apple-interchange-newline`; main the same; Chrome's own paste of such a
  copy starts a new paragraph too). In a cell the line ends with no break
  since the review round. If wanted: drop it in text blocks too.
- **The spaces that start a pasted line after a line break are dropped**
  (an Enter line indented with two spaces, copied from one block to
  another; MEASURED in three engines on record 32's tree and on main,
  `table-paste-check.mjs` F-text-inner-copy, information): the paste path
  drops leading whitespace after a boundary (`sanitizeHtml`), so a pasted
  indent is lost while a typed one is kept (fix 27, E9). If wanted: keep a
  line's leading spaces when the plain text shows them.
- **Chromium and WebKit copy a space beside a styled run as `&nbsp;`**
  (stored "ZQTB&nbsp;<b>bold</b>&nbsp;value"; main the same), so the words
  cannot wrap there. If wanted: turn an `&nbsp;` between words into a space
  on paste.
- **Plain tab-separated text with a quoted field** (a cell Excel quotes
  because it holds a line break) is split at the line break when no HTML
  comes with it; comma-separated text is not split into cells. Excel and
  Sheets also put an HTML table on the clipboard, read first (knowledge,
  UNVERIFIED).
- **An image pasted into a cell** is left to the browser, as before: the
  image shows in the cell but is not stored (`sanitizeTyped` drops
  `<img>`, INSPECTED). Image paste on the canvas and into text is built
  by record 34 (bounded-designs §3.3 B and row 3 of table A); an image
  into a cell stays out of its scope too.

### Queued by record 38 (an edit made just before leaving is saved, 2026-10-16)

Record `docs/fixes/38-save-on-leave.md` section 10 has the detail and the
evidence label of each.

- **A change made while a save is out, then the page left before that save
  lands, is lost after the leave dialog** (by design: one write at a time;
  MEASURED in Chromium, Firefox and WebKit, `keep-work-check.mjs` L4-*: the
  held older poster stored, nothing over it). Sending it anyway put the
  older poster over it in Firefox on main. Needs writes the server orders
  (a version column or a sequence a write must exceed): conflict resolution,
  with fix 27's R2-A2, the owner's call. Since correction 1 (review round 1,
  R1-1) the same from the dashboard: a change the closed editor kept while
  its save was out, then the tab closed (the dialog shows).
- **After a save the leaving cut off, nothing newer is sent for 10 s**
  (correction 1, R1-2; `CUT_OFF_SETTLE_MS`). It bounds, does not order: a
  cut save the server applies later still can land over a newer one. Its
  cost, MEASURED: a change made while the cut save was out and the page gone
  within those 10 s is lost after the dialog, in two cells where the first
  version of record 38 kept it (Firefox `L1-debounce-waiting-then-slow-
  address`, WebKit `L4-slow-write-then-204-close`), against the first
  version's older-over-newer writes in three cells (one of them under a
  "Saved" pill). The owner's call with the item above: which to prefer until
  writes are ordered on the server. Since correction 2 (review round 2,
  R2-1) the same 10 s also follows an ordinary save that failed with no
  answer 200 ms or less before the leave event (`CUT_BEFORE_LEAVE_MS`:
  WebKit's Back fails the save out a few ms before `beforeunload`, and the
  newer poster sent at once was stored under the older one, MEASURED). A
  bounded choice beside the 10 s, the owner's to change: a network failure
  that close to a leave counts as the leave's cut too (the leave's write is
  not sent, the change lost after the dialog: MEASURED, `LW-net-close-60`,
  three engines), and a save that waited on the failed write, or that its
  own timer starts then, goes up to 200 ms later than before. Since
  correction 3 (review round 3, R3-1) a save the server answered with an
  error (an HTTP status: it stored nothing) is not counted: it had been,
  losing the change after the dialog at a close within 200 ms and holding
  it 10 s after Stay (MEASURED, `LW-500-*`, three engines).
- **A page restored from bfcache sends the write that waited at `pagehide`
  with keepalive** (record 38 §10; MEASURED once on the Chromium build,
  `LB-bfcache-slow` and `-fail`): the leave's ask, spent by that write.
  After hours in bfcache its token may have expired (a 401, then the
  client's own retry; INSPECTED). Clearing the ask at `pageshow` would make
  it ordinary.
- **Two posters' changes kept at once share the keepalive quota at a close**
  (record 38 §10, review round 3, R3-7): each sends its own leave write, the
  64 KiB quota is the page's, `KEEPALIVE_BODY_MAX` is per request, so of two
  bodies over 32 KiB the second is refused (MEASURED for two 40,000-byte
  bodies, round 2's `L2-engine-keepalive-limit`; with two kept posters, not
  driven). Real posters' saves are 1–9 KB. Sizing the cap by the keepalive
  bytes in flight would close it.
- **A gateway's timeout answer (502, 504) counts as a save that stored
  nothing** (record 38 §6, correction 3): the database behind it may still
  apply it, so a later save could land under it, as after any failed save
  (fix 27's single writer counts a failed write done). INSPECTED, not
  driven; with server-ordered writes (above).
- **The dashboard says nothing about a change still being saved** after its
  editor closed (correction 1): the browser's dialog at a close is the only
  warning, and the dashboard's Duplicate copies the stored poster without
  it (MEASURED since review round 2, `L3-inapp-kept-then-duplicate`, three
  engines). A small "saving…" note on the dashboard would need copy of its
  own. A poster deleted from its card takes its kept change with it since
  correction 2 (R2-4); one deleted in another tab or device while its editor
  is open here is retried, answered "no row", as before record 38 (two tabs:
  out of scope).
- **The thumbnail's own write is not caught** (`useAutosave.ts`,
  `void upsertPoster(id, { thumbnailPath })`, older than record 38): with
  saves failing it raises an unhandled rejection (a page error, no effect
  on the user; seen in `L3-inapp-failing-reopen`).
- **A poster switch in a mounted editor drops the outgoing change** (fix
  27 §10, OF-03/OF-04): the cause record 38's correction 1 fixed for the
  unmount (the change lives only in the hook); unreachable while the
  in-editor Duplicate is hidden. Re-enabling it needs the same keeping.
- **A save already out when the page goes is an ordinary request**: on a
  slow network the browser may cancel it before it is sent (INSPECTED; the
  fake backend answers at once, so not measured). Making every save
  keepalive would cover it, but the hand-built request does not refresh an
  expiring token as the client's own does.
- **The diagnostics batch is not sent when the page goes**
  (`lib/diagnostics.ts` `flushUiSignals` at `pagehide` awaits
  `supabase.auth.getSession()` before its keepalive fetch, the cause record
  38 fixed for the save): MEASURED 0 batches in Chromium and Firefox
  (`LD-diagnostics-at-leave`; the control, the page kept 6 s: 1 batch).
  Diagnostics only, not the user's work.
- **Not measured in a real browser** (the manual flow §46): a keepalive
  save outliving a closed tab on the real network, the CORS preflight of a
  keepalive PATCH against the real Supabase project, a phone's tab hidden,
  bfcache in Firefox and Safari (driven since review round 2 in Chromium
  only: restored on the production build, nothing lost), real Safari, and
  whether real Safari fails a save out before `beforeunload` on Back as
  Playwright's WebKit does (UNVERIFIED).

### Queued by record 20 (the focus ring after a mouse click, 2026-10-16)

Record `docs/fixes/20-focus-ring.md` section 10 has the detail and the
evidence label of each.

- **A mouse user's Enter and Esc never switch the ring on**, even when a
  dialog then moves the focus (opening, or closing and giving it back to its
  opener): the plan's rule, since record 20's correction 1 (review round 1,
  R20-2: the first build's rule M3 drew it there, 6 of 6 in Chromium, as
  main did; 0 of 6 after, MEASURED, `fit-check.mjs` `focus-dialog-mouse`).
  If the owner wants a ring there, the rule needs a list of the keys that
  navigate.
- **A keyboard user who clicks once loses the ring** on the button the
  keyboard reached until the next Tab, and Enter then acts on it with no
  ring (MEASURED, R20-3, `focus-keyboard-then-press`, in each engine: a
  click on A+, which keeps the focus where it was; main kept the ring). Keyboard-only users
  lose nothing. The way out (pointer only when a press moves the focus)
  needs its own measurement, WebKit's click included.
- **WebKit no longer rings a mouse-opened dialog's focused button**
  (MEASURED, `focus-dialog-mouse`: a ring on main, none after); opened from
  the keyboard it still rings.
- **Radios, sliders, colour wells, file inputs and other `[tabindex]`
  elements** are outside record 20's selectors (buttons, `[role="button"]`,
  links, checkboxes and, since R20-1, `<summary>`): no radio in the app, the
  sliders and colour wells behind `ADJUSTMENTS_ENABLED`. Switching it on
  brings two that ring after a click and Shift in Chromium, a slider and a
  colour well (MEASURED, `focus-mouse-siblings` with the switch turned on
  for the run: 2 of 17 elements on the fix, 10 of 17 on main): add
  `input[type="range"]` and `input[type="color"]` to the pointer-mode rule
  then (the committed sweep goes red the day the switch goes on).
- **Not measurable from the browser harness** (R20-6): Tab from the
  address bar into the page after a click in it shows no ring on that one
  stop until the next Tab (UNVERIFIED); the window getting the focus back
  after a click and a key is pointer (TESTED in jsdom). Manual flow §45.
- **Found in passing (older than record 20): the dashboard's Duplicate and
  Delete are invisible to a keyboard user.** Their row is drawn at opacity
  0 until the card is hovered (`components/PosterCard.tsx`), so the ring a
  Tab gives Delete is painted at opacity 0: 0 ring-coloured pixels against
  1538 on a template tile (MEASURED, `focus-dialog-keyboard`
  `openerPaintPx`, Chromium, main and the fix alike). A `focus-within`
  reveal would show them (UNVERIFIED: not tried).

### Queued by record 39 (text editing like PowerPoint, 2026-10-16)

Record `docs/fixes/39-text-editing.md` section 10 has the detail and the
evidence label of each.

- **x² and x₂ for the next letters typed** (PowerPoint's keys with only a
  caret switch the format of what is typed next): not built; with only a
  caret the keys are taken in text and do nothing, and the bar shows only
  over a selection. Typing right after a subscript at a block's end
  continues it (MEASURED in Chromium, Firefox and WebKit,
  `keep-work-check.mjs` `TE-I-type-after-sub`: "ZQCO<sub>2 ZQNEXT</sub>"),
  as word processors do; the way out is to select it and press x₂. The
  engines' typing style reads the computed `vertical-align`, which the
  page's base style sets to `baseline` for sub and sup (record 39 §6), so a
  caret toggle needs its own design.
- **The keys in a real Windows browser**: in Playwright's three engines the
  page receives Ctrl + Shift + = and Ctrl + = and cancels them in text
  (MEASURED); whether Chrome, Edge or Firefox on Windows zoom the page before
  the page can cancel is UNVERIFIED (Playwright's keys reach the page only:
  `TE-I-zoom`, ⌘ + = zoomed nothing). Manual flow §42.
- **Keyboard layouts where = needs Shift** (German Shift + 0): the editor
  reads the "=" and "+" characters or the physical = key, so on a German
  layout Ctrl + the "+" key (unshifted) is subscript, Ctrl + Shift + 0
  superscript, and Ctrl + the ´ key on the US = key's place subscript; on a
  French one Ctrl + = subscript (MEASURED with dispatched keydowns, not a
  real keyboard, `keep-work-check.mjs` `TE-I-layouts`, three engines;
  record 39's first version said subscript had no key there, which the
  review's R1-F4 found false). Ctrl + "+" is also German Windows browsers'
  zoom-in, cancelled in text, the same trade as Ctrl + = on a US keyboard.
  What PowerPoint does on those layouts is UNVERIFIED.
- **"/" right after an opening bracket, a quote, an emoji or CJK text
  opens no menu** (the review's R1-F7, MEASURED by the reviewer in three
  engines; the rule T4 as written: a space, a line start or the block's
  start): "(α)" and "[β]" need a space typed and deleted, and CJK text,
  written without spaces, the same. An owner question for later: whether
  an opening bracket or quote counts as a word start
  (`matchSlashAtCaret` would take `(?:^|[\s(\[{"'“‘«])`); none of the
  design doc's in-word examples ("n/a", "w/", "μg/d", "see Fig. 2/") would
  open it.
- **"/al", ←, Tab gives "αl"**: the menu reads the prefix up to the caret
  ("/a"), so a symbol inserted with the caret inside "/al" leaves the
  letters after it (the reviewer's R12 in three engines; the same on main,
  INSPECTED). Not changed.
- **The keys in table cells, captions and sidebar fields** stay the
  browser's (Ctrl + = zooms a Windows browser there); the format bar is not
  shown there either (INSPECTED).
- **The format bar's buttons act on a mouse press only** (`onMouseDown`, as
  B, I and U always did): a keyboard user reaches superscript and subscript
  through the keys (INSPECTED; the bar disappears when the focus leaves the
  text).
- **⌘/Ctrl + Space**, PowerPoint's clear character formatting: not built;
  the bar's Clear does it.
- ~~**The subscript baseline of a plain PowerPoint file is -40000**~~ (pptxgenjs's
  value; MEASURED, `TE3x`). **Fixed on 2026-12-25**: it stands where the
  sheet has it, as in a dressed file
  (`docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md`).

### Queued by record 36 (select and move like PowerPoint, 2026-10-16)

Record `docs/fixes/36-select-move.md` section 10 has the detail and the
evidence label of each.

- **Shift+click on an image or a logo replaces the selection** instead of
  adding to it (MEASURED in Chromium, Firefox and WebKit,
  `undo-history-check.mjs` `SM-I-shift-click-image`: the references block
  selected, Shift+click on the image's frame leaves the image alone
  selected; on the table's frame both are selected). Older than record 36
  and outside its rule table: an image's pointerdown is left to the canvas
  (`blocks.tsx` BlockFrame: an image moves by its handle), whose click
  without a drag clears the selection before the image's own click adds it
  (INSPECTED). The design doc's "Shift, ⌘ or Ctrl + click adds or removes a
  block" holds for the other kinds.
- **Esc does not close the block menu** (a right-click on an image, a logo
  or the references block): it has no Esc of its own; since record 36 Esc
  does nothing while it is open, instead of deselecting the block under it
  (MEASURED, `SM-I-escape-block-menu`, three engines: the menu stays open).
  The block-menu item (bounded-designs §3.4's right-click row) should close
  it on Esc.
- **Playwright's WebKit runs a forward Delete pressed on a focused menu as a
  delete of the document's selection**: with text selected in a table cell
  by a drag, Delete on the Style tab's font menu removed it ("M (SD)" →
  "M"; MEASURED, K0t `engineEdit`), the engine's own edit, not the editor's
  listeners (Backspace did nothing; Chromium and Firefox nothing). U-10's
  family (open-findings.md: forward Delete on a focused Undo button); real
  Safari UNVERIFIED (manual flow §40).
- **A group dragged past the sheet's left or top edge shears**: the group
  frame's move clamps each block at 0 on its own (`PosterEditor.tsx`
  `handleGroupMove`, `Math.max(0, blk.x + dx)`), where a drag of one of the
  selected blocks clamps the group as a whole (`useBlockDrag` `groupMinX`)
  (INSPECTED, not measured).
- **Decided at merge (record 36, R36-2): arrow chords that are not a nudge
  are cancelled while a block is selected**, as main cancelled every arrow
  then, so Alt + ← (Back on Windows and Linux) and the other platform's key
  + ← cannot leave the editor; with nothing selected they stay the
  browser's. MEASURED cancelled in Chromium, Firefox and WebKit
  (`SM-I-arrow-chords-leave`). The owner may still prefer the browser's.
- **Done by record 38 (`docs/fixes/38-save-on-leave.md`, branch
  `fix/save-on-leave`): an edit made just before leaving is saved** (0 of
  24 edit × way cells lost in Chromium, Firefox and WebKit, against 19–20,
  8–10 and 20 of 24 on main; since its correction 1, also a change the
  editor closed with when the dashboard is reached with a save failing or
  out; what is left is queued under record 38 below). The
  item as queued: **An edit made just before leaving the editor's page may not be saved**
  (hand to fix 27's area): a nudge followed at once by the page's own Back
  (`history.back()`, no key; the harness opens the editor as a second
  document, so Back unloads it) was not saved in Chromium and WebKit (0
  saves, the fake backend read 3 s after) and was saved in Firefox (1 save)
  (MEASURED, `SM-I-arrow-chords-leave`, record 36 §9, R36-2; the same in
  WebKit after Ctrl + ←). The save waits 800 ms after an edit and the
  unmount's flush does not finish when the document unloads. Whether a
  real browser's leave warning (fix 27 arms one while a change is unsaved)
  stops that Back is UNVERIFIED: Playwright's handling of a leave prompt on
  a history navigation is not the browser's. In-app navigation (from the
  dashboard) unmounts the editor without unloading the page and is not
  this case.
- **A held drag that ends where it started still leaves an undo step**
  (record 36's review, the sibling of R36-1 its correction does not
  cover): a crop edge, a table column's grip or an Edit-block slider
  (`holdDragStep`, fix 12) pushes its step at the drag's first change, so
  a drag out and back to the start leaves a step whose ⌘Z shows nothing
  (INSPECTED, not measured: the three are hidden by `ADJUSTMENTS_ENABLED`).
  Before they come back, drop a held step that changed nothing at
  `endDragStep`. A move, resize or rotate drag and the group frame no
  longer do this (the store's `setBlocks`, R36-1).
- **Cleanup: one `MAC` test** (record 36's review, R36-6): the same
  `/Mac|iPhone|iPad/` test of the platform is copied in `selectionKeys.ts`,
  `usePrintShortcut.ts`, `EditorTopBar.tsx` and `HistoryButtons.tsx`
  (`ConfirmModal.tsx` has its own form). Export one and import it in each
  (INSPECTED; no behaviour changes).

### Queued by record 34 (paste and drop on the canvas, 2026-10-16)

Record `docs/fixes/34-paste-drop.md` section 10 has the detail and the
evidence label of each.

- ~~**Undo after an image is replaced by a file of the same type** draws
  the new image in the old box, and a reload gives the block its shape
  again (MEASURED, `canvas-paste-check.mjs` D-on-image, information):
  files are stored per block id and an upload overwrites (bounded-designs
  §3.3 D). The next fix (block copy and paste) owns D's rule, a new file
  name per upload; it also covers Preview, the print window and an export
  drawing a cached old file after a same-type Replace in the same session
  (INSPECTED; on main Firefox and WebKit kept drawing the old picture on
  the canvas too, I-replace-button).~~ **Answered by record 35**: every
  upload writes a new name (`{block}-{random}.{ext}`); one ⌘Z after a
  same-type Replace draws the old picture (MEASURED in three engines,
  `C-replace-undo`, DU 0 of 1); Preview, print and export sign the new
  path (INSPECTED).
- **Nothing shows while a pasted or dropped image uploads** (the block
  appears once stored; MEASURED with the upload held 2.5 s, B3-slow).
  Raised by its review round (R34-4, MEASURED in three engines): a second
  ⌘V meanwhile stacks a second, identical block on the first
  (`I-double-paste`), and a ⌘Z pressed meanwhile undoes the step before,
  which ⌘⇧Z then cannot bring back once the block lands
  (`I-undo-during-upload`). A placeholder block committed at once and
  filled in place would remove both.
- **A tall image pasted into the empty block Insert › Image just made**
  grows it 0.8 in below the sheet (R34-6, MEASURED in three engines,
  `I-insert-then-paste-tall`): the image block's own fit, as "+ Upload
  figure" on main (INSPECTED). Keep the block on the sheet (fit the image
  into the block's box when the fitted height would leave the sheet).
- **Cells selected by dragging, then ⌘V** (R34-3): the canvas now waits
  (Chromium made a stray block); Firefox and WebKit give the paste to the
  cell keeping the selection (record 32's cell paste, from the first or
  the last cell of the drag). Fill the selected range from its top-left
  cell.
- **Modal dialogs behind feature switches** (`CopyDesignModal`, the
  import modals, the publish modals, `InputModal`, `StaplesPrintModal`)
  are not `role="dialog" aria-modal`. Since record 36's review round
  (R36-4) the canvas's paste and the editor's shortcuts no longer act
  behind them: the shortcuts' one dialog test (`editorHistory.ts`
  `dialogOpen`) counts their shared modal markup (TESTED with the Staples
  dialog, `selectMoveAdjustments.test.tsx`). The mark is still what
  assistive technology reads: mark each before its switch is turned on
  (record 34 §10; the feedback dialog was marked, R34-7).
- **A file dropped outside the canvas** (the sidebar, the top bar) is the
  browser's, which may open it in the tab (not measurable under the
  harness's DevTools drops). A window-level guard that refuses file drops
  outside the canvas.
- **What other applications put on the clipboard** (a screenshot tool,
  Word's figure with its caption, Excel's picture of the cells, a file
  copied in the Finder or Explorer) and a real Firefox's image paste:
  UNVERIFIED; the manual flow §39 has the checks.

### Queued by record 35 (block copy, cut and paste; image files, 2026-10-16)

Record `docs/fixes/35-block-copy.md` section 10 has the detail and the
evidence label of each.

- **Files no block uses stay in storage**: one per Replace (MEASURED, 3 →
  4 files in the poster's folder after one Replace), one per pasted copy
  later deleted or undone. The orphan-files fix must NOT assume one file
  per block: older ⌘D clones, a ⌘D clone whose copy failed (record 35
  R1-3), a pasted image whose copy storage could not make just then,
  which keeps its source's file, possibly in another poster's folder
  (record 35 R3-1; also when the other poster is left or reloaded while
  the copy is out, and a copy completing then is used by no block: the
  final check's F35-FC-3, MEASURED with the checker's probe), a dashboard
  Duplicate, saved versions and undoable states share files (since record
  35 R3-3 a copy brought back by ⌘⇧Z, or by a ⌘Z of a step made while it
  was copied, holds its own file; until then it shared its original's,
  R2-1). A copy try whose answer was lost but which made its copy leaves
  that copy unused (record 35 F35-FC-1, correction 4). Since record 35's
  correction 5 a pasted image or a ⌘D clone whose copy storage refused for
  a reason not about the file (a 403, an expired token, a 409, a 404 after
  a busy try) also keeps sharing its source's file, possibly in another
  poster's folder, until a later Replace gives it its own name (F35-FC-3's
  shape). Files referenced by any poster's blocks or saved versions are
  never deleted. Before deleting a file it must count the references to it
  across all of the account's posters, saved versions and undoable states
  (record 35 §9, R1-6). A deleted poster's folder is left as before.
- ~~**A copy storage refuses for a reason not about the file empties a
  pasted image showing the user's own file** (record 35's final check,
  F35-FC-2, LOW, MEASURED with the checker's probe in Chromium and Firefox
  against the fake storage: a 403, a 503 then 400 `InvalidJWT`, a 503 then
  a 404 while the file is there; a figure cut in one poster and pasted in
  another is then lost from both, nothing deleted), while ⌘D keeps its
  original's file on the same failures. The lead's call on R3-1's rule:
  for a source in the user's own folder, empty only when storage says the
  source is not there (a 404 / `not_found`), else keep it as for a busy
  copy; or sign the source once before emptying it.~~ **Answered by record
  35's correction 5** (the lead's decision, the first option): for a pasted
  image or a ⌘D clone whose source is in the user's own folder, the block
  is emptied, with the "couldn't be copied" toast, only when storage's
  first answer says the file does not exist (statusCode 404 with storage's
  "not found"); every other refusal or failure keeps the source, with no
  toast; another account's file or a source that is not a storage path is
  unchanged (a pasted one empty, with the toast). MEASURED with the
  folded-in `C-fc-` scenarios (record 35 §9). How often real storage
  refuses a copy of the user's own existing file is still UNVERIFIED.
- **The `.postr` import has no table bounds and no totals** (record 35
  R1-1's sibling, INSPECTED): give it the paste's bounds (a table at most
  500 rows, 50 columns, 2 500 cells; 2 500 cells in all). **No poster-size
  cap exists** (the reviewer's grep): a poster made of many tables by hand,
  or written by another route, is drawn and saved whatever its size.
- **The browser's Edit › Copy and Edit › Cut menu items do not copy
  blocks** (only ⌘C / ⌘X do; Edit › Paste pastes them): a document `copy`
  / `cut` listener could serve both (record 35 R1-7, INSPECTED). A focused
  slider or checkbox counts as edit mode for ⌘C (record 34's `isEditing`).
- **A pasted, dropped or uploaded image still waits for its upload before
  its step lands** (record 34's R34-4, MEASURED there: a ⌘Z pressed
  meanwhile undoes the step before, which ⌘⇧Z cannot bring back). Record
  35's review round 2 answered the same cause for copies (R2-1, MEASURED in
  three engines: ⌘D's clone and ⌘V's copies now go in at once and take
  their own files silently, `settleCopiedFiles`); an upload has no stored
  path to show meanwhile, so it needs a placeholder that is never stored
  (its preview), then the same silent fill.
- **"My Logos" stores a signed address that expires after an hour** as the
  logo's picture (`LogoPicker` `handleMyLogoClick` → `logo.signedUrl`;
  INSPECTED, a defect on main found in passing): the logo would draw
  nothing an hour later. Store the library file's path (or copy it into
  the poster's folder) instead.
- **Insert › Logo can select the locked credit mark** instead of adding a
  logo, and **⌘D clones a user logo** (a second logo): the one-logo rule
  lives in Insert's check, which does not skip locked blocks, and not in
  ⌘D (bounded-designs §3.2; INSPECTED). The paste's rule (`blockClipboard.ts`
  `admit`) already skips the mark and refuses a second logo; Insert and ⌘D
  could read the same rule.
- **A note, a caption and table cells are drawn as stored**
  (`dangerouslySetInnerHTML`, `asIs`): every writer cleans them (the
  editor, the `.postr` import, record 35's paste), but a row written by
  another route would be drawn unsanitized (INSPECTED; sharing is hidden).
  A render-time sanitizer for those fields.
- **Repeated ⌘V of one copy** lands each set at the same +1 in (PowerPoint
  offsets each paste further, `PPT?`).
- **Charts are not copied** (hidden, D1): a chart's spec would need its own
  validator before a pasted one reaches the Figure tab's R and Python code.
- **The block payload's HTML carries each image's storage path** (with the
  account's id) to any application that keeps HTML attributes: a plain
  editable field with no paste handling of its own kept the attribute
  (726 characters, holding the account id) in Chromium, Firefox and WebKit
  (MEASURED, record 35 R2-4, `C-r2-i-other-apps`); whether Word, Docs or
  Gmail keep it is UNVERIFIED; the bucket is private (INSPECTED). A
  document that kept it and is copied back onto the canvas would paste the
  original blocks, not the words (INSPECTED, UNVERIFIED in a real
  application). Writing only what the paste needs is a design decision
  (the full path is what lets a copy reach another poster).
- **Another application's paste of copied blocks** (Word, Google Docs,
  e-mail) and a real browser's copy event with nothing selected (Safari)
  are UNVERIFIED; the manual flow §43 has the checks.
- **"These blocks are too large to copy." for a block whose id fails the
  payload's check** (record 35 R3-5, INSPECTED): Postr writes ids the
  check accepts, but the `.postr` import keeps an imported id as written
  (`sanitizeImportedBlock`), so ⌘C of such a block says it is too large.
  Normalise the id when it is copied (the paste gives a new id anyway;
  the +1 in test reads the original's id), or word that toast.
- **`migrateBase64ToStorage` can drop edits made while it uploads**
  (`pages/Editor.tsx`; record 35 review round 3, the reviewer's INSPECTED,
  not measured, pre-existing): it sets blocks taken from the poster as it
  was at load once its uploads finish, so on a poster that still holds
  data-URL images an edit made meanwhile (a paste included) could be
  lost. Apply its paths to the poster as it is then (as record 35's
  `withCopiedFiles` does).

### Queued by record 33 (text size, 2026-10-10)

Record `docs/fixes/33-text-size.md` section 10 has the detail and the
evidence label of each.

- **Done by record 37 (`docs/fixes/37-load-size-cap.md`, 2026-10-16):**
  the editor page now recognises an old poster by the old default's four
  sizes together and keeps every other size as stored (RELOAD, RELOADSTYLE,
  RELOAD12, RELOADONE clean in three engines). The entry as queued:
- ~~**For the lead and the owner: a level raised by A+ past the editor's
  load-time ceilings is reset on the next open.**~~ The editor page replaces
  a level above a ceiling (`pages/Editor.tsx` `normalizeStaleStyles`:
  title 216, heading 100.8, authors and body 72 pt) with today's default
  when it opens a poster, taking it for an old document's broken default.
  A title of 170 pt and a heading of 80 pt set by hand, A+ to 48 pt (226.7
  and 106.7 pt), saved and reopened, read 100.8 and 57.6 pt (MEASURED,
  `text-size-check.mjs` RELOAD, Chromium, Firefox and WebKit). **The
  ordinary path** (review round 1, R1-F2): the Style tab's Body field
  typed to 12 pt, its own minimum, then one A+ (to 28 pt): title 235.2,
  heading 134.4, authors 84 pt; reopened: 100.8, 57.6 and 36 pt, three
  levels changed silently (MEASURED, RELOAD12, three engines). With the
  default level sizes a body typed below 16 pt loses the heading this way,
  below 14 pt the authors, below 13.07 pt the title; in general a level
  passes when its ratio to the body after the press is above the
  ceiling's: at 48 pt title 4.5 ×, heading 2.1 ×, authors 1.5 × the body;
  at 28 pt 7.7 ×, 3.6 ×, 2.57 × (INSPECTED, arithmetic). Older than record
  33: the Style tab's heading field takes up to 200 pt, and 110 pt typed
  there is reset the same way. A bounded design would recognise the old
  defaults by their own values (title 60 / heading 28 / body 18 units), or
  keep A+ below the ceilings; changing what is reset on load is a decision
  about older posters.
- **A figure's caption and note move in 7.2 pt jumps, not with the body's
  ratio**: they are `Math.round(body × 0.85)` poster units (`blocks.tsx`
  `CaptionWrapper`, the PowerPoint writer the same), so at a body of
  28 / 32 / 36 / 40 / 44 / 48 pt a caption is 21.6 / 28.8 / 28.8 / 36.0 /
  36.0 / 43.2 pt (MEASURED, `text-size-check.mjs`'s ladder `captions`, the
  templates and the welcome poster): A+ from 32 to 36 leaves captions
  alone, 36 to 40 raises them 25 %. Older than record 33; changing the rule
  resizes every existing poster's captions (an owner call).
- **A+ to 48 pt runs some posters past the sheet**: the welcome poster has
  11 overlaps, 6 blocks past the sheet and 449.3 in² past the bottom margin
  at 48 pt (MEASURED, information; every one listed by Issues). Blocks keep
  their place and size rules, as designed; Auto-Arrange or the user resolves
  it. No change proposed.
- **Two round trips end a few units in the last place off** (review round
  1, R1-F3; MEASURED, `text-size-check.mjs` RTRELOAD and RTSTYLE, three
  engines): on the default poster A+ twice, a reload, A− twice gives the
  title 14 → 13.999999999999996 units (2 units in the last place) and the
  heading 8 → 8.000000000000002 (1); A+ twice, a title typed in the Style
  tab, A−, Undo twice, A− twice gives the same two misses. Invisible: the
  fields read 101 / 58 / 36 / 36, the title is drawn at 100.8 pt, the label
  reads "Body 36 pt". The anchor that makes A+ then A− exact is held in the
  tab and replaced after a Style-tab edit; keeping past anchors would fix
  the Undo path, storing the anchor in the poster (a schema change) the
  reload. Optional.
- **Near a size, the label and a button's title show the same number**
  (R1-F4, an owner call; MEASURED): a body of 47.9 pt (typed with a decimal
  in the Style tab) reads "Body 48 pt" with A+ "Increase text size (body
  to 48 pt)", and a press, which scales every level (title 100.8 →
  101.01 pt), leaves the label at "Body 48 pt"; 28.1 and 28.4 pt the same
  with A−. Rule 1 says whole pt; showing one decimal off a whole point is
  the alternative.
- **The Style tab's size fields store whatever is typed** (found while
  correcting R1-F1; older than record 33; MEASURED, a probe typing into the
  Body field, Chromium): cleared (select all, Backspace) or a lone minus
  sign, the field stores 0 and the body text disappears from the poster;
  "5" stores 5 pt, below the field's own minimum of 12. Record 33 now
  handles a body of 0 (A+ sets 28 pt, the label reads "Body – pt"); the
  field itself is unchanged.

### Queued by record 37 (text sizes kept when a poster reopens, 2026-10-16)

Record `docs/fixes/37-load-size-cap.md` section 10 has the detail and the
evidence label of each.

- **An emptied poster gets the starting template and the Classic palette
  back on the next open** (a sibling of record 37's pattern, a load-time
  repair keyed on something a user's own poster can also be; not the same
  cause, and not changed there; MEASURED, `text-size-check.mjs`
  `reload-emptied-user-filled` and `reload-emptied-tpl-3col`, Chromium,
  Firefox and WebKit): every block deleted with "Delete block" (no credit
  mark was placed on either poster, so none was left), "Nature / Biology"
  picked, saved (the backend holds 0 blocks), reloaded: 14 blocks, the
  3-column template, and the palette Classic again. `pages/Editor.tsx`
  `hydrateIfEmpty` lays out the template for any stored poster with no
  blocks, which a row the database has just created and a poster its user
  emptied share. Their other values differ (corrected after record 37's
  review round 1, R37-2; MEASURED `text-size-check.mjs` `new-row-defaults`
  and `new-row-emptied`, Chromium, Firefox and WebKit): a new row holds the
  posters table's column default (title 22 units, authors line height 1.5,
  the palette with accent #0f4c75; next item), and a new poster emptied
  with "Delete block" in today's editor differs from it only in its
  palette (Classic, accent #1a80bb, written by its first save). A bounded
  rule needs a decision, one of three: lay out a template only for a row
  never saved by the editor (for example `updated_at` equal to
  `created_at`, UNVERIFIED that every write moves it); only for a row
  whose data equals the column default (it separates the two today; not a
  poster emptied and saved before `c0af001`, 2026-07-28, while Classic was
  the column default's palette, its styles untouched, INSPECTED; and not
  once the next item is fixed by inserting today's defaults); or keep the
  palette and only add blocks. MVP impact low (an empty poster is rare;
  nothing typed is lost).
- **A new poster does not start at the editor's defaults** (record 37's
  review round 1, R37-1, MEDIUM; older than record 37 and not caused by
  it: MEASURED `text-size-check.mjs` `new-row-defaults` in Chromium,
  Firefox and WebKit, the same with record 37's change taken back,
  `K1-ceilings-back`, Chromium; the reviewer read the same on the
  production build, UNVERIFIED here). `data/posters.ts` `createPoster`
  inserts only `{ user_id }`, so a new row's `data` is the posters table's
  column default, which the migration file holds as title 22, heading 8,
  authors 5, body 5 units, authors line height 1.5 and April's Classic
  palette (`supabase/migrations/20260408000100_posters.sql`, under its own
  comment "Keep these in sync with DEFAULT_STYLES"; no later migration
  changes it). The client's `DEFAULT_STYLES` moved on twice without it:
  the authors line height 1.5 → 1.15 (`6ded272`, 2026-04-11, the extra
  spacing a user reported; a new poster's 1.5 is drawn at 1.2 by the
  authors block's own clamp, `blocks.tsx` `Math.min(1.2, …)`, INSPECTED)
  and the title 22 → 14 units "for a less-overwhelming default"
  (`81e1699`, 2026-04-27). `hydrateIfEmpty`
  replaces the palette, not the styles, and record 37's rule keeps them,
  so a guest's first `/p/new` draws the title at 158.4 pt, the field
  reading 158 (the dashboard's "+ New poster" calls the same
  `createPoster`, INSPECTED). bounded-designs §3.7's A± arithmetic
  assumes 100.8: on a new poster the title runs 123.2 to 211.2 pt over the
  body's sizes, not 78.4 to 134.4 (4.4 × the body, not 2.8 ×;
  arithmetic). The fake backend copies the migration file
  (`fakeCopiesMigration` true); production's default was not read
  (UNVERIFIED; at the old default, 60 units, the editor repairs a new
  poster to today's sizes on open). A bounded fix: `createPoster` inserts
  a document built from `DEFAULT_STYLES`, `DEFAULT_PALETTE`,
  `DEFAULT_FONT_FAMILY` and `DEFAULT_HEADING_STYLE` (one source; the
  column default no longer used by the app), a unit test entered at
  `/p/new` that the new poster holds `DEFAULT_STYLES`, and
  `new-row-defaults` made a claim; optionally a migration setting the
  column default to the same, with the fake's `DEFAULT_DATA`. It removes
  the previous item's second rule. For the lead: it touches every new
  poster, and it is a cause of its own (where a new poster's data comes
  from), so a branch of its own, not record 37's.
- **A poster holding three of the old default's sizes and one changed by
  hand now opens as stored** (record 37's rule: all four or none;
  INSPECTED reachable only between autosave, 4e3190c, and the repair,
  979df80, about 30 minutes on 2026-04-09 on the owner's local database;
  MEASURED information `old-default-one-edited`: 60 / 28 / 22 / 9 units
  draws 432 / 201.6 / 158.4 / 64.8 pt, where the ceilings reset three of
  them). No change proposed.
- **A database whose posters table was made by the migration as first
  written** keeps the old column default (a migration edited in place is
  not run again), so its new rows start at the old default; the editor
  still repairs them on every open, and the next edit writes the repair
  (INSPECTED; production's column default was not read: record 37 works on
  the fake backend only). A database built from the migration file as it
  is now starts them at title 22 units instead (the item above). Worth one
  read-only check of `information_schema.columns` on production before
  launch.
- **The share page draws a stored poster as stored**, old default included
  (432 pt title), while the editor repairs it (INSPECTED, `pages/Share.tsx`
  calls no `normalizeStaleStyles`; sharing is hidden, `SHARING_ENABLED`).
  Before record 37 the two also disagreed on every size above the old
  ceilings; now only on the old default.
- **A reload inside the autosave's 800 ms window** (record 37's review
  round 1, R37-6, INFO; UNVERIFIED: the reviewer's harness, not
  re-measured): the heading typed to 120 pt and the page reloaded 150 ms
  later, the leave prompt accepted: the poster reopened with the old
  heading and no data save reached the fake backend in 5 of 6 runs (the
  dev server in Chromium, Firefox and WebKit, the production build in
  Firefox and WebKit; the production build in Chromium saved), and Firefox
  reported no leave prompt to Playwright. Not record 37's cause (the
  autosave's flush on `beforeunload`, `hooks/useAutosave.ts`). For the
  lead: a probe of its own in `keep-work-check.mjs` (whose leave-warning
  scenarios close the tab 3 s after the edit, outside the window:
  INSPECTED, `lib/keepWorkSave.mjs` S4), against a real local server
  if possible, before deciding whether it loses work a user did not agree
  to lose (whether a real Firefox shows the prompt there is not known).

## LaTeX export: before it is switched back on

The owner hid the LaTeX export on 2026-10-06 ("unnecessary for now"):
`LATEX_EXPORT_ENABLED = false` in `apps/web/src/config/features.ts`, fix 25
(`docs/fixes/25-latex-hidden-prices.md`). The writer (`src/export/latex/`)
and its tests are kept; the button, its hint and its handler are behind the
switch in `poster/sidebar/EditableExportButtons.tsx`. Turning it back on is
this list, not a flip:

- **It compiles.** The claims audit (2026-10-06) could not show that the
  `.zip` compiles: compile `poster.tex` with XeLaTeX and LuaLaTeX on a set of
  real posters (every block kind, images, references, a 120 × 60 in sheet)
  and record the numbers before the button returns.
- **Charts.** The writer has no case for chart blocks (`latex/writer.ts`
  EMITTERS), and the button's hint says so. The PowerPoint export had the
  same gap until record 31, which writes each chart block as a picture of
  the editor's drawing (`export/pptx/chartPicture.ts`; its reading of the
  page and its wait for a chart still drawing could serve LaTeX too).
  Decide LaTeX's charts, or its warning.
- **The copy fix 25 took out** comes back, each sentence checked against the
  code again: record 25 section 7 lists every string and where it was (main
  `e09c0ea` holds the old wording): the landing "Editable exports" card, the
  About "Iterate, export, print" card, the /pricing hero, the pricing cards,
  the paywall heading and body, the pack holder's credit line, the size
  notes (the too-big note's way out; the half-size note's LaTeX sentence is
  already behind the switch), the already-subscribed notices (`Auth.tsx`,
  `EditableExportButtons.tsx`), `/billing/success`, the guest's export
  modal, the profile's subscription panel (four strings),
  `PptxSizeLimitError`, the crawler copy (`seo/routes.json`: `/pricing`
  title, description and copy, `/auth`, `/dashboard`, `/billing/cancel`)
  and `index.html`'s description. The legal pages (Terms §7 and the privacy
  pages, EN and FR) name the paid exports too: stream A of 2026-10-06 owns
  their wording.
- **The tests that lock it hidden flip:** `poster/__tests__/latexHidden.test.tsx`
  (no button for any plan) becomes a test that the button is there for a
  paid user; `src/__tests__/copyInventory.test.ts` stops checking LaTeX by
  itself (`describe.runIf(!LATEX_EXPORT_ENABLED)`); the mutant spec
  `docs/fixes/25-latex-hidden-prices.mutants.json` part A is retired.
- **Prices still say tax is extra** on every new string, after the billing
  period ("CA$18.99 every 4 months + applicable taxes"; the inventory checks
  both whatever the switch).
- **Stripe's own text** (product names and descriptions in the Dashboard,
  shown on Checkout and receipts) is not in the repo; check it says the same.

## Handed on by finished fixes

Found while fixing one item, belonging to another (details in the record named):

- **Item 2**, from fix 01. **Both fixed by fix 02:**
  - Typing a size one key at a time dropped the credit mark. Typed sizes now
    apply when committed (cause D).
  - The Templates copy promised the content was kept. It now asks first and
    says it replaces (cause C).
- **Item 4**, from fix 02's review of cause A (MEASURED, and confirmed by a
  skeptic with its own instruments), updated by fix 03. The rulers ignore
  the flex centring and the 24 px ruler bar, so the 0" mark is off on any
  centred axis: 2 in horizontally and 9.5 in vertically on a 48 × 36 poster
  at 1440 × 900 before fix 03, up to 52 in on extreme shapes. Fix 03 made
  the ruler count from the gutter the workarea draws (`gutterX`/`gutterY`
  in PosterEditor.tsx, no longer a copy of 96), but not from the centring.
  On the centred axis, with the guidelines panel in the same state on both
  trees, the error grew: at 1280 × 800 on 48 × 36 in with the panel closed,
  −4 → −61.5 px; at 1920 × 1080 (panel open), −24 → −81.5 px (MEASURED
  with `fit-check.mjs`'s fit scenarios, `rulerError`, on both trees, by
  fix 03's step 11 audits). As the editor opens by default at 1280 × 800 it
  shrank instead (−124 px with main's open panel → −61.5 px), because the
  panel now starts closed. On the filled axis it is the bar's 24 px, before
  and after. Item 4 must re-measure at the shipped defaults. `fit-check.mjs` claim Hr
  guards the filled axis at 24 px; item 4 must update that guard. (Since 2026-09-30 the rulers are hidden, `RULERS_ENABLED`; Hr measures nothing and the run says so.) **Done by item 4 (2026-10-16, record 04 §11):** re-measured at the shipped defaults on main `ac7d793` with the switch on (at 1280 × 800, +24 and −39.5 px), and Hr now guards both 0" marks at 0 within 0.5 px plus 1/64 px after Fit.
- **Item 3**, same review: zoom-to-fit leaves 36 px of the limiting side out
  of view, and Zoom out zooms IN below its 0.3 floor. **Fixed by fix 03.**
- **From fix 03** (a summary; record 03 section 10 is the complete list,
  with numbers and labels):
  - owner questions: the 64 px gutter against block controls at large fitted
    zooms (the ZoomBar over a rotate control, a move control off the canvas,
    a rotated block hidden by 21–62 px, handles under the rulers in 2 → 4 of
    12 measured cases); the ring a mouse user sees after
    clicking a chrome button and pressing an arrow key; the readout on a
    0 px canvas; whether to install Firefox and WebKit for measuring;
  - MEDIUM, there before: the guidelines template `<select>` gives its
    arrow keys to the canvas, and Backspace in it deletes the selected
    block;
  - LOW, there before: zoom (pinch during the panel's slide, pinch over the
    ZoomBar, a Zoom out landing on the fit, a burst of 53+ wheel events,
    line-mode wheels), classic scrollbars, the rubber band's stored
    geometry, tour tooltips and resumes, the panel's missing
    `aria-expanded`, the collapsed sidebar's keyboard focus, a table cell
    that keeps Tab, "Comment on selection" with the sidebar collapsed, sidebar
    dialogs without `aria-modal` drawn inside the rail, PosterEditor's
    hooks after an early return, the phone share bars over the poster,
    read-only visitors seeing the guidelines rail, the `canvasOverflow`
    mechanism that never fires, a size change keeping a manual zoom, the
    fit's 5× cap against manual zoom's 10×, the undo toast straddling the
    sheet's bottom edge for 1.2 s, table handle rings at 20% opacity and
    three Figure-tab buttons' rings clipped, the fit lagging the sidebar's
    slide by one frame, and splitting `fit-check.mjs` (over 1,000 lines);
  - the critic's untested gaps: a production build, the tour during other
    modals, D's ring in dialogs and toasts, the 640 px share threshold
    crossed live, "a new poster size scrolls back to 0,0" in a browser (only
    jsdom), the quarter-cap zone below 1280 px, and the tour's keyboard
    path.
- **Unplanned, from fix 02's reviews** (MEASURED unless marked):
  - The area-comment label divides inches by 10 again ("Area 2×1 in" for a
    19.2 × 14.4 in area).
  - The print popup's on-screen view squeezes posters wider than about
    84 in (the PDF is fine).
  - The figure-size check's default rectangle is set for 48 × 36.
  - The drag guide's centre uses the stored height.
  - `PosterSizeKey` is just `string` (INSPECTED).
  - The 3-column template overflows sheets shorter than about 30 in.
  - Version restore drops the credit mark.
  - A legacy poster row whose `width_in`/`height_in` are stale is corrected
    only when the poster is next edited (autosave writes them). One that is
    opened and left alone keeps a cropped dashboard card. Fixing it needs a
    write on open, or a migration.
  - The mutation checker's unloaded-file guard has no committed self-test,
    and its two conditions overlap (checked by hand in both reviews).
  - The credit-mark scan tries only rows maxY − 6k and columns M + 6k (plus
    the last row and column), so it misses a free band 12–17 units tall
    that holds no scan row. Sweep of 347,760 moves (4 templates minus one
    block, every whole-inch sheet from 10 to 100): the mark was dropped
    19,890 times, 7,442 of them with a legal spot; main misses all of these
    too (fix 02 re-check, BG-5). Candidate positions at block edges found
    the room.
  - **Data loss (fix 02, last-round verification L-2, MEASURED in
    Chromium, on main too):** clicking "Open copy" after Duplicate within
    about 0.5 s of the last keystroke loses the typing on the original.
    `useAutosave` drops the pending save when the poster id changes while
    the editor stays mounted (the unmount flush never runs). Belongs with
    items 8–11 (saves).
  - **Test instrument:** the editor measures each block frame's computed
    height. In jsdom a fixed-height frame reads its stored height, but a
    frame that grows with its content (text, captioned images) reads "auto"
    and falls back to offsetHeight, 0. So jsdom tests of ISSUES geometry see
    growing blocks as 0 tall, and a changed height stays stale because the
    ResizeObserver stub never fires. Fix 02 models a browser's readings
    (`measureAs`, `FiringResizeObserver` in posterSize.test.tsx); other
    suites' ISSUES tests have not been checked for tests that pass for
    these reasons.
- **Items 3 and 4**, from fix 01's second confirmer and review 2: a
  custom-size poster was drawn, laid out and checked as 48 × 36. **Fixed by
  fix 02, cause A**; it was a separate cause from the ruler and Fit offsets
  above.
- **New, unplanned**, from fix 01's second confirmer (UNVERIFIED here). The
  default 3-column template at 48×36 never gets a credit mark, because its
  column bottoms (338.8–342.2) overlap the bottom band the mark needs
  (338–350).
- **Item 12**, from fix 01 (state after fix 12, record 12 §10):
  - ⌘Z with focus in a sidebar input runs the browser's native undo, which
    reverted canvas typing; a second ⌘Z brought it back. MEASURED in Chromium.
    **Fixed by fix 12** (one history; the browser's undo never reaches the
    poster: its beforeinput is cancelled where it fires one, and where it
    does not, nothing is stored in that task, record 12 §7 B).
  - The caption-spacing slider goes through `updateBlock` unkeyed: 60 events
    make 50 history entries. MEASURED on main. **A drag is one step since
    fix 12's merge review** (pointerdown to pointerup, like every drag;
    record 12 §11); a key press on the slider stays a step of its own.
  - Version restore resets history, and drops the credit mark (review 2,
    MEASURED; this contradicts the comment at `Editor.tsx:182-185`).
    **Both fixed by fix 12** (one undoable step; the locked mark is kept as
    on undo).
  - Edit-tab caption and note text, and caption spacing, go through
    `updateBlock` unkeyed. 10 events make 10 steps, and a 60-character
    caption pushes older work out of the history (review 2, MEASURED).
    **Caption and note fixed by fix 12** (grouped by word); caption spacing
    one step per drag (above).
  - Auto-Arrange with font scaling takes 3 undo steps (review 2, MEASURED).
    **Fixed by record 28**: Auto-Arrange never changes a font size and is
    one undo step, none when nothing moves (MEASURED, gates G1, G5 and G7 of
    `auto-arrange-check.mjs`, three engines).
- **Unplanned, possible data loss** (review 2, INSPECTED only).
  `migrateBase64ToStorage` calls `setBlocksSilent` with the load-time blocks,
  which would overwrite edits made while images upload. Reproduce before
  planning.
- **For a new plan item (MVP scope: "pasting tables"), from fix 27** (round
  2 of the restarted review, N2-F1, MEDIUM; older than fix 27, the same on
  main; outside its three behaviours, so not fixed there: the lead's call).
  A paste into a table cell replaces the whole table: the table's paste
  handler (`blocks.tsx` `onPaste`, `onPasteCapture` on the whole table)
  builds a new table from any paste with text (`tableOps.ts`
  `parseTablePaste`: an HTML `<tr>`, else every non-empty line of the plain
  text, split at tabs) and commits it in place of the old one, column widths
  reset. One line, "ZQW 12.4", pasted into the fifth cell of the starting
  4×3 table (12 cells filled) left a 1×1 table holding it, drawn and stored
  by autosave; ⌘Z brought the 4×3 table back (MEASURED, `keep-work-check.mjs`
  H5 in Chromium, Firefox and WebKit, a paste event carrying plain text; on
  main the same; the reviewer's real ⌘C/⌘V in Chromium and Firefox the
  same). Every rich paste carries plain text too, so no paste with text
  reaches the cell. The undo history lives in memory: after a reload the
  table is gone. Bounded-designs §3.3 says a paste into a focused table cell
  "fills the table" (Today) and, in its table A, that "the field takes" any
  paste with text: which one the cell follows is a design call. A plain
  rule that keeps the user's cells: a paste that is not table-shaped (no
  `<tr>`, no tab, one line) goes into the cell; a table-shaped one fills
  from the focused cell and grows the table, never dropping a cell. One
  in-app sentence still describes a growing grid, the Insert tab's
  "📋 Pasting tables" card ("Postr will expand the grid and fill every cell
  for you", `Sidebar.tsx` `AddBlockPanel`; feature-graph marks it for the
  claims audit). The Guidelines panel's Tables row and the table block's
  tips already say the paste replaces the whole table (the claims audit,
  `f153cf7`; round 3 of the restarted review, N3-F1).
  **Built as record 32** (`docs/fixes/32-table-paste.md`, the lead's rule
  table): one line of text goes into the cell at the caret; a grid fills
  the table from the focused cell and grows it, never dropping a cell; the
  three in-app sentences rewritten to say so.

## Checked and retired

- F8 "text clipped in print": 0 of 14 blocks clipped. Only content past the sheet
  bottom is cut, and ISSUES already warns.
- F5 "a whole column hidden": no; 21% of one column, a constant 36 px.

## Status

| # | Branch | State |
|---|---|---|
| 1 | `editor/undo-sidebar-history` | done — `docs/fixes/01-sidebar-undo-history.md` |
| 2 | `editor/custom-sheet-size` (causes A, E), `editor/size-change-keeps-blocks` (B–D) | done — `docs/fixes/02-poster-size.md` |
| 3 | `editor/fit-whole-sheet` (A, B), `editor/guidelines-closed-small-screens` (C, D, and A and B's review follow-ups) | done — `docs/fixes/03-fit-whole-sheet.md`; the owner answered its questions on 2026-09-30 (items 19–22; Firefox and WebKit engines installed) |
| 23 | `fix/new-poster-owner-only` | done — `docs/fixes/23-new-poster-owner-only.md`; sharing and comments hidden (`SHARING_ENABLED`) |
| 4 | `fix/04-rulers` (the parked `editor/rulers-match-sheet` brought onto main `ac7d793`) | implemented and shown again (`RULERS_ENABLED = true`; un-parked by the owner 2026-10-16, "start them now") — `docs/fixes/04-rulers-match-sheet.md` §11: reproduced on main with the switch on (every scenario off, up to 875 px; in three engines), then 0 marks over 0.516 px at rest and 0 stale frames of 102 events per engine (1024, 1280 and 1920 px, the sidebar shown and hidden), the marks placed by layout (decided by the painted ticks), the copies free of rulers. Review round 1 (2026-10-17, §11.9): R1-F1 fixed (at a browser zoom of 90 % or 110 % the painted 0" sat a device pixel off; the layers now round their place on the screen, not in the bar), R1-F3 fixed (File › Print of the editor page hides the rulers), R1-F4's stale sentences corrected, R1-F5's judge limit made half a device pixel at any ratio; R1-F2 recorded (Firefox's paint cannot be judged); corrected, its re-review is next |
| 13 | `checker/python-reads-own-fix` (part 1), `fix/13p2-checker-sizes` (part 2, stream P: 13b; stream Q, 13c, merged in, next row) | part 1 done — `docs/fixes/13-checker-reads-its-own-fix.md`; part 2 implemented, review rounds 1 (17 findings: a tight save cut what it drew outside the plots, a `fontdict=`/`prop=` overwritten so the script raised, R theme order, `theme_void()`, a theme that is not ggplot2's, `ggsave(filename = …)`, `**kwargs`, and more) and 2 (13 findings: an R figure combining plots themed as a whole, a blank image for gridExtra; a panel letter replacing the centre title; a size the check cannot read pinned at the default and lowered; R names with a comment; PdfPages; colorbars seaborn and pandas make; sup-labels; legend guides; png() devices; advice from rows not drawn; `%+replace%`; loops over Axes) and 3 (5 findings: a theme held in a name or a function dropped from a combined figure's plots and base 11 written over it; the floor on a string font.size, an import above `from __future__`, `FontProperties as FP`; a passing unread size left unfloored; a plot drawn on its own line in a device, `grid.arrange()`, ragg; a cut legend at 4 × 3 in, accepted) done and answered — `docs/fixes/13b-checker-sizes.md` (the owner's design of 2026-10-07: a bounded rule table read by position, the last setting winning; a size or canvas the code leaves out marked `*` and set in the script the page asks you to use in place of yours; plain edits instead of part 1's helper. On the corpora with every review scenario, 116 Python and 61 R scripts × 4 sizes in real matplotlib, seaborn and ggplot2: first-check false passes 201 → 0 unmarked (Python; 10 on rows marked `*`) and 126 → 0 unmarked (R; 6 marked), re-check false greens 151 → 0 and 141 → 0, scripts whose fix leaves a text short or does not run 31 → 0 and 51 → 0, texts cut from the image 0 → 0, false fails 151 → 16 and 86 → 22 (rows marked `*`); R sizes written below what ggplot2 draws 68 → 0 (R texts printed smaller 78 → 15, all from a canvas the check cannot read, set to the size checked); Python 0 → 5, pass to pass: two seaborn grids at 14 × 10 in, an owner question, and a reset inside an `if`) |
| 13 part 2, stream Q (13c) | `fix/13p2-chart-text` | fixed; its one review round (the browser, the user's entry points, the print path) answered: Q-R1 to Q-R5 held and are corrected (text measured in the chart's font, Plot's tick labels read back for the margins and spacing, legend and long labels wrapped inside the chart, each band holding its label's lines, a chart too small for its text at the minimums growing its block, "⎙ Save PDF" stripping the editor's chrome), Q-R7's cause found (a 1.5 px border the editor draws 1 px wide and the print 1.458 units), the rest on the Later list; re-measured in Chromium, Firefox and WebKit on the review's partition folded into the harness, 48 of 48 mutants killed, 10 blind spots guarded in the browser and 1 accepted; one more round is the lead's call (the corrections add mechanisms) — `docs/fixes/13c-chart-text-minimums.md` (one module of minimums for figure text, read by the code check's tables, the image scan and the charts; an inserted chart is drawn at the box it is laid out in, text at 18/24 pt never rounded and never below 14/18 (its floor 0.5 % above them, for print's rounding); chart blocks have an image's caption chrome, so the caption and its "Sample data, not real results." prefix show whole; in each of Chromium, Firefox and WebKit 0 of 1706 chart-sizes below the minimum, clipped, colliding or printed differently, from 408, 1705, 1077 and 18 on main in Chromium; 99 of 1706 grow their block, all at 6 × 4.5 to 8 × 6); the queued items above |
| 7 | `fix/07-figure-script-kept` | done (three review rounds); review round 1 answered (a blank-line regression fixed, tests added, legal copy corrected); round 2 answered (a result checked against an image block is no longer shown under the preview's size, and a kept result says the size it is for; a long script edited after its Check stays stored); round 3 answered (a note no longer promises an image check comes back) — `docs/fixes/07-figure-script-kept.md`; the owner's decisions of 2026-10-06: the script kept per poster in this browser and re-checked on return, sessionStorage on the public page, Check stays up once a script is in, and the same cause fixed in the Authors, References, Make-a-figure, poster-name and version-name drafts (memory only) |
| 12 | `fix/12-one-undo-history` | steps 1 to 8 done (reproduced, confirmed, owner decisions 2026-10-06, fix, tests red on main, browser instrument green in three engines, mutants) — `docs/fixes/12-one-undo-history.md`; ONE undo history for everything that edits the poster (keys from every field, the browser's own history kept off the poster, a step per typed word, the caret back where the change was, Undo/Redo buttons, a version restore is one step, nothing shown on an empty history, 100 steps, no A+/alignment on the toolbar, table cells keep the order of typed letters); review round 1 answered (a colour drag is one step again, not one per hex digit; a one-character paste, drop, cut or deleted selection is a step of its own in every field; the browser's own undo in a sidebar field is never stored; a word starts where the caret is; ⌘; on Dvorak is not undo; five untested parts tested); review round 2 answered (text typed through an input method, a dead key or a phone keyboard is one step per composed word, not one per composition update, and no longer pushes older history out; Undo and Redo pressed from the keyboard keep the focus on the button, so a second Enter no longer types into the poster; the table's Tab trap, Ctrl+Y on a Mac, the slider's steps and a drag within a block handed to the Later list and the owner); review round 3 answered (keys pressed on the Undo and Redo buttons no longer reach the poster: after Undo pressed from the keyboard an arrow had moved the selected block and Backspace or Delete removed it, the redo lost; a keyboard press selects no block; the table's own Delete / Backspace kept off the buttons too); round 4 (a re-check of round 3's response, which changed keyboard handling) next, from the frozen copy `fix12-frozen-4`; main merged in (fixes 19, 24, 25, 26), and the merge review's F1 and F2 answered (2026-10-07, record 12 §11): every drag is one undo step (a crop edge, a table column's width, the two Edit-block sliders; one crop gesture had emptied the 100-step history), and the Undo and Redo buttons moved into a new top bar across the editor (owner decision 5), where nothing on the sheet can lie under them; the table, WebKit, dialog-guard and crop-mode findings of that review are on the Later list |
| 15 | `fix/15-checker-language` | done (three review rounds) — `docs/fixes/15-checker-language.md` (Check answers when it cannot tell R from Python; unsupported plotting systems are named, not scored; a result on screen stays, marked out of date, and one a new print size hides is said to be hidden; detection reads live code only, re-landing 9ea9f38; a string in `aes()` or seaborn's `barplot()` places nothing on its own: code with only such a token gets the could-not-tell answer (an R package name such as `library(tidyverse)` is an R signal and is checked as ggplot2)) |
| 19 | `fix/19-controls-one-size` | fixed; its one review round (the browser, through the user's entry points) answered: on a turned block the handle row now turns about its own centre (near 180° it lay on the block's own handles, and a click on one deleted the block), and crop mode's edge handles no longer animate their size after a zoom change; after the round, by the lead's decision, zoomed out under 35% a handle row wider than its block draws only its move button (there a click meant for another block could delete the selected image: F3; the threshold measured); three cosmetic or older items and F3's remainder went to the Later list — `docs/fixes/19-controls-one-size.md` (a selected block's handles, row, rotate control, a selected table's strips and grips, crop mode's edges and bar and a group's handles and outline are the same size on screen at every zoom, 24 px to grab with 8 px squares and 20 px circles; a block small on screen draws fewer controls; the rotate control moves into the handle row where below it would meet the ZoomBar or leave the canvas; the owner's Q5–Q9 are on the Later list) |
| 24 | `fix/legal-canada-law25` | done (three review rounds; round 3 found nothing left) — `docs/fixes/24-legal-canada-law25.md`: the Privacy, Cookies and Terms pages (EN and FR) rewritten for Quebec's Law 25 and PIPEDA first, Global Privacy Control honoured, poster ids kept out of the analytics address and its Referer, the feedback console log opt-in, account deletion clearing every Postr browser entry, the French Terms linked at sign-up; internal file `docs/legal/quebec-law-25.md`; the claims audit's product defects queued above |
| 25 | `fix/latex-hidden-prices` | one review round (browser and entry points), answered: the `/auth?plan=term` label puts the period before the tax note, a stale code comment reworded — `docs/fixes/25-latex-hidden-prices.md`; the owner's decisions of 2026-10-06: the LaTeX export hidden (`LATEX_EXPORT_ENABLED`, `config/features.ts`; before it returns: the section above), every price shown says tax is extra, the landing "Editable exports" card says the export is paid; a copy inventory test keeps both true |
| 8 + OF-01 | `fix/keep-work-safe` | implemented; review round 1 answered (the table note's line break drawn on the canvas and in the PDF, as PowerPoint writes it; a failed write for a poster left behind no longer marks the poster opened next "Not saved"; on the dev server a poster opened and closed with no edit no longer asks to confirm leaving; ten untested parts tested; the hold, the note's text and "✨ Format table" on the Later list); review round 2 (other engines, the production build, the user's entry points) answered: Shift+Enter followed by Enter no longer stores a blank line more (Chromium and Firefox), ⌘S in the Poster name field saves the name being typed, the instrument runs on the production build too (`POSTR_SERVE=preview`); a retry overwriting another device's newer save, the session ending with a change unsaved, and paste fidelity on the Later list (the first the owner's call); a third round ran on `safe-frozen-3`, but its report never reached the record (the workflow stopped); when the workflow restarted (2026-10-09) its runs were read and answered: the Poster name's button no longer says "✓ Saved" while the save fails, the pill keeps "Not saved — retrying…" while a retry is out, a pasted line ending in a newline gains no blank line, three untested parts tested; three review rounds follow, from the frozen copy `safe-frozen-4`; their round 1 (code review on `safe-frozen-4`) answered: the Poster name's button no longer says "✓ Saved" while the name's first write is out (K10, three engines), four stale line references in feature-graph and a test comment corrected, a list item's `<div>` in a legacy table cell left on the Later list; round 2 (the production build, three engines, the reviewer's probes, on `safe-frozen-5`) answered: with nothing changed and saves failing, the sidebar's Duplicate makes its copy and Enter in the Poster name field leaves "Saved", where both said "not saved" and armed the leave warning (K11, three engines); a paste into a table cell replacing the whole table (older, the MVP's "pasting tables") proposed as a plan item, the lead's call; a token refresh during an outage holding the pill on "Saving…" on the Later list; round 3 (a re-check of the responses, on `safe-frozen-6`) answered: its three findings were about the docs (the table-paste sentences the app shows today, a stale line reference, the stated reason for keeping N1-F4), corrected, and Enter in an emptied Poster name field measured in the browser (H8) — `docs/fixes/27-keep-work-safe.md` (record 27): Enter's line break is saved in text blocks, the Content box and table cells, and survives a reload, the dashboard's Duplicate, the PDF and PowerPoint, and the table note's is drawn on the canvas and in the PDF after a reload (OF-01, MVP blocker 1); a failed save stays unsaved, is retried after 2, 5, 10 and 30 s, then every 30 s, at once when the browser is back online, the pill says "Not saved — retrying…", and the tab warns before closing while a change is unsaved (OF-05, item 8, blocker 2); one save at a time (an older, slower save had overwritten a newer one); the sidebar's Duplicate refuses while a change is unsaved; ⌘S / Ctrl+S saves now and says "Saved", making no version (owner decision D8, blocker 11). Left over (record 27 §10): the crash screen's "Try again" after a failed save (item 10's part of item 8), Restore at 30 versions from the Versions tab alone, two tabs or two devices (last write wins; a retry after an outage now writes over the other's newer save, MEASURED, review round 2) |
| 26 | `feat/french-public-pages` | implemented, review round 1 done and corrected (one round: a simple feature; 12 findings: 7 corrected, 1 left to the owner, 4 informational) — `docs/fixes/26-french-public-pages.md`; the owner's decision of 2026-10-06 (Quebec, Bill 96): every public page in French at its path + `/fr` (`/fr` for the landing page, `/auth/fr?plan=term`), its language read from the URL, a « Français » / "English" link on every page, the French heads with hreflang and the French pages in the sitemap, a French Stripe Checkout from `/auth/fr`; the editor stays English; queued above: "Queued by fix 26" |
| 29 | `feat/mvp-simplify` | implemented; its one review round (a simple feature: the browser, through the user's entry points, on `simplify-frozen-1`) answered: 7 findings (2 LOW, 5 INFO); Preview no longer draws the grey prompts (R1-01: the rule is scoped to the canvas, T13), two editor sentences corrected (R1-06), Save PDF printing the editor's older hints of empty authors, image and references blocks queued above (R1-02), the rest recorded — `docs/fixes/29-mvp-simplify.md`; the owner's decisions D3 (hide import and the `.postr` backup) and D4 (the whole hide list) of 2026-10-07, charts kept (D1): three switches in `config/features.ts` (`IMPORT_ENABLED`, `ADJUSTMENTS_ENABLED`, `EDITOR_EXTRAS_ENABLED`) hide 44 controls counted where a user meets them, the tour's import and guidelines steps and the profile's two rows, with stored adjustments still drawn; new posters and new blocks start empty with grey prompts that never print or export (bounded-designs.md §5.2 items 1 and 4); Issues lists empty blocks, template text and the sample table, older posters included; the public copy (EN and FR) names no hidden control (copy inventory); queued above: "Queued by record 29" |
| 28 | `feat/auto-arrange` | implemented, review round 1 done and corrected (a layout aid: one round, the browser through the user's entry points; 10 findings: B-R1 HIGH, B-R2 and B-R3 MEDIUM and B-R7 LOW corrected, the other LOW and INFO findings queued above; the refinement departs from the prototype and is for the lead and the owner to confirm) — `docs/fixes/28-auto-arrange.md`; the owner's approval of the prototype's function (2026-10-07, `docs/fixes/28-auto-arrange-lab.html`): ONE reading order (bands of wide blocks, then columns, then top to bottom) for heading, figure and table numbers in the editor, the preview and the exports, and Auto-Arrange choosing the cut points of that order into the poster's own columns and their widths for the lowest F = 1000·O + U + 8·moved + 2·Σ\|w − w̄\|, with every block measured on the sheet at its new width; no font change, one undo step, the area past the bottom margin in Issues; the preview's missing figure and table numbers fixed in passing; queued above: "Queued by record 28" |
| 30 (item 5 + OF-08) | `fix/one-print-path` | implemented; reproduced from every entry in Chromium, Firefox and WebKit (Preview's print ran the title 0.32 to 0.33 in into the authors at 48 × 36 and 1.93 to 1.94 in at 36 × 48, a table printed up to 3.2 in shorter, a line broken differently; no top-bar button, no ⌘P), fixed, 0 of 69 print documents off by more than 0.05 in or broken differently in each engine (worst 0.001 in), 30 of 30 mutants killed; review round 1 (code review) answered: 7 findings, none above LOW; the print window's header no longer covers the poster in a narrow window and its first step names Firefox's "Save to PDF"; tests for ⌘P after a size change, while a dialog fades out and past a handler that stops keys; the popup-blocker claim corrected (Firefox's blocker measured: ⌘P's window opens); now 70 documents per engine, every claim 0 in Chromium and Firefox, WebKit one placeholder line (R1-X1, below); 35 of 35 mutants killed; review round 2 (a new angle: the build, the PDF pipeline, every size, editor states) answered: 7 findings, one MEDIUM (⌘P with the pointer resting on a selected table printed its hover "Add column" bar, a 0.3 in accent bar: the table's own controls now tagged and dropped from the copy and the thumbnail), the free PDF's credit mark back to its size (it printed 0.2 or 0.3 in under the sheet's scale), ⌘P's default prevented inside an input method's composition, the harness runs on the build; now 73 documents per engine, every claim 0 in Chromium and Firefox on the dev server, WebKit the same placeholder line; on the build the same in the three engines, BASE aside (two rules the CSS minifier rewrote, listed as known); 44 of 44 mutants killed; review round 3 (a re-check of the answers) answered: 2 LOW findings, both in the harness on the build, none in the product (the thirteen-size credit sweep measured the source there: it now prints from the build's own Save PDF; the two BASE rules still set the exit code: they now compare as equivalent, so the build run exits 0), each red before and green after, falsified by editing the build; on the build every claim 0 in Chromium and Firefox, WebKit the same placeholder line; 44 of 44 mutants killed and 2 new blind-spot mutants killed in the browser — `docs/fixes/30-one-print-path.md` (the MVP design doc §3.10: one print function behind Save PDF, the top bar's Save PDF, Preview's Print and ⌘P / Ctrl+P; the selection cleared first; `print-color-adjust: exact`; the print window holds the dialog's steps; the sheet laid out as the editor lays it out: its base styles restated, scaled by a transform instead of CSS zoom) |
| 31 (claims audit HIGH + record 30's placeholders) | `fix/exports-charts` | implemented; review round 1 (code review) answered: 6 findings, R1-F1 and R1-F2 MEDIUM (a scroll during the export moved a caption 5.000 in in the file; an export while a chart still drew left it out, called it "could not be drawn" and spent the pack's credit) and R1-F3, R1-F4 LOW (test gaps) corrected, 2 INFO noted; the export now waits for a chart still drawing (a redraw too, ≤ 10 s, past that nothing written or spent) and reads the page once; one sibling found and queued (the free PDF prints a chart still drawing as an empty box); 21 posters, every claim 0 in Chromium, Firefox and WebKit; 52 of 52 mutants killed; review round 2 (a new angle) answered: R2-F1 MEDIUM corrected (Preview opened, or the editor left, while the export waited wrote a paid file with 0 of 2 charts and spent the credit, MEASURED; the export now copies the charts only from a shown poster, waiting for Preview within the 10 s, and stops with nothing written or spent), R2-F2 and R2-F3 LOW doc claims corrected (fewer than 300 px per inch past about 186 sq in; an empty heading's number and an empty figure's "Figure N." still print, an owner question), 3 INFO noted; 25 posters, every claim 0 in Chromium, Firefox and WebKit; 59 of 59 mutants killed; round 3 due (a paid result) — `docs/fixes/31-exports-charts.md`; reproduced first: 0 pictures for 60 of 60 charts drawn in the editor, 57 of 57 captions absent, "References" written over an empty list on 6 of 6 posters, the editor's hints in 36 of 40 print documents (MEASURED, `pptx-export-check.mjs` and `print-path-check.mjs` HINT, Chromium); fixed: each chart block a picture of the editor's drawing at its box (300 px per printed inch, the poster's web font embedded), its caption and note as text boxes where the editor draws them, a chart not drawn left out with a note; the hints tagged `data-postr-editor-ui` so the one print function's copy drops them; the copy (Export tab, About page EN and FR) says charts become pictures; after: every claim 0 in Chromium, Firefox and WebKit (60 of 60 charts at their box within 0.001 in, pictures 0.00 % from the editor's svg, LibreOffice, Quick Look and the app's reader read them), 0 hints in every print document, WebKit's R1-X1 gone; 33 of 33 mutants killed, 2 blind spots guarded in the browser |
| 32 (MVP: pasting tables; fix 27's N2-F1) | `fix/table-paste` | implemented; its one review round (a simple feature: the browser, through the user's entry points, on `tablepaste-frozen-1`) done and corrected (6 findings: R1-F1, R1-F2 and R1-F3 MEDIUM corrected, each reproduced first with the committed instrument in the three engines and then 0; R1-F4 LOW, the table tip corrected to say a single copied cell replaces the cell's text, the behaviour queued for the owner; R1-F5 LOW, two docs corrected; R1-F6 INFO queued; the corrector's audit of its own correction found it lost a Shift+Enter line and a double space copied between blocks in Firefox, MEASURED, and corrected it); the correction is for the next lead pass, frozen copy `tablepaste-frozen-2` — `docs/fixes/32-table-paste.md` (bounded-designs.md §3.3 A, the lead's rule table, PowerPoint's behaviour): one line of text pasted into a table cell goes in at the caret; a grid (an HTML table from Excel, Word or Sheets, or text with tabs or line breaks) fills the table from the focused cell, across and down, growing it by rows and columns, no cell outside the pasted area changed, nothing dropped (merged cells keep the cells after them in their columns), one undo step; a paste into a text block or the title takes the poster's style (the source's colour and highlight dropped with its font and size; a style sheet's text and Google Docs' non-bold `<b>` wrapper dropped); a pasted cell's text stored as text. Reproduced from the user's entry with a real ⌘C/⌘V in Chromium, Firefox and WebKit (`scripts/table-paste-check.mjs`, on main: rule 1 broken in 3 of 3 scenarios, the table replaced by the grid in 12 of 12 grid scenarios, wrong in 11 (the twelfth covers the whole table from its first cell), an `<img onerror>` pasted as text ran in 2 of 2, colour or a style sheet's text kept in 4 of 5 text pastes; after: 0 in each engine, and on the production build in Chromium); after the review round: Word's own bold kept (`<b style='mso-bidi-font-weight:normal'>`: the not-bold check read any "font-weight: normal" in the style, so Word's bold was dropped in text blocks, a regression against main, and in cells), blank lines at the end of a paste no rows and rule 1's line ending with no line break (a paragraph Chromium copied with a triple-click emptied the cell below; WebKit added a blank line), a line wrapped in the clipboard's HTML source one line in cells, text blocks and the title, while text copied between blocks keeps its line breaks and spaces; the instrument's 30 scenarios 0 in each engine and on the production build in Chromium; 54 of 54 mutants killed; the three in-app sentences about pasting tables say what the paste does; queued above: "Queued by record 32" |
| 33 (MVP design §3.7, owner decision D2) | `fix/text-size` | implemented — `docs/fixes/33-text-size.md`; the first build's tree (on `1d5addf`) was lost before it was committed, and the build was recovered from the author's transcript onto `c67a3db` (record 33 §9: nothing re-implemented; byte-identical to the first build wherever a copy survived) with every number below measured again there; reproduced first in Chromium, Firefox and WebKit (`text-size-check.mjs`: no text-size control in the top bar; raising every level one step took the Style tab's 4 fields and 4 undo steps, the ratios drifting up to 1.01 % and a round trip ending the title at 101 pt from 100.8, MEASURED); built: [A−] Body 36 pt [A+] in the top bar between Redo and Save PDF (`poster/TextSizeControl.tsx`, rules `poster/textSize.ts`): the body steps through 28 · 32 · 36 · 40 · 44 · 48 pt, title, heading and authors keep their ratio, unrounded, every return to a size exact (`===`, from an anchor: the naive new ÷ old formula missed on 4526 of 4549 swept walks), one undo step per press, the caret kept on a mouse press, the focus kept and the selection's keys blocked on a keyboard press, disabled at the bounds with a title saying why; the Edit tab's note names it; Auto-Arrange still never changes a size; after: every claim clean in three engines (13 posters, 147 presses, 65 returns to a size all `===`; the print document and the PowerPoint file at the new sizes; the top bar without overlap at 1024 and 1280 px); 25 of 25 mutants killed, 3 blind spots guarded in the browser; a sibling found and queued for the lead and the owner (a level set large and raised with A+ past the editor's load-time ceilings is reset on the next open, older than record 33: the Style tab reaches it too, MEASURED); its one review round (a simple feature: the browser, through the user's entry points, on `textsize-frozen-1`) done and corrected (6 findings: R1-F1 MEDIUM, a body that is not a size, the Style tab's Body field cleared stores 0 and left A+ promising 28 pt and doing nothing, and R1-F5 LOW, a title stored as null written as 0 by a press, one cause, corrected: such a body counts as below every size, A+ sets it to 28 pt and leaves the other levels, the label reads "Body – pt", another level that is not a size is left alone; reproduced first with the folded-in scenarios, OBSERVED in Chromium, Firefox and WebKit, then clean; R1-F2 MEDIUM, one A+ from a body typed at 12 pt resets title, heading and authors on reopen, left to the lead and the owner, queued above with the record corrected; R1-F3 LOW, two round trips 1 to 2 units in the last place off, measured and queued; R1-F4 LOW, the label near a size, an owner call; R1-F6 INFO); after: 46 scenarios clean in each engine, 32 of 32 mutants killed, 3 blind spots guarded; the correction is for the next lead pass, frozen copy `textsize-frozen-2` |
| 34 (MVP: paste and drop on the canvas) | `fix/paste-drop` | implemented and reviewed (one round, a simple feature: the browser, through the user's entry points, on `pastedrop-frozen-1`; 10 findings, 2 MEDIUM, 6 LOW, 2 INFO, record §9): corrected R34-1 (a second file put into an image block while the first uploads drew nothing until a reload: only the last file now updates the block), R34-2 (an image with an `<img>` fragment and its address as text pasted nothing: "text" is now what a paste into a text block would insert), R34-3 (a dragged cell range then ⌘V made a stray block in Chromium: the canvas waits) and R34-7 (a paste behind the feedback dialog made a block: the dialog is marked modal), each reproduced first in the browser in three engines and red first in a unit test; R34-4 and R34-6 queued below; after: the instrument green in Chromium, Firefox and WebKit, 50 of 50 mutants killed, 3 of 3 blind spots guarded; the correction is in the frozen copy `pastedrop-frozen-2` — `docs/fixes/34-paste-drop.md` (bounded-designs.md §3.3 table A row 3, table B orders 2 to 5, Drop, Image checks; order 1, Postr's own copied blocks, is the next fix): ⌘V with nothing in edit mode makes a table block from an HTML table (record 32's reader), an image block from an image with no text (or fills the selected empty image block), a text block from any other text (record 32's cleaned paste), nothing otherwise, centred in the part of the sheet in view, snapped to the ½ in grid; an image pasted into a text block, a heading or the title makes an image block to its right, or below it as drawn; image files dropped on the canvas make image blocks centred on the drop point, each next 1 in down and right, and one dropped on an image block goes into it; non-images and files over 10 MB skipped with today's messages; every paste or drop one undo step; a paste into a field or with a dialog open makes nothing; a guest the same. Reproduced first from the user's entry (`scripts/canvas-paste-check.mjs`, real ⌘V where the engine allows it, trusted drops in Chromium) on a clean tree of `c67a3db` in Chromium, Firefox and WebKit: nothing happened in any row (B2 2/2, B3 7/7, B3F 1/1, B4 4/4, A3 3/3, DR 3/3, DM 1/1, DI 3/3, G 2/2; Chromium fired no `drop` at all), and the image block's own upload took three undo steps, stored a `blob:` address while the upload was out and kept a broken figure for a file over 10 MB (UP, UPB, UPX, the path a fill and a drop share, fixed with it: one update after the file is stored); after: every claim 0 in each engine and on the production build in Chromium; 43 of 43 mutants killed, 5 of 5 blind spots guarded in the browser; §3.3 D measured and left to the next fix (⌘Z after a same-type replace draws the new image); queued above: "Queued by record 34" |
| 35 (MVP: block copy, cut and paste; §3.3 D image files) | `fix/block-copy` | implemented, then corrected after review round 1 (stage "correction 1": 7 findings, 3 MEDIUM, 3 LOW, 1 INFO, each reproduced from the user's entry in three engines and corrected, record §9; the ⌘X rule for a picture that cannot travel, R1-2, was decided by the corrector and awaits the lead; then review rounds 2 and 3 and "correction 2" and "correction 3", below) — `docs/fixes/35-block-copy.md` (bounded-designs.md §3.3 table B order 1, table C, D): ⌘C / Ctrl+C with blocks selected and nothing in edit mode puts a versioned payload of the blocks (HTML with `data-postr-blocks`) and their words (plain text) on the system clipboard; ⌘X copies, then deletes as Delete does (the credit mark stays, with its toast); ⌘V pastes copies with new ids 1 in down and right of their originals while an original is on the poster, else at their places (another poster, another tab, after a reload or a cut), each kept on the sheet, in one undo step; a title, an authors block or a user logo the poster has is refused with a toast; the payload is validated strictly and cleaned (a payload that fails pastes nothing, with a toast); every upload and Replace writes a new file name, and ⌘D's clone and each pasted image get their own file (a storage copy); a pasted file storage refuses to copy (another account's, a missing one) gives an empty block and one toast, while ⌘D's clone keeps its original's file when its copy fails (R1-3) and, since review round 3, a pasted image keeps showing its own-folder source when storage is busy on every try (R3-1); charts are not copied. Reproduced first from the user's entry (`scripts/canvas-paste-check.mjs --only C-`: real ⌘C, ⌘X, ⌘V, ⌘D, Replace, a reload, another poster, a second tab, a guest) on a clean tree of `2b94b5a` in Chromium, Firefox and WebKit: ⌘C and ⌘X did nothing (C1 3/3, C2 2/2), ⌘V made a text block of the old clipboard's words (C3 5/5, C5 3/3, B1N 9/9), ⌘D's clone shared its original's file and a Replace overwrote it, so after a reload the clone drew the new picture (D 6/6, R 2/2, DR 1/1), and one ⌘Z after a same-type Replace drew the new picture (DU 1/1); after: every claim 0 in each engine (and record 32's, record 34's and record 12's instruments green on this tree; record 32's found a defect of the first version, a ⌘C taken from text the user had selected in the sidebar, corrected, record §9); 55 of 55 mutants killed; web suite, tsc and the production build pass. Review round 1's corrections: the payload's tables at most 2 500 cells together (R1-1); ⌘X leaves a picture ⌘V could not bring back, with a toast (R1-2); ⌘D's clone keeps its original's file when the copy fails, and older `{block}.{ext}` names copy (R1-3); ⌘C / ⌘X write only a payload ⌘V accepts, else nothing (R1-4); refusals judged again when the copies land (R1-5); the manual flow's logo step and the orphan-files sentence corrected (R1-6); the charts toast pluralised (R1-7). Review round 2 (an independent review from the user's entry points, on a copy of `blockcopy-frozen-1`) and its correction (stage "correction 2", record §9): 4 findings, 1 MEDIUM, 2 LOW, 1 INFO; R2-1 MEDIUM, reproduced with the folded-in `C-r2-` scenarios in three engines on the corrected tree (INFL 5 of 5 each: a ⌘Z pressed while storage copied a file undid the step before and ⌘⇧Z could not bring it back, two quick ⌘D stacked their clones), corrected: ⌘D's clone and ⌘V's copies go in at once, one undo step, and take their own files silently once copied (R1-5's second judgement of the refusals is gone with the wait); R2-2 LOW corrected (a stored crop up to 100 % a side travels; its sibling, a custom table border of an older stored shape, too); R2-3 LOW did not hold on the corrected tree (R1-4's rule refuses 201 blocks, MEASURED in three engines); R2-4 INFO measured and recorded. Review round 3 (a re-check on a copy of `blockcopy-frozen-3`) and its correction (stage "correction 3", record §9): 5 findings, 1 MEDIUM, 3 LOW, 1 INFO, each reproduced with the folded-in `C-r3-` scenarios in Chromium, Firefox and WebKit before the change (KEEP 1/1, MSGT 2/2, HIST 6/6, PT 1/1 in each); R3-1 MEDIUM (a figure cut in one poster and pasted in another while storage failed on a temporary error was lost from both) corrected: a pasted image keeps showing its own-folder source while storage is busy, as ⌘D's clone does; R3-2 LOW (the "couldn't be copied" toast after a ⌘Z or a Replace) corrected: the toast counts the poster as it is when shown; R3-3 LOW (an undo of a step made while a copy was out put the copy back on its original's file, saved) corrected in the undo and redo steps, and in a move, resize or rotate drag's step (a sibling found and measured in the round); R3-4 LOW (a regression: a word double-clicked in References could not be copied) corrected: a double- or triple-click's words stay; R3-5 INFO: this row reworded, the too-large toast's wording queued; after: every claim 0 in the three engines (60 scenarios), 86 of 86 mutants killed, web suite, tsc and the production build pass. A final check of correction 3 (on `blockcopy-frozen-4`) and its correction (stage "correction 4", record §9): 3 findings, 1 MEDIUM, 1 LOW, 1 INFO; F35-FC-1 MEDIUM (a figure cut in one poster and pasted in another was lost from both when storage made the first copy but its answer was lost, a gateway's 504 or a network failure: the retry under the same name was refused as a duplicate) reproduced with the folded-in `C-r3-cut-cross-504-written` and its sibling `-answer-lost` in Chromium and Firefox before the change (KEEP 1/1, D 1/1 each) and in WebKit with the uncorrected lines served, and corrected: each copy try writes a new name; F35-FC-2 LOW (a refusal not about the file empties a pasted image showing the user's own file) and F35-FC-3 INFO (a busy or interrupted paste keeps a reference into the other poster's folder) re-measured with the checker's probe and queued above; after: every claim 0 in the three engines (62 scenarios), 87 of 87 mutants killed, web suite, tsc and the production build pass; queued above: "Queued by record 35". The lead's decision on F35-FC-2 and its build (stage "correction 5", record §9): for a pasted image or a ⌘D clone whose source is in the user's own folder, the block is emptied, with the "couldn't be copied" toast, only when storage's first answer says the file does not exist (statusCode 404 with storage's "not found"); every other refusal or failure (a 403, an expired token's `InvalidJWT`, a 409, storage busy, a 404 after a busy try) keeps it showing its source with no toast, sharing that file until a later Replace gives it its own name; another account's file or a source that is not a storage path is unchanged; ⌘D's clone follows the same rule (a clone of a missing file is now emptied, with the toast: a reading the lead may revise, record §9); reproduced first with the folded-in `C-fc-` scenarios (KEEP 4 of 5 and MISS 1 of 2 in Chromium and Firefox on the uncorrected tree, the same in WebKit with the old code served); after: every claim 0 in the three engines (69 scenarios), 96 of 96 mutants killed, web suite (4665 tests), tsc and the production build pass |
| 36 (MVP design §3.4; items 6 and 22, OF-06, OF-11) | `fix/select-move` | implemented and reviewed (one round, a simple feature: the browser, through the user's entry points, on `selectmove-frozen-1`; 6 findings, 3 LOW, 3 INFO, record §9): corrected R36-1 (a drag that changes nothing, the group's or one block's, and, found here, an arrow pressed at the sheet's edge added an empty undo step, so the next ⌘Z showed nothing: the store's `setBlocks` now adds no step for a list that changes nothing, as `updateBlock`, `patchDoc` and `removeBlock` did; K4j and K3e observed in Chromium, Firefox and WebKit before, clean after), R36-3 (four sentences, and a fifth from main, about the grid, the Mac's fine key, line references and Esc in sidebar fields, made true) and R36-4 (the keys read one test of "a dialog is open" with Esc, undo and ⌘P; record 34's R34-7 sibling); R36-2 (Alt + ← and the other platform's key + ← are the browser's while a block is selected, as the rule says; main cancelled them) is an owner question above ("Queued by record 36"), its lost-edit half handed to fix 27's area there; R36-5 and R36-6 noted; fix 12's whole harness clean in the three engines after; the correction is in the frozen copy `selectmove-frozen-2` — `docs/fixes/36-select-move.md`; the design's key rule and gestures, reproduced first in Chromium, Firefox and WebKit on main with fix 12's harness extended (`undo-history-check.mjs --only SM`, `lib/selectMoveScenarios.mjs`): Backspace, Delete, → and ⌘D on a focused menu removed, moved or copied the selected block (OF-11; the guard was copied at three places, the table's range listener cleared a dragged range too), Esc never left text or deselected, ⌘A selected nothing, ⌘ / Ctrl / Alt + arrow moved ½ in and Shift + arrow 0.1 in, one ⌘Z after a group move or resize left every block where the drag put it (OF-06); after: the three guards one test (`canvasPaste.ts` `isEditing`), Esc (`selectionKeys.ts`, in the capture phase: a dialog or a marked menu takes it first) leaves text with the block selected and otherwise deselects, ⌘A selects every block but the credit mark, ⌘ + arrow on a Mac and Ctrl + arrow elsewhere 0.1 in (Ctrl + arrow PowerPoint's finer nudge on Windows, ⌘ on a Mac by the same rule; read in Microsoft's documentation first), every other modifier with an arrow nothing, the group drag one step undone exactly and redone; every claim 0 in the three engines (the instrument reads the store from `/src`, so not on the production build), each part red in the browser on its own; fix 12's whole harness clean in the three engines, fix 34's canvas-paste-check clean in Chromium (before the correction; after it see record §8b); 25 of 25 mutants killed before the correction (after it 28 of 28, and fix 34's paste check clean in the three engines), 2 blind spots (one guarded in the browser, one unreachable and accepted); queued above: "Queued by record 36" |
| 38 (record 36 §10's handoff: a save on leaving) | `fix/save-on-leave` | implemented; review round 1 run and corrected (correction 1, 2026-10-17: R1-1 HIGH, the dashboard reached with a failing or slow save lost the change silently, in three engines and on main: the change is now kept by the page until stored and the poster opened again opens from it; R1-2 MEDIUM, a newer save landed before an older cut-off one with a slow next page, Firefox and WebKit: nothing newer for 10 s after a cut-off; R1-3 and R1-4 LOW fixed; the round's cells clean in three engines; 43 of 43 mutants killed, fix 27's 69 of 69; suite 4,626 of 4,626); review round 2 run and corrected (correction 2, 2026-10-17: R2-1 MEDIUM, WebKit's Back failed the save out just before `beforeunload` and the newer poster sent at once was stored under the older one: a failure 200 ms or less before the leave now counts as its cut, and a save that waited on the failed write waits those 200 ms (its sibling, found with main as the control: main stored the waiting save under the cut one in WebKit, 1 of 4 runs); R2-2, R2-3 and R2-4 LOW fixed: the poster opened again reads the kept change before its load, the leave's keepalive ask is spent when nothing is written, a deleted poster's kept change goes with it; the round's probes folded in, `lib/keepWorkLeaveRound2*.mjs`; 55 of 55 mutants killed, fix 27's 69 of 69; suite 4,635 of 4,635); review round 3 run and corrected (correction 3, 2026-10-17: R3-1 LOW, a save the server answered with an error was counted as the browser's cut, so a change was lost after the dialog at a close within 200 ms, or stored 10 s late after Stay, in three engines: only a failure with no answer counts now, the data layer keeping the answer's status on the error (also the failure diagnostic's, always 0 before); R3-2 LOW, the newer edit's own wait firing in the 200 ms after a cut was not held: older over newer on the WebKit build 1 of 21, and in three engines with the order made deterministic: held now; R3-3 references regenerated; the round's probes folded in, `lib/keepWorkLeaveRound3.mjs`; 60 of 60 mutants killed, fix 27's 69 of 69; suite 4,644 of 4,644); no round 4 by the stopping rule, the lead's call — `docs/fixes/38-save-on-leave.md`; reproduced first from the user's entry with fix 27's instrument, extended (`keep-work-check.mjs --only L`, `lib/keepWorkLeave.mjs`): an edit then a leave at once lost in 19–20 of 24 cells in Chromium, 20 in WebKit and 8–10 in Firefox (four silently, a reload), an older poster stored over a newer one in Firefox (a slow save, an edit, a new address), a failed save recovered then the tab closed lost in Chromium and WebKit, the dashboard then the tab closed lost in all three; cause: the save made at `beforeunload` waited on the client's asynchronous session read, and the page went first; changed: the leave's write sent at once with keepalive (beforeunload before the dialog, pagehide, the tab hidden, the unmount), one write at a time kept, no write right after one the leave cut off; 0 of 24 lost in the three engines, L4 clean, fix 27's scenarios clean; 25 of 25 mutants killed |

| 20 | `fix/20-focus-ring` | implemented and reviewed (one round, a simple feature: the browser, through the user's entry points, on `focusring-frozen-1`; 6 findings, 2 MEDIUM, 3 LOW, 1 INFO, record §9) and corrected: R20-1 (the `<summary>` disclosures, the Edit tab's table tips, the sign-up page's email preferences and the pricing page's "What's included", kept the browser's ring after a click and a key, 20 of 23 in Chromium on main and the first build; `summary` added to the pointer-mode rule, 0 of 23 after; the sweeps now also run with a block of each kind selected) and R20-2 (the first build's rule M3 turned the ring on after Enter or Esc pressed after a click whenever a dialog moved the focus, 6 of 6 in Chromium on the template's and the dashboard's Delete dialogs; M3 removed, the plan's rule, 0 of 6 after, red first in jsdom), R20-4 and R20-5 (sentences made true), R20-3 and R20-6 recorded (Later list above); the correction is in the frozen copy `focusring-frozen-2` — `docs/fixes/20-focus-ring.md`; reproduced first from the user's entry in Chromium, Firefox and WebKit (`fit-check.mjs --only 'focus-*'`, new `lib/focusRingScenarios.mjs`: after a mouse click on a chrome button, every key but Tab and ⌘Z drew the ring in Chromium, 274 of 294 button cases on the zoom bar, the top bar's Save PDF, the ten sidebar tabs, the sidebar's buttons, every button outside the sheet and the public pages' menu button, and the browser's own ring on the sidebar's two links, an author's two checkboxes, a table's Show caption box and the table's tips, 6 of 8; Firefox 0, WebKit focuses no button on a click but draws its own ring on the summaries, 17 of 23; MEASURED on a worktree of `ac7d793`); built: `lib/inputModality.ts` keeps pointer or keyboard on `<html data-postr-input-modality>` (a press: pointer; Tab with any modifier: keyboard; no other key changes it; absent before any input), and `index.css` draws the house ring unless in pointer mode and turns the browser's own ring off there on buttons, links, checkboxes and `<summary>`; after: 0 in each engine, every keyboard ring kept with the same look (63 elements by Tab and Shift+Tab, 45 of 45 keys after Tab, the two dialogs from the keyboard, the three summaries, a script's focus before input), fix 12's B claims and record 36's SM claims clean in the three engines, 8 of 8 mutants killed and 10 browser blind spots guarded; the production build clean in Chromium |

| 37 (record 33's sibling f, R1-F2) | `fix/load-size-cap` | implemented — `docs/fixes/37-load-size-cap.md`: the editor page's load-time repair (`pages/Editor.tsx` `normalizeStaleStyles`) replaced any text level above title 216, heading 100.8, authors or body 72 pt with today's default on every open, meant for posters stored before the typography calibration (979df80); the Style tab and A+ reach those sizes, so a user's own sizes were reset. Reproduced first from the user's entry in Chromium, Firefox and WebKit (`text-size-check.mjs`: a hand-set title 226.67 and heading 106.67 pt after A+, reopened 100.8 and 57.6; the Style tab's heading 110 pt, reopened 57.6; Body 12 pt then A+, 235.2 / 134.4 / 84 pt reopened 100.8 / 57.6 / 36; a title typed as 432 pt, reopened 100.8). Now an old poster is recognised by the old default's four sizes together (title 60, heading 28, authors 22, body 18 units, the posters table's first default, 853ec1c) and opens at today's defaults; every other size opens as stored; a missing level is still filled. After: the instrument clean in three engines (the old-default fixtures still repaired), 5 of 5 mutants killed; siblings measured (sheet size at the fields' bounds, palette and font kept; an emptied poster gets the template and Classic palette back, queued above); its one review round (a simple fix: the browser, through the user's entry points, the lead's, on `loadcap-frozen-1`) done: 7 findings (1 MEDIUM, 3 LOW, 3 INFO), none against the fix's code; corrected: the record's, the plan's and the checklists' sentences that took a new row for today's defaults (R37-2, R37-3 and its sibling in manual-test-flows §38, R37-4, R37-7) and §7's claim qualified (R37-5); the reviewer's probe folded into `text-size-check.mjs` as information (`new-row-defaults`, `new-row-emptied`, `old-default-strings`, `old-default-authors-absent`; after: exit 0 in three engines, 58 scenarios each); queued above: a new poster starts at the column default, title 158.4 pt (R37-1, MEDIUM, older than record 37, MEASURED in three engines; a cause of its own, for the lead) and a reload inside the autosave's window (R37-6, UNVERIFIED); the correction is in the frozen copy `loadcap-frozen-2` |
| 39 (MVP design §3.2, text editing rules) | `fix/text-editing` | implemented, reviewed (a simple feature: one round on `textedit-frozen-1`), correction 1 made — `docs/fixes/39-text-editing.md`; reproduced first in Chromium, Firefox and WebKit (`keep-work-check.mjs --only TE`, new `lib/keepWorkTextEdit.mjs`): no x² or x₂ on the bar, Control + Shift + = and Control + = did nothing and were not cancelled, • never showed pressed (and B stayed unpressed after B in Firefox), "n/a" + Enter gave "nα", "w/" "wα", "μg/d" "μgδ", "see Fig. 2/" "see Fig. 2α" (the design doc's probe, now in the browser), the menu listed 8 of the 65 symbols with nothing highlighted, a symbol at a line's start joined the line to the one before ("ZQJ1α"); the engines' own superscript commands misread their state under the page's base style in Chromium and WebKit (MEASURED), so x² and x₂ read and change the markup (`poster/scriptFormat.ts`); the keys read in Microsoft's pages first: Ctrl + Shift + = and Ctrl + = on Windows, Control (⌘ allowed with it) on a Mac, not ⌘ + = as the design doc guessed; after: every claim 0 in the three engines and on the production build (Chromium), sub and sup kept through typing on, a reload, Save PDF, the PowerPoint file and a copy between blocks (they already were on main once pasted in), each main part red in the browser on its own (14 of 14), 24 of 24 mutants killed, 1 blind spot guarded in Firefox; fix 12's whole harness clean in the three engines, fix 27's in Chromium; queued above: "Queued by record 39". **Reviewed** (one round on `textedit-frozen-1`, record §9): 8 findings, all re-measured here before acting (the reviewer's probes folded into the instrument as TE3i, TE4-slash-br-line, TE2n, TE4b, TE4m, `TE-I-insert-variants`, `TE-I-layouts`); **correction 1**: a copy or cut of the sub- or superscript characters alone lost them in Chromium and WebKit, on main too (TE3i: a plain "2" stored), now written by the editor (`scriptClipboard.ts`); in Firefox a symbol at the start of a line made with Shift + Enter, or in a list item, still deleted the line break (TE4jb, TE4jl), now inserted in the DOM itself; Ctrl + the keypad's + was subscript (TE2n); the menu near the window's bottom ran off it (TE4b), now above the caret; Shift + ↓ with the menu open left it open and Tab inserted a symbol (TE4m); after: every claim 0 in the three engines and on the production build, 35 of 35 mutants killed, 2 blind spots guarded in Firefox; the German layout statement corrected and the "/" after a bracket an owner question, on the list above; frozen for the next review on `textedit-frozen-2` |
