# Postr — Feature Graph & Refactoring Checklist (v2)

**Revised 2026-12-25 — PowerPoint files of plain posters follow the sheet** (`docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md`, `docs/bugs/2026-12-25-lists-lose-their-marks-in-files.md`, `docs/bugs/2026-12-25-soft-line-break-breaks-the-powerpoint-file.md`, `docs/bugs/2026-12-25-empty-layouts-with-a-height-below-zero.md`, `docs/bugs/2026-12-25-colors-behind-words-differ-in-files.md`, `docs/bugs/2026-12-25-table-past-the-edge-loses-its-place-in-files.md`; owner: "fix"). Every file is written one way now: places, heights and widths come from the sheet (`export/pptx/placesOnSheet.ts`, new), lines are as far apart as there, lists have their marks, and `export/pptx/finishFile.ts` (new; it takes the place of `themePatch.ts` and `look/slidePatch.ts`) tidies the finished file. A look adds its pieces and its colors, and nothing else. A paste turns PowerPoint's soft line break into a line break (`poster/pasteClean.ts`). Updated: §6.8, §6.11.

**Revised 2026-12-25 — Glow up is a tab of its own** (`docs/features/2026-12-24-glow-up.md`; owner: "glow up should be its own tab right before export on the left and the text needs to different, have glow effect (static) as the menu title"). The sidebar has a `glow up` tab right above Export, whose name glows (`glowup/glowing.ts`, new; it stands still); a plain poster gets its first look from `Glow up my poster` in it (`glowup/panel/GlowUpNow.tsx`, new). The button in the top bar is gone (`glowup/GlowUpButton.tsx` deleted), and the Style tab always shows its own content. Updated: the top bar line, the tab rail and Style tab lines, §6.18.

**Revised 2026-12-24 — Glow up in the PowerPoint file, New graphics and New colors** (`docs/features/2026-12-24-glow-up-in-powerpoint.md`, `docs/features/2026-12-24-new-graphics-and-colors.md`; owner: "yes it needs to work with the export too"). The PowerPoint file of a dressed poster has its look as named groups of PowerPoint's own shapes behind the words (`export/pptx/look/*`, new; `glowup/dress.ts` `lookOnPaper`), its charts in the colors that the sheet shows, and its lines as far apart as on the poster; the file of a plain poster is the same as before, and the app's own reader leaves the groups out. Two buttons under the pictures of the looks make other drawings and other colors (`glowup/fresh/*`, new); Main, Dark and Charts have a lock each; an opened piece shows a small picture of each of its drawings. One credit saves one PowerPoint file, with or without a look, or unlocks one poster's PDF with Glow up. Updated: the price sentences (§6.2, §6.3, §6.4, §6.6, §6.8), the PowerPoint reader (§6.9), the export (§6.11), §6.18, §7.

**Revised 2026-10-29 — the Why posters links hidden** (`config/features.ts` `WHY_POSTERS_NAV_ENABLED = false`; owner: "hide the 'why poster' menu for now"). The public header's flat row and phone menu, the dashboard and admin headers (`NAV_LINKS`), the footer's Learn column and the prerendered pages' fallback links for readers that run no script (`scripts/prerender.mjs` reads the same switch from `features.ts`) no longer link to `/why-posters` or `/why-posters/fr`. The page itself, its French twin, their `seo/routes.json` records (prerender and sitemap) and the chrome labels stay. Tests: `components/__tests__/whyPostersHidden.test.tsx` (shipped, switch off), `whyPostersShown.test.tsx` (switch on, the links back in place) and `seo/__tests__/prerenderFrench.test.ts` P5 (the fallback links follow the switch). Updated: the public marketing surface line, the WhyPosters page entry, the PublicHeader and PublicFooter inventories, §10.

**Revised 2026-10-16 — record 35, copy, cut and paste blocks; every image block has its own file** (`docs/fixes/35-block-copy.md`; bounded-designs §3.3 table B order 1, table C, D). ⌘C / Ctrl+C and ⌘X / Ctrl+X with blocks selected and nothing in edit mode (`poster/useBlockClipboard.ts`, new: a window `keydown` listener and a document `copy` listener that fills the copy event `document.execCommand('copy')` fires) put on the system clipboard `text/html` holding `<div data-postr-blocks="{JSON}">` (`{"v":1,"blocks":[…]}`, `poster/blockClipboard.ts` `clipboardOf`, new) and the blocks' words as `text/plain`; the credit mark and charts are not copied (charts with a toast); ⌘X then deletes as Delete does (`PosterEditor.tsx` `cutBlocks`, `filterDeletable`). ⌘V of a payload is record 34's table B order 1 (`canvasPaste.ts` `readCanvasPaste` reads `readClip` first; `useCanvasPaste.ts` hands it to `pasteBlocks`): validated strictly and cleaned (`readClip`, `fromClip`; the payload's tables at most 2 500 cells together since review round 1, R1-1), refusals (`admit`: a title, an authors block or a user logo the poster has, on the poster as it is at ⌘V), places (`copyOffset`: +1 in while an original is on the poster; `keptOnSheet`), one commit at once (`commitPastedBlocks`, one undo step; since review round 2, R2-1, before the files are copied: a paste that waited for them let a ⌘Z pressed meanwhile undo the step before), each image's own file after (`data/posterImages.ts` `copyPosterImage`, a storage copy; while it is copied the block shows its source when that is the account's own file, `isOwnFile`, else nothing; the copy then takes that place silently, `useBlockClipboard.ts` `settleCopiedFiles` / `blockClipboard.ts` `withCopiedFiles`, not an undo step, only while the block still shows it, and since review round 3 in the undo and redo steps too, `stores/posterStore.ts` `rewriteHistory`, R3-3; when its copy fails the block keeps showing its own-folder source unless storage's first answer says the file does not exist, `copyPosterImage`'s `missing` (`isMissingObjectError`, `heldAfterCopy`; R3-1 for a busy copy, correction 5 for a refusal not about the file: the lead's rule on F35-FC-2); each try names its copy anew, F35-FC-1), one toast once the copies answer, naming the pasted images then on the poster and empty (R3-2). Every upload and Replace writes a new file name (`posterImages.ts` `newImagePath`, `{block}-{random}.{ext}`; `imageExt`; `uploadBase64Image` too), and ⌘D's clone of a stored image gets its own file (`duplicateBlock`). Instrument: `scripts/canvas-paste-check.mjs --only C-` (`lib/blockCopyScenarios.mjs`, `lib/blockCopyKit.mjs`, new; the fake backend gained storage's copy). Updated here: the header, §6.7 (the image block's file input, the keyboard: ⌘C, ⌘X, ⌘V order 1, ⌘D; the modules).

**Revised 2026-10-16 — record 39, text editing like PowerPoint** (`docs/fixes/39-text-editing.md`; bounded-designs §3.2 "Text editing rules"). The format bar over selected text is **B · I · U · x² · x₂ · • · 1. · Clear** (`FloatingFormatToolbar.tsx`, `FormatToolbarButtons`): x² and x₂ wrap the selection in `<sup>` / `<sub>`, remove it when the text is all of that kind, and exclude each other (`poster/scriptFormat.ts`, new: the state read from the markup and the change made there, because the engines' own commands read the state from the computed `vertical-align`, which Tailwind's preflight sets to `baseline` for sub and sup, so in Chromium and WebKit a second press applied it again; MEASURED, record 39 §4); each press fires the host's `input` event (`formatSuperscript` / `formatSubscript`), one undo step; every button shows its state (B, I, U from the engine; x², x₂, • and 1. from the markup, `SelectionInfo.formats` gained `superscript`, `subscript`, `bulletList`, `numberedList`), read again after each input (Firefox fires no selectionchange after B: the button stayed unpressed). PowerPoint's keys, taken only in text (`RichTextEditor` `handleKeyDown`, `scriptKeyAction`): Ctrl + Shift + = superscript and Ctrl + = subscript on Windows; Control + Shift + = and Control + = on a Mac, ⌘ allowed with Control (Microsoft's Mac shortcut table writes ⌘ + Control); ⌘ + = stays the browser's zoom; with only a caret the key is taken and does nothing. The "/" menu opens only at the start of a word (`slashCommand.ts` `matchSlashAtCaret`, with `textBeforeCaretByLine`: after a space, a line break or at the block's start), lists every symbol (65; the docs' 66 was a miscount), highlights one (`aria-selected`), ↑ ↓ move it, Tab or a click inserts it, Enter inserts it only after an arrow moved it (otherwise Enter closes the menu and is the block's: a new line in text, nothing in a title or heading); a symbol inserted at the start of a line no longer joins it to the line before (`rangeFromPlainOffset`'s start side; MEASURED on main: "ZQJ1", Enter, "/al", Tab gave "ZQJ1α"). The focus hint and the menu's footer say so. Sub- and superscript were already kept by the save, a reload, the print document, the PowerPoint file and a copy between blocks of a word holding them (MEASURED on main and after, `keep-work-check.mjs` TE3s); a copy or cut of the sub- or superscript characters ALONE lost them in Chromium and WebKit, on main too (the review, R1-F1, TE3i), and the editor now writes such a copy itself (`poster/scriptClipboard.ts`, new; `RichTextEditor` `handleCopy`). **Correction 1 (2026-10-17, the review's round, record 39 §9):** that copy and cut; a symbol now replaces the `/prefix` in the DOM itself (`insertSymbol`, was `insertSymbolViaExec`), because Firefox's `insertText` over a line made with Shift + Enter deleted the `<br>` before it (also in a list item; TE4jb, TE4jl); Ctrl + the keypad's + is no longer subscript (Windows browsers' zoom-in; TE2n); near the window's bottom the menu opens above the caret (`menuPlacement`; TE4b); Shift + ↓ with the menu open closes it (the keyup reads the menu again unless its keydown was a plain ↑ ↓ the menu took; TE4m). Instrument: `scripts/keep-work-check.mjs --only TE` (`lib/keepWorkTextEdit.mjs`, new). §6.3 `FloatingFormatToolbar.tsx`, `RichTextEditor.tsx`, `symbols.ts` entries and the `scriptFormat.ts` entry (new) revised.

**Revised 2026-10-16 — record 37, text sizes kept when a poster reopens** (`docs/fixes/37-load-size-cap.md`). The editor page's load-time repair (`pages/Editor.tsx` `normalizeStaleStyles`) no longer replaces a text level above a ceiling (title 216, heading 100.8, authors and body 72 pt) with today's default: it recognises a poster stored before the typography calibration by the old default's four sizes together (`PRE_CALIBRATION_SIZES`: title 60, heading 28, authors 22, body 18 units, the posters table's first default for `data`, 853ec1c), and only that poster opens at today's defaults; every other size opens as stored, however large (the Style tab's fields store what is typed, their 200 pt maximum is not enforced, and A+ multiplies levels past the old ceilings); a level missing from the stored poster is still filled with today's default. Nothing else on the load path changed: `normalizeSheetSize` and `hydrateIfEmpty` as before (an emptied poster still gets the starting template and the Classic palette back on the next open, MEASURED, PLAN's Later list). Instrument: `apps/web/scripts/text-size-check.mjs` (RELOAD, RELOADSTYLE, RELOAD12, RELOADONE, STALE, STALEEMPTY; `lib/textSizeReloadScenarios.mjs`, new; its review round's reads, information, `lib/textSizeNewRowScenarios.mjs`). Its review round found, older than it (R37-1, MEASURED, PLAN's Later list): a new poster reaches this path holding the posters table's column default, because `data/posters.ts` `createPoster` inserts only `{ user_id }` (title 22 units, 158.4 pt, authors line height 1.5, where `DEFAULT_STYLES` has 14 and 1.15), and no step of the path changes those styles. §6.7 (`pages/Editor.tsx`) below updated.

**Revised 2026-10-16 — record 36, select and move like PowerPoint** (`docs/fixes/36-select-move.md`; bounded-designs §3.4). The selection's keys follow one rule table (`poster/selectionKeys.ts`, new): with the focus in a text field — an input, a textarea, a menu (`SELECT`) or editable text, `canvasPaste.ts` `isEditing` — every key is the field's (the editor's handler and the table's two Delete / Backspace listeners left out `SELECT`: Backspace on a focused menu deleted the selected block, OF-11, item 22); Esc in editable text leaves the text with its block selected and otherwise deselects, after whatever is open (a dialog, or an element marked `data-postr-takes-escape`: the slash menu, the block menu, the table's menu, crop); ⌘A / Ctrl+A outside text selects every block but the credit mark; an arrow moves ½ in, ⌘ + arrow on a Mac and Ctrl + arrow elsewhere 0.1 in (Ctrl + arrow is PowerPoint's finer nudge on Windows; ⌘ on a Mac by the same rule, record 36 §2), any other modifier with an arrow nothing (Shift + arrow was the fine nudge). A group move or resize (the group frame, `GroupFrame.tsx`) is one undo step whose ⌘Z puts every block back (OF-06, item 6). The hidden guidelines panel's shortcut list says so. §6.3 `PosterEditor.tsx`, `GroupFrame.tsx`, `blocks.tsx`, `CropOverlay.tsx`, `RichTextEditor.tsx` and `GuidelinesPanel.tsx` entries revised. Its review round 1 (correction 1): a move, resize or rotate drag of one block or of the group that changes nothing (released where it started, or under half a grid step) and an arrow pressed at the sheet's edge add no undo step (a held crop, column or slider drag still can: Later list) (the store's `setBlocks` drops a write that changes nothing, as `updateBlock`, `patchDoc` and `removeBlock` did; R36-1); every shortcut of the editor reads one test of "a dialog is open" (`PosterEditor.tsx` `modalDialogOpen` calls `editorHistory.ts` `dialogOpen`, which counts the shared modal markup too; R36-4); §6.3 and the store's `setBlocks` entry revised.

**Revised 2026-10-16 — record 34, paste on the canvas and drop files on it** (`docs/fixes/34-paste-drop.md`; bounded-designs §3.3 table A row 3, table B orders 2 to 5, Drop, Image checks). ⌘V / Ctrl+V with nothing in edit mode makes a block by the first match of table B (`poster/canvasPaste.ts` `readCanvasPaste`: an HTML table → a table block filled by record 32's reader, `tablePaste.ts` `htmlTableGrid`, now exported; an image file and no text → an image block, or the selected EMPTY image block filled; any other text, tabs included → a text block of record 32's cleaned paste; anything else → nothing), centred in the part of the sheet in view, snapped to the ½ in grid, on the sheet, at Insert's size (`insertSize`, which Insert's `addBlock` now reads too). An image pasted with no text into the title, a heading or a text block (`RichTextEditor` `onPasteImage`, given by `BlockFrame`) makes an image block next to it (`nextTo`: right if it fits, else below the text as drawn). Files dropped on the canvas (`PosterEditor`'s workspace `onDragOver` / `onDrop`, `poster/useCanvasPaste.ts`): image blocks centred on the drop point, each next 1 in down and right; one image on an image block goes into it; other files named in the upload's message. `poster/imageFile.ts` (new) holds the upload's checks and messages (moved from `blocks.tsx` `readImageFile`, removed; the 10 MB limit is `data/posterImages.ts` `MAX_IMAGE_BYTES`, now exported), the upload (`uploadPosterImage`, data URL fallback) and the image block's size; every paste, drop and the image block's own upload and Replace (`ImageBlock` `putFile`, also reached by the `postr:image-file` event) are one undo step, with a preview drawn while the file is stored and never stored. Instrument: `scripts/canvas-paste-check.mjs` (new; the fake backend gained the poster-assets bucket). Updated here: the header, §6.7 (the image block's upload, the canvas's ⌘V and drop, the text editors' paste, the modules), §6.8 (the Insert tab's Image line and Pasting tables card).

**Revised 2026-10-10 — record 33, text size** (`docs/fixes/33-text-size.md`; the MVP design doc §3.7, owner decision D2). The editor's top bar gains **[A−] Body 36 pt [A+]** between Redo and Save PDF (`poster/TextSizeControl.tsx`, new, placed 8 px after the History group by `EditorTopBar.tsx` from `HistoryButtons.tsx`'s `HISTORY_GROUP_WIDTH`, which now holds the group's sizes as constants). The rules are `poster/textSize.ts` (new): the body steps through 28 · 32 · 36 · 40 · 44 · 48 pt (a body between or outside them goes to the next size above or below), title, heading and authors are multiplied by the body's ratio (not rounded), A+ is disabled at 48 pt or more and A− at 28 pt or less (`aria-disabled`, kept focusable; the title names the bound), and the levels are computed from an anchor, the sizes before the first press of a run, so a return to a size gives back its sizes exactly (=== in the store; a new anchor after a size typed in the Style tab, another poster or a reload). A body that is not a size (0, which the Style tab's Body field stores when cleared; null, a string or a negative number in a stored poster) is below every size: the label reads "Body – pt", A+ sets the body to 28 pt and leaves the other levels, A− is greyed; another level that is not a size is left as it is (review round 1, `isSize` and `bodyTarget`, one answer for the press, the label, the titles and the disabled state). A press writes the four levels in one `patchDoc` (one undo step); a mouse press cancels mousedown so the caret stays in the text; keys pressed on A− / A+ do not reach the selection (`editorHistory.ts` `onHistoryButtons` covers `[data-postr-text-size]`). The Edit tab's level note (`Sidebar.tsx` `TextLevelNote`) names the control. Nothing else changed: Auto-Arrange still never changes a size (record 28), the Style tab's four size fields still set one level each, and the print document and the PowerPoint file read the same style levels. Instrument: `apps/web/scripts/text-size-check.mjs`. §6.7 (the top bar) and §6.8 (the Edit tab's note) below updated.

**Revised 2026-10-10 — record 31, exports: charts and editor hints** (`docs/fixes/31-exports-charts.md`). The paid PowerPoint export writes each chart block as a picture of the chart as the editor draws it: `export/pptx/chartPicture.ts` (new) copies the chart's svg off the sheet, puts the poster's web font in it (`export/pptx/chartFont.ts`, new: an svg drawn as an image cannot use the page's fonts) and draws it to a PNG at 300 px per printed inch (fewer past 4096² px), read with its caption's and note's boxes as drawn; `export/pptx/chartShape.ts` (new) places it at that box × the export's scale, turned with the chart, its caption ("Figure N.") and note as text boxes; a chart that cannot be drawn is left out with the warning "A chart could not be drawn, so the PowerPoint file leaves it out." The writer's shared emitter pieces moved unchanged to `export/pptx/shapeKit.ts` (new). An empty references block writes nothing (it wrote "References" over an empty list). The editor's hints and prompts inside blocks ("+ Upload figure", "+ Logo", "Add authors in sidebar →", "Add references in Refs tab →", a chart's "Rendering chart…" and failure message) carry `data-postr-editor-ui`, so the one print function's copy (and the thumbnail's) drops them: an empty block prints no prompt. The Export tab says "Charts made in Postr become pictures."; the About page's "ship" card says they are included as pictures (EN and FR). Instruments: `scripts/pptx-export-check.mjs` (new) and `print-path-check.mjs` HINT (new claim). Updated here: the header, §6.7 (blocks' hints), §6.8 (Export tab copy), §6.10 (ChartBlock), §6.11 (the export map and the writer's modules), §6.2 (About copy). **Review round 1's correction:** Export › PowerPoint waits for a chart still drawing (each `ChartBlock` carries `data-postr-chart-drawing` from the start of a drawing, a redraw included, until it is on screen or failed; `charts/chartDrawing.ts`, new), up to 10 s with the button busy; past that it writes nothing, spends no credit and records no paid export, and says "A chart is still drawing, so nothing was exported. Try again in a moment."; the writer then reads every chart (its svg and every box) before its first await, and draws the pictures after (`chartPicture.ts`'s two steps), so a scroll or zoom while the file is built moves nothing. **Review round 2's correction (R2-F1):** the export copies the charts only from the poster as the editor shows it: `waitForChartsReadable` (replacing `waitForChartsDrawn`) also waits while Preview hides the sheet (its box reads 0), and ends at once when the sheet is gone (the editor left); past the 10 s, nothing is written or spent and the Export tab says "The poster was hidden in Preview, so it could not be copied and nothing was exported. Try again."; the reading itself throws `SheetNotShownError` for a sheet hidden or gone and the writer then writes nothing (it read every chart as "could not be drawn", wrote a file with none and spent the credit). A poster without charts does not wait. The docs say a chart over about 186 sq in gets fewer than 300 px per inch (R2-F2), and that an empty heading's number and an empty figure's "Figure N." still print (R2-F3, an owner question).

**Revised 2026-10-10 — record 30, one print path** (`docs/fixes/30-one-print-path.md`; the MVP design doc §3.10 and §5.1 blockers 4 and 7). One print function, `PosterEditor` `printPoster`, behind the Export tab's "⎙ Save PDF", the top bar's new "Save PDF" (`EditorTopBar.tsx`, owner decision D2), Preview's "Print / Save PDF", ⌘P / Ctrl+P in the editor and Preview (new: `poster/usePrintShortcut.ts`; ⌘P only on a Mac) and the Staples help's button. It opens the window first (blocked: today's alert, nothing else changes), leaves Preview and clears the selection at once (`flushSync`), measures the title's overflow again, ends a selection's pop still scaling a frame (`motion/timelines/blockSelection.ts` `finishBlockSelections`), then copies the sheet. The editor no longer measures the title's overflow while Preview hides it (it measured 0: OF-07). The print document (`export/printDocument.ts`) sets `print-color-adjust: exact` (and `-webkit-`), restates the editor's base styles for its sheet (`export/printSheetBase.ts`: Tailwind's preflight rules and index.css's list rules that match the sheet, and the line height 1.5, font and text rendering it inherits), scales the sheet to the page with `transform: scale(96/PX)` instead of CSS `zoom` (the sheet is laid out as the editor lays it out), and holds the only list of the print dialog's steps, in a header with its toolbar, sticky in the page's flow above the poster (review round 1: fixed, it covered the top of the poster in a window 700 px wide or less); the first step names Firefox's "Save to PDF" too; the Export tab says one line. Review round 2: the table's own editing controls (row and column strips, column grips, hover "+" bars, the active cell's bands) carry `data-postr-editor-ui`, which `export/stripEditorChrome.ts` drops from the print copy and the dashboard thumbnail (⌘P with the pointer on a selected table printed its "Add column" bar, a 0.3 in accent bar); the credit line sits in a layer the sheet's size that print lays out at the page's own scale (`attribution.ts` `postr-attribution-page`: its mark printed 0.2 or 0.3 in under the sheet's scale); ⌘P's default is prevented inside an input method's composition too. Instruments: `apps/web/scripts/print-path-check.mjs`, `apps/web/scripts/print-dialog-check.mjs`. §6.7 (the editor), §6.8 (Export tab) and §6.11 (`printDocument.ts`) below updated.

**Revised 2026-10-07 — fix 13c merged into fix 13b** (record 13b section 11). The code check's element tables (`readabilityTypes.ts` `R_ELEMENTS`, `PY_ELEMENTS`) take `minPt` from `poster/figureTextMinimums.ts`, and `readability.ts` judges each row with its `figureTextStatus` (the warning band was a literal 0.85 there, 13c's review Q-R8): one set of minimums and one warning band for the code check, the image scan and the inserted charts. The image scan sizes the figure by the picture's printed box (`imageBox.ts`), as the code check does since fix 13b.
**Revised 2026-10-07 — fix 13b, the plot checker reads sizes by a rule table** (`docs/fixes/13b-checker-sizes.md`; the owner's design of 2026-10-07). `poster/readability.ts` was split: the readers are `readabilityPyRules.ts` + `readabilityPyText.ts` (Python rules P1–P19, regex matches with their character positions), `readabilityPyModel.ts` (the last setting that applies wins, by position) and `readabilityRModel.ts` (R rules R1–R9); the scripts they hand back are `readabilityPyFix.ts` and `readabilityRFix.ts` (plain edits, called through `readabilityFullFix.ts` `generateTargetedFullFix`); shared shapes in `readabilityTypes.ts`, the scanners in `readabilitySource.ts` and `readabilityCalls.ts`, the editor's image-block box in `imageBox.ts`. A size or canvas the code does not set is shown with `*` (the default assumed) and the generated script sets it; the panel says "Replace your code with this version". Part 1's Python helper (`pyHelperBlock`, `ensurePySave`) is gone. Review round 1 (record 13b section 9): a cropped save keeps everything it kept (the fit block and `bbox_inches=poster_box`, read back as P19), `fontdict=`/`prop=`/`**` sizes read where they are written and never overwritten with a number, R's `ggsave()` arguments matched as R matches them (`readabilityCalls.ts` `matchR`), the plot's own `theme()` applied after `theme_update()`, `theme_void()`'s blanks, a complete theme that is not ggplot2's marked and never given ggplot2's root size; part 1's unused scanners removed from `readabilitySource.ts`. Review round 2 (same record): a new module `readabilityROutput.ts` (R11 a `png()`/`pdf()` device and `print(p)` as the canvas and the plot themed; R12 a figure combining plots — `plot_grid`, `ggdraw`, `ggarrange`, `arrangeGrob`, `grid.arrange`, `wrap_plots`, patchwork — read per plot from each plot's own assignments, and themed with `p1 <- p1 + theme(...)` before it is combined), R13 a legend guide's own theme, R14 `%+replace%`, R8 names followed by a comment; Python P12 one title per `loc=`, P13 `supxlabel`/`supylabel` (`figure.labelsize`), P8 colorbars seaborn and pandas make, P11 PdfPages, P20 loops over Axes, P21 a floor `max(N, …)` where a size the code sets cannot be read (R: R10 there too), never pinned at the default; `FigureParams.unread`, `floorWhenShort`, `undrawn`; the one-number advice counts only drawn rows and is withheld for a combined figure. §6.8 `ReadabilityPanel.tsx` and §6.10 `FigureReadability.tsx` copy updated; harness rows in `docs/fixes/README.md`. Review round 3 (same record): a new module `readabilityRNames.ts` (R15: a name holding a theme — a theme object, a function that builds a panel, a plot another is built from — gives its themes where the name is used, in a combined figure's plots and in one plot; a name assigned again inside a block is read in source order), R11 reads a plot a device draws on a line of its own (autoprint; the fix prints it), ragg's `agg_png`/`agg_jpeg`/`agg_tiff`, stops at `dev.off()`, and says when it finds a device but not its plot (a `ggsave()` of `poster_figure.png` is then added); R12 reads `grid.arrange()` (found as `arrange` on `grid`); every drawn size resting on a value the check cannot read (a config value, a base_size from a list, a theme that is not ggplot2's) is floored, short or not (only a Python `fontdict=` it cannot see into is still raised only where short: `FigureParams.floorWhenShort`); P21's `font.size` floor is `max(N, float(EXPR))`; `FontProperties` is imported by its own name, after a docstring and `from __future__`, and one called by an alias an import gives it (`as FP`) is read; a legend title floored beside its legend text reads `legend.title_fontsize` first; a theme that is not ggplot2's is "Not read from your code" (`FigureParams.unread`); new copy `legend.unreadBodyKept`.
**Revised 2026-10-06 — fix 26, the public pages in French** (`docs/fixes/26-french-public-pages.md`; owner: Resila Technologies Inc. is a Quebec company, Bill 96). Every public page has a French twin at its path + `/fr` (`/fr` for the landing page; `/auth/fr?plan=term` keeps its query): `/fr`, `/about/fr`, `/why-posters/fr`, `/pricing/fr`, `/tools/figure-readability/fr`, `/auth/fr`, `/billing/success/fr`, `/billing/cancel/fr`, beside the legal pages' existing `/privacy/fr`, `/cookies/fr`, `/terms/fr`. One component per page renders either language, read from the URL (`i18n/lang.ts` `useLang`, `langFromPath`, `localizedPath`, `counterpartPath`); the copy of each page or feature is a dictionary in `i18n/` (`chrome.ts` header/footer/phone notice, `landing.ts`, `about.ts`, `whyPosters.ts`, `pricing.ts`, `auth.ts`, `billing.ts`, `notFound.ts`, `figureReadability.ts`, `readability.ts`; `readabilityWarnings.ts` puts the checker engine's English row names and warnings in French), English and French side by side, the French typed with the English shape. **So the verbatim English strings this file lists for §6.1 (NotFound), §6.2, §6.3 (Pricing, PricingSection, BillingResult), §6.5 (Auth, PasswordStrength), §6.10 (FigureReadability, PrintSizeFields, the checker panel when on the page) and the public header/footer now live in those dictionaries, not in the page files; their French twins are beside them.** `components/LanguageLink.tsx` is the « Français » / "English" link (header flat row and phone menu, footer, `/auth`'s legal footer, the billing pages, the 404). The French pages are prerendered with French heads (`<html lang="fr-CA">`, og:locale `fr_CA`) and hreflang alternates between each prerendered pair, x-default English (`seo/siteMeta.ts` `alternatesFor`, `scripts/lib/headTags.mjs`); the sitemap lists them. A checkout from `/auth/fr` sends `lang: 'fr'` (`data/billing.ts createCheckout`) and the API opens Stripe with `locale: 'fr-CA'` and returns to `/billing/*/fr` (`apps/api/src/billing.ts`). The editor, dashboard and profile stay English. §6.1, §6.2 and §6.2b below updated.
**Revised 2026-10-06 — legal pages and privacy (record 24, `docs/fixes/24-legal-canada-law25.md`).** §6.4 rewritten (Privacy, Cookies and Terms, EN and FR, for Quebec's Law 25 and PIPEDA first; the person in charge as a role of Resila; recipients read from the code; the line-by-line copy listing replaced by section summaries and the test that pins the required elements). §6.1 and §6.15: Vercel Web Analytics is not mounted under Global Privacy Control, `/gallery/:id` is redacted, every page is served with `Referrer-Policy: strict-origin`; the `ConsentNotice` this file listed does not exist in the code. §6.5: the sign-up Terms line links the French pages. §6.13: the feedback form's console log starts unticked. §8: account deletion clears every Postr entry in the browser that deletes, in localStorage and sessionStorage, except another account's welcome marker. Review round 1 (same record): `redactUrl` matches the path as the router reads it (case, percent-escapes, doubled slashes), the sign-up line and Terms §1 present the Privacy Policy as information rather than something agreed to, the Terms and Privacy name Stripe's merchant-of-record service without naming the seller, the pack refund is the amount paid with tax, and Privacy §9 says a feedback report with an attached file keeps the account id in the file's storage path. Review round 2 (same record): the `/auth` Terms line is shown in both modes, right under `Continue with Google` ("By continuing, you agree to…"; `data-testid="auth-terms-line"`); Privacy §8 no longer lists page counting among the private defaults (it is on by default); Privacy §6/§7 and Cookies §4 say what Vercel's documentation says it may record from a page view (an approximate location, device type, operating system, browser), and "no technology that locates" carries that exception; Privacy §15 names Canada's adequacy and how to learn a provider's safeguard, and GDPR portability to another organization; portability (§10) is to a person or body the law authorizes; the Terms precede §5.5, §10, §11 and §13's "continued use" sentence with the Consumer Protection Act s. 19.1 statement (EN and FR); the French pages are labelled « Juridique » and use Quebec usage (« 18,99 $ CA », « lot », « Finalité », Quebec civil-law terms, curly apostrophes). Internal: `docs/legal/quebec-law-25.md`.
**Revised 2026-10-06 — fix 25.** The LaTeX export is **hidden, not deleted** (`LATEX_EXPORT_ENABLED = false`, `config/features.ts`; owner: "unnecessary for now"): the Export tab offers PowerPoint only, and no copy outside the legal pages names LaTeX or Overleaf. Every displayed price says tax is extra ("CA$18.99 + applicable taxes"; Stripe prices are before tax), after its billing period where it has one ("CA$18.99 every 4 months + applicable taxes"; review round 1). `src/__tests__/copyInventory.test.ts` keeps both true. Updated here: §6.2 (Landing, About, Pricing, BillingResult, PricingSection), §6.5 (Auth label), the Profile rows, §6.8 `EditableExportButtons.tsx`, §6.11's export graph, §6.14 `config/features.ts`, §10 and §11. The legal pages' copy (Terms §7, Privacy) is stream A's.

**Revised 2026-10-07 — record 29 (`docs/fixes/29-mvp-simplify.md`).** The minimal editor (owner decisions D3, D4 on `docs/launch/mvp-editor/bounded-designs.md` §6): three switches in `config/features.ts`, all off, **hide, not delete** — `IMPORT_ENABLED` (import and the `.postr` backup), `ADJUSTMENTS_ENABLED` (rotate, crop, stretch, show grid, Scan image, custom palettes, Copy a design, style presets, heading style, weight / italic / line height, the Edit block font controls and Content box, strikethrough / indent / highlight / colour in the format bar, caption position / spacing / Format, table borders, the table's canvas controls, the citation style menu), `EDITOR_EXTRAS_ENABLED` (the guidelines panel, the Staples help, Duplicate inside the editor). Every inventory row of a hidden control carries "**Hidden while `…` is off (record 29).**"; stored rotations, crops, borders, colours, weights and line heights still draw. And starting text: new posters and new blocks start empty and show grey prompts (`Block.prompt`, `poster/startingText.ts`, the `index.css` rule on `#poster-canvas [data-placeholder][data-empty]:not(:focus)::before`: the canvas only, so Export › Preview poster shows none, review round 1) that never print or export; Issues lists empty blocks, template text and the old sample table. Tests: `poster/__tests__/mvpHidden.test.tsx`, `mvpShown.test.tsx`, `startingText.test.tsx`, `src/__tests__/mvpHiddenPages.test.tsx`, the copy inventory's record-29 rules; browser: `scripts/simplify-check.mjs`. Updated here: §6.2 (landing hero, About), §6.6 (dashboard, Profile), §6.7 (blocks, prompts, Issues strings, PosterEditor guidelines, PosterClosedPage), §6.8 (the sidebar rows), `templates.ts`, §6.13 (NewPosterButton, OnboardingTour, the hidden modals), §6.14 `config/features.ts` and §10.

**Revised 2026-09-10 — hide pass.** The manuscript pipelines (§6.12 `/paper-to-poster`, §6.16 `/paper-to-slides`), the Presentation Checker (§6.17: `/presentation-checker`, the editor `review` tab, the `review_pack` / `review_addon` SKUs), the paper-to-talk waitlist callout (§6.3) **and — same day, second pass — the standalone plot picker page (§6.10 `pages/ChartChooser.tsx`, `/chart-chooser` + alias `/plot-picker`)** are **DEACTIVATED, not deleted** — routes redirect to `/`, nav/footer/landing/dashboard/pricing entries are removed, SEO records are gone, the API routers mount only behind `FEATURE_MANUSCRIPT` / `FEATURE_REVIEW`. The product's nav carries **one standalone tool** — the figure-readability check at `/tools/figure-readability` (alias `/plot-checker`), added 2026-09-11 and inventoried in §6.10 `pages/FigureReadability.tsx`; `charts/*` itself stays LIVE inside the editor's Figure tab (§6.8). Every file named in those sections still exists and stays unit-tested. Canonical restore recipe: the `apps/web/src/routes.tsx` header; summary in §10 "Deactivated features". The per-element inventories in §6.10 / §6.12 / §6.16 / §6.17 are kept verbatim as the reactivation reference and are NOT re-extracted.

**Revised 2026-07-29** (v2 second pass was 2026-07-28, superseding v1 from earlier that day; 2026-07-29 updates added §6.16 Manuscript → Slides and — documented from the `feat/presentation-checker` branch ahead of its launch gate — §6.17 Presentation Checker). Source of truth: `apps/web/src/` (React 19 + react-router 8 + Vite SPA) plus `apps/api/src/` for the external-services map. Every file:line reference and verbatim UI string below was extracted from the code as of **2026-07-28 ~16:00 local** (§6.16 and §6.17 extracted 2026-07-29; §6.17 from the feature branch). If the doc and the code disagree, **the code wins** — regenerate this doc.

All paths are relative to `apps/web/src/` unless noted otherwise. All quoted strings are verbatim user-visible copy.

### Changelog v1 → v2

What changed in the repo since v1 was generated:

- **Stripe billing shipped** — `apps/api/src/billing.ts` (checkout, webhook, consume-credit, mark-export, refund, portal), `pages/BillingResult.tsx` serving the new `/billing/success` + `/billing/cancel` routes, `talk_waitlist` table + `TalkWaitlistCallout` (inside `components/PricingSection.tsx`) on `/pricing`.
- **`/pricing` page shipped** — `pages/Pricing.tsx` + `components/PricingSection.tsx` with three tiers: Free, Term **CA$18.99 / 4 months**, Export pack **CA$9.99 / 3 credits**. Since Glow up (2026-12-24) the term covers PDFs with Glow up and PowerPoint, and one credit unlocks one poster's PDF with Glow up for good, or saves one PowerPoint file with the poster's Glow up in it.
- **French legal page variants shipped** — `/privacy/fr`, `/cookies/fr`, `/terms/fr` (`pages/PrivacyFr.tsx`, `CookiesFr.tsx`, `TermsFr.tsx`), cross-linked from the EN pages.
- **Always-visible `ConsentNotice`** mounted in `App.tsx:24` — bottom-left, non-dismissible, on every route. *(2026-10-06: no such component exists in the code or its git history; see §6.1.)*
- **Persona-testing docs deleted** from `docs/`; **MCP / public-API plans ditched**; **business-model experiments archived** to `docs/archive/`.

What changed in the doc:

- Depth: v1 was a first-pass inventory; v2 is exhaustive — every interactive element, every copy string, every graphic, per file, as `- [ ]` checklist items (see "Coverage audit" for the counts).
- Added `Graphic` and `StorageKey` node types to the schema; added the storage-key sweep list (§8 in v1 was only inline).
- Master graph updated for `/pricing`, `/billing/*`, `/fr` variants, and the `ConsentNotice` global mount.
- Watchlist updated: new stale-comment entries (`billing.ts:4` ONE-TIME, `AuthBootstrap`/`lib/auth`/`apiClient`/`Share` comments, dangling `narrative/prompt.ts` doc ref), `.enw` accept-listed-but-no-parser, unpublish promised-but-missing, missing GC edge function, unused `presets` / `authors_lib` / `institutions_lib` / `references_lib` tables.

---

## 2. How to use this when removing a feature

1. **Find the feature's section** below (§6 feature sections are grouped by product area; each file has its own sub-heading).
2. **Every checkbox under it is a deletion/sweep target.** The checkbox convention:
   - `- [ ]` = one sweep target — a file, an element, a copy string, a graphic, a route, a store field/action, a storage key, or an external call.
   - When refactoring, you check items off (`- [x]`) as you remove or update them. A feature is fully removed when every box in its section is checked AND the cross-reference sweep (step 3) is done.
3. **Check the cross-reference index (§7)** for shared imports and reverse importers — orphaned shared components must be swept from their importers (e.g. a nav link in `PublicHeader`, a store opened from ten call sites). Use the **shared-component reverse lookup** to find every feature that renders a component you are deleting.
4. **Check the storage-key sweep list (§8)** — remove keys the feature owned, and update the "delete my data" sweep point at `pages/Profile.tsx:290-295` if you add/remove any key.
5. **Check the external services map (§9)** — tables, RPCs, buckets, API endpoints the feature triggers.
6. **Check the orphan / dead-UI watchlist (§10)** — leftovers from previous deactivations live there; a removal may add new entries.

---

## 3. Coverage audit

Counts as reported by each inventory slice ("Files covered / Elements / Copy / Graphics" lines), plus the 2026-07-28 gap-fill pass that added `poster/CommentsPanel.tsx`, `poster/VersionPanel.tsx`, `poster/ReadabilityPanel.tsx` to the sidebar slice (+3 files, +37 elements, +63 copy, +17 graphics), plus the 2026-07-29 pass that added the **Manuscript → Slides** feature (§6.16 — the `/paper-to-slides` pipeline: wizard, deck model, design pass, styled exports; it had shipped but was never inventoried), plus the 2026-07-29 `feat/presentation-checker` branch pass that added the **Presentation Checker** (§6.17 — the `/presentation-checker` standalone page, the editor `review` sidebar tab, and the review billing externals; pre-launch, route noindex + unlinked per D12). Cross-slice host files (`pages/PaperToPoster.tsx`, `poster/sidebar/EditableExportButtons.tsx`, `components/ConsentNotice.tsx`, `poster/Sidebar.tsx`) are counted in two slices each, so file totals double-count ~4 files.

| Slice / feature area | Files covered | Elements | Copy strings | Graphics |
|---|---|---|---|---|
| App shell + routing + pages + SEO | 30 | 118 | 486 | 27 |
| Poster editor core (excl. sidebar) | 14 (+18 logic-only noted) | 112 | ~175 | 34 |
| Poster sidebar (11 tabs, plus comments behind `SHARING_ENABLED`) | 9 | 168 | 171 | 45 |
| Shared components + motion | 39 | 205 | 304 | 66 |
| Import + data + charts | 48 | 30 | 196 | 4 |
| Export + manuscript (poster) | 42 | 41 | ~190 | 9 |
| Manuscript → Slides (§6.16) | 23 (10 wizard/UI + 9 deck/model + 4 export/api) | see §6.16 | see §6.16 | icon-library set (§6.16) |
| Presentation Checker (§6.17) | 13 web (4 UI/client + 9 ingest logic) + 12 api | see §6.17 | see §6.17 | region overlay + chip set (§6.17) |
| Stores + hooks + lib + analytics + config | 17 | 0 (+1 browser-native beforeunload dialog) | 17 | 0 (18 storage keys + 1 BroadcastChannel) |
| Glow up (§6.18) | 170 (8 of them in `export/pptx/look`) | see §6.18 | see §6.18 | for 17 topics 85 subjects, 51 sceneries, 51 kinds of icons and 51 borders; 5 heading lines, 4 looks (§6.18) |
| **Totals** | **222 (+§6.18)** | **674+ (+1 native dialog; +§6.16, §6.17)** | **~1,539+ (+§6.16, §6.17)** | **185+ (+§6.16, §6.17)** |

All of `apps/web/src/` is covered (test files excluded by rule) — the earlier `CommentsPanel`/`VersionPanel`/`ReadabilityPanel` gap was closed by the gap-fill pass.

---

## 4. Graph schema (legend)

### Node types

| Type | Meaning |
|---|---|
| `Route` | A path declared in `routes.tsx` (incl. redirects/aliases) |
| `Screen` | A page component rendered by a route (`pages/*.tsx`) |
| `Feature` | A user-facing capability grouping screens, components, stores, and APIs |
| `Component` | A reusable UI component (`components/`, `poster/`, `charts/`, …) |
| `UIElement` | One interactive element: button, link, tab, input, toggle, menu, modal, toast |
| `Copy` | A user-visible string (heading, label, helper, error, empty state) |
| `Graphic` | A visual asset: inline SVG, emoji/glyph, CSS decoration/overlay, image render site |
| `Store` | A zustand store (`stores/*.ts`) |
| `StorageKey` | A localStorage / sessionStorage key (or BroadcastChannel) the app reads/writes |
| `External` | Anything outside the SPA: Supabase table/RPC/bucket, Express `/api/*` or `/billing/*` endpoint, Stripe, OpenAI/Anthropic model, Vercel Analytics |

### Edge types

| Edge | Meaning |
|---|---|
| `navigates_to` | Link or programmatic `navigate()` between routes |
| `redirects_to` | Declarative `<Navigate>` redirect or alias route |
| `renders` | Screen/component mounts another component |
| `opens` | Element opens a modal/panel/sheet |
| `triggers` | Element triggers a store action, API call, or download |
| `reads` / `writes` | Component reads from / writes to a Store or StorageKey |
| `belongs_to` | Node is owned by a Feature |
| `guarded_by` | Route is wrapped in `AuthGuard` (redirects to `/auth` when no session) |

---

## 5. Master graph

All routes from `routes.tsx`. Auth gating via `AuthGuard` (`components/AuthGuard.tsx`) on `/dashboard`, `/profile`, `/admin/gallery` — these require a real account and bounce a session-less visitor to `/auth`. The editor route `/p/:posterId` instead uses `EnsureSession` (`components/EnsureSession.tsx`): it silently creates an ANONYMOUS session (`ensureSession`) so a logged-out visitor edits immediately with no signup (the no-auth editor, 2026-07-29). On `SIGNED_OUT` it re-bootstraps a fresh anonymous session (`resetEnsureSession` + `ensureSession`) rather than dead-ending. Global mounts in `App.tsx`: `RouteScrollManager`, `MobileNotice`, `AppRoutes`, `FeedbackModal`, `PublishFlow`, `SessionExpiredModal`, and the `Analytics` beacon unless the browser sends Global Privacy Control (record 24). There is no `ConsentNotice` component in the code (checked 2026-10-06: no file, no history).

**No-auth editor (2026-07-29):** logged-out "Editor" nav link, the Landing "Try as guest" hero, and the Pricing free-tier CTA all point at `/p/new` → `EnsureSession` mints an anonymous session behind it → `Editor.tsx` load-or-creates the user's OWN most recent poster (`loadMostRecentPoster` filters by `user_id`: the read policy also returns shared posters, fix 23) → edits autosave. An anonymous editor is prompted to secure their work to a permanent account only on EXPORT (`EditableExportButtons` gates `run()` on `plan.isGuest` → `SecureWorkModal reason="export"`) or on LEAVE (`useLeaveGuard` arms a `beforeunload` dialog when `isGuest && canUndo` — the live path, covering tab-close/refresh and the editor's `<a href>` exits; it also exposes a `requestLeave()` gate for a styled in-app-nav `SecureWorkModal reason="leave"`, but that has no caller yet — wiring it needs prop-drilling through the frozen `PosterEditor`, deferred). Conversion is in place via `lib/convertGuest.ts` (`convertGuestWithGoogle` → `linkIdentity`; `convertGuestWithEmail` → `updateUser`) — NEVER `signUp`, so the poster carries over. The same `PosterEditor` serves logged-in and anonymous users unchanged; a permanent user never sees either prompt.

```mermaid
flowchart LR
  subgraph Routes["Routes (routes.tsx)"]
    R_root["/"]
    R_about["/about"]
    R_why["/why-posters"]
    R_pricing["/pricing"]
    R_gal["/gallery"]
    R_galid["/gallery/:entryId"]
    R_priv["/privacy"]
    R_privfr["/privacy/fr"]
    R_cook["/cookies"]
    R_cookfr["/cookies/fr"]
    R_term["/terms"]
    R_termfr["/terms/fr"]
    R_cc["/chart-chooser"]
    R_p2p["/paper-to-poster"]
    R_p2s["/paper-to-slides"]
    R_pp["/plot-picker"]
    R_m2p["/manuscript-to-poster"]
    R_p2pr["/paper-to-present"]
    R_p2prn["/paper-to-presentation"]
    R_pchk["/presentation-checker"]
    R_dbg["/debug (dev only)"]
    R_auth["/auth"]
    R_billok["/billing/success"]
    R_billcx["/billing/cancel"]
    R_share["/s/:slug (redirect → / since fix 23)"]
    R_dash["/dashboard"]
    R_edit["/p/:posterId"]
    R_prof["/profile"]
    R_admin["/admin/gallery"]
    R_404["* (NotFound)"]
  end

  subgraph Screens["Screens (pages/)"]
    S_land["Landing"]
    S_about["About"]
    S_why["WhyPosters"]
    S_pricing["Pricing"]
    S_priv["Privacy"]
    S_privfr["PrivacyFr"]
    S_cook["Cookies"]
    S_cookfr["CookiesFr"]
    S_term["Terms"]
    S_termfr["TermsFr"]
    S_cc["ChartChooserPage"]
    S_p2p["PaperToPoster"]
    S_p2s["PaperToSlides"]
    S_pchk["PresentationChecker"]
    S_auth["Auth"]
    S_bill["BillingResult (outcome prop)"]
    S_share["Share (PosterEditor readOnly) — unrouted since fix 23"]
    S_home["Home (My Posters)"]
    S_editor["Editor (PosterEditor)"]
    S_prof["Profile"]
    S_admin["AdminGallery"]
    S_dbg["Debug"]
    S_404["NotFound"]
  end

  subgraph Global["Global mounts (App.tsx)"]
    G_fb["FeedbackModal :19"]
    G_pub["PublishFlow :20 (dead — gallery flag off)"]
    G_sess["SessionExpiredModal :21"]
    G_an["Analytics beacon :39-41 (not under GPC)"]
  end

  AG[["AuthGuard"]]
  ES[["EnsureSession"]]
  Stripe[["Stripe Checkout (external)"]]

  R_root --> S_land
  R_about --> S_about
  R_why --> S_why
  R_pricing --> S_pricing
  R_priv --> S_priv
  R_privfr --> S_privfr
  R_cook --> S_cook
  R_cookfr --> S_cookfr
  R_term --> S_term
  R_termfr --> S_termfr
  %% 2026-09-10: standalone plot picker deactivated — R_cc no longer reaches S_cc
  R_p2p --> S_p2p
  R_p2s --> S_p2s
  R_pchk --> S_pchk
  R_dbg --> S_dbg
  R_auth --> S_auth
  R_billok --> S_bill
  R_billcx --> S_bill
  %% 2026-09-30: sharing + comments deactivated (SHARING_ENABLED=false, fix 23) — R_share no longer reaches S_share
  R_404 --> S_404

  R_gal -.->|"redirects_to /"| R_root
  R_galid -.->|"redirects_to /"| R_root
  R_share -.->|"redirects_to / (deactivated)"| R_root
  %% 2026-09-10: manuscript pipelines + checker + standalone plot picker deactivated — every one of these lands on /
  R_cc -.->|"redirects_to / (deactivated)"| R_root
  R_pp -.->|"redirects_to / (alias of deactivated)"| R_root
  R_p2p -.->|"redirects_to / (deactivated)"| R_root
  R_p2s -.->|"redirects_to / (deactivated)"| R_root
  R_pchk -.->|"redirects_to / (deactivated)"| R_root
  R_m2p -.->|"redirects_to / (alias of deactivated)"| R_root
  R_p2pr -.->|"redirects_to / (alias of deactivated)"| R_root
  R_p2prn -.->|"redirects_to / (alias of deactivated)"| R_root

  R_dash --> AG --> S_home
  %% Corrected 2026-09-30: this edge said AuthGuard, stale since the no-auth editor (2026-07-29); it predates fix 23
  R_edit --> ES --> S_editor
  R_prof --> AG --> S_prof
  R_admin --> AG --> S_admin

  S_land -->|"signed-in: navigate /dashboard"| R_dash
  S_land -->|"Get started / Try as guest (?guest=1)"| R_auth
  S_auth -->|"all sign-in paths"| R_dash
  S_auth -->|"checkout plan intent: startCheckoutForPlan"| Stripe
  S_pricing -->|"Start free / Get the term / Get the pack"| R_auth
  S_bill -->|"Back to your posters"| R_dash
  S_bill -->|"Back to your poster (the checkout began on one)"| R_edit
  S_bill -->|"View plans / See plans"| R_pricing
  S_home -->|"poster card / new poster / duplicate"| R_edit
  S_prof -->|"Get a subscription"| R_pricing
  S_prof -->|"account deleted"| R_auth
  S_admin -->|"not admin"| R_dash
  S_editor -->|"duplicate confirm: /p/:newId"| R_edit
  S_editor -->|"Glow up save window: Get the term / Get the pack (§6.18)"| Stripe
  S_404 -->|"Back home"| R_dash

  AG -.->|"no session: navigate /auth"| R_auth
  G_pub -.->|"on success: navigate /gallery/:entryId (redirects to /)"| R_galid
```

**Route table** (path → component · lazy · gate):

| Path | Component | Lazy | Gate |
|---|---|---|---|
| `/` | `pages/Landing.tsx` | no | signed-in users auto-redirect to `/dashboard` |
| `/about` | `pages/About.tsx` | no | — |
| `/why-posters` | `pages/WhyPosters.tsx` | no | — |
| `/pricing` | `pages/Pricing.tsx` | no | — |
| `/tools/figure-readability` | `pages/FigureReadability.tsx` | yes | public, no session (LIVE 2026-09-11 — the one standalone tool; static SEO record + prerender + sitemap; §6.10) |
| `/plot-checker` | redirect → `/tools/figure-readability` | — | alias of the checker (vercel.json 308 + in-app `<Navigate replace>`) |
| `/gallery` | `<Navigate to="/" replace>` | — | gallery deactivated (`GALLERY_PUBLIC_ENABLED=false`) |
| `/gallery/:entryId` | `<Navigate to="/" replace>` | — | gallery deactivated |
| `/privacy` | `pages/Privacy.tsx` | no | — |
| `/privacy/fr` | `pages/PrivacyFr.tsx` | no | — |
| `/cookies` | `pages/Cookies.tsx` | no | — |
| `/cookies/fr` | `pages/CookiesFr.tsx` | no | — |
| `/terms` | `pages/Terms.tsx` | no | — |
| `/terms/fr` | `pages/TermsFr.tsx` | no | — |
| `/chart-chooser` | `<Navigate to="/" replace>` | — | **deactivated 2026-09-10** (see `routes.tsx` header); `pages/ChartChooser.tsx` kept, lazy import removed, vercel rewrite → `/` + noindex, static SEO record deleted (§6.10); `charts/*` stays live in the editor Figure tab |
| `/paper-to-poster` | `<Navigate to="/" replace>` | — | **deactivated 2026-09-10** (see `routes.tsx` header); `pages/PaperToPoster.tsx` kept, lazy import removed, vercel rewrite → `/` + noindex, static SEO record deleted (§6.12) |
| `/paper-to-slides` | `<Navigate to="/" replace>` | — | **deactivated 2026-09-10**; `pages/PaperToSlides.tsx` kept, lazy import removed, vercel rewrite → `/` + noindex, static SEO record deleted (§6.16) |
| `/plot-picker` | redirect → `/` | — | alias of the deactivated picker (vercel.json 308 → `/`, retargeted from `/chart-chooser`) |
| `/manuscript-to-poster` | redirect → `/` | — | alias of the deactivated flow (vercel.json 308 → `/`) |
| `/paper-to-present` | redirect → `/` | — | alias of the deactivated flow (vercel.json 308 → `/`) |
| `/paper-to-presentation` | redirect → `/` | — | alias of the deactivated flow (vercel.json 308 → `/`) |
| `/presentation-checker` | `<Navigate to="/" replace>` | — | **deactivated 2026-09-10**; `pages/PresentationChecker.tsx` kept, lazy import removed, existing rewrite + noindex kept, app SEO record deleted (§6.17) |
| `/debug` | `pages/Debug.tsx` | no | `import.meta.env.DEV` only, dropped from prod bundle |
| `/auth` | `pages/Auth.tsx` | no | — |
| `/billing/success` | `pages/BillingResult.tsx` (`outcome="success"`) | no | — |
| `/billing/cancel` | `pages/BillingResult.tsx` (`outcome="cancel"`) | no | — |
| `/s/:slug` | `<Navigate to="/" replace>` while `SHARING_ENABLED` is false (`routes.tsx:294`) | — | **deactivated 2026-09-30** with comments (owner decision, fix 23); `pages/Share.tsx` kept; `vercel.json` serves the app shell here, not `api/shell/share.ts`. Re-enabling needs the database hardening listed in `config/features.ts` |
| `/dashboard` | `pages/Home.tsx` | no | `AuthGuard` |
| `/p/:posterId` | `pages/Editor.tsx` | yes | `EnsureSession` + `EditorErrorBoundary` (anonymous-first — creates a guest session instead of bouncing). Opens only the signed-in user's own posters, and closes one when the signed-in user changes (fix 23) |
| `/profile` | `pages/Profile.tsx` | no | `AuthGuard` |
| `/admin/gallery` | `pages/AdminGallery.tsx` | yes | `AuthGuard` + in-page admin check |
| `*` | `pages/NotFound.tsx` | no | — |

---

## 6. Feature sections

One sub-section per feature area. Every file gets a sub-heading; under it the exhaustive `- [ ]` checklists (Elements / Copy / Graphics) with `file:line` refs and action/target notes, verbatim from the 2026-07-28 inventory.

---

### 6.1 App Shell & Routing & Consent

Root bootstrap, the route table, the dev-only debug page, and the 404 catch-all. (An always-on `ConsentNotice` was listed here; no such component exists in the code or its history, checked 2026-10-06 for record 24. The privacy notice is the Privacy and Cookies pages, §6.4.)

```mermaid
flowchart LR
  main["main.tsx"] -->|"installConsoleCapture + installInputModality + render"| App["App.tsx"]
  App -->|"mounts :18"| Routes["AppRoutes (routes.tsx)"]
  App -->|"mounts :19"| FB["FeedbackModal"]
  App -->|"mounts :20"| PF["PublishFlow (dead — flag off)"]
  App -->|"mounts :21"| SE["SessionExpiredModal"]
  App -->|"mounts :39-41 unless GPC"| AN["Analytics (beforeSend=redactUrl)"]
```

#### `App.tsx` — root shell: router + global modals + analytics

No elements, copy, or graphics of its own. Mount sites only:
- [ ] `<RouteScrollManager />` — `App.tsx:15` · `<MobileNotice />` — `App.tsx:17`
- [ ] `<AppRoutes />` — `App.tsx:18`
- [ ] `<FeedbackModal />` global modal — `App.tsx:19` (see §6.13)
- [ ] `<PublishFlow />` global modal — `App.tsx:20` (dead — `GALLERY_PUBLIC_ENABLED=false`, see §6.13, §10)
- [ ] `<SessionExpiredModal />` global modal — `App.tsx:21` (see §6.5)
- [ ] `<Analytics beforeSend={…redactUrl}>` Vercel Web Analytics — `App.tsx:39-41`, rendered only when `globalPrivacyControlOn()` is false (`analytics/globalPrivacyControl.ts`; record 24) (see §6.15)

#### `main.tsx` — React root bootstrap

No UI — logic only.
- [ ] Installs `installConsoleCapture()` — `main.tsx:10`
- [ ] Installs `installInputModality()` before anything renders — `main.tsx:14` (`lib/inputModality.ts`: the house focus ring for keyboard navigation only; plan item 20, record 20)
- [ ] Renders `<App />` in StrictMode — `main.tsx:21-25`

#### `routes.tsx` — route table + lazy-load fallback

Route inventory: see §5 master graph + route table. All inside `<Suspense>`; lazy chunks: Editor, Share, AdminGallery (ChartChooser + PaperToPoster lazy imports removed 2026-09-10 — deactivated).
- [ ] French routes (fix 26): `/fr` (Landing), `/about/fr`, `/why-posters/fr`, `/pricing/fr`, `/tools/figure-readability/fr` (lazy checker), `/auth/fr`, `/billing/success/fr`, `/billing/cancel/fr` — the same components as the English routes; the language comes from the URL (§6.2b)

**Copy**
- [ ] "Loading…" — LazyFallback text — `routes.tsx:101`

**Elements/Graphics** — none.

#### `pages/Debug.tsx` — /debug session inspector (DEV-only route; dropped from prod bundle)

**Elements**
- [ ] `← Home` — router link — `Debug.tsx:68` — `/`
- [ ] `supabase.auth.signOut()` — button — `Debug.tsx:123-132` — signs out, clears local session state
- [ ] `localStorage.clear() + reload` — button — `Debug.tsx:133-143` — clears local+session storage, reloads page

**Copy**
- [ ] "Debug" — h1 — `Debug.tsx:67`
- [ ] "Session" — section title — `Debug.tsx:73`; row keys: "signed in" ("YES"/"no"), "user id", "is anonymous", "email", "access token (first 24)", "expires at", "now (live)" — `Debug.tsx:74-88`
- [ ] "Browser" — section — `Debug.tsx:91`; row keys "route", "viewport", "user-agent" — `Debug.tsx:92-94`
- [ ] "localStorage (sb-*)" — section — `Debug.tsx:97`; "(no keys)" empty state — `Debug.tsx:99`
- [ ] "Auth events (live)" — section — `Debug.tsx:105`; "(no events yet)" — `Debug.tsx:107`; row template "{time} {event}" / "{userId8}…{ anon}" — `Debug.tsx:112-113`
- [ ] "Manual ops:" — label — `Debug.tsx:121`
- [ ] "This page is unlinked — reach it by typing /debug in the URL bar." — footer note — `Debug.tsx:145-148`

**Graphics** — none.

#### `pages/NotFound.tsx` — catch-all 404

**Elements**
- [ ] `Go to your posters` (« Aller à vos affiches ») — router link — `/dashboard`
- [ ] the language link — `LanguageLink` to the same address in the other language (`/x` ↔ `/x/fr`) (fix 26)

**Copy** (`i18n/notFound.ts`; an address ending in `/fr` is answered in French, head from `routes.json` app `/404/fr`)
- [ ] "404" — h1
- [ ] "Page not found." / « Page introuvable. » — para

**Graphics** — none.

---

### 6.2 Landing & Marketing Pages

Public marketing surface: `/`, `/about`, `/why-posters`. Signed-in users hitting `/` auto-redirect to `/dashboard`. Since 2026-10-29 no navigation links to `/why-posters` (`WHY_POSTERS_NAV_ENABLED = false`); the page is reached by its URL, from its French twin's language link and from search.

```mermaid
flowchart LR
  L["Landing /"] -->|"Get started"| A["/auth"]
  L -->|"Try as guest"| AG["/auth?guest=1"]
  %% ToolCard /paper-to-poster AND ToolCard /chart-chooser removed 2026-09-10 (deactivated); the section is BACK 2026-09-11 with one card
  L -->|"ToolCard Plot checker / feature-card link"| FR["/tools/figure-readability (§6.10)"]
  L -->|"signed-in auto-redirect"| D["/dashboard"]
  AB["About /about"] -->|"openFeedback bug/feature/other"| FB["FeedbackModal"]
  W["WhyPosters /why-posters"] -->|"Start a poster"| L
  W -->|"See how Postr works"| AB
```

#### `pages/Landing.tsx` — / marketing home (public; signed-in users auto-redirect to /dashboard)

**Elements**
- [ ] `Get started` — router link — `Landing.tsx:154-159` — `/auth`
- [ ] `Try as guest` — router link — `Landing.tsx:160-165` — `/auth?guest=1` (auto-triggers guest login)
- [ ] ~~`ToolCard` — router link — `/chart-chooser`~~ — removed 2026-09-10 (standalone plot picker deactivated); the `/paper-to-poster` card had gone the same day. The "Tools you can use on their own" section + `ToolCard` component were removed with it and **restored 2026-09-11** for the checker (below); the picker card goes back in FRONT of the checker card when the revamp ships
- [ ] `ToolCard` — router link — `Landing.tsx` — `/tools/figure-readability` — icon 🔍, title "Plot checker", body "Paste your R or Python plotting code and the size it will print at. See which labels fall below poster thresholds and copy the base_size fix.", cta "Check your figure →"; single card, `max-w-md mx-auto grid-cols-1`; section h2 "Tools you can use on their own", count-free intro "The parts of the poster workflow that work without an account, and without opening the editor."
- [ ] `Try it standalone.` — inline Link inside the "Figure readability" feature card — `Landing.tsx` — `/tools/figure-readability` (card body "Check chart labels at print size and copy the fix. Try it standalone." — ≤15 words, `toolDiscoverability.test.tsx`)

**Copy**
- [ ] "Built for researchers" — hero badge — `Landing.tsx:119`
- [ ] "Academic posters," + "without the hassle." — h1 — `Landing.tsx:126-127`
- [ ] "A poster editor that handles" + rotating slot + "so you can work on the science." — hero sentence — `Landing.tsx:146-151`; rotating phrases from `frictions` in `i18n/landing.ts` (rendered by `RotatingWord`, §6.13): "the fiddly block nudging" · "the text reflowing on you" · "the BibTeX reference formatting" · "the authors and affiliations" · "the figure font-size math" (record 29 took out "the conference size lookups", the hidden guidelines panel's, and turned "the BibTeX citation styles" into "the BibTeX reference formatting": references are set in APA 7)
- [ ] "Best on a laptop." + "The editor needs a bigger screen to drag blocks and see your poster at full size." — mobile notice (sm:hidden) — `Landing.tsx` (the trailing "The plot picker and figure checker work fine on a phone." sentence was cut 2026-09-10 — no standalone tool page is live)
- [ ] Feature cards (4, each title+body, ≤15 words per body — `toolDiscoverability.test.tsx`) — `Landing.tsx`, section "Core poster tools". The "Editable exports" card (🎞️) reads "Export an editable PowerPoint file. PowerPoint exports are paid." (`i18n/landing.ts`; fix 25, 2026-10-06: the LaTeX export is hidden, and the card says the export is paid; since fix 29, which hides import, it names the export alone). The other three cards were not re-extracted for fix 25.
- [ ] ~~"Tools you can use on their own" — h2~~ — section removed 2026-09-10 (all standalone tools deactivated)
- [ ] ~~"Figure tools that work without an account, and without opening the editor." — lede~~ — removed 2026-09-10 (was "Two parts of the poster workflow…" before the manuscript card went)
- [ ] ~~ToolCard props: "Paper to poster" / "Paste your manuscript or upload a .docx, answer a few short questions about what to emphasise, and download a poster draft as a PDF." / cta "Start from a paper" · "Plot picker" / "Paste a table or answer three short questions, and get ranked chart suggestions drawn as journal-style panels. Download any panel as SVG or PNG." / cta "Find your figure"~~ — removed 2026-09-10 (deactivated; kept here verbatim as the reactivation reference)
- [ ] JSON-LD description: "A web app for making academic conference posters, built for researchers and students." — `Landing.tsx:41-42`

**Graphics**
- [ ] Card emoji — `Landing.tsx` — 🎞️ on "Editable exports", ✍️ on "Writing guide"; the others were not re-extracted for fix 25 (the earlier six-card list with a "LaTeX source" card is gone)
- [ ] ~~"→" — text arrow appended to ToolCard cta~~ — removed 2026-09-10 with the ToolCard

#### `pages/About.tsx` — /about feature tour as vertical timeline + feedback CTA

**Elements**
- [ ] `support@resila.ai` — mailto link — `About.tsx:139-144` — opens mail client to support@resila.ai
- [ ] `Report a bug` — button — `About.tsx:195` — `openFeedback('bug')` (feedbackStore)
- [ ] `Suggest a feature` — button — `About.tsx:201` — `openFeedback('feature')`
- [ ] `Just say hi` — button — `About.tsx:207` — `openFeedback('other')`

**Copy**
- [ ] "Postr by Resila" — eyebrow — `About.tsx:124`
- [ ] "Everything you need" + "to ship a great poster." — h1 (two parts) — `About.tsx:127-128`
- [ ] "Postr is an opinionated poster editor built around one idea: constraint is a feature. Every default is tuned to produce something print-ready — you just fill in the science." — hero para — `About.tsx:131-133`
- [ ] "Built and maintained by Resila Technologies Inc. in Quebec, Canada. Questions or bug reports land at support@resila.ai." — para — `About.tsx:135-146`
- [ ] MILESTONES constant — `About.tsx:33-91` — 8 entries, each `{title, body}` rendered by `Card` at `About.tsx:311-314`:
  - [ ] "Start anywhere, save nothing" / "Anonymous session on first click — no sign-up wall. Every keystroke autosaves from before you've even named the poster. When you sign up later, your drafts follow you across devices without a single "export and re-import"." — `About.tsx:36-38`
  - [ ] "Templates tuned for conferences" / "Five layouts — three-column classic, billboard, sidebar + focus, and more. Discipline-appropriate palettes instead of freeform color pickers. APA, SfN, and ECNP size presets ship built-in so your dimensions are never a guess." — `About.tsx:42-44`
  - [ ] "Writing guidance, not a blank page" / "Each section comes with concrete prompts, word-count targets, and a built-in checklist from intro to conclusion. Rich text for emphasis, Greek-symbol shortcuts for STEM, and a reference manager with citation-style support." — `About.tsx:48-50`
  - [ ] "Figures readable from three feet" / "Paste your R or Python plotting code and Postr checks whether axis labels will actually be legible at print size. Out-of-bounds warnings catch layout slips. No more discovering typography problems at the FedEx counter." — `About.tsx:54-56`
  - [ ] "Start from the poster you already have" / "Already have a poster in PowerPoint, as a PDF, or as an image? Open it here and keep editing it, blocks and all — title, headings, body text and figures land where they were, each one still yours to move and rewrite." — `start-from-work` milestone — `About.tsx:63-66`. **Rewritten 2026-09-10** (paper-to-poster deactivated — see routes.tsx header): the manuscript sentence was dropped. Old copy, kept as the reactivation reference: ~~"Start from the work you already have" / "Paste a manuscript or drop a .docx and answer a few short questions about what to emphasise — you get a structured poster draft rather than a blank canvas. Already have a poster in PowerPoint? Open the .pptx here and keep editing it, blocks and all…"~~
  - [ ] "The right figure, drawn for print" / "Paste a table or answer three questions in the Figure tab and Postr ranks the chart forms that actually fit your data, drawn as journal-style panels with captions in methods voice. Pick several at once and insert them straight onto the poster." — `About.tsx` (rewritten 2026-09-10: names the editor's Figure tab instead of "the plot picker" and no longer promises SVG/PNG downloads — those lived on the deactivated standalone page)
  - [ ] "Borrow a look you like" / "Upload a poster you admire and Postr lifts its colours and type onto yours — the look, never the content. Print-safe clamping keeps the result legible on paper rather than only on screen." — `About.tsx:79-81`
  - [ ] "Iterate, export, print" / "Undo and redo up to 100 steps. Save a plain PDF for free. PDFs with Glow up are paid. PowerPoint exports are paid, and keep text, images and tables editable. Charts made in Postr are included as pictures." — `i18n/about.ts` `milestones` id `ship` (record 31; French « Les graphiques créés dans Postr y sont inclus sous forme d’images. »), rendered by `About.tsx` (the French entry: « Annulez et rétablissez jusqu’à 100 étapes. … »; the step count is `UNDO_HISTORY_LIMIT`, `stores/posterStore.ts:35`, pinned in both languages on the rendered page by `oneUndoHistory.test.tsx`; 50 before fix 12; the share-link sentence removed with sharing, fix 23; the LaTeX sentence removed with the LaTeX export, fix 25)
- [ ] "Shape what ships next" — eyebrow — `About.tsx:180`
- [ ] "Tell us what's missing." — h2 — `About.tsx:183`
- [ ] "Every bug report and feature request lands in the developer's queue. The loudest feedback wins the most attention — so if something's broken, missing, or could be better, say so." — para — `About.tsx:185-189`
- [ ] "{01}…{08}" — dynamic waypoint numbers `String(index + 1).padStart(2, '0')` — `About.tsx:268`

**Graphics**
- [ ] Dotted vertical road — CSS repeating-linear-gradient decoration, aria-hidden — `About.tsx:154-162` — behind timeline
- [ ] Waypoint marker — inline SVG, double circle + number text, aria-hidden — `About.tsx:248-270` — one per milestone
- [ ] Renders `PublicHeader`/`PublicFooter` (`About.tsx:119,214`) — §6.13. Note: old decorative line drawings (sun/mountain/squiggle) were removed per header comment — do not restore.

#### `pages/WhyPosters.tsx` — /why-posters editorial page

Live, but linked from no navigation since 2026-10-29 (`WHY_POSTERS_NAV_ENABLED = false`, `config/features.ts`): reachable by its URL, its French twin and search only.

**Elements**
- [ ] `Start a poster` — router link — `WhyPosters.tsx:206-211` — `/`
- [ ] `See how Postr works` — router link — `WhyPosters.tsx:212-217` — `/about`

**Copy**
- [ ] "Why poster sessions matter" — eyebrow — `WhyPosters.tsx:90`
- [ ] "A poster is a deadline" + "that teaches you to explain." — h1 — `WhyPosters.tsx:93-95`
- [ ] "Poster sessions have a reputation as the consolation prize of conference formats — what you get when your abstract does not make the talk list. That reading misses what the format is unusually good at. Standing next to your own work for two hours, explaining it over and over to people who did not choose it, builds a set of skills that outlast the conference." — lede — `WhyPosters.tsx:97-104`
- [ ] SKILLS constant — `WhyPosters.tsx:29-78` — 6 entries × (title / atTheSession / laterOn), rendered `:110-144`; numbers "{01}–{06}" — `:117`; repeated label "Where it shows up again" — `:137`:
  1. "Explaining your work at three lengths" (:31) 2. "Making an argument visually" (:40) 3. "Handling questions in real time" (:48) 4. "Reading an audience you did not choose" (:57) 5. "Deciding what the work is actually about" (:66) 6. "Starting conversations without an introduction" (:75) — bodies verbatim at `WhyPosters.tsx:33-77`
- [ ] "Getting the most out of one" — h2 — `WhyPosters.tsx:152`; list items (bold lead + body): "Write the one-line version first. If you cannot say what the poster claims in a sentence, the layout will not fix it." · "Rehearse out loud, standing up. Reading your own poster silently hides every sentence you cannot actually say." · "Plan for the question you are dreading. Someone will ask it. Having a real answer turns your weakest moment into a credible one." · "Leave room to point at things. A poster you can gesture across is easier to explain than one packed edge to edge." · "Bring a way to stay in touch. The conversation is the durable part, not the board." — `:155-188`
- [ ] "When you are ready to build one" — h2 — `WhyPosters.tsx:197`; "The skills above come from presenting, not from formatting. Postr exists so the formatting is not the hard part — real print sizes, authors and affiliations that stay in sync, and figures checked for legibility before you get to the print shop." — `:199-204`

**Graphics** — none.

---

### 6.2b French public pages (fix 26)

The public pages in English and French. Owner decision 2026-10-06; record `docs/fixes/26-french-public-pages.md`. The editor, dashboard and profile are English only.

```mermaid
flowchart LR
  URL["URL: /x or /x/fr (/fr for /)"] -->|"langFromPath"| L["useLang() — i18n/lang.ts"]
  L --> D["i18n/*.ts dictionaries (EN + FR, French typed with the English shape)"]
  D --> P["pages: Landing, About, WhyPosters, Pricing+PricingSection, Auth+PasswordStrength, BillingResult, NotFound, FigureReadability+PrintSizeFields+ReadabilityPanel"]
  D --> C["chrome: PublicHeader, PublicFooter, MobileNotice"]
  LL["components/LanguageLink.tsx"] -->|"counterpartPath (query + hash kept)"| URL
  R["seo/routes.json French records (fr-CA, fr_CA)"] --> H["head: useDocumentMeta + headTags.mjs (hreflang en / fr-CA / x-default)"]
  R --> PR["scripts/prerender.mjs (French heads, French fallback nav) + gen-sitemap.mjs"]
  A["/auth/fr"] -->|"createCheckout(sku, 'fr')"| API["apps/api billing.ts: locale fr-CA, /billing/*/fr"]
```

#### `i18n/lang.ts` — the two languages; no UI
- [ ] `Lang` (`'en' | 'fr'`), `Bilingual<T>`, `HTML_LANG` (`en`, `fr-CA`)
- [ ] `BILINGUAL_PATHS` — the English paths with a French twin (the public pages, `/auth`, `/billing/*`, the legal pages)
- [ ] `langFromPath`, `englishPath`, `localizedPath(path, lang)` (an English-only path is returned as it is), `counterpartPath(pathname, search, hash)`, `useLang()`, `formatNumber` (decimal comma in French)

#### `i18n/*.ts` — the dictionaries; no UI of their own
- [ ] `chrome.ts` (header, footer, phone notice, each language's own name), `landing.ts`, `about.ts` (with the code behind each milestone), `whyPosters.ts`, `pricing.ts` (tier cards: « 18,99 $ CA » « + taxes applicables »), `auth.ts` (plan labels, Terms line, password rules, the French lines for six Supabase error codes), `billing.ts`, `notFound.ts`, `figureReadability.ts` (page, size fields, preset names), `readability.ts` (the checker panel), `readabilityWarnings.ts` (engine row names and warnings in French), `dictionaries.ts` (the registry the parity test reads); the refund lines are `data/refundCopy.ts` `REFUND_LINES` (EN and FR)

#### `components/LanguageLink.tsx` — the « Français » / "English" link
- [ ] `<Link lang hrefLang>` to `counterpartPath`; renders nothing on an English-only page unless `to` is given (the 404). Mounted in PublicHeader (flat row `xl:`, phone menu last row), PublicFooter (`<nav aria-label="Language">` beside the copyright, only on a bilingual page), Auth's legal footer, BillingResult, NotFound

#### Head, prerender, routing
- [ ] `seo/routes.json` — static `/fr`, `/about/fr`, `/why-posters/fr`, `/pricing/fr`, `/tools/figure-readability/fr`; app `/auth/fr` (prerender), `/billing/success/fr`, `/billing/cancel/fr`, `/404/fr`
- [ ] `seo/siteMeta.ts` `alternatesFor`, `twinPath`, `notFoundMeta(lang)`; `PageMeta.alternates`
- [ ] `seo/useDocumentMeta.ts` — three hreflang slots (`en`, `fr-CA`, `x-default`), emptied on a page with none; `scripts/lib/headTags.mjs` mirrors it (`buildPageMeta(path, record, site, routes)`)
- [ ] `scripts/prerender.mjs` — French fallback nav (« Pages de Postr »), the twin linked once; 19 pages; `gen-sitemap.mjs` 16 URLs. Since 2026-10-29 the fallback nav leaves out `/why-posters` and `/why-posters/fr` while `WHY_POSTERS_NAV_ENABLED` is off (read from `config/features.ts`); both pages are still written and in the sitemap
- [ ] `vercel.json` — rewrites for `/billing/success/fr`, `/billing/cancel/fr`; `X-Robots-Tag: noindex` on `/auth/fr` (and `/billing/(.*)` already)
- [ ] `index.html` WebSite `inLanguage: ["en-US", "fr-CA"]`

#### Checkout in French
- [ ] `data/billing.ts createCheckout(sku, lang)` — sends `{ sku, lang: 'fr' }` from a French page, `{ sku }` otherwise; `data/checkoutIntent.ts startCheckoutForPlan(plan, owned, lang)`
- [ ] `apps/api/src/billing.ts` — `lang === 'fr'` → `locale: 'fr-CA'`, success/cancel `…/billing/success/fr`, `…/billing/cancel/fr`

#### Tests and instruments
- [ ] `src/__tests__/frenchPages.test.tsx`, `src/i18n/__tests__/dictionaries.test.ts`, `src/i18n/__tests__/readabilityWarnings.test.ts`, `src/pages/__tests__/FigureReadability.french.test.tsx`, `src/pages/__tests__/Auth.checkoutLocale.test.tsx`, `src/seo/__tests__/prerenderFrench.test.ts`, `apps/api/src/__tests__/billing.locale.test.ts`; `scripts/copy-claims-check.mjs` (L1–L3, W1, W2); `scripts/api-mutation-check.mjs`

---

### 6.3 Pricing & Billing

`/pricing` page, the Stripe checkout result landings, the 3-tier `PricingSection` + talk waitlist callout, the entitlement hook, and the client billing wrappers. Server side (`apps/api/src/billing.ts` + webhook) is mapped in §9.

```mermaid
flowchart LR
  P["Pricing /pricing"] -->|"renders :44"| PS["PricingSection"]
  PS -->|"Start free"| A1["/auth?guest=1"]
  PS -->|"Get the term"| A2["/auth?plan=term"]
  PS -->|"Get the pack"| A3["/auth?plan=pack"]
  PS -->|"refund terms (fine print)"| TRM["/terms#refunds"]
  PS -->|"Join the waitlist"| TW["talk_waitlist table (data/talkWaitlist.ts)"]
  A2 -->|"signed in: createCheckout term"| API["POST /billing/create-checkout"]
  A3 -->|"signed in: createCheckout pack"| API
  API -->|"redirect"| SC["Stripe Checkout"]
  SC -->|"success"| BS["/billing/success"]
  SC -->|"cancel"| BC["/billing/cancel"]
  BS --> SBR["BillingResult outcome=success"]
  BC --> SBR2["BillingResult outcome=cancel"]
  SBR -->|"Back to your posters"| D["/dashboard"]
  SBR -->|"View plans"| P
  SBR2 -->|"See plans"| P
  EEB["EditableExportButtons (Export tab)"] -->|"startCheckout term/pack"| API
  EEB -->|"reads entitlements"| UP["usePlan hook"]
  PROF["Profile Subscription section"] -->|"openBillingPortal"| PORTAL["POST /billing/portal"]
  PROF -->|"requestRefund term/pack"| REF["POST /billing/refund"]
  API -->|"409 already_subscribed (term holder)"| EEB
  REF -->|"term: cancels the Stripe sub NOW, plan→free"| PROF
```

**Lifecycle guards — added 2026-09-11 (lifecycle audit, `docs/plans/2026-09-10-lifecycle-evaluation.md`).** The paid path is now guarded server-side; the client mirrors each rule:

- **P0-1 term refund cancels the subscription.** `POST /billing/refund` (`apps/api/src/billing.ts` refundTerm → `billing/termCancel.ts` `cancelSubscriptionImmediately`, `prorate:false`) cancels the Stripe subscription immediately, and `billing/refundLedger.ts` calls the database function `record_refund`, which writes the refund down and sets `plan='free', plan_expires_at=now(), subscription_status='canceled'` in one transaction (the sub id is kept for reconciliation). The response carries `subscription_cancelled: true`; `data/billing.ts requestRefund` returns `{ amountCents, subscriptionCancelled }` and `profile/SubscriptionPanel.tsx` shows "Refunded CA$… — … Your term has been cancelled, so its PDFs with Glow up and unlimited PowerPoint exports have ended." then `plan.refresh()`es into the free state.
- **Refund rule (owner decision, 2026-09-11): no refund after ANY paid export — both SKUs.** Term: `termRefundEligible` — within 14 days of the last charge (the time its invoice was paid) AND `last_paid_export_at` not since it; the window stays because the Terms state it. While Stripe is asked, paid exports wait (`billing/refundHold.ts`, `users.exports_held_until`; since 2026-12-24). Pack: `billing/packRefund.ts packRefundEligible` — eligible only while `users.export_credits` still covers the total `credits_granted` of the buyer's unrefunded `billing_fulfilled_sessions` (one pack → `export_credits = 3`); then the MOST RECENT unrefunded pack is refunded in FULL (`refunds.create({ payment_intent })`, no `amount`, key `pack-refund:{session_id}`), ledgered `kind='pack', credits_revoked = credits_granted, session_id`, and exactly that pack's credits are revoked (`record_refund`). Any consumed credit → `409 already_used` (no Stripe call, no ledger row). The per-unused-credit CA$3.33 proration (`packRefundAmountCents`) is gone; `billing/constants.ts packCreditsForRefundAmount` survives only so `refundReconcile.ts` can attribute an EXTERNAL partial refund to credits (external refunds are reconciled, not gated). Client: `profile/SubscriptionPanel.tsx` button "Refund export pack" + "A pack is refundable in full only while none of your export credits has been used. Refunding removes its 3 credits from your account."; `already_used` is mapped per kind (term: "This term isn’t refundable once you’ve taken a paid export: a PDF saved with Glow up or a PowerPoint file."; pack: "This pack isn’t refundable once an export credit has been used, not even in part."); `no_unused_credits` is no longer emitted. Terms §7.2 EN/FR restated (`LAST_UPDATED` bumped to 2026-09-11).
- **Refund rule in front of the buyer BEFORE purchase (owner rule, 2026-09-11).** One wording source, `data/refundCopy.ts`: `REFUND_LINE.term` "Full refund within 14 days of a charge, before any Glow up or PowerPoint export.", `REFUND_LINE.pack` "Full refund until you use an export credit. No refund after, even in part.", `REFUND_LINE_BOTH` "Term: full refund within 14 days of a charge, before any Glow up or PowerPoint export. Pack: full refund until you use an export credit, none after, even in part." (the PowerPoint paywall and the Glow up save window, which offer both CTAs), `ACCESS_NOW_LINE` (the box both of them have a buyer tick), `REFUND_TERMS_PATH` = `/terms#refunds`, `refundLineFor(plan)` (null for the dormant review SKUs) — numbers/conditions mirror Terms §7.2 + `SubscriptionPanel`. Surfaces: `PricingSection` (`PricingTier.refund` rendered right under each paid CTA — `:229`, kept for an active term holder — plus the section fine print "A term is refundable in full within 14 days of a charge if you haven’t taken a paid export: a PDF saved with Glow up or a PowerPoint file. A pack is refundable in full until you use an export credit. Full details in the refund terms." → `/terms#refunds`, `:156-160`), `EditableExportButtons` paywall (`REFUND_LINE_BOTH` directly above the buy buttons, `:353`), `Auth` `?plan=` banner (`refundLineFor(checkoutPlan)` under the plan label, `:451`), and the `/pricing` crawler copy (`seo/routes.json`). **Stripe-hosted page: none** — `custom_text.submit` is refused together with `managed_payments` (sandbox 2026-09-11, `StripeInvalidRequestError` "You cannot use custom_text with Managed Payments."), and `consent_collection.terms_of_service='required'` is refused with AND without MoR until a Terms URL is set in Dashboard → Public business details (not enabled in code; `billing.guard.test.ts` pins both absent). Tests: `PricingSection.test.tsx`, `EditableExportButtons.credits.test.tsx`, `Auth.audit.test.tsx`, `siteMeta.test.ts`.
- **P0-2 one term per user.** `POST /billing/create-checkout` refuses `sku:'term'` with `409 already_subscribed` when `billing/subscriptionGuard.ts hasActiveTerm(row)` — `plan='term'` with a future expiry, OR a live `subscription_status` (active/trialing/past_due) whose `plan_expires_at` is absent or still in the future (a status stuck past a lapsed expiry is logged, not enforced, so a missed terminal webhook can never dead-end a repurchase). Checkout passes the stored `stripe_customer_id` as `customer` (one Stripe customer per account — partial unique index `users_stripe_customer_id_unique_idx`, `20260911000100`). Client: `data/billing.ts` throws `AlreadySubscribedError`; `EditableExportButtons.startCheckout` and `Auth.proceedToCheckout` re-read the plan (`usePlan().refresh()` resolves the fresh snapshot) and show "You already have an active term — PowerPoint export is unlocked…" ONLY when the fresh row agrees, else the generic failure; `PricingSection` / `/auth?plan=term` hide the term CTA when `hasActiveTerm`.
- **P0-2 subscription-id-scoped webhooks.** `handleSubscriptionChange` revokes only when the event's sub id IS the stored one (`canRevokeTerm`); `advanceTermAccess` re-grants the same sub unless its stored status is irreversibly terminal (`canceled` / `incomplete_expired` — `unpaid` is recoverable: paying the dunning invoice re-activates the SAME sub), refuses a DIFFERENT sub while the stored one is live (duplicate term, operator-logged), and logs a refused `skip_terminal`.
- **P0-3 deleted accounts.** `POST /account/delete` (`apps/api/src/account.ts`, client `data/account.ts` + `profile/accountDeletion.ts`) cancels every live sub, deletes the Stripe customer, removes Storage objects (`storageCleanup.ts`), writes `public.account_deletions`, THEN `auth.admin.deleteUser`. Nothing is deleted client-side first. A later webhook resolving that user id (`billing/termRow.ts readTermRow`) is acknowledged (200, no write) when an `account_deletions` row exists, and is an operator-visible 500 (`UserRowMissingError`) when none does — a genuine orphan.
- **H-8 live credit balance.** `POST /billing/consume-credit` answers the remaining balance (`409 no_credit` at zero → `NoExportCreditError`; `409 refund_running` while a refund is being asked for → `RefundRunningError`); `usePlan().applyCredits()` folds it in so the "N exports left" hint and the paywall track it.
- **A purchase on its way (2026-12-24, `docs/bugs/2026-12-24-prices-again-after-a-payment.md`).** Stripe sends the buyer back before its message has reached the API. `data/purchase.ts` notes in `postr.purchase` what the account held when a checkout opened (`noteCheckout`: the Glow up save window, the PowerPoint box, `startCheckoutForPlan`) and that it was paid (`notePayment`, `/billing/success`). `hooks/purchaseFollower.ts` follows the note with one reader per page: every 3 s at first, rarer later, for an hour at most, in every open tab. Meanwhile `usePlan().purchaseOnItsWay` is true: the save window, the Export tab, the Glow up panel, `/pricing` and the success page say so in place of their prices, and `/auth?plan=…` leads to `/billing/success` in place of a second checkout.
- **H-10 / H-11 Basil payloads.** `billing/invoicePayments.ts`: invoice → PaymentIntent via `latest_invoice.payments` (expanded 2 levels — `…payments.data.payment.payment_intent` is 5 levels and the API refuses it, sandbox-verified) with `invoicePayments.list({ invoice })` as the second chance; invoice → subscription via `parent.subscription_details.subscription` (so `handleInvoicePaid` renewals resolve on the pinned version — the legacy top-level `subscription` is absent there); PaymentIntent → invoice via `invoicePayments.list({ payment })`. `billing/refundReconcile.ts` handles `charge.refunded` + `refund.created` + `refund.updated` (**the webhook endpoint must have the two `refund.*` events enabled — dashboard item, unverified from code**): a substantially full (≥95%) term refund cancels the sub like P0-1; a PARTIAL term refund (a goodwill CA$5) is logged and revokes nothing; an unattributable refund revokes nothing. Ledger `billing_refunds` is the idempotency gate.
- **A disputed payment pauses what it bought (owner's rule, 2026-12-24).** The webhook hands every `charge.dispute.*` event to `billing/disputes.ts handleDispute`, and the status on the dispute decides. An inquiry (`warning_*`) leaves everything as it is. A dispute that opens, or is lost, pauses the purchase behind the payment: a term ends and its subscription is cancelled at Stripe; of a pack, the credits that are left go and the posters its spent credits unlocked lock again. A won dispute gives exactly that back, a term with the time it had left and without a renewal. `record_dispute` (database) does both in one transaction and reaches the same end in every order of events. `billing/purchaseOfPayment.ts` finds the purchase behind a payment, for a dispute and for a refund made at Stripe: a pack by our own record of its checkout, a term while the period that was paid runs. `take_from_pack` (database) takes a pack back for both. A term bought meanwhile stays on record, and the later of the two ends counts, also when a subscription ends (`end_subscription`). `packRefund.ts` passes over a paused pack, so a second, untouched pack can still be refunded. The payment of a term period that is over, a payment of a former subscription and an unknown payment are logged for the operator. **The webhook endpoint must have `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed` and `charge.dispute.funds_reinstated` enabled** (dashboard item; whether they reach us under Managed Payments is unverified).
- Shared clients: `apps/api/src/stripeClient.ts` (the ONE Stripe factory + `STRIPE_API_VERSION` pin, used by billing.ts and account.ts) and `apps/api/src/supabaseAdmin.ts` (service_role client for both).

#### `pages/Pricing.tsx` — /pricing standalone page

**Elements** — none of its own; renders `PublicHeader` (:26), `PricingSection` (:44 — tier cards/CTAs live there, below), `PublicFooter` (:46).

**Copy**
- [ ] "Pricing" — eyebrow — `Pricing.tsx:30`
- [ ] "Free to build." + "Pay only to take it further." — h1 — `Pricing.tsx:33-35`
- [ ] "Build and print free. Pay to save a PDF with Glow up, our one-click design by topic, or an editable PowerPoint file." — lede — `i18n/pricing.ts`, rendered by `Pricing.tsx` (Glow up, 2026-12-24)

**Graphics** — none.

#### `pages/BillingResult.tsx` — /billing/success + /billing/cancel Stripe landings (one file, `outcome` prop)

**Elements**
- [ ] `Back to your posters` — button — `BillingResult.tsx:86-92` — `navigate('/dashboard')` (success)
- [ ] `View plans` — router link — `BillingResult.tsx:94-99` — `/pricing` (success)
- [ ] `Go back` — button — `BillingResult.tsx`, `Cancelled` — `window.history.back()` (cancel)
- [ ] `See plans` — router link — `BillingResult.tsx:121-126` — `/pricing` (cancel)

**Copy**
- [ ] "Checkout complete" — success h1 — `i18n/billing.ts`
- [ ] "Your term is active. Editable PowerPoint exports and PDFs with Glow up are unlocked, with no visible Postr marks." — status para — `i18n/billing.ts` (Glow up, 2026-12-24)
- [ ] "You have {n} export credit{s} to use whenever. One credit unlocks a poster’s PDF with Glow up for good, or saves one PowerPoint file. Credits never expire." — status para — `i18n/billing.ts` (Glow up, 2026-12-24)
- [ ] "Back to your poster" — the main button on both pages when the checkout began on a poster, in place of "Back to your posters" (success) and "Go back" (cancel): both result pages carry its id (`?poster=`, `createCheckout(sku, lang, posterId)`) (Glow up, 2026-12-24)
- [ ] "Your purchase is on its way. It shows here as soon as Stripe confirms the payment." — status para until the account shows it — `i18n/billing.ts onItsWay`; the save window (`glowup/save/CheckingLine.tsx OnItsWayLine`) and the Export tab show the same sentence (2026-12-24)
- [ ] "Checking your account for the purchase." — status para while the account is read — `i18n/billing.ts`
- [ ] "Your purchase hasn’t reached your account yet. It appears once Stripe confirms the payment. Check your profile page to see it." — status para after 6 s, in a browser that stores nothing — `i18n/billing.ts`
- [ ] "Checkout cancelled" — cancel h1 — `BillingResult.tsx:109`
- [ ] "No charge was made. Your poster is exactly as you left it — you can keep editing for free, or pick up checkout again anytime." — cancel para — `BillingResult.tsx:110-113`

**Graphics**
- [ ] Green checkmark — inline-svg in tinted circle, aria-hidden — `BillingResult.tsx:62-70` — success only

#### `components/PricingSection.tsx` — 3-tier pricing comparison (on /pricing); talk-waitlist callout DEACTIVATED 2026-09-10

(`TalkWaitlistCallout` is not its own file — it's an exported-but-unmounted component of `PricingSection.tsx`. Since 2026-09-10 it is no longer rendered under the tier grid; the function, `data/talkWaitlist.ts` and the `talk_waitlist` table remain. The waitlist bullets below are kept as the reactivation reference.)

**Elements**
- [ ] `Start free` — Link (rendered `:193`) — `/auth?guest=1` (constant `:72`)
- [ ] `Get the term` — Link — `/auth?plan=term` (constant `:90`)
- [ ] `Get the pack` — Link — `/auth?plan=pack` (constant `:110`)
- [ ] `refund terms` — Link — `/terms#refunds` (`REFUND_TERMS_PATH`) — section fine print — `PricingSection.tsx:160`
- [ ] ~~`Join the waitlist` / `Sign in to join the waitlist` / `Joining…` — button — `joinTalkWaitlist()` (`@/data/talkWaitlist`) or navigate `/auth?next=/pricing` when signed out~~ — **not rendered since 2026-09-10** (callout unmounted)

**Copy**
- [ ] "Choose your export access" — H2 (`sectionTitle`) — `i18n/pricing.ts`
- [ ] ~~"Simple pricing, no surprises", a sub line, a tagline in each card, and "Which should I pick?" under the grid~~ — gone from the component; each line of the cards below is in `i18n/pricing.ts` (read again 2026-12-24)
- [ ] "Free" / "$0" / "always" — tier 1 name/price/cadence — `i18n/pricing.ts`
- [ ] "For posters you print or present." — tier 1 forWho — `i18n/pricing.ts`
- [ ] "Unlimited editing with every design tool, and Glow up free to try." / "Plain print-ready PDF, saved from your browser." — tier 1 features; "The plain PDF carries small “made with postr.sh” marks." — tier 1 condition — `i18n/pricing.ts` (Glow up, 2026-12-24)
- [ ] "Term" / "CA$18.99" / "every 4 months" / "+ applicable taxes" — tier 2 name, price, cadence and tax note (`PricingTier.taxNote`, rendered right under the price; fix 25: Stripe prices are before tax) — `PRICING_TIERS`
- [ ] "Renews every four months. Cancel anytime." — tier 2 condition — `i18n/pricing.ts`
- [ ] "PDFs with Glow up for every poster, with no visible Postr marks." / "Editable PowerPoint files, Glow up included, with no visible Postr marks." — tier 2 features; "For unlimited Glow up PDFs and PowerPoint files while your term runs." — tier 2 forWho — `i18n/pricing.ts` (Glow up, 2026-12-24)
- [ ] "Export pack" / "CA$9.99" / "one-time · 3 credits" / "+ applicable taxes" — tier 3 name, price, cadence and tax note — `i18n/pricing.ts` (Glow up, 2026-12-24)
- [ ] "One-time purchase. Credits never expire." — tier 3 condition — `i18n/pricing.ts`
- [ ] "1 credit unlocks one poster’s PDF with Glow up for good." / "Or 1 credit saves one PowerPoint file, Glow up included." — tier 3 features; "For a few posters with no visible Postr marks and no subscription." — tier 3 forWho — `i18n/pricing.ts` (Glow up, 2026-12-24)
- [ ] "Recommended" — featured badge — `PricingSection.tsx:177`
- [ ] "Full refund within 14 days of a charge, before any Glow up or PowerPoint export." — term card refund line, right under the CTA (`PricingTier.refund`, `data/refundCopy.ts REFUND_LINE.term`) — `PricingSection.tsx:107` / rendered `:229` (2026-09-11)
- [ ] "Full refund until you use an export credit. No refund after, even in part." — pack card refund line — `PricingSection.tsx:122` / rendered `:229` (2026-09-11)
- [ ] "A term is refundable in full within 14 days of a charge if you haven’t taken a paid export: a PDF saved with Glow up or a PowerPoint file. A pack is refundable in full until you use an export credit. Full details in the refund terms." — section fine print under the grid ("refund terms" links `/terms#refunds`) — `PricingSection.tsx:156-160` (2026-09-11)
- [ ] "Coming soon" — badge — `PricingSection.tsx:182` (**dead**: no tier currently sets `comingSoon`; clock-icon variant at `:223-227` equally unreachable)
- [ ] "Your purchase is on its way. It appears in your account as soon as Stripe confirms the payment." — in place of the CTA on the term and the pack card while `usePlan().purchaseOnItsWay` — `i18n/pricing.ts onItsWay` (2026-12-24)
- [ ] "Coming soon" — waitlist eyebrow — `PricingSection.tsx:285`
- [ ] "Turn a paper into a conference talk" — waitlist heading — `PricingSection.tsx:288`
- [ ] "We're building paper-to-talk generation next. Want to know the moment it lands?" — waitlist body — `PricingSection.tsx:290-293`
- [ ] "✓ You're on the list — we'll email you when talks are ready." — joined state — `PricingSection.tsx:295-297`

**Graphics**
- [ ] check polyline SVG — inline-svg — `PricingSection.tsx:211-231` — feature bullets (clock-circle variant for `comingSoon`, currently dead)

#### `hooks/usePlan.ts` — billing entitlement reader (term / credits / canExport / isGuest / subscriptionStatus / purchaseOnItsWay)

No UI itself. Consumers: `poster/sidebar/EditableExportButtons.tsx` (export-button unlock + paywall), `pages/Profile.tsx`, `pages/BillingResult.tsx`, `pages/Auth.tsx` (the `?plan=term` resume waits for it and skips checkout for a term holder), and since Glow up `glowup/save/usePaidAccess.ts` and `glowup/panel/usePlanLine.ts`. `canExport` is about PowerPoint: anybody with an unspent credit has it. What pays for a PDF with Glow up is `hasActiveTerm`, or this poster's own unlock (`data/glowUp.ts isGlowUpUnlocked`). The two are separate: a PowerPoint file takes one credit with or without a look in it, also when that poster's PDF is unlocked. Drives watermark removal + paywall routing (guests → account creation, not Stripe — `:36-40`). Exposes `refresh()` (re-reads the row, resolves the fresh `PlanSnapshot`) and `applyCredits(n)` (H-8) since 2026-09-11.
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `data/billing.ts` — billing API wrappers — no UI, logic only

**Copy**
- [ ] "checkout session returned no url" — thrown error — `billing.ts:21`
- [ ] "https://link.com" — `LINK_MANAGE_URL`, subscription-management fallback navigated to by callers — `billing.ts:67`

Calls (`postJson`, §6.14 `lib/apiClient.ts`): `/billing/create-checkout` (:17; its third argument, the poster the person comes back to, is Glow up's), `/billing/consume-credit` (:33), `/billing/mark-export` (:46; a term holder's PDF with Glow up calls it too), `/billing/refund` (:59), `/billing/portal` — see §9. `data/glowUp.ts` calls `/billing/glow-up/unlock` and reads `glow_up_unlocks` (§6.18). Typed errors (2026-09-11): `AlreadySubscribedError` (409 `already_subscribed` from create-checkout) `NoExportCreditError` (409 `no_credit` from consume-credit) and `RefundRunningError` (409 `refund_running` from consume-credit and mark-export); `requestRefund` returns `{ amountCents, subscriptionCancelled }`.

#### `data/refundCopy.ts` — pre-purchase refund lines — no UI, constants only (2026-09-11)

**Copy** (rendered by `PricingSection`, `EditableExportButtons`, `Auth`, the Glow up save window — see the §6.3 "Refund rule in front of the buyer" bullet)
- [ ] "Full refund within 14 days of a charge, before any Glow up or PowerPoint export." — `REFUND_LINE.term`
- [ ] "Full refund until you use an export credit. No refund after, even in part." — `REFUND_LINE.pack`
- [ ] "Term: full refund within 14 days of a charge, before any Glow up or PowerPoint export. Pack: full refund until you use an export credit, none after, even in part." — `REFUND_LINE_BOTH`
- [ ] "I want access right away and understand I lose my 14-day refund right once I take a paid export or use a credit." — `ACCESS_NOW_LINE`, the box to tick before the buy buttons in the editor
- [ ] `/terms#refunds` — `REFUND_TERMS_PATH`

#### `data/checkoutIntent.ts` — checkout-plan stash across auth detour — no UI, logic only

Storage: sessionStorage `postr.checkoutIntent` (const `:23`; write `:40`, read `:49`, remove `:58`) — see §8.

#### `data/talkWaitlist.ts` — talk waitlist join/check — no UI, logic only

Writes to Supabase table `talk_waitlist` (§9). Its only caller, `TalkWaitlistCallout` in `PricingSection.tsx`, is no longer mounted (deactivated 2026-09-10) — dormant data layer, kept like `data/gallery.ts`.

---

### 6.4 Legal Pages EN/FR

Six legal pages: Privacy, Cookies, Terms, each in EN + FR (Quebec French), kept sentence for sentence. EN pages link to their FR variant (`Français`), FR pages back (`English`); FR cross-links target the FR pages (`/privacy/fr`, `/cookies/fr`, `/terms/fr#refunds`). Rewritten for record 24 (`docs/fixes/24-legal-canada-law25.md`, owner decisions 2026-10-06): Canada first (Quebec's Law 25 and PIPEDA), then the EU/UK GDPR and US state law; Resila Technologies Inc. "incorporated in Quebec"; the person in charge published as a ROLE ("Person in charge of the protection of personal information (Privacy Officer), Resila Technologies Inc." / « Responsable de la protection des renseignements personnels, Resila Technologies Inc. »), never a name or "President"; every data flow read from the code (file references in `docs/legal/quebec-law-25.md`). Shared presentational components `SectionHeading/SubHeading/Body/List/Table/CalloutBox` are duplicated per page.

**Contracts (tests):** `pages/__tests__/legalPagesContent.test.tsx` renders all six pages and checks every element the decisions require (Law 25 list, rights table with "how to use it", Vercel/Render/Supabase first among recipients, GPC, Google Fonts, Terms: before tax, cancellation at period end, unused-term refund, PowerPoint as the editable export, the Quebec consumer's own court, no arbitration/class-action waiver), that nothing dropped is stated (LaTeX, SCCs, a region, a DPO, a CCPA-applies claim), that no page names a President, and that EN and FR have the same shape (h2, h3, li, tr, callouts, ids). Since review round 2 it also checks page counting is not listed as a private default, what Vercel may record from a page view, Canada's adequacy and the safeguard request (no safeguard claimed), portability as the law gives it, the s. 19.1 statement right before each Quebec-inapplicable Terms clause (in bold), and Quebec French usage on the three FR pages. `pages/__tests__/cookiesStorageInventory.test.ts` pins the Cookies table to the code's storage writers and the GPC claim to the code that reads GPC.

```mermaid
flowchart LR
  P["/privacy Privacy"] <-->|"Français / English"| PF["/privacy/fr PrivacyFr"]
  C["/cookies Cookies"] <-->|"Français / English"| CF["/cookies/fr CookiesFr"]
  T["/terms Terms"] <-->|"Français / English"| TF["/terms/fr TermsFr"]
  C -->|"Privacy Policy"| P
  CF -->|"Politique de confidentialité"| PF
  T -->|"Privacy Policy"| P
  TF -->|"Politique de confidentialité"| PF
  P -->|"Cookies Policy · Terms of Service (#refunds) · Profile page"| C
  PF -->|"Politique relative aux témoins · Conditions (#refunds)"| CF
  AU["Auth Terms line (both modes)"] -->|"Terms · Privacy · Conditions · Politique"| T
  EEB["EditableExportButtons paywall"] -->|"Refund terms"| TR["/terms#refunds"]
```

#### `pages/Privacy.tsx` — /privacy (EN) · `pages/PrivacyFr.tsx` — /privacy/fr (FR)

`LAST_UPDATED` `Privacy.tsx:32` ('December 24, 2026') · `PrivacyFr.tsx:21` ('24 décembre 2026'). The FR page's label is « Juridique » (`PrivacyFr.tsx:34`). An intro paragraph (`:54-64`; Law 25 + PIPEDA first; sections 15–16 for EU/UK and US), then 18 sections (EN line · FR line):
- [ ] §1 Who is responsible — Resila, incorporated in Quebec; callout with the Privacy Officer role + mailto — `:66` · `:58`
- [ ] §2 What we collect, and how — table When / What / How, and is it needed? (10 rows: every visit, page counting, guest account, sign-up, profile details (browser only), posters, the four language-model features, buying a plan, feedback (console log only if ticked), technical records) + sensitive-data paragraph — `:88` · `:80`
- [ ] §3 Why we use it — table Purpose / Information used (FR « Finalité »; 9 rows) + no sale, no ads, no training — `:155` · `:149`
- [ ] §4 Who receives your information — table Provider / What it does / What it receives, and when: **Vercel, Render, Supabase first**, then Anthropic, Stripe, Google (sign-in, Fonts, logo-picker icons), Wikimedia Foundation (FR « Fondation Wikimedia »); Staples mail draft; legal requests; Sharing callout (gallery retract → `/profile`) — `:178` · `:174`
- [ ] §5 Information communicated outside Quebec — "United States or other countries", no region, no contract claim — `:249` · `:246`
- [ ] §6 Page counting, cookies and browser storage — Vercel Web Analytics only (what a beacon carries, MEASURED on production; what Vercel's documentation says it may record from it: an approximate location (country, region, city), device type, operating system, browser; review round 2); how to object (GPC → not loaded; or email); Google Fonts (IP + user agent, editor only); browser storage → `/cookies` — `:260` · `:258`
- [ ] §7 Language-model features, profiling and automated decisions — the 4 Anthropic features; the plot checker sends code nowhere; apart from the approximate location Vercel derives from each page view, no technology that identifies, locates or profiles (GPC turns page counting off); the refund button as the one automated decision, with human review by email (→ `/terms#refunds`) — `:305` · `:309`
- [ ] §8 Privacy by default — 5 defaults (emails off, console log unticked, profile in browser, nothing published, nothing to the model until used), then the two things that do not start at the most private choice: page counting, on by default (off under GPC), and the attachment box — `:344` · `:353`
- [ ] §9 How long we keep it, and how it is destroyed — 11-row retention table (no period the code does not enforce) + destruction — `:363` · `:374`
- [ ] §10 Your rights in Canada and Quebec — how to write (guest: the id from "Download my data"), 30-day written reply, free; table Right / What it means / How to use it in Postr today (Access, Rectification, Withdrawal of consent, Deletion, De-indexation, Portability (to a person or body the law authorizes, s. 27), Explanation of an automated decision, Complaint → CAI / OPC) + account-deletion consequences — `:409` · `:421`
- [ ] §11 How we govern personal information — roles and responsibilities, life cycle, complaints process — `:472` · `:486`
- [ ] §12 Confidentiality incidents — register; notice to the CAI and the people affected on a risk of serious injury; OPC under PIPEDA — `:503` · `:521`
- [ ] §13 Security · §14 Children (16) — `:513`, `:524` · `:533`, `:545`
- [ ] §15 If you are in the EU or the UK — legal bases table (8 rows; FR citations « art. 6, par. 1, point b) »), restriction, portability to another organization (art. 20(2)), supervisory authority; transfers: Canada's adequacy for organizations subject to PIPEDA, the US only for Data Privacy Framework companies, write to learn whether a decision or safeguard covers a provider (none claimed); Art. 21 objection callout — `:532` · `:554`
- [ ] §16 If you are in the United States — no sale/sharing for cross-context ads, GPC, state rights — `:580` · `:609`
- [ ] §17 Changes · §18 Contact — `:590`, `:598` · `:620`, `:630`

**Elements:** `Français`/`English` (`Privacy.tsx:47` · `PrivacyFr.tsx:36`); mailto `support@resila.ai` ×5 (EN `:80,413,494,574,602` · FR `:72,425,511,602,635`); `Profile page` → `/profile` (`:242` · `:239`); `Cookies Policy` → `/cookies` (`:299`) · `/cookies/fr` (`:303`); `Terms of Service` → `/terms#refunds` (`:336`) · `/terms/fr#refunds` (`:345`). **Graphics** — none.

#### `pages/Cookies.tsx` — /cookies (EN) · `pages/CookiesFr.tsx` — /cookies/fr (FR)

`LAST_UPDATED` `Cookies.tsx:42` · `CookiesFr.tsx:16`. Nine sections: §1 Scope (→ `/privacy` · `/privacy/fr`), §2 What cookies are, §3 What Postr uses today (callout: Vercel Web Analytics only, not loaded under GPC; the storage table, one row per key family, lifetimes as the code sets them, account deletion clearing every Postr entry in the browser that deletes, the welcome marker only for that account; the lswt test entry; the strictly-necessary position; Google Fonts with IP + user agent, the logo picker, Google sign-in, Stripe), §4 Page counting (what a beacon carries; what Vercel's documentation says it may record from it, an approximate location, device type, operating system and browser; `/p/[redacted]`, no query; the referring address only from another site on the first page; Referrer-Policy keeps the path out), §5 How to control cookies, §6 Global Privacy Control and Do Not Track (GPC honoured: analytics not loaded; DNT not read; objection by email), §7 Retention, §8 Changes, §9 Contact. The FR page is labelled « Juridique » (`CookiesFr.tsx:29`), uses « mesure d’audience » for analytics and curly apostrophes throughout. **Elements:** `Français`/`English` (`:57` · `:31`), `postr.sh` external link (§1), mailto ×2 (§6 `:293` · `:293`, §9 `:321` · `:323`). **Graphics** — none.

#### `pages/Terms.tsx` — /terms (EN) · `pages/TermsFr.tsx` — /terms/fr (FR)

`LAST_UPDATED` `Terms.tsx:34` · `TermsFr.tsx:25`. Fourteen sections, unchanged in order: §1 Agreement (Resila "incorporated in Quebec"; the user agrees to the Terms, and the Privacy Policy, → `/privacy` · `/privacy/fr`, "explains how we handle your personal information"), §2 What Postr is (PDF or PowerPoint), §3 Accounts, §4 Acceptable use, §5 Your content (5.1–5.5), §6 Postr's content (the Glow up artwork with it: a poster that has Glow up on it may be printed, presented and published), §7 Fees, subscriptions, and refunds (prices in CAD and before tax, tax added at checkout; term CA$18.99 + taxes / 4 months, unlimited PDFs with Glow up and unlimited PowerPoint export; pack CA$9.99 + taxes, 3 credits, each for one poster's PDF with Glow up or one PowerPoint file with the poster's Glow up in it (FR « 18,99 $ CA », « lot d’exportation »); payments through Stripe's merchant-of-record service, which bills, issues receipts and collects the tax; no entity named as the seller) with 7.1 Cancelling (end of the paid period; the unused-term exception) and 7.2 Refunds `id="refunds"` (`Terms.tsx:239` · `TermsFr.tsx:247`: term within 14 days if no paid export since the charge, ends at once; pack: the full amount paid, CA$9.99 plus the tax charged, only while no credit used, pooled; EU/UK withdrawal paragraph), §8 Feedback, §9 Availability, §10 Disclaimers, §11 Limitation of liability (+ consumer rights that cannot be waived), §12 Governing law and disputes (Quebec law; Montréal courts subject to: a Quebec consumer's own court under the Consumer Protection Act, no arbitration required, class actions kept; other consumers' local courts), §13 Changes, §14 Contact. Since review round 2, `QuebecNotice` ("The following clause does not apply to consumers in Quebec to the extent that Quebec’s Consumer Protection Act prohibits it." / « La clause qui suit ne s’applique pas aux consommateurs du Québec dans la mesure où la Loi sur la protection du consommateur l’interdit. », bold) immediately precedes §5.5, §10, §11 and §13's "continued use" sentence (Consumer Protection Act s. 19.1; `Terms.tsx:182,308,320,362` · `TermsFr.tsx:182,325,338,386`); the FR page is labelled « Juridique » and uses Quebec civil-law terms (« responsabilité extracontractuelle », « honoraires extrajudiciaires », « dommages-intérêts punitifs », « marchand officiel »). **Elements:** `Français`/`English` (`:49` · `:40`), mailto ×3 (`:171,267,371` · `:170,280,395`). **Graphics** — none.

---

### 6.5 Auth & Session

Sign-in/sign-up/guest page (incl. account-first checkout intent), the route guard, the session-expired nag, the anonymous-first bootstrap lib, and the dead `AuthBootstrap`.

```mermaid
flowchart LR
  A["Auth /auth"] -->|"guest: signInAnonymously"| SB["Supabase Auth"]
  A -->|"Google OAuth / linkIdentity"| SB
  A -->|"email signUp / signInWithPassword"| SB
  A -->|"checkout intent: startCheckoutForPlan"| ST["Stripe Checkout"]
  A -->|"success"| D["/dashboard"]
  AG["AuthGuard"] -->|"no session / SIGNED_OUT"| A
  AG -->|"session ok"| P["/dashboard, /profile, /admin/gallery"]
  ES["EnsureSession (/p/:id)"] -->|"no session: signInAnonymously"| SB
  ES -->|"SIGNED_OUT: resetEnsureSession + re-ensure"| SB
  ES -->|"session ok"| ED["Editor (anonymous or permanent)"]
  SE["SessionExpiredModal (App.tsx:16)"] -->|"Reload and sign in again"| A
  LA["lib/auth.ts ensureSession"] -->|"anonymous-first bootstrap + stale-JWT self-heal"| SB
```

#### `pages/Auth.tsx` — /auth sign-in/sign-up/guest + account-first checkout

**Elements**
- [ ] Postr logo + wordmark — router link — `Auth.tsx:416` — navigates to `/`
- [ ] `Start creating — no account needed` (busy: `Loading…`) — button — `Auth.tsx:480-486` — `handleGuest()` → `supabase.auth.signInAnonymously()` then `/dashboard` (hidden when checkout plan intent present)
- [ ] `Continue with Google` — button — `Auth.tsx:539-551` — `handleGoogle()` → `signInWithOAuth`/`linkIdentity` (google), redirects to `/dashboard` or back to `/auth?plan=…`; in either mode, creates an account for a Google user Postr has not seen (Supabase, while sign-ups are enabled)
- [ ] Terms line (both modes, right under `Continue with Google`, before the email form; `data-testid="auth-terms-line"`, record 24, placed by review round 2) — `Auth.tsx:564-582` — links `Terms of Service` → `/terms`, `Privacy Policy` → `/privacy`, `Conditions d’utilisation` → `/terms/fr`, `Politique de confidentialité` → `/privacy/fr`; copy "By continuing, you agree to the Terms of Service. The Privacy Policy explains how we handle your information. En français : Conditions d’utilisation et Politique de confidentialité." (the Privacy Policy is not presented as agreed to, review round 1). Tested by `pages/__tests__/Auth.termsFrench.test.tsx` (the default sign-in view, the switch to sign-up, `/auth?plan=term`; the line is the Google button's next element) and in the browser by `scripts/analytics-privacy-check.mjs` T1 (12 px under the button, in the first view, 3 engines × 3 window sizes × 2 modes)
- [ ] email field — input type=email, required — `Auth.tsx:592-600` — form state
- [ ] password field — input type=password, required, minLength 8 — `Auth.tsx:602-611` — form state; signup mode renders `<PasswordStrength>` (§6.13) at `Auth.tsx:612`
- [ ] `Forgot password?` — button — `Auth.tsx:624-630` — `supabase.auth.resetPasswordForEmail` (signin mode only)
- [ ] `consent-research` — checkbox, unchecked by default — `Auth.tsx:647-653` — sets researchOptIn (signup mode only)
- [ ] `consent-marketing` — checkbox, unchecked by default — `Auth.tsx:659-665` — sets marketingOptIn (signup mode only)
- [ ] submit: `Sign in` / `Create account` / `Create account & continue` / busy `Loading…` / `Continuing to checkout…` — button type=submit — `Auth.tsx:674-688` — `handleEmailAuth` → `signUp`/`updateUser`/`signInWithPassword`; on checkout intent → `startCheckoutForPlan` (Stripe redirect)
- [ ] `Sign up` — mode-toggle button — `Auth.tsx:695-697` — switches to signup mode
- [ ] `Sign in` — mode-toggle button — `Auth.tsx:702-704` — switches to signin mode
- [ ] Legal footer `nav[aria-label="Legal"]` — `Privacy` / `Terms` / `Cookies` — `AuthLegalFooter`, `Auth.tsx:717-741`

**Copy**
- [ ] "Postr" — wordmark next to logo — `Auth.tsx:370`
- [ ] "Term · CA$18.99 every 4 months + applicable taxes" or "Export pack · CA$9.99 + applicable taxes" — paid-intent banner label — `Auth.tsx` (fix 25: the price says tax is extra); the already-subscribed notice reads "You already have an active term — PowerPoint export is unlocked, and so are PDFs with Glow up."
- [ ] "Full refund within 14 days of a charge, before any Glow up or PowerPoint export." / "Full refund until you use an export credit. No refund after, even in part." — plan-specific refund line under the banner label (`refundLineFor(checkoutPlan)`, `data/refundCopy.ts`) — `Auth.tsx:451` (2026-09-11)
- [ ] "Continuing to secure checkout…" / "Create your account below to continue to secure checkout." — banner body — `Auth.tsx:382-384`
- [ ] "Jump straight into the editor as a guest. Your work saves in this browser. Link an account anytime to sync across devices." — guest pitch — `Auth.tsx:396-399`
- [ ] "Sign in" / "Create your account" / "Or create an account" — card h2 variants — `Auth.tsx:406-410`
- [ ] "Access your posters from any device." / "Save your work across devices." — card subtitle — `Auth.tsx:413-415`
- [ ] "Check your inbox" — confirm-email heading — `Auth.tsx:420`
- [ ] "We sent a confirmation link to {email}. Click it to finish setting up your account{ — your posters stay with you}{ Then come back here and we'll continue to checkout. / Then come back to sign in.}" — confirm body — `Auth.tsx:421-429`
- [ ] "Don't see it? Check spam, or wait a minute and look again." — confirm hint — `Auth.tsx:430-432`
- [ ] "{error}" — error banner slot (Supabase error messages + two local ones below) — `Auth.tsx:436-440`
- [ ] "We couldn't start checkout. Please try again." — local error — `Auth.tsx:138`
- [ ] "Enter your email address first." — local error — `Auth.tsx:302`
- [ ] "or use email" — divider — `Auth.tsx:459`
- [ ] "Email address" — placeholder — `Auth.tsx:469`
- [ ] "Create password" / "Password" — placeholder — `Auth.tsx:478`
- [ ] "Password reset email sent to {email}." — reset confirmation — `Auth.tsx:487-489`
- [ ] "Stay in touch (optional)" — consent fieldset legend — `Auth.tsx:509-511`
- [ ] "Occasionally invite me to a short interview or survey about Postr." — checkbox label — `Auth.tsx:521`
- [ ] "Turn off anytime in settings. Never affects your access." — checkbox sublabel — `Auth.tsx:522-524`
- [ ] "Email me product updates and new features." — checkbox label — `Auth.tsx:536`
- [ ] "Occasional only. Unsubscribe anytime." — checkbox sublabel — `Auth.tsx:537-539`
- [ ] "Don't have an account?" / "Already have an account?" — mode-toggle lead-ins — `Auth.tsx:565,572`

**Graphics**
- [ ] Postr logo — inline-svg (rounded square + two curved paths + dot) — `Auth.tsx:364-369` — header
- [ ] Google "G" — inline-svg, 4 brand-color paths — `Auth.tsx:448-453` — OAuth button

#### `components/AuthGuard.tsx` — redirects to /auth when no session; loading gate

**Elements** — none interactive (redirect logic only: `navigate('/auth')` on no-session/SIGNED_OUT, `AuthGuard.tsx:19,31`)

**Copy**
- [ ] "Loading…" — loading state — `AuthGuard.tsx:41`

**Graphics** — none

#### `components/AuthBootstrap.tsx` — session gate with full-screen loading/error states (DEAD — unmounted)

Defined but never mounted anywhere in `src/` (only referenced in a comment in `pages/Share.tsx:4`) — see §10 watchlist.

**Elements**
- [ ] `Try again` — button — `AuthBootstrap.tsx:66` — `window.location.reload()`

**Copy**
- [ ] "Loading…" — loading state — `AuthBootstrap.tsx:55`
- [ ] "Couldn’t start your session" — error heading — `AuthBootstrap.tsx:64`
- [ ] "No session returned by Supabase" — error message source — `AuthBootstrap.tsx:36`
- [ ] "Unknown auth error" — error message fallback — `AuthBootstrap.tsx:43`

**Graphics** — none

#### `components/SessionExpiredModal.tsx` — full-screen JWT-expired nag (mounted in App.tsx:16)

**Elements**
- [ ] `Reload and sign in again` — button — `SessionExpiredModal.tsx:139` — `window.location.href = '/auth'`
- [ ] `Dismiss (save text first)` — button — `SessionExpiredModal.tsx:157` — hides modal

**Copy**
- [ ] "Your session has expired" — heading — `SessionExpiredModal.tsx:115`
- [ ] "For security, Postr sessions eventually time out. Any unsaved edits in this tab have **not** been saved to the server since the session expired — copy anything important before reloading." — body — `SessionExpiredModal.tsx:126-129`

**Graphics**
- [ ] 🔒 — emoji — `SessionExpiredModal.tsx:104` — above heading

#### `lib/auth.ts` — anonymous-first session bootstrap (`ensureSession`) + stale-JWT self-heal

Consumers: `components/AuthBootstrap.tsx` (dead), `data/posters.ts`, `manuscript/condenseClient.ts`, `pages/Share.tsx`. Stale-JWT recovery wipes local session via `signOut({ scope: 'local' })` (`:54`).
**Elements** — none.
**Copy** (thrown boot errors; surfaced by AuthBootstrap error UI):
- [ ] "Anonymous sign-in failed: {message}" — thrown error — `auth.ts:61,96`
- [ ] "Failed to read Supabase session: {message}" — thrown error — `auth.ts:76`
- [ ] "Failed to validate Supabase session: {message}" — thrown error — `auth.ts:89`
**Graphics** — none.

---

### 6.6 Dashboard & Profile

`/dashboard` poster grid (Home), `/profile` account settings (Profile), and the admin-gated `/admin/gallery` moderation queue. Dashboard-specific shared components `NewPosterButton` / `PosterCard` / `PresetEditModal` / `ConfirmModal` are inventoried in §6.13.

```mermaid
flowchart LR
  H["Home /dashboard"] -->|"PosterCard click"| E["/p/:posterId"]
  H -->|"NewPosterButton create"| E
  H -->|"Gallery link (flagged off)"| G["/gallery → redirects /"]
  H -->|"Admin link (is_gallery_admin)"| AD["/admin/gallery"]
  H -->|"profile icon"| PR["/profile"]
  H -->|"Feedback button"| FB["FeedbackModal"]
  PR -->|"Manage subscription"| BP["POST /billing/portal"]
  PR -->|"Request refund(s)"| RF["POST /billing/refund"]
  PR -->|"Get a subscription"| PRC["/pricing"]
  PR -->|"Download my data"| EXP["RPC export_my_data"]
  PR -->|"Delete account"| DEL["POST /account/delete (data/account.ts)"]
  AD -->|"adminRetractEntry / adminUnretractEntry"| RPC["Supabase RPC (gallery)"]
```

#### `pages/Home.tsx` — /dashboard "My Posters" grid (auth-gated)

**Elements**
- [ ] Postr logo + "Postr" — router link — `Home.tsx:138-146` — `/dashboard`
- [ ] `Gallery` — router link — `Home.tsx:149-154` — `/gallery`; **feature-flagged off** (`GALLERY_PUBLIC_ENABLED=false`)
- [ ] `NAV_LINKS` map render site — router links — `Home.tsx:164-168` — labels in `components/PublicHeader.tsx` (§6.13)
- [ ] `Admin` — router link — `Home.tsx:170-175` — `/admin/gallery` (only when `checkIsGalleryAdmin()` true)
- [ ] `Feedback` (title `Send feedback`) — button — `Home.tsx:177-187` — `openFeedback('feature')`
- [ ] profile icon (aria-label `Profile and settings`, title `Profile & Settings`) — router link — `Home.tsx:188-198` — `/profile`
- [ ] `<NewPosterButton />` ×2 — `Home.tsx:212,258` — creates poster + navigates to editor (§6.13)
- [ ] `<PosterCard onDuplicate onDelete>` per row — `Home.tsx:266-271` (§6.13); handlers here: duplicate → `duplicatePoster`, delete → opens ConfirmModal
- [ ] `<ConfirmModal>` "Delete poster" — `Home.tsx:277-285` — confirm → `deletePoster` (optimistic + rollback; also removes the poster's kept plot script from this browser, plan item 7)
- [ ] `<ConfirmModal>` "Duplicated" — `Home.tsx:287-299` — confirm → `navigate('/p/{newId}')`

**Copy**
- [ ] "Postr is designed for desktop browsers. For the best editing experience, please use a laptop or desktop computer." — mobile notice (sm:hidden) — `Home.tsx:204-206`
- [ ] "My posters" — section heading — `Home.tsx:209-211`
- [ ] "{actionError}" — inline error banner — `Home.tsx:215-219` (fallbacks: "Failed to duplicate" `Home.tsx:101`, "Failed to delete" `Home.tsx:126`, "Failed to load posters" `Home.tsx:83`)
- [ ] "Loading…" — `Home.tsx:222` · [ ] "Couldn't load posters: {status.message}" — `Home.tsx:226`
- [ ] "Welcome to Postr" — welcome card h3 — `Home.tsx:239`
- [ ] "Start a new poster on the three-column template." — welcome card body while `IMPORT_ENABLED` is off; ", or import one you already have." with it on (record 29) — `Home.tsx`
- [ ] "Create conference-quality research posters in minutes, not hours." — `Home.tsx:240`
- [ ] "Pick a template" / "5 layouts — 3-column classic, billboard, sidebar + focus, and more. Start with structure, not a blank page." — card — `Home.tsx:245-246`
- [ ] "Write with guidance" / "Built-in writing guide, conference size specs, and a checklist to keep you on track from intro to references." — card — `Home.tsx:249-250`
- [ ] "Check before you print" / "Paste your R or Python code to verify figure text is readable at poster size. Out-of-bounds warnings catch layout issues." — card — `Home.tsx:253-254`
- [ ] Modal strings: "Delete poster" title, "Permanently delete "{title or 'Untitled Poster'}"? This cannot be undone." message, "Delete" confirmLabel — `Home.tsx:279-281`; "Duplicated" title, "Created "{title}". Open the new copy now?" message, "Open copy" / "Stay here" labels — `Home.tsx:289-292`

**Graphics**
- [ ] Postr logo — inline-svg — `Home.tsx:139-144` (header) and larger variant `Home.tsx:232-237` (welcome card)
- [ ] Chat-bubble icon — inline-svg — `Home.tsx:183-185` — Feedback button
- [ ] User icon — inline-svg, aria-hidden — `Home.tsx:194-197` — profile link

#### `pages/Profile.tsx` — /profile account settings (auth-gated)

**Elements**
- [ ] Postr logo + "Postr" — router link — `Profile.tsx:902-910` — `/dashboard`
- [ ] `← Back to posters` — router link — `Profile.tsx:911-913` — `/dashboard`
- [ ] `Sign up with Google` — button — `Profile.tsx:364-372` — `signInWithOAuth(google)` redirect to `/profile` (guests only)
- [ ] `EmailSignUp` form: email input (`:1235-1242`), password input (`:1243-1251`), `Create account with email` submit (busy `Creating account…`) (`:1253-1259`) — `supabase.auth.updateUser` converts guest in place (guests only)
- [ ] `ProfileFields`: 5 inputs ("Display name" :1319, "Institution" :1320, "Department" :1321, "ORCID" :1322, "Website / Lab page" :1323) + `Save profile` / `✓ Saved` button (`:1324-1330`) — saves to localStorage `postr.profile`
- [ ] `Manage` — button — `Profile.tsx:414-421` — opens `PresetEditModal` (disabled at 0 presets; title tooltips "Save a preset from the editor first" / "Rename or delete presets")
- [ ] `Clear all` — button — `Profile.tsx:422-431` — clears localStorage `postr.style-presets`
- [ ] `Replay tour` — button — `Profile.tsx:441-450` — `resetOnboarding()`
- [ ] `Product-research emails` — switch (role=switch) — `Profile.tsx:470-489` — `writeConsent({research})` optimistic (non-guests with email only)
- [ ] `Product-update emails` — switch — `Profile.tsx:500-519` — `writeConsent({marketing})`
- [ ] `Delete` — button per custom checklist template — `Profile.tsx:543-553` — `saveCustomTemplates(next)`
- [ ] `Upload external PDF or image` — button — `Profile.tsx:591-593` — `openUploadFlow()`; **feature-flagged off**
- [ ] `{entry.title}` — router link to `/gallery/{entry.id}` — `Profile.tsx:815-820`; **flagged off** (plain span renders instead :822-824)
- [ ] `Retract` — button per gallery entry — `Profile.tsx:839-845` — opens ConfirmModal → `retractGalleryEntry`
- [ ] `Report a bug` / `Request a feature` / `Other` — buttons — `Profile.tsx:639-647` — `openFeedback(kind)`
- [ ] `Manage subscription ↗` (busy `Opening…`) — button — `Profile.tsx:1126-1133` — `openBillingPortal()` → `window.open(url)`
- [ ] `Request refund` (busy `Processing…`) — button — `Profile.tsx:1134-1141` — `requestRefund('term')`
- [ ] `Refund export pack` — button — `profile/SubscriptionPanel.tsx` — `requestRefund('pack')` (2026-09-11: whole pack, never a per-credit amount)
- [ ] `Get a subscription` — router link — `Profile.tsx:1199-1204` — `/pricing`
- [ ] `↓ Download my data (JSON)` (busy `Preparing…`) — button — `Profile.tsx:682-689` — RPC `export_my_data` → JSON file download `postr-export-{ts}.json`
- [ ] `Delete all posters` — DangerAction button — `Profile.tsx:704-710` — ConfirmModal → deletes all posters (disabled at 0; `deletePoster` removes each one's kept plot script, plan item 7)
- [ ] `Delete account` — DangerAction button (`profile/DangerZone.tsx`) — ConfirmModal with typed confirmation `I confirm the deletion of my account` → `profile/accountDeletion.ts runAccountDeletion()` → `POST /account/delete` (`data/account.ts`; server cancels Stripe subs, deletes the customer, removes Storage, writes `account_deletions`, deletes the auth user — nothing is deleted client-side first) → clear every Postr entry this browser keeps, in localStorage and sessionStorage: every key named `postr.…` or `postr-…` (the Cookies Policy's naming), except another account's `postr.welcome-seeded:<id>` (this account's id is read from the session before the delete), then `clearStoredFigureScripts` (plan item 7: it also drops scripts too long to store, held in memory) (record 24: first the palettes, the preference, the welcome marker and the two-tab markers; review round 1, the tab's sessionStorage entries and the guest commenter name; `pages/__tests__/Profile.dangerZone.test.tsx` seeds every key in `pages/__tests__/storageWriters.ts`) + global signOut → `/auth`. Failure: generic "Something went wrong deleting your account. Nothing was removed — please try again or send feedback." (true: the API leaves the account intact on every pre-final-step failure). With `hasActiveTerm` the description/modal add that deleting also cancels the term ("This also cancels your term and any add-on immediately."; no price since fix 25). **Changed 2026-09-11 (P0-3)** — was: delete posters client-side + RPC `delete_own_account`.
- [ ] `<PresetEditModal>` — `Profile.tsx:723-727`; `<ConfirmModal>` — `Profile.tsx:729-738` (§6.13)

**Copy**
- [ ] "Loading…" — `Profile.tsx:320` · [ ] "{actionStatus}" / "{actionError}" banners — `:331-340`; status strings: "Gallery entry retracted." (:142), "Retract failed." (:145), "Style presets cleared." (:163), "Could not save that preference. Please try again." (:180,196), "Data export downloaded." (:230), "Export failed. Please try again or contact support." (:236), "Deleting posters…" (:256), "Deleted {n} poster(s)." (:263), "Failed to delete posters" (:266), "Deleting account…" (:272), "Failed to delete account" (:301), "Account created! Your guest data has been linked." (:380), "Tour reset — it will play next time you open a poster." (:444), "Deleted template "{name}"." (:547), "Profile saved." (:1301)
- [ ] "Create an Account" section title + body "You're using a guest account. Sign up to preserve your posters across devices and prevent data loss if your browser clears storage. All your current work will be linked to your new account automatically." — `:358-363` · [ ] "or use email" divider — `:375`
- [ ] "Profile Details" + body "Optional — helps identify your posters and auto-fill author info." — `:391-394`; field hints "Used for author auto-fill", "Optional — links to your ORCID profile" — `:1319,1322`; placeholders "e.g. Dr. Jane Smith", "e.g. Acme State University", "e.g. Department of Psychology", "e.g. 0000-0002-1234-5678", "e.g. https://lab.example.com" — `:1319-1323`
- [ ] "Preferences" section — `:402`; "🎨 Saved style presets" — `:405`; "{n} preset{s} saved locally." — `:407`; "Create new presets from the Style tab inside the editor — use the "Save as style preset" row to name your font + palette + typography combo." — `:409-411`; "Onboarding tour" + "Click-through tutorial of the editor interface" — `:436-439`; "Product-research emails" + "Let us occasionally email you to invite you to a short interview or survey about Postr. Turn it on or off anytime. It never affects your access." — `:463-468`; "Product-update emails" + "Occasional emails about new Postr features and updates. Turn it on or off anytime; unsubscribe links are in every email too." — `:493-498`; "Checklist templates" + "Custom templates you saved from the Scratch Pad. Built-in templates cannot be deleted." — `:524-527`; "{t.name} (built-in)" + "{n} items" — `:537-540`; empty "No custom templates yet. Use "Save as..." in the editor's Scratch Pad to create one." — `:558-560` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Gallery submissions" section — `:572` (rendered when flag on OR entries exist); flag-on body "Posters you have published to the public gallery. You can retract any entry at any time — it disappears from the public listing immediately." — `:574-581`; flag-off body "Posters you published while the gallery was open. The gallery is currently offline, but you can still retract any entry at any time — the entry row and stored image are deleted." — `:583-587`; empty states "You haven't published anything yet. Use the Publish button on a poster card, the Publish button in the editor, or the upload button above." (`:601-603`) / "You haven't published anything to the gallery." (`:613`); row meta "Published {date} · {conference} · {year}" — `:828-830`; badge "Retracted by moderator" — `:811`; "Moderator note: {reason}" — `:834`
- [ ] "Feedback" section + body "Found a bug? Have an idea? Send it in — everything lands in the developer's queue and shapes what ships next." — `:633-637`; "Your submissions" — `:652-654`; kind badges "Bug"/"Feature"/"Other" — `:873`; status labels FEEDBACK_STATUS_LABEL `:851-857`: "Received", "Triaged", "In progress", "Shipped", "Declined"
- [ ] "Subscription" section (`pages/Profile.tsx`, its body `profile/SubscriptionPanel.tsx`): "Loading your plan…"; term-active body "Your term is active — PowerPoint export and PDFs with Glow up are unlocked, with no visible Postr marks." + past-due "There’s a payment issue on your latest renewal — update your card to keep your term."; "The term renews every 4 months until you cancel." + "Manage subscription takes you to Stripe, which handles billing for Postr."; "Refundable in full within 14 days of your charge if you haven’t taken a paid export: a PDF saved with Glow up or a PowerPoint file."; refund outcomes "Refunded CA${amount}. It may take a few days to appear.", "The 14-day refund window has passed. You can cancel anytime to stop renewals.", "This term isn’t refundable once you’ve taken a paid export: a PDF saved with Glow up or a PowerPoint file." / pack: "This pack isn’t refundable once an export credit has been used, not even in part." (`already_used`, per kind), "No refundable pack purchase found." — each of these refusals, and any other 409 from `/billing/refund` ("This purchase can’t be refunded here."), followed by "This answer was given automatically. To have a person review it, email support@resila.ai." (`AUTOMATED_DECISION_NOTE`, Law 25 s. 12.1, Privacy §7; 2026-10-06), "We couldn’t process that refund. Please try again or contact support."
- [ ] Free-state body "You’re on the free plan: unlimited editing, Glow up to try, and a plain print-ready PDF with small “made with postr.sh” marks."; "Export credits" + "{n}"; "{n} export credit{s} left. One unlocks a poster’s PDF with Glow up for good, or saves one PowerPoint file. Credits never expire." / "From an export pack, CA$9.99 + applicable taxes. Credits never expire once purchased." (fix 25); "A pack is refundable in full only while none of your export credits has been used. Refunding removes its 3 credits from your account."; "Save PDFs with Glow up and PowerPoint files with the term, or with a one-time export pack whose credits never expire." — `profile/SubscriptionPanel.tsx`
- [ ] "Your data" section + body "Download everything Postr has stored for your account as a single JSON file — your posters (with full contents), gallery submissions, feedback you've sent, and your profile. Useful for backups, or to comply with GDPR Art. 15 / 20 right-of-access requests." — `:673-681`
- [ ] "Danger Zone" — `:702`; "Delete all posters" + "Permanently delete all {n} poster(s). This cannot be undone." — `:705-706`; "Delete account" + "Permanently delete your account and all associated data. You will be signed out and a new guest account will be created." — `:713-714`
- [ ] ConfirmModal strings `confirmModalTitle/Message/Label` — `:747-771`: "Retract from gallery" / "Remove "{title}" from the public gallery? The entry row and stored image will be deleted. Third parties may still have cached copies." / "Retract" · "Delete account" / "This will permanently delete your account, all posters, and all preferences. You will be signed out. This action cannot be undone." / "Delete my account" · "Delete all posters" / "Permanently delete all {n} poster(s)? This cannot be undone." / "Delete all"
- [ ] AccountCelebrationCard — `:949-1036`: "Account" heading (:982); "{posterCount}" + "poster crafted"/"posters crafted" (:978,1011-1013); tiered messages (:968-976): "Your canvas is waiting — start your first poster! ✨" · "Welcome to the club! 🎉" · "You're getting the hang of it! 🌱" · "You're on a roll! 🚀" · "Power user in training ⚡" · "Certified poster pro 🏆"; "Guest (no email linked yet)" (:1023); "Member since {createdAt} · {daysActive}d" (:1027-1030)

**Graphics**
- [ ] Postr logo — inline-svg — `Profile.tsx:903-908` — header
- [ ] Google "G" — inline-svg — `Profile.tsx:365-370` — signup button
- [ ] 🎨 — emoji — `Profile.tsx:405` — presets row · [ ] 📧 / 📅 — emoji — `Profile.tsx:1022,1026` — account card
- [ ] Decorative radial-gradient blobs ×2 — aria-hidden CSS — `Profile.tsx:989-1004` — account card background
- [ ] `{entry.image_url}` thumbnails — img — `Profile.tsx:799-803` — gallery submission rows

#### `pages/Gallery.tsx` — /gallery grid (DEAD — route redirects to `/`; component kept for reactivation)

**Elements**
- [ ] `Let us know at support@resila.ai` — mailto link — `Gallery.tsx:66-71`
- [ ] field filter — select — `Gallery.tsx:82-93` — sets field filter, reloads via `listGallery`; options: `All fields` + `FIELD_OPTIONS` from `@/data/gallery` (§6.9)
- [ ] `GalleryCard` — router link per entry — `Gallery.tsx:138` — `/gallery/{row.id}`

**Copy**
- [ ] "Public gallery" — eyebrow — `Gallery.tsx:56` · [ ] "Real posters," + "from real researchers." — h1 — `Gallery.tsx:59-60`
- [ ] "Browse posters published by the Postr community. Everything here was uploaded by its author, who confirmed they hold the rights to share it. Found something off?" — lede — `Gallery.tsx:62-73`
- [ ] "Filter by field" — label — `Gallery.tsx:79-81`
- [ ] "{n} entry/entries" — counter — `Gallery.tsx:95-97`
- [ ] "Loading gallery…" — `Gallery.tsx:105` · [ ] "Couldn't load gallery: {message}" — `Gallery.tsx:108-110`
- [ ] "Nothing here yet." — empty h3 — `Gallery.tsx:114`
- [ ] "Be the first to publish a poster. Sign in and look for the "Publish" button on the dashboard or in the editor." / "No posters have been published under {field} yet. Try a different field." — empty bodies — `Gallery.tsx:116-118`

**Graphics**
- [ ] `{row.image_url}` — img, lazy — `Gallery.tsx:143-148` — card thumbnail

#### `pages/GalleryEntry.tsx` — /gallery/:entryId detail (DEAD — route redirects to `/`)

**Elements**
- [ ] `Back to the gallery` — router link — `GalleryEntry.tsx:93` — `/gallery` (not-found state)
- [ ] `← Back to the gallery` — router link — `GalleryEntry.tsx:119` — `/gallery` (detail state)
- [ ] `Download PDF` — external anchor, `target="_blank"` — `GalleryEntry.tsx:151-158` — opens `{entry.pdf_url}`
- [ ] `email us at support@resila.ai` — mailto — `GalleryEntry.tsx:177-181`
- [ ] `Terms` — router link — `GalleryEntry.tsx:184` — `/terms`

**Copy**
- [ ] "Loading…" — `GalleryEntry.tsx:77` · [ ] "Couldn't load the entry: {message}" — `GalleryEntry.tsx:81-83`
- [ ] "This entry is unavailable." — not-found h1 — `GalleryEntry.tsx:88`
- [ ] "It may have been retracted by its author, or the link is wrong. Browse the rest of the gallery below." — `GalleryEntry.tsx:89-92`
- [ ] "{fieldLabel} · {conference} · {year} · published {dateLabel}" — meta line — `GalleryEntry.tsx:125-134`; "{entry.title}" — h1 — `GalleryEntry.tsx:136-138`
- [ ] "Notes from the author" — section heading — `GalleryEntry.tsx:164-166`; "{entry.notes}" — `GalleryEntry.tsx:167-169`
- [ ] "Postr is a sharing platform, not a publisher. This poster was uploaded by its author, who confirmed they own or have permission to share everything on it. If you believe it infringes your rights, email us at support@resila.ai — see Section 5.4 of the Terms for the takedown procedure." — disclaimer block — `GalleryEntry.tsx:173-188`

**Graphics**
- [ ] `{entry.image_url}` — img — `GalleryEntry.tsx:142-146` — full poster image

#### `pages/AdminGallery.tsx` — /admin/gallery moderation queue (admin-gated; still live despite gallery freeze)

**Elements**
- [ ] Postr logo — router link — `AdminGallery.tsx:132` — navigates to `/dashboard`
- [ ] `NAV_LINKS` map render site — router links — `AdminGallery.tsx:151-155` — labels defined in `components/PublicHeader.tsx` (§6.13)
- [ ] `← Back to dashboard` — router link — `AdminGallery.tsx:156` — `/dashboard`
- [ ] `All` / `Active` / `Retracted` — filter buttons (3, from `(['all','active','retracted'])` map) — `AdminGallery.tsx:177-190` — set local filter state
- [ ] `{row.title}` — router link, `target="_blank"` — `AdminGallery.tsx:302-309` — opens `/gallery/{row.id}` in new tab (currently redirects to `/` while gallery is frozen)
- [ ] `Unretract` — button — `AdminGallery.tsx:331-337` — `adminUnretractEntry(row.id)` → Supabase RPC, reloads list
- [ ] `Retract` — button (collapsed state) — `AdminGallery.tsx:339-345` — expands inline retract form
- [ ] reason textarea — textarea, maxLength 500, autoFocus — `AdminGallery.tsx:355-363` — sets reasonDraft
- [ ] `Cancel` — button — `AdminGallery.tsx:367-372` — collapses retract form
- [ ] `Retract` — button (submit, disabled when empty) — `AdminGallery.tsx:374-380` — `adminRetractEntry(entryId, reasonDraft)`

**Copy**
- [ ] "Admin" — header badge — `AdminGallery.tsx:140`
- [ ] "Gallery moderation" — h2 — `AdminGallery.tsx:167`
- [ ] "Force-retract content that violates the Terms. Reasons are stored on the entry and shown to the author. Retractions are reversible — the image files stay in storage until the owner hard-deletes." — para — `AdminGallery.tsx:168-172`
- [ ] "{filteredRows.length} / {data.rows.length} entries" — counter — `AdminGallery.tsx:193`
- [ ] "Loading entries…" — loading state — `AdminGallery.tsx:208`
- [ ] "Couldn't load entries: {data.message}" — error state — `AdminGallery.tsx:212`
- [ ] "No entries match this filter." — empty state — `AdminGallery.tsx:217`
- [ ] "Checking admin access…" / "Access denied." — gate states — `AdminGallery.tsx:115`
- [ ] "Retracted" — row badge — `AdminGallery.tsx:299`
- [ ] "Published {publishedAt} · {row.conference} · {row.year} · user {row.user_id.slice(0,8)}…" — row meta line — `AdminGallery.tsx:311-316`
- [ ] "Reason: {row.retraction_reason}" — retraction note — `AdminGallery.tsx:324`
- [ ] "Retraction reason (required, max 500 characters)" — form label — `AdminGallery.tsx:353`
- [ ] "Why is this being retracted? Copyright, confidentiality, spam, terms violation…" — textarea placeholder — `AdminGallery.tsx:358`
- [ ] "{reasonDraft.length} / 500" — char counter — `AdminGallery.tsx:365`

**Graphics**
- [ ] Postr logo — inline-svg — `AdminGallery.tsx:133-138` — header
- [ ] `{row.image_url}` poster thumbnail — img — `AdminGallery.tsx:286-290` — each entry row

---

### 6.7 Poster Editor Core

The editor route hosts (`pages/Editor.tsx`, `pages/Share.tsx`) and everything under `poster/` EXCEPT the sidebar (§6.8): block renderers + selection chrome, crop UI, floating format toolbar, group frame, guidelines rail, the top-level `PosterEditor.tsx` (zoom, rulers, grid, drag guides, overlays, shortcuts), resize handles, rich-text editor + symbol library, selection marquee, layout templates, poster constants, and the toast pill.

Scope note: `Sidebar.tsx`, `CommentsPanel.tsx`, `VersionPanel.tsx`, `ReadabilityPanel.tsx`, and `poster/sidebar/*` are in §6.8 — `Sidebar.tsx` imports all three panels (`Sidebar.tsx:56,64`; `sidebar/FigureTab.tsx:25` imports ReadabilityPanel). `GuidelinesPanel.tsx` IS here (imported and rendered directly by `PosterEditor.tsx:42,3456`). External components mounted from this slice but inventoried elsewhere: `Sidebar` (§6.8), `PaletteDesigner`, `StaplesPrintModal`, `ConfirmModal`, `AutosaveStatusPill`, `OnboardingTour`, `InputModal`, `LogoPicker` (§6.13), `ChartBlock` (§6.10).

```mermaid
flowchart LR
  E["Editor /p/:posterId"] -->|"renders :437"| PE["PosterEditor"]
  S["Share /s/:slug — unrouted since fix 23"] -.->|"renders readOnly :115 (only with SHARING_ENABLED)"| PE
  PE -->|"renders :2458-2540"| SB["Sidebar (§6.8)"]
  PE -->|"renders :3451"| GP["GuidelinesPanel"]
  PE -->|"renders :3515"| OT["OnboardingTour (§6.13)"]
  PE -->|"renders :3271-3275"| ASP["AutosaveStatusPill (§6.13)"]
  PE -->|"renders :3224-3228"| UT["UndoToast"]
  PE -->|"blocks"| B["blocks.tsx renderers"]
  B -->|"LogoPicker modal"| LP["LogoPicker (§6.13)"]
  B -->|"CropOverlay"| CO["CropOverlay"]
  B -->|"FloatingFormatToolbar :2537"| FFT["FloatingFormatToolbar"]
  PE -->|"store reads/writes"| PS["posterStore (§6.14)"]
  PE -->|"Versions tab: Save version, Restore"| PV["poster_versions table (§9)"]
  B -->|"uploadPosterImage"| ST["poster-assets bucket (§9)"]
```

#### `pages/Editor.tsx` — /p/:posterId loader shell around PosterEditor

**Elements**
- [ ] `Back to Dashboard` — anchor — `Editor.tsx:341-346` — href `/dashboard` (not-found state only)
- [ ] `Download a copy` — button — `PosterClosedPage.tsx:86-88` — saves the closed poster as a `.postr` made as the page opened (account-changed state only, fix 23)
- [ ] `Sign in` / `My posters` — anchors — `PosterClosedPage.tsx:89-96` — href `/auth` / `/dashboard`; Sign in only for an account's poster while a guest or no one is signed in (account-changed state only, fix 23)
- [ ] `×` (aria-label `Dismiss warning`) — button — `Editor.tsx:424-439` — dismisses two-tab collision alert

**Copy**
- [ ] "Loading poster…" — loading state — `Editor.tsx:326`
- [ ] "Poster not found" — not-found heading — `Editor.tsx:336`
- [ ] "The poster you're looking for doesn't exist or you don't have access to it." — not-found body — `Editor.tsx:337-340`. Also shown for another user's poster, shared or not (fix 23)
- [ ] "This poster is in another account" / "This guest poster was closed" — account-changed heading — `PosterClosedPage.tsx:75-77` (takes the focus); body `PosterClosedPage.tsx:78-84`: for a guest's poster "The guest session that made it has ended in this browser. Download a copy to keep it."; for an account's, "The account signed in here changed. Sign in to the account that owns this poster to keep editing it." when Sign in is offered, else "…Download a copy to keep this version." (each adds "; you can import it into any account" while `IMPORT_ENABLED` is on; record 29) Download status (live region): "Preparing the file…", "Downloaded.", "Downloaded. N image(s) could not be included.", "Something went wrong. Try again." Shown when the signed-in user changes while a poster is open (fix 23); the tab title then drops the poster's name. A change not yet saved when the session ended is only in the copy, and the page neither says so nor warns before leaving (MEASURED, `keep-work-check.mjs` H3, fix 27 review round 2, R2-A3; the same on main; PLAN's Later list)
- [ ] "Couldn’t load this poster" — error heading — `Editor.tsx:495`; "{message}" — `Editor.tsx:496`
- [ ] "This poster is already open in another tab." — collision alert bold — `Editor.tsx:417-419`
- [ ] "Postr autosave is last-write-wins, so edits in one tab can silently overwrite the other. Close the duplicate tab to avoid losing work." — collision alert body — `Editor.tsx:421-422`

**Graphics**
- [ ] ⚠️ — emoji, aria-hidden — `Editor.tsx:414` — collision alert
- [ ] Render site: `<PosterEditor />` — `Editor.tsx:449`. `hydrateIfEmpty`/`normalizeStaleStyles`/`migrateBase64ToStorage` are logic only.

**Logic (record 37)**
- The load path, in order (`Editor.tsx` the load effect): `normalizeStaleStyles` (a poster whose four sizes are the old default's, `PRE_CALIBRATION_SIZES` title 60 / heading 28 / authors 22 / body 18 units, gets `DEFAULT_STYLES` for every level; a missing level gets its default; every other size is kept as stored), then `normalizeSheetSize` (a size that is not 3–1000 in becomes the row's, else 48 × 36), then `hydrateIfEmpty` (no blocks: the 3-column template and the Classic palette), then `setPoster` (repairs the size again, seeds the credit mark where `ensureAckBlock` finds room). In memory only; the next edit's autosave writes the repaired poster. A new row arrives with the column default's `data` (`createPoster` inserts only the user id): the path keeps its styles (title 22 units, not `DEFAULT_STYLES`' 14; review round 1 of record 37, R37-1, MEASURED, PLAN's Later list). Before record 37 the first step replaced any level above title 30, heading 14, authors or body 10 units, so a size set in the Style tab or raised by A+ past them was reset on every open (record 33 §6 f, R1-F2).

**Logic (fix 23)**
- Renewal of stored images: while the poster is open, its stored images are signed again every 40 minutes (`RENEW_SIGNED_IMAGES_MS`, `Editor.tsx:153`; the interval `Editor.tsx:190-201` calls `renewStorageUrls`, `data/posterImages.ts:190`). Signed URLs are cached for 50 minutes; after an account change, the closed page's copy can fetch the images only with a URL signed for the owner (step 9 round 3, S9R3-1).
- A poster whose closed editor still keeps a change not stored yet opens from that change, as the user left it, with its name (`keptChange`, `Editor.tsx:280`; record 38's correction 1, R1-1): the server's copy is older; the editor that mounts takes the saving over (`hooks/useAutosave.ts` `takeOver`). The kept change is read before the load waits (`Editor.tsx:249`), so one whose write is stored while the load is out still opens (record 38's correction 2, R2-2: the load's answer could be older; MEASURED, `keep-work-check.mjs` L3-inapp-reopen-race, three engines).
- The signed-in user comes from `useSignedInUser` (`Editor.tsx:175`, §6.14). The load passes `ownerId: row.user_id` to `setPoster` (`Editor.tsx:296`), and `migrateBase64ToStorage` uploads only when the session's user is that owner (`Editor.tsx:109-122`); it then changes the pictures alone, through `settleCopiedFiles` (`poster/useBlockClipboard.ts`), so what was typed meanwhile stays.

#### `pages/Share.tsx` — /s/:slug public read-only viewer

**Deactivated 2026-09-30** (`SHARING_ENABLED = false`, fix 23): not routed; kept for when sharing returns.

**Elements** — none of its own; ready state renders `<PosterEditor readOnly />` (`Share.tsx:115`).

**Copy**
- [ ] "Loading poster…" — `Share.tsx:92`
- [ ] "Poster not found" — h1 — `Share.tsx:99`; "The link may be wrong, or the owner may have unpublished it." — `Share.tsx:100-102`
- [ ] "Couldn't load this poster" — h1 — `Share.tsx:109`; "{status.message}" — `Share.tsx:110`

**Graphics** — none.

#### `poster/blocks.tsx` — Block renderers (Logo/Image/Table/Authors/Refs/Caption) + BlockFrame selection chrome + block context menu

A look (Glow up, §6.18) draws under every block and hands the blocks their colors as a prop (`BlockColors`, `glowup/blockColors.ts`); fonts, sizes and places are the document's own. The credit at the end of the references carries `data-postr-ack-reference`, by which a paid PDF leaves it out.

**Elements**
- [ ] `+ Logo` (empty-logo click target) — div button — `blocks.tsx:228-253` — opens `LogoPicker` modal
- [ ] `LogoPicker` (filled state) — modal — `blocks.tsx:216-220` — pick → `onUpdate({ imageSrc })`
- [ ] `LogoPicker` (empty state) — modal — `blocks.tsx:254-258` — pick → `onUpdate({ imageSrc })`
- [ ] hidden file input (filled image) — `<input type="file" accept="image/*">` — `blocks.tsx` `ImageBlock` — `putFile` (record 34): the upload's checks (`imageFileProblem`, `poster/imageFile.ts`: an image type, under 10 MB, today's messages), a preview drawn while the file is stored (never stored; kept on screen while the block holds what it was stored as), stored by `storeImageFile` (`uploadPosterImage` into the owner's folder under a new name each time, `{block}-{random}.{ext}` since record 35, so a Replace never overwrites the file the undo step before it, a ⌘D clone or a duplicated poster points at; else a data URL) and measured (`readImageSize`), then ONE update: the image and the height its shape gives the block's width (`fittedHeight`). Only the file put in last updates the block: one that comes back after a later one was put in changes nothing (`putSeq`; record 34's review round, R34-1: it landed as a step of its own and its preview revoked the later one's, so the block drew nothing until a reload). It stored a `blob:` preview, the path and the height as three undo steps, so one ⌘Z put back a dead preview, a `blob:` address reached the database while the upload was out, and a file over 10 MB left the dead preview stored (MEASURED, `canvas-paste-check.mjs` UP-own, UP-own-slow, UP-own-big, record 34 §4). A paste into the selected empty block and a drop on the block reach it through the `postr:image-file` event (`imageFile.ts` `putFileIntoImageBlock`)
- [ ] `+ Upload figure` (empty-image click target) — div button — `blocks.tsx:410-451` — clicks hidden file input (its file goes through `putFile`, as the filled image's input, record 34)
- [ ] hidden file input (empty image) — `<input type="file" accept="image/*">` — `blocks.tsx:456`
- [ ] table cell editor — `TableCellEditor` (one per cell, `poster/TableCellEditor.tsx`) — `blocks.tsx:1071-1104` — edits cell HTML → `updateCell`; writes the cell only when the stored value changes from outside, so typing keeps its order (it used `dangerouslySetInnerHTML`, rewritten on every keystroke: "abc" typed became "cba"); its typing joins the one undo history by word under `cell:<block id>:<index>` (fix 12); its typing is stored through `sanitizeTyped` (`sanitizeHtml.ts`), so the line Enter starts, which the browser puts in a `<div>`, is stored as a `<br>` (fix 27: it stored the `<div>` as typed, and the PowerPoint file wrote it out as text)
- [ ] `Drag to resize column` — column-border drag handle ×(cols−1) — `blocks.tsx:958-974` (drag `:794-825`) — pointer drag redistributes `colWidths`, live on every move and ONE undo step from pointerdown to pointerup (`holdDragStep`, `blocks.tsx:806`; fix 12, the merge review's F1: it was one step per move); on a selected table a 24 px grip on screen at every zoom (scaled back across, `UNZOOM_X`), on an unselected one 6 sheet units as before (plan item 19, `docs/fixes/19-controls-one-size.md`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Select row ${r + 1}` / title `Select row ${r + 1} (Delete to remove)` — row selector strip ×rows — `blocks.tsx:1112-1157` — selects whole row; on a selected table a 24 px hit area ending 2 px left of the table with the 8 px band at its inner edge, one size on screen (`stripAcross`, `blocks.tsx:868-886`); unselected: 8 units, 10 units out, as before (plan item 19, `docs/fixes/19-controls-one-size.md`; where they show at all is on the Later list) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Select column ${c + 1}` / title `Select column ${c + 1} (Delete to remove)` — column selector strip ×cols — `blocks.tsx:1170-1214` — selects whole column; the same, 2 px above the table (`stripDown`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Add row` — hover-only bottom bar button — `blocks.tsx:1140-1161` — `insertRow(data, rows-1, 'below')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Add column` — hover-only right bar button — `blocks.tsx:1164-1186` — `insertCol(data, cols-1, 'right')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] The table's strips, column grips, "+" bars and active-cell bands carry `data-postr-editor-ui` (where shown: the strips, grips and "+" bars are hidden while `ADJUSTMENTS_ENABLED` is off, record 29): the print copy and the thumbnail drop them (`export/stripEditorChrome.ts`; record 30's review round 2, R2-F1: ⌘P with the pointer resting on a last-column cell printed the "Add column" bar)
- [ ] right-click on cell — gesture — `blocks.tsx:963-967` — opens `TableContextMenu` at cursor
- [ ] `Insert row above` — context-menu item — `blocks.tsx:1298` — `insertRow(r, 'above')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Insert row below` — context-menu item — `blocks.tsx:1299` — `insertRow(r, 'below')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Insert column left` — context-menu item — `blocks.tsx:1301` — `insertCol(c, 'left')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Insert column right` — context-menu item — `blocks.tsx:1302` — `insertCol(c, 'right')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Clear cell` — context-menu item — `blocks.tsx:1304` — `updateCell(r, c, '')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Delete row` — context-menu item (danger, disabled when rows ≤ 1) — `blocks.tsx:1306` — `deleteRowAt(r)`
- [ ] `Delete column` — context-menu item (danger, disabled when cols ≤ 1) — `blocks.tsx:1307` — `deleteColAt(c)`
- [ ] `Tab` / `Shift+Tab` — keyboard — `blocks.tsx:592-603` — focus next/previous cell
- [ ] `ArrowUp/Down/Left/Right` (at content edge) — keyboard — `blocks.tsx:624-627` — move cell focus
- [ ] `Escape` — keyboard — `blocks.tsx:667,1348` — closes table context menu; the menu is marked `data-postr-takes-escape` (`blocks.tsx:1384`), so that Esc neither leaves the cell nor deselects the table (record 36)
- [ ] `Delete`/`Backspace` (row/col selected) — keyboard — `blocks.tsx:689-712` — deletes selected row/column; not from a text field, a menu (`SELECT`) included since record 36 (`isEditing`, `blocks.tsx:699`), nor from the Undo / Redo buttons (fix 12 review R3-F1)
- [ ] `Delete`/`Backspace` (multi-cell range) — keyboard — `blocks.tsx:716-745` — clears all cells in range; not from a text field, a menu (`SELECT`) included since record 36 (`isEditing`, `blocks.tsx:727`: Backspace on a focused menu cleared the cells, MEASURED in jsdom; in the browser the editor's own handler removed the whole table first, K0t), nor from the Undo / Redo buttons (fix 12 review R3-F1)
- [ ] paste into a cell — clipboard, the caret in a cell — `TableCellEditor.tsx:60` `onPaste` → `readCellPaste` (`poster/tablePaste.ts`, its rule table): an HTML `<table>` with no other text (Excel, Word, Google Sheets), or plain text with a tab or a line break (blank lines at its end aside: review round 1, R1-F2, a paragraph Chromium copied with a triple-click ends in two and emptied the cell below), is a grid, handed to the table (`onPasteGrid`, `blocks.tsx:1093` → `pasteGrid`), which fills from the focused cell across and down, grows by rows and columns to hold it (column widths kept unless columns are added, then even), and changes no cell outside the pasted area; a merged cell's text goes in its first cell and the cells it covers are written empty; each cell keeps bold, italic, underline, sub, sup and its line breaks, drops colour, highlight, font and size, and is stored as text ("<" as "&lt;"; source-code whitespace read as HTML draws it, `parsePasted`); text copied with a table (a paragraph above it) is read from the plain text instead, so nothing is dropped. Any other text goes into the cell at the caret, cleaned as a text block's paste is (`pastedHtml`, `poster/pasteClean.ts`) and with no line break at its end (an engine's interchange `<br>`, R1-F2), stored by the input event `execCommand('insertHTML')` fires. A paste with no text (an image alone) is left to the browser, as before. One undo step either way (fix 12's history: a multi-cell patch is a step of its own, a one-cell one is marked by the paste event). Fix 32 (`docs/fixes/32-table-paste.md`): the table's handler (`onPasteCapture` on the whole table, `parseTablePaste`) replaced the whole table with one built from any paste with text, so one line pasted into a 4×3 table left a 1×1 one, and a cell's text was stored as markup, so an `<img onerror>` pasted as text ran in the editor (MEASURED in Chromium, Firefox and WebKit, `scripts/table-paste-check.mjs` T1, G1–G3, X; `keep-work-check.mjs` H5; the review round's T-word-line, T-word-wrap-line, T-lines-trailing, T-triple-line, T-web-wrap-line). Not handled: a paste over a range of cells selected by dragging (no cell has the caret), comma-separated text, quoted fields in tab-separated text, formatting set by style (Google Sheets' bold), inserting rows or columns in the middle (Later)
- [ ] cell drag-select — mouse drag across cells — `blocks.tsx:932-962` — rectangular range selection
- [ ] block click — click — `blocks.tsx:1930-1947` — selects block; `Shift`/`⌘`/`Ctrl`+click = additive toggle (`blocks.tsx:1932`)
- [ ] block drag from body — pointer drag (not image/logo) — `blocks.tsx:1948-1960` — move block
- [ ] block right-click — gesture (non-table, non-text blocks) — `blocks.tsx:1961-1980` — opens block context menu
- [ ] `ResizeHandles` — 8 (or 4 corner) drag handles — `blocks.tsx:2391-2398` — resize block; corners-only for contain-mode images; which of them a block draws follows its size on screen (`blockControls`, `selectionLayout.ts`; `blocks.tsx:1952-1972`, from the padding box as rendered, `selectionRoom.ts`): no edge handles along an axis under 72 px, only the bottom row (or right column) under 24 px on one axis, only the bottom-right corner under 24 px on both (plan item 19, `docs/fixes/19-controls-one-size.md`)
- [ ] handle row (move, type label, replace, crop, delete, and rotate when below has no room) — `blocks.tsx:2403-2643` — drawn in px and scaled back by the zoom about its bottom edge (`UNZOOM`), its bottom 14 px above the block at every zoom; on a turned block it is counter-rotated about its own centre, 26 px out from the block's edge, so it stays upright and clear of the block's handles at 180° (`blocks.tsx:2438-2441`; record 19, review F1) (plan item 19, `docs/fixes/19-controls-one-size.md`); the label only from 120 px wide, replace/crop/delete hidden under 24 px on both axes; zoomed out under 35 % (`OVERVIEW_ZOOM`, measured), a row whose buttons are wider than its block on screen (`handleRowWidth`: move, delete, and an image's or logo's replace and crop, 24 px each 4 px apart: 52 px, 108 px for an image or logo) draws only the move button, no replace, crop, delete or rotate control (record 19, review F3); delete then stays on the Delete/Backspace keys and the right-click menu's `Delete` (blocks other than the table and the text-like ones); from 35 % up the row is whole however narrow the block; where the buttons are drawn the label shows only if the row has room for it
- [ ] `Drag to move (or use arrow keys)` — circular move handle (24 px hit area, 20 px circle) — `blocks.tsx:2461-2493` — drag → move block
- [ ] `Replace logo` / `Replace image` — circular button (image/logo only; not drawn under 35 % zoom while the row is wider than the block, review F3) — `blocks.tsx:2539-2578` — dispatches `postr:replace-block` → opens picker/file input
- [ ] `Crop image` / `Exit crop` — circular toggle (image/logo only, `aria-pressed`; not drawn under 35 % zoom while the row is wider than the block, review F3: crop mode, once on, keeps its own Cancel / Apply bar) — `blocks.tsx:2579-2606` — toggles `CropOverlay` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Delete block` — red circular button (not drawn under 35 % zoom while the row is wider than the block, review F3) — `blocks.tsx:2610-2637` — `onDelete(b.id)`
- [ ] `Drag to rotate — snaps at 0/45/90/135/180° (Shift = 15° steps)` — circular rotate handle (`rotateButton`, `blocks.tsx:1975-2002`) — below the block in a box scaled back by the zoom, its 24 px hit area 14 px under the block (`blocks.tsx:2661-2705`); the last button of the handle row when below it would meet the ZoomBar or leave the visible canvas (`rotateFitsBelow`, `selectionLayout.ts`; read from the screen on each render and when the canvas resizes, `selectionRoom.ts`); none under 24 px on both axes, nor under 35 % zoom while the handle row is wider than the block (review F3) (plan item 19, `docs/fixes/19-controls-one-size.md`) — drag → rotate · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Duplicate` `⌘D` — block context-menu item — `blocks.tsx:2604` — `onDuplicate(b.id)`
- [ ] `Bring Forward` — block context-menu item — `blocks.tsx:2605` — `onReorder(b.id, 1)`
- [ ] `Send Back` — block context-menu item — `blocks.tsx:2606` — `onReorder(b.id, -1)`
- [ ] `Delete` `⌫` — block context-menu item (danger) — `blocks.tsx:2607` — `onDelete(b.id)`
- [ ] context-menu backdrop — click-catcher overlay — `blocks.tsx:2570-2583` — dismisses block menu
- [ ] `CropOverlay` — inline crop UI mount (image/logo, selected+cropMode) — `blocks.tsx:2188-2194,2217-2223` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `FloatingFormatToolbar` — portal toolbar mount — `blocks.tsx:2561` — shows on text selection

**Copy**
- [ ] "+ Logo" — placeholder label — `blocks.tsx:249` — editor only (`data-postr-editor-ui`, record 31)
- [ ] "presets · upload · reuse" — placeholder hint — `blocks.tsx:251` — editor only (as above)
- [ ] "Poster logo" — img alt — `blocks.tsx:181`
- [ ] "+ Upload figure" — placeholder label — `blocks.tsx:449` — editor only: the button carries `data-postr-editor-ui`, so the PDF, the thumbnail and the PowerPoint file never show it (record 31)
- [ ] "click to browse · drag to move" — placeholder hint — `blocks.tsx:450` — editor only (as above)
- [ ] `"{file.name}" doesn't look like an image (got {type}).\n\nUpload PNG, JPEG, GIF, WebP, or SVG instead.` — alert() error — `blocks.tsx:110-113`
- [ ] `"{file.name}" is {mb} MB — too large.\n\nImages must be under 10 MB. Try compressing the PNG/JPEG in Preview (macOS) or an online tool.` — alert() error — `blocks.tsx:118-121`
- [ ] `Couldn't read "{file.name}". The file may be corrupted or unreadable.` — alert() error — `blocks.tsx:127-129`
- [ ] `{caption plain-text} || 'Figure'` — img alt — `blocks.tsx:349`
- [ ] "Add authors in sidebar →" — empty state (×2 variants) — `blocks.tsx:1355,1370` — editor only (`data-postr-editor-ui`, record 31); with institutions and no author the institutions still print
- [ ] " · " — institution separator — `blocks.tsx:1375,1430`
- [ ] ", " — author separator — `blocks.tsx:1417`
- [ ] "*Equal contribution" — footnote marker line — `blocks.tsx:1439`
- [ ] "†Corresponding author" — footnote marker line — `blocks.tsx:1441`
- [ ] "Add references in Refs tab →" — empty state — `blocks.tsx:1464` — editor only (`data-postr-editor-ui`, record 31); the PowerPoint file writes nothing for an empty references block
- [ ] "References" — refs-block heading — `blocks.tsx:1485`
- [ ] `Poster made with postr.sh https://postr.sh` — injected last reference entry; a PDF saved with Glow up leaves it out (`data-postr-ack-reference`, `export/stripPostrMarks.ts`) (rawText from `@/export/attribution.ts:276`; bold via `ACK_REFERENCE_ID` check at `blocks.tsx:1496`)
- [ ] `Figure {N}.` / `Table {N}.` — auto caption prefix — `blocks.tsx:1627` — reading order, down each column (record 28; it was top edge then left edge, across the columns); charts share the figures' sequence in the editor and the exports; Export › Preview poster shows them too (it showed no caption before record 28)
- [ ] `{b.type}` (e.g. "image", "table") — block-type pill on selection chrome — `blocks.tsx:2507` — only on a block 120 px wide or more on screen (plan item 19); its width, read on each render (`selectionRoom.ts`), counts in the handle row's (review F3)
- [ ] `{rotation}°` — rotation readout in pill — `blocks.tsx:2510`
- [ ] "Poster title" — the title's grey prompt (`DEFAULT_PROMPTS.title`, `poster/startingText.ts`; was "Poster Title" and never drawn: no stylesheet read `data-placeholder` until record 29) — `blocks.tsx` — drawn by `index.css` on an empty, unfocused block on the canvas (`#poster-canvas`; `data-empty`, set from the stored text; a lone `<br>` counts as empty); not in Export › Preview poster (review round 1, R1-01), never printed or exported; the dashboard thumbnail, a picture of the canvas, draws it
- [ ] "Section Heading" — a heading's grey prompt (`DEFAULT_PROMPTS.heading`) — `blocks.tsx` — as above (record 29)
- [ ] "Type here… (type / for symbols)" — a text block's grey prompt (`DEFAULT_PROMPTS.text`), or the block's own `prompt` (a template text block's guidance sentence) — `blocks.tsx` — as above (record 29)
- [ ] the table's prompt ("Type or paste", `TABLE_PROMPT`, `templates.ts`) — in the first body cell (`TableCellEditor` `placeholder`) while every body cell is empty (`tablePromptFor`, `startingText.ts`) — record 29
- [ ] `{headingNumber}.` — auto heading number — `blocks.tsx:2106` — numbered in the poster's reading order (`poster/readingOrder.ts`, record 28): bands of wide blocks top to bottom, then columns left to right, each top to bottom; not the block array, so Bring Forward or a pasted heading no longer renumbers; the exports use the same function (`export/posterContent.ts`)
- [ ] "⌘D" — shortcut hint in context menu — `blocks.tsx:2573`
- [ ] "⌫" — shortcut hint in context menu — `blocks.tsx:2576`
- [ ] `Cell ({r + 1}, {c + 1})` — table context-menu header — `blocks.tsx:1295`

**Graphics**
- [ ] 1×1 transparent GIF (`PLACEHOLDER_SRC`) — img data-URI — `blocks.tsx:49-50` — fills img while `storage://` URL resolves
- [ ] move icon (4-arrow cross) — inline-svg — `blocks.tsx:2468-2484` — move handle
- [ ] replace icon (circular arrows) — inline-svg — `blocks.tsx:2554-2567` — replace button
- [ ] crop icon — inline-svg — `blocks.tsx:2584-2596` — crop toggle · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] X icon — inline-svg — `blocks.tsx:2615-2627` — delete button
- [ ] rotate icon (two chasing arrows) — inline-svg — `blocks.tsx:1991-1996` — rotate handle · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] rotate stem — css line, 1.5 × 16 px on screen (scaled back) — `blocks.tsx:2654-2673` — connects rotate handle to block, only while the rotate is below · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] active-cell row + column bands — css overlay — `blocks.tsx:858-893` — table focus guides (Excel-style)
- [ ] affiliation `*` / `†` superscript markers — text glyphs — `blocks.tsx:1403-1404` — author line

#### `poster/boundsCheck.ts` — OOB detection (logic; produces user-visible message strings)

**Copy**
- [ ] `{block.type} block is completely outside the poster — it won't appear in print.` — warning message (severity full) — `boundsCheck.ts:58` — rendered in the Issues tab (since fix 03 the banner shows only the count, `PosterEditor.tsx:3416`)
- [ ] `{block.type} block extends past the {edges.join(' and ')} edge{s} — content may be cut off in print.` — warning message (partial) — `boundsCheck.ts:59` — same render sites

#### `poster/CropOverlay.tsx` — Inline 4-edge crop UI for image/logo blocks · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

**Elements**
- [ ] `crop top edge` — edge drag handle (`role="button"`) — `CropOverlay.tsx:173` (handle render `:218-282`: a 24 px hit area centred on the crop line around a 16 × 6 px pill, scaled back by the zoom about its placing corner, out of the stylesheet's button transition (`data-no-anim`, `:250-253`) so it does not animate for 120 ms after a zoom change (record 19, review F2); plan item 19, `docs/fixes/19-controls-one-size.md`) — drag grows top crop %
- [ ] `crop right edge` — edge drag handle — `CropOverlay.tsx:174` — drag grows right crop %. Every edge's drag (`startDrag`, `CropOverlay.tsx:95-144`) commits the crop on each move (the live preview) and is ONE undo step from pointerdown to pointerup (`holdDragStep`, `:106`; fix 12, the merge review's F1: one step per move had let one gesture of ~330 moves empty the 100-step history)
- [ ] `crop bottom edge` — edge drag handle — `CropOverlay.tsx:175` — drag grows bottom crop %
- [ ] `crop left edge` — edge drag handle — `CropOverlay.tsx:176` — drag grows left crop %
- [ ] Cancel / Reset / Apply bar — `CropOverlay.tsx:178-213` — 24 px buttons, its top 4 px under the image at every zoom (scaled back about its top edge; plan item 19)
- [ ] `✕` `Cancel (Esc)` — button — `CropOverlay.tsx:200-202` — reverts to open-time snapshot, exits
- [ ] `↺` `Reset crop (revert to no crop, stay in crop mode)` — button — `CropOverlay.tsx:203-209` — clears crop, stays open
- [ ] `✓` `Apply crop (Enter)` — primary button — `CropOverlay.tsx:210-212` — closes (crop already committed live)
- [ ] `Escape` — keyboard — `CropOverlay.tsx:83-85` — cancel; the overlay is marked `data-postr-takes-escape` (`CropOverlay.tsx:163`), so that Esc does not also deselect the image (record 36)
- [ ] `Enter` — keyboard — `CropOverlay.tsx:78-80` — apply

**Copy** — none beyond the button labels/titles above.

**Graphics**
- [ ] kept-region rect with 9999px dark dim mask — css overlay — `CropOverlay.tsx:147-156` — darkens cropped-away area; its 2-unit frame stays in the sheet's units (grows with the zoom), as the block's selection border does

#### `poster/FloatingFormatToolbar.tsx` — Notion-style selection toolbar (+ docked variant for sidebar)

**Elements** (`FormatToolbarButtons`, `FloatingFormatToolbar.tsx:268-376`; floating mount `:409-456`; docked export `:397-407` used by sidebar Edit tab). Each button's `execCommand` fires an `input` event the editor commits; a format change is an undo step of its own (fix 12). Each button shows its state for the selection (`aria-pressed`; record 39). Line numbers below are from before fix 12 except where noted.
- [ ] `B` `Bold` — execCommand button (`aria-pressed`) — `FloatingFormatToolbar.tsx:256` — `execCommand('bold')`
- [ ] `I` `Italic` — execCommand button — `FloatingFormatToolbar.tsx:257` — `execCommand('italic')`
- [ ] `U` `Underline` — execCommand button — `FloatingFormatToolbar.tsx:258` — `execCommand('underline')`
- [ ] `S` `Strike Through` (label "S", title via cmdButton = 'S') — execCommand button — `FloatingFormatToolbar.tsx:259` — `execCommand('strikeThrough')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `x²` `Superscript (⌃⇧=)` on a Mac, `Superscript (Ctrl+Shift+=)` elsewhere — toggle button (`aria-pressed`, from the markup) — `FloatingFormatToolbar.tsx:288` (`scriptButton` `:169`) — `scriptFormat.ts` `toggleScript('sup')`: wraps the selection in `<sup>`, removes it when it is all superscript, takes subscript away; one undo step (record 39)
- [ ] `x₂` `Subscript (⌃=)` on a Mac, `Subscript (Ctrl+=)` elsewhere — toggle button — `FloatingFormatToolbar.tsx:289` — `toggleScript('sub')`, the same with `<sub>` (record 39)
- [ ] `•` — bulleted-list button (`aria-pressed`: the selection in a `<ul>`, record 39) — `FloatingFormatToolbar.tsx:302` — `execCommand('insertUnorderedList')`
- [ ] `1.` — numbered-list button (`aria-pressed`: the selection in an `<ol>`, record 39) — `FloatingFormatToolbar.tsx:303` — `execCommand('insertOrderedList')`
- [ ] `⇥` — indent button — `FloatingFormatToolbar.tsx:289` — `execCommand('indent')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `⇤` — outdent button — `FloatingFormatToolbar.tsx:290` — `execCommand('outdent')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] (removed by fix 12, owner decision 8: the alignment buttons `⟸ ≡ ⟹` and `A−` / `A+`. Neither ever reached the poster: A+ fired no input event, and the sanitizer keeps only `color` and `background-color`, so a size or an alignment was dropped by the next save. Text size was then the Edit tab's Font size field, per text level; since record 33 it is the top bar's A− / A+ for the whole poster (Style › Typography for one level); headings' alignment is Style › Headings. Record `docs/fixes/12-one-undo-history.md`.)
- [ ] `Highlight · Yellow` — swatch button — `FloatingFormatToolbar.tsx:341` (constant `:115`) — `execCommand('hiliteColor','#FFEB3B66')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Highlight · Green` — swatch button — `FloatingFormatToolbar.tsx:341` (constant `:116`) — `'#4CAF5055'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Highlight · Blue` — swatch button — `FloatingFormatToolbar.tsx:341` (constant `:117`) — `'#2196F355'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Highlight · Red` — swatch button — `FloatingFormatToolbar.tsx:341` (constant `:118`) — `'#FF572255'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Highlight · Purple` — swatch button — `FloatingFormatToolbar.tsx:341` (constant `:119`) — `'#9C27B055'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `∅` `Clear highlight` — swatch button — `FloatingFormatToolbar.tsx:342` — `hiliteColor 'transparent'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Text · Red` — swatch button — `FloatingFormatToolbar.tsx:349-351` (constant `:124`) — `foreColor '#ef4444'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Text · Orange` — swatch button — constant `FloatingFormatToolbar.tsx:125` — `'#f97316'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Text · Green` — swatch button — constant `FloatingFormatToolbar.tsx:126` — `'#16a34a'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Text · Blue` — swatch button — constant `FloatingFormatToolbar.tsx:127` — `'#2563eb'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Text · Purple` — swatch button — constant `FloatingFormatToolbar.tsx:128` — `'#7c3aed'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `∅` `Default color` — swatch button — `FloatingFormatToolbar.tsx:352` — `foreColor 'inherit'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Clear` `Clear formatting` — button — `FloatingFormatToolbar.tsx:357-374` — `execCommand('removeFormat')`
- [ ] `💬` `Comment on selection` — button — `FloatingFormatToolbar.tsx:377-399` — dispatches `postr:comment-text` (blockId + offsets + quote). **Only with `SHARING_ENABLED`** (off since 2026-09-30, fix 23); `PosterEditor` also ignores the event while it is off

**Copy** — none beyond labels/titles above (dividers are pure css).

**Graphics**
- [ ] 💬 — emoji — `FloatingFormatToolbar.tsx:396` — comment button (only with `SHARING_ENABLED`)
- [ ] `∅` — text glyph — `FloatingFormatToolbar.tsx:224` — "none" swatches
- [ ] vertical divider bars — css — `FloatingFormatToolbar.tsx:261,276,292,337,345,355` (and `:379`, before the comment button, only with `SHARING_ENABLED`)

#### `poster/GroupFrame.tsx` — Multi-select bounding box (union rect + group move/resize)

**Elements**
- [ ] group bounding box — drag-anywhere move surface — `GroupFrame.tsx:114-128` — drag → `onGroupMove(dx,dy)`; placed from the blocks' stored geometry (95.6 units below a text block's rendered bottom in fix 19's harness, claim Gf: on the Later list); the drag is ONE undo step whose ⌘Z puts every block back and whose ⌘⇧Z re-applies it (`PosterEditor.tsx` `handleGroupDragEnd`; record 36 K4, OF-06, item 6: the step used to hold the dragged poster, so the first ⌘Z did nothing; MEASURED in three engines, `undo-history-check.mjs` K4m); a drag that changes nothing (released where it started, or under half a grid step) adds no step, here and for one block's drag (`posterStore.ts` `setBlocks`; record 36's review, R36-1, MEASURED in three engines, K4j)
- [ ] `ResizeHandles` — 8 group resize handles — `GroupFrame.tsx:133-137` — drag → `onGroupResize(handle,dx,dy)`; fewer on a box small on screen, by the block rule (`blockControls`; plan item 19, `docs/fixes/19-controls-one-size.md`); one undo step, as the move (record 36, K4r)

**Copy** — none.

**Graphics**
- [ ] dashed accent outline — four 1.5 px strips (4 px dashes every 7 px), one size on screen (scaled back across; plan item 19) — `GroupFrame.tsx:106-112,129-132`

#### `poster/GuidelinesPanel.tsx` — Right-side reference rail: scratch-pad checklist, conference specs, writing guide, shortcuts cheatsheet, resources · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**

**Elements**
- [ ] `Hide guidelines` — X button — `GuidelinesPanel.tsx:576` — `onToggle()` → closes panel; a held Enter acts once (`ignoreRepeatedEnter`); focus returns to the Show toggle only if it was inside the panel (fix 03)
- [ ] `Scratch Pad ({done}/{total})` — section toggle — `GuidelinesPanel.tsx:595-599` — collapse/expand
- [ ] template `<select>` — select — `GuidelinesPanel.tsx:603-635` — `applyTemplate(name)` loads checklist into scratch pad
- [ ] `Save as...` — button — `GuidelinesPanel.tsx:645` — opens InputModal
- [ ] item checkbox — `<input type="checkbox">` ×N — `GuidelinesPanel.tsx:647-652` — `toggleItem(id)`
- [ ] item text input `New item...` — `<input>` ×N — `GuidelinesPanel.tsx:653-665` — `updateItemText`
- [ ] `×` `Remove` — button ×N — `GuidelinesPanel.tsx:675` — `removeItem(id)`
- [ ] `+ Add item` — button — `GuidelinesPanel.tsx:686` — `addItem()`
- [ ] notes textarea `Reminders, talking points, reviewer feedback...` — textarea — `GuidelinesPanel.tsx:688-707` — `updateNote` → localStorage `postr.scratch-note`
- [ ] `Conference Guidelines ({GUIDELINES.length})` — section toggle — `GuidelinesPanel.tsx:720`
- [ ] `Writing Guide ({WRITING_TIPS.length})` — section toggle — `GuidelinesPanel.tsx:736`
- [ ] `Shortcuts & Manipulations` — section toggle — `GuidelinesPanel.tsx:755`
- [ ] `General Resources ({GENERAL_RESOURCES.length})` — section toggle — `GuidelinesPanel.tsx:764`
- [ ] conference card header (×7: APA, SfN, APS, ACNP, SOBP, ECNP, SPSP) — expand toggle button — `GuidelinesPanel.tsx:801-814`
- [ ] `{g.urlLabel} ↗` — external link ×7 — `GuidelinesPanel.tsx:851-858` — opens conference URL (new tab)
- [ ] writing-tip card header (×6) — expand toggle — `GuidelinesPanel.tsx:1225-1238`
- [ ] `Source: {s.source} ↗` — external link ×5 (4 sections have sources… 5 with source+url) — `GuidelinesPanel.tsx:1264-1272`
- [ ] resource link (×5, name + description) — external `<a>` — `GuidelinesPanel.tsx:763-774`
- [ ] `Save as template` InputModal — modal (external component) — `GuidelinesPanel.tsx:779-787` — confirm → `saveCurrentAsTemplate`

**Copy**
- [ ] "Poster Guidelines" — panel heading — `GuidelinesPanel.tsx:566`
- [ ] "Official requirements from major conferences. Click to expand." — subheading — `GuidelinesPanel.tsx:569`
- [ ] "Load template..." — disabled select option — `GuidelinesPanel.tsx:625`
- [ ] "Built-in" — optgroup label — `GuidelinesPanel.tsx:626`
- [ ] "Custom" — optgroup label — `GuidelinesPanel.tsx:632`
- [ ] `{t.name} ({t.items.length})` — option label template — `GuidelinesPanel.tsx:625,631`
- [ ] "Notes" — label — `GuidelinesPanel.tsx:689`
- [ ] "Save as template" — modal title — `GuidelinesPanel.tsx:787`
- [ ] "Give your checklist template a name so you can reuse it on future posters." — modal message — `GuidelinesPanel.tsx:782`
- [ ] "e.g. My Meta-Analysis Checklist" — modal placeholder — `GuidelinesPanel.tsx:789`
- [ ] "Save template" — modal confirm label — `GuidelinesPanel.tsx:784`
- [ ] `Note: {g.sizeNote}` — size note template — `GuidelinesPanel.tsx:819-821`
- [ ] "Element" / "Min" / "Ideal" — font-table headers — `GuidelinesPanel.tsx:827-829`
- [ ] `—` — missing recommended-font fallback — `GuidelinesPanel.tsx:837`
- [ ] GUIDELINES constant (`GuidelinesPanel.tsx:57-261`) — conference rows rendered by ConferenceCard. Verbatim fields per row `{conference / field / size / sizeNote / fonts(element:min:recommended) / tips / urlLabel}`:
  - APA / Psychology / `48" × 72" (4' high × 6' wide)` / "Maximum poster size — APA sets the poster maximum equal to the board, so you may fill it entirely. Landscape." / Title 72pt→158pt, Headings 46pt→56pt, Body 24pt→36pt, Captions 18pt / tips: "Sans-serif font (Arial, Calibri recommended)", "Title readable from 10–15 feet", ""Better Poster" modification template available from APA", "Dark text on white/off-white, or white on dark — verify contrast" / "APA Convention — Poster Presenters" — `GuidelinesPanel.tsx:58-85`
  - SfN / Neuroscience / `72" × 48" (6' × 4') landscape` / "Board is 6ft wide × 4ft high — this is a maximum, not a required size. A smaller poster is fine." / Title 72pt→85pt+, Headings 36pt→48pt, Body 24pt→28–32pt, Captions 18pt / tips: "Readable from 4–6 feet away", "Sans-serif strongly preferred", "Figures should dominate — minimize text", "Number your poster with your assigned board number" / "SfN Neuroscience 2026 — Poster Sessions" — `GuidelinesPanel.tsx:86-121`
  - APS / Psychological Science / `A0 — 33.1" × 46.8" (84.1 × 118.9 cm)` / "A0, landscape or portrait. Note this is metric A0, not a US size — considerably narrower than a 48"×96" board." / Headings 30pt, Body 20pt / tips: "Content readable from 3 feet", "Assertion-evidence format encouraged", "No A/V equipment allowed at standard poster sessions", "Include QR code linking to your OSF/preprint" / "APS 2026 — Poster Rules & Guidelines" — `GuidelinesPanel.tsx:122-152`
  - ACNP / Neuropsychopharmacology / `45" × 45" (square)` / "Maximum 45×45 inches, square. Confirmed for the January 2027 annual meeting." / Title 72pt, Body 24pt / tips: "Mount at eye level", "Include institutional logo and funding acknowledgments", "Download the yearly poster guidelines PDF from ACNP" / "ACNP — Submissions & Guidelines" — `GuidelinesPanel.tsx:153-176`
  - SOBP / Biological Psychiatry / `48" × 48" (4' × 4')` / "Maximum 4ft × 4ft. ⚠ Most recent published SOBP guidance found is from 2018 — confirm against your acceptance letter before printing." / Title 72pt, Body 24pt / tips: "Square format increasingly common", "Data-forward: figures > text" / "SOBP — Meetings" — `GuidelinesPanel.tsx:177-205`
  - ECNP / European Neuropsychopharmacology / `A0 portrait — 84.1 × 118.9 cm (33.1" × 46.8")` / "A0, portrait, one page, submitted as PDF. ECNP prints posters for presenters. Source is the 2025 congress guidance — re-check for your congress year." / Title 72pt, Headings 36pt, Body 24pt / tips: "A0 portrait — narrower than a typical US landscape poster, so plan a vertical column flow", "Casual observer should grasp the message within seconds", "Disclose conflicts of interest at the bottom", "Posters hung after 09:00 may not qualify for the ECNP Poster Award" / "ECNP 2025 — Poster Guidelines" — `GuidelinesPanel.tsx:206-235`
  - SPSP / Social/Personality Psychology / `48" × 72" (4' high × 6' wide)` / "Posters must fit within the board. Landscape." / Title 72pt, Body 24pt / tips: "Do NOT use foam-core or thick heavy materials", "Cannot set materials on the floor or lean against the board", "Keep methods brief — focus on results + implications", "Fabric printing recommended (Spoonflower) — reusable, wrinkle-free" / "SPSP 2025 — Poster Presenter Guidelines (PDF)" — `GuidelinesPanel.tsx:236-260`
- [ ] WRITING_TIPS constant (`GuidelinesPanel.tsx:272-343`) — 6 sections rendered by WritingTipCard:
  - "Section Structure": "Introduction (~200 words): Why it matters → brief background → the gap → your hypothesis.", "Methods (~200 words): Equipment + procedure. Use flowcharts instead of paragraphs. Mention stats.", "Results (~200 words + legends): State if procedures worked, then data. Figures > tables.", "Conclusions (~200 words): Restate key result → why it matters → future directions.", "Total target: under 800–1000 words. More than 1000 is "problematic"." (source "Colin Purrington") — `:273-284`
  - "Saving Space": "Aim for 20% text, 40% figures, 40% whitespace.", "Use bullet points, not paragraphs. Lists of sentences, not blocks of prose.", "Only cite key references integral to your study — refs are wordy. Use smaller font for refs.", "Say the rest verbally — the poster is a conversation starter, not a paper.", "Cut every sentence that doesn't answer "so what?"" (source "UCLA / Ohio State poster guides") — `:285-296`
  - "Tables vs. Text": "Use a table when you have 3+ comparable items with 2+ dimensions (e.g. Study × d × CI).", "Use inline text when comparing just 2 values — "Group A scored higher than B (d = 0.42, p < .01)."", "Bold or highlight the row/column the reader should focus on.", "Figures > tables > text for communicating results. Use tables only when exact numbers matter.", "Min 20pt font in tables. If you can't fit it at 20pt, the table has too many columns." (source "Ohio State Poster Guide") — `:297-308`
  - "Color Strategy": "Pick 2–3 colors max. Use them consistently: one for Group A, one for Group B, across ALL figures and tables.", "Same color = same concept throughout the poster. If treatment is blue in Methods, it's blue in Results.", "Don't rely on color alone to distinguish groups — add patterns, labels, or shapes as fallback.", "Test contrast with WebAIM's free checker. Dark text on light bg, or light on dark — never mid-tones on mid-tones.", "Print a small test page — screen colors ≠ printed colors." (source "UChicago Library") — `:309-320`
  - "Text Formatting to Highlight": "Bold your key statistics (p-values, effect sizes, CIs) so skimmers can find them instantly.", "Use italic for emphasis within sentences, not for entire paragraphs.", "Color a key result (e.g. significant p-value in your accent color) — but sparingly.", "Left-align body text. Never center body paragraphs — it's harder to read.", "Add breathing room: line spacing 1.3–1.5× for body text." (no source) — `:321-330`
  - "Common Beginner Mistakes": "Too much text — the #1 mistake. If your poster reads like a paper, cut 60%.", "Unreadable figure legends — they must stand alone without the presenter explaining.", "No clear "take-home message" — add one sentence in the title or conclusion that a passerby can grasp.", "Using the poster as a teleprompter — don't read from it. Talk naturally, point at figures.", "Forgetting to include your email / QR code — the poster lives on after you leave." (source "Better Posters / Purrington") — `:331-342`
- [ ] GENERAL_RESOURCES constant (`GuidelinesPanel.tsx:345-371`) — 5 link cards: "Colin Purrington — Designing Conference Posters" / "Title 85pt, body 32pt, captions 24pt. Target <1000 words. 45-65 chars per line."; "Better Posters (Zen Faulkes)" / "ADA accessibility: 66pt from 6ft, 120pt from 10ft. "Design with empathy.""; "Better Posters — Font Size Article" / ""Your poster text is too damn small" — why 24pt body is half the ADA standard."; "NYU Poster Design Tips" / "Min 18pt any text. 300-800 words. 120+ ppi images. 1-inch margins."; "UAB Poster Design — Font Size Chart" / "Font size reference chart by poster dimension. Purrington-style specs."
- [ ] BUILT_IN_TEMPLATES constant (`GuidelinesPanel.tsx:393-453`) — 4 checklist templates: "Standard Poster" (10 items: 'Draft title + key finding sentence', 'Write Introduction (~200 words)', 'Write Methods (~200 words)', 'Create results figure + table', 'Write Conclusions (~200 words)', 'Add references (3-5 key citations)', 'Add authors + affiliations', 'Check figure readability (paste R/Python code)', 'Review against conference size requirements', 'Proofread — total under 1000 words?'); "Quick Poster (Minimal)" (6 items: 'Title + one-sentence finding', 'Background (3 bullet points)', 'Method (1 paragraph)', 'Key result figure', 'Conclusion + future directions', 'References (3 max)'); "Meta-Analysis" (10 items: 'PRISMA flow diagram', 'Search strategy description', 'Inclusion/exclusion criteria table', 'Forest plot (main outcome)', 'Heterogeneity stats (I², Q)', 'Sensitivity/subgroup analyses', 'Funnel plot for publication bias', 'Summary of findings table', 'Limitations + future directions', 'PROSPERO registration number'); "RCT / Clinical Trial" (9 items: 'CONSORT flow diagram', 'Primary + secondary outcomes defined', 'Participant demographics table', 'Intervention description', 'Results table (effect sizes + CIs)', 'Adverse events summary', 'Clinical significance statement', 'Trial registration number', 'Funding + COI disclosure')
- [ ] ShortcutsPanel copy (`GuidelinesPanel.tsx:881-971`) — group titles + rows:
  - "Select a block": "Click a block on the canvas" / "Shows the selection frame, external handles, and the Edit tab in the sidebar."; "Click an empty area" / "Deselects. Arrow keys and Delete only fire while a block is selected." — `:884-891`
  - "External handles (appear when selected)": "Move — top-left, purple. Drag to reposition. Required for image and logo blocks (the browser's native image-drag otherwise hijacks the pointer)."; "Rotate — bottom-center, connected by a stem. Drag in a circle around the block."; "Delete — top-right, red. One click removes the block."; "Resize — bottom-right corner of the frame. Drag to resize. When a block is rotated, resize still follows the block's local "right/down" direction." — `:893-910`
  - "Keyboard": "Nudge by 1/2 inch (one grid cell); a block on the grid stays on it." (record 36's review, R36-3: it said "— default respects the grid", but the nudge does not snap); "Nudge by 1/10 inch — fine sub-grid adjustment." (its key chip ⌘ on a Mac, Ctrl elsewhere, record 36; it read Shift); "Select every block. The credit block stays out." (⌘ / Ctrl + A, record 36); "Leave the text you are typing in on the poster; the block stays selected. Press again to deselect." (Esc, record 36; "on the poster" since its review, R36-3: in a sidebar field Esc is the field's); "Delete the selected block. Backspace works too."; "Undo. ⌘⇧Z or ⌘Y to redo."; "Toggle the left sidebar (Notion-style)." — `:918-940` (the panel is hidden while `EDITOR_EXTRAS_ENABLED` is off, record 29)
  - "Rotation tricks": "Dragging the rotate handle magnetically snaps at 0° / 45° / 90° / 135° / 180° with a 4° catch radius. Loose enough that intentional 43° rotations still work."; "Hold while rotating → hard 15° steps instead of magnetic. Useful when you want every rotation to land on a clean multiple." — `:930-939`
  - "Tables": "Move to the next cell. Shift+Tab goes backward."; "Paste rows from Excel or Word — Tabs become columns, newlines become rows. The cells fill the table from the cell you paste into, and the table grows to fit." (fix 32; matches the paste, `table-paste-check.mjs` G1–G3); "Right-click a cell — Custom context menu to insert or delete a row or column, or clear the cell." — `ShortcutsPanel`'s `ShortcutGroup title="Tables"`
  - "💡 Tip: autosave runs continuously, so you can experiment freely. The autosave pill in the top-right of the canvas shows when the latest change landed on the server." — tip box — `:953-968`

**Graphics**
- [ ] X icon — inline-svg — `GuidelinesPanel.tsx:587-589` — hide button
- [ ] `▸` chevron — text glyph (rotates 90°) — `GuidelinesPanel.tsx:811,1190,1235` — section/card toggles
- [ ] select dropdown chevron — svg data-URI background — `GuidelinesPanel.tsx:616`
- [ ] KeyBadge icons: move / rotate / delete / resize — inline-svg ×4 — `GuidelinesPanel.tsx:1087-1125` — shortcuts cheatsheet
- [ ] `↻` — text glyph — `GuidelinesPanel.tsx:931` — rotation-tricks badge
- [ ] `<kbd>` key chips (↑ ↓ ← →, ⌘ or Ctrl, A, Esc, Shift, Delete, Backspace, Z, Y, /, Tab) — styled kbd elements — `GuidelinesPanel.tsx:1139-1168`
- [ ] 💡 — emoji — `GuidelinesPanel.tsx:965` — tip box

#### `poster/PosterEditor.tsx` — Top-level editor: sidebar/canvas wiring, zoom, rulers, grid, drag guides, overlays, modals, shortcuts

**Elements**
- [ ] `Back to Editor` — button (preview mode) — `PosterPreviewOverlay.tsx:196` — calls `onExit`
- [ ] `Print / Save PDF` — button (preview mode) — `PosterPreviewOverlay.tsx` — a poster with a look nobody has paid for gets the save window first (§6.18); else calls `onPrint` = the one print function `printPoster` (record 30), which leaves Preview itself and measures the shown sheet before copying it (it used to copy the hidden sheet, whose title measured 0 tall: the title ran into the authors, OF-07). Preview's own drawing gets the title's shift measured before it opened
- [ ] Preview overlay — render site — `PosterEditor.tsx:3216` — `{previewMode && <PosterPreviewOverlay …/>}`, rendered from the editor's SINGLE return. Preview **hides** the editor tree (`display:none` + `inert`) and never unmounts it — `printPoster` clones `#poster-canvas` live, and four subscriptions hold its nodes. Rewritten 2026-09-13; see `PosterPreviewOverlay.tsx`'s header and `docs/stress-test/TRIAGE.md`.
- [ ] `Duplicated` ConfirmModal — modal — `PosterEditor.tsx:2304-2316` — confirm navigates to `/p/{newId}`
- [ ] `Dismiss` — button on duplicate-error toast — `PosterEditor.tsx:2425-2437` — clears error
- [ ] `Comments` — button (mobile share bar only) — `PosterEditor.tsx:2466-2487` — opens comments sheet — Share view only: not reachable while `SHARING_ENABLED` is off (fix 23)
- [ ] `Make your own` — link (mobile share bar) — `PosterEditor.tsx:2488-2507` — navigates to `/` — Share view only: not reachable while `SHARING_ENABLED` is off (fix 23)
- [ ] `Show sidebar` / title `Show sidebar (⌘/)` — reveal-tab button (sidebar closed, desktop) — `PosterEditor.tsx:2742-2782` — opens sidebar; fixed 16 px from the left, centred in the editor's top bar (top 4 px; 16 px for a read-only viewer, who has no bar; fix 12 merge review F2)
- [ ] canvas rubber-band — pointer drag on workspace — `PosterEditor.tsx:2568-2635` — marquee multi-select (click = deselect)
- [ ] pinch / `Ctrl`+wheel — gesture — listener `PosterEditor.tsx:1350` — cursor-anchored zoom, 10× ceiling; the floor is min(0.2, the fit, the current zoom), so a pinch does not zoom the wrong way (one exception handed on: a pinch during the guidelines panel's 280 ms slide, record 03 section 10) (`clampZoom`, `workspaceGeometry.ts`; fix 03)
- [ ] keyboard focus ring — `button:focus-visible` in `index.css` sets the outline `!important`, so it draws on buttons styled with an inline `all: 'unset'`; buttons marked `data-focus-inset` (guidelines section headers and Save as…, the author ▲ ▼ ×, Post comment) and the sidebar tabs draw it inset (−2 px) so it is not clipped or drawn over a neighbour (fix 03, cause D). Keyboard navigation only (plan item 20, record 20): the rule is gated on `<html data-postr-input-modality>` (`lib/inputModality.ts`), so after a mouse press no key but Tab draws it, not even Enter or Esc when the page then moves the focus (a dialog opening or closing; review round 1, R20-2) (Chromium's `:focus-visible` turned on after any key but ⌘, Ctrl and Alt, alone or in a chord: 274 of 294 click-then-key button cases on main, 0 after); in pointer mode the browser's own ring is off too, on buttons, links, checkboxes and `<summary>` disclosures (the Edit tab's table tips, the sign-up page's email preferences, the pricing page's "What's included"; R20-1); before any input the ring follows the browser
- [ ] two-finger scroll — native pan via overflow:auto — `PosterEditor.tsx:1121-1123` (comment), container `:2721-2722`
- [ ] `Zoom out` (`−`) — ZoomBar button — `PosterEditor.tsx:3616` — `stepTo(zoom - 0.15)`: clamped by `clampZoom` (floor min(0.2, the fit, the current zoom), the same as the pinch; a zoom within 1e-9 of the fit is the fit; a step that cannot move keeps the poster fitted)
- [ ] `Reset zoom to fit` (`{percent}%` readout) — ZoomBar button — `PosterEditor.tsx:3623` — `fitToScreen()`
- [ ] `Zoom in` (`+`) — ZoomBar button — `PosterEditor.tsx:3633` — `stepTo(zoom + 0.15)`, 10× ceiling
- [ ] `Fit poster to screen` (`FIT`) — ZoomBar button — `PosterEditor.tsx:3641` — `fitToScreen()`: the fit keeps a 64 px gutter per side (8 px on the phone share view; a quarter of the canvas when that is less than 64 px, i.e. a canvas under 256 px) and scrolls back to 0,0 (`fitSheet`, `workspaceGeometry.ts`; fix 03)
- [ ] `Show poster guidelines` — toggle button (guidelines closed) — `PosterEditor.tsx:3474` — opens GuidelinesPanel. The panel starts closed in windows 1599 px wide or narrower (`GUIDELINES_CLOSED_QUERY`, `:638`), read once on load; a held Enter acts once (`ignoreRepeatedEnter.ts`); focus follows into the panel only if it was on the toggle (`useGuidelinesFocus`, `:553`; fix 03) · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**
- [ ] `FigureSizeOverlay` body — draggable gray rect (Check tab active, no image selected) — `PosterEditor.tsx:3046-3056,3541-3612` — drag moves `checkFigureRect`
- [ ] `FigureSizeOverlay` corner — resize handle — `PosterEditor.tsx:3540-3555` — drag resizes rect
- [ ] `PendingAreaAnchor` body — draggable comment-area rect — `PosterEditor.tsx:3670-3701` — move pending/focused area anchor
- [ ] `PendingAreaAnchor` handles ×8 (nw,n,ne,e,se,s,sw,w) — resize handles — `PosterEditor.tsx:3692-3699` — resize area anchor
- [ ] `AreaCommentOverlay` — full-canvas drag layer (area-comment mode) — `PosterEditor.tsx:3710-3823` — drag rect → `postr:comment-area`; right-click cancels (`:3792-3795`)
- [ ] `Escape` (area-comment mode) — keyboard — `PosterEditor.tsx:3719-3727` — cancels area comment
- [ ] `⌘/` or `Ctrl+/` — keyboard — `PosterEditor.tsx:916-919` — toggles sidebar
- [ ] `⌘Z` / `Ctrl+Z` (undo) and `⌘⇧Z` / `Ctrl+Shift+Z` / `⌘Y` / `Ctrl+Y` (redo) — keyboard, one history (fix 12) — `useEditorHistory.ts:84-95` (keydown, capture, on window; installed in preview too), routed by `editorHistory.ts:103` `routeHistoryKey`: from anywhere that edits the poster (canvas text blocks, table cells, the Content box, number fields, sliders, selects, caption, note, authors, buttons, the page) the key is cancelled and the store's history runs (`runEditorHistory`, `PosterEditor.tsx:706`: toast "Undo"/"Redo" only when a step was applied; after a text step its block is selected and its editor takes the caret with the restored text selected, `useEditableHistory.ts:130`, except after a button pressed from the keyboard, which changes neither the focus nor the selection, fix 12 review R3-F1); in a text field inside `[data-own-undo]` (the Figure tab, the poster name, the version name, the paste boxes, References' manual entry, the preset name, the guidelines panel) or in a dialog, the browser's own undo for that field; with a dialog or the preview open and the focus elsewhere, cancelled and nothing else. The letter is matched without case, and by `code` only when the layout types a letter that is not Latin there (Cyrillic, Greek; not Dvorak's ";"); Alt (AltGr) is not the shortcut (`editorHistory.ts:56`). The browser's own `beforeinput` historyUndo/historyRedo is cancelled wherever it would change the poster and routed to the store when it comes from the Edit menu with the focus in the poster (`useEditorHistory.ts:97-106`, `editorHistory.ts:132`); an `input` of those types (the browser applied its undo with no `beforeinput` first) is never stored: the text editors refuse it and put themselves back (`useEditableHistory.ts:154`), and for a sidebar field the document's `input` listener notes it (`useEditorHistory.ts:108`), the store stores nothing in that task, and React puts the controlled field back (fix 12 review R1-F3)
- [ ] `⌘V` / `Ctrl+V` with nothing in edit mode (record 34) — clipboard — a document `paste` listener, `poster/useCanvasPaste.ts`, off while read-only, previewing, reviewing, while a dialog is open (`modalDialogOpen`, which since record 36's review round calls `editorHistory.ts` `dialogOpen`: an `aria-modal` dialog or the shared modal markup, R36-4; the feedback dialog is marked `aria-modal` since record 34's review round, R34-7) or while a table shows cells selected by dragging (`cellRangeShown`, the table's `data-postr-cell-range`; R34-3: Chromium made a stray block beside the table); a paste whose target or focused element is a field, a menu or editable text (`isEditing`) is the field's — table B by `readCanvasPaste` (`poster/canvasPaste.ts`): an HTML `<table>` (and no text around it) → a new table block (`tableFromRows`: record 32's `htmlTableGrid` poured into an empty APA table, Insert's 155 × 140 units); an image file and no text ("text" is what a paste into a text block would insert, `pastedWords`: an HTML `<img>` alone or a style sheet is not text, nor an `<img>` with the image's address as plain text beside it, which pasted nothing before the review round, R34-2) → a new image block once its file is stored (`imageFile.ts`: Insert › Image's box with the image's shape) or, when the one selected block is an EMPTY image block, that block filled; any other text, tabs included → a new text block holding `sanitizeTyped(pastedHtml(…))`, record 32's cleaned paste; anything else (an `<img>` alone, a PDF, spaces) → nothing. Placed by `centredIn` (the part of the sheet the canvas shows, through the zoom), snapped to the ½ in grid and kept on the sheet; put in by `commitPastedBlocks` (`PosterEditor.tsx`: the poster as it is by then, one `setBlocks`, one undo step, selected; nothing when another poster was opened while the image was stored). Order 1 (Postr's own copied blocks, record 35): HTML carrying a `data-postr-blocks` payload (`blockClipboard.ts` `readClip`) goes to `useBlockClipboard.ts` `pasteBlocks`, whatever else the clipboard holds; one that fails validation pastes nothing (toast "These blocks can't be pasted."). MEASURED in Chromium, Firefox and WebKit by `scripts/canvas-paste-check.mjs` (record 34 §8; record 35 §8)
- [ ] files dropped on the canvas (record 34) — drag and drop — the workspace's `onDragOver` (cancelled when the drag carries files, so the browser fires `drop` and does not open the file in the tab) and `onDrop` (`useCanvasPaste.ts`): files that are not images, or over 10 MB, named in the upload's message (`imageFileProblem`); one image dropped on an image block goes into it (`putFileIntoImageBlock`); otherwise one new image block per image, the first centred on the drop point in sheet units through the zoom, each next 1 in down and right (`dropPositions`), snapped and kept on the sheet, all in one undo step. A drag with no files (text, a block) is left to the browser; a file dropped outside the workspace (the sidebar, the top bar) is the browser's. MEASURED by `canvas-paste-check.mjs` DR, DM, DI, DX, TEN (record 34 §8)
- [ ] `Save PDF` — button at the right end of the editor's top bar (`EditorTopBar.tsx`, `data-postr-topbar-print`; owner decision D2, record 30) — title "Save PDF (⌘P)" ("Ctrl+P" off a Mac) — calls `printPoster`, the same as the Export tab's "⎙ Save PDF"; 30 px tall, centred in the 44 px bar, 12 px from its right end; not drawn for read-only viewers (no bar). On a poster with a look nobody has paid for it opens "Save this poster" (§6.18)
- [ ] `Decrease text size` / `Increase text size` (`A−` / `A+`) and the label "Body {n} pt" — the group `[data-postr-text-size]` in the editor's top bar, 8 px after the History group (86 px from the left, 138 px with the sidebar hidden, MEASURED by `text-size-check.mjs` FIT; `TextSizeControl.tsx`, `EditorTopBar.tsx`; record 33, the MVP design doc §3.7) — the label is the body's size in whole pt (no "Custom" state; `aria-live="polite"`); a press moves the body to the next of 28 · 32 · 36 · 40 · 44 · 48 pt above or below its own and multiplies title, heading and authors by the same ratio, unrounded (`poster/textSize.ts` `stepTextSize`), as one undo step; titles "Increase text size (body to {n} pt)" / "Decrease text size (body to {n} pt)", at a bound "Largest text size: the body is 48 pt or more" / "Smallest text size: the body is 28 pt or less" with the button greyed and `aria-disabled` (still focusable; a press does nothing); a body that is not a size (the Style tab's Body field cleared stores 0; null, a string or a negative number stored) reads "Body – pt", A+ "Increase text size (body to 28 pt)" sets the body to 28 pt and leaves the other levels, A− greyed "No body size: A+ sets the body to 28 pt" (`textSize.ts` rows 7 and 8, `bodyTarget`; review round 1); a mouse press keeps the caret in the text (mousedown cancelled); a press from the keyboard keeps the focus on the button, and the delete / nudge / duplicate keys and the table's Delete / Backspace do not act from the group (`onHistoryButtons`); ⌘⇧> and ⌘⇧< are left unbound (out of scope); not drawn for read-only viewers (no bar). In page order after Redo, before Save PDF
- [ ] `⌘P` (Mac) / `Ctrl+P` (elsewhere) — keyboard, in the editor and in Preview — `poster/usePrintShortcut.ts` (keydown, capture, on window) — calls `printPoster` (the current one: after a size change it prints the new size); the browser's own print (of the editor page) is prevented; no Shift, no Alt (⇧⌘P, ⌥⌘P are the browser's); Ctrl+P on a Mac is left to the system's text keys; with a dialog open (other than Preview) prints nothing, still prevented; a dialog already answered and fading out does not hold it; a held key prints once; inside an input method's composition prints nothing, the browser's own print still prevented (review round 2, R2-F3: its default was left to run there); listens before any handler on the page, so a key handler that stops the key cannot hand it back to the browser's print; under Firefox's popup blocker its window opens (MEASURED, `print-path-check.mjs` blocker; Playwright's Chromium and WebKit open even a window no user asked for, so Chrome and Safari are UNVERIFIED) (record 30). Installed for read-only viewers too (the hook runs whatever `readOnly` is, while the top bar is not drawn for them): no viewer reaches the editor today (the share link goes to /, fix 23); whether a viewer's ⌘P opens Postr's print window or the browser's own print is the owner's call when sharing returns (record 30 §10)
- [ ] `Undo` / `Redo` — buttons in the editor's top bar (`EditorTopBar.tsx`: a 44 px row across the whole editor, above the sidebar and the workspace, mounted `PosterEditor.tsx:2412-2415`, the root a column since; the group `HistoryButtons.tsx`, left 12 px, 64 px when the sidebar is hidden, clear of its Show button, which is centred in the bar), disabled with nothing to undo/redo, not drawn, nor the bar, for read-only viewers (the phone share view is read-only); outside the scrolling workspace, so nothing on the sheet is drawn under them at any zoom or scroll (fix 12 merge review F2, owner decision 5: over the workspace's top gutter they had covered a top-left block's move button at the fit, 8 of 624 selections in three engines; `undo-history-check.mjs` B4 0 since; the bar costs 44 px of the workspace's height, e.g. a 48 × 48 in poster's fit at 1280 × 800 1.392 → 1.308); titles "Undo (⌘Z)" and "Redo (⌘⇧Z)" (Ctrl+Z / Ctrl+Y off a Mac). A mouse or touch press puts the caret back in the text the step changed (decision 4); a press from the keyboard or by assistive technology (a click with `detail` 0) leaves the focus on the button and selects nothing, neither text nor a block, so pressing again undoes again instead of typing into the poster (`runHistory`'s `keepFocus`, `editorHistory.ts:162`; fix 12 review R2-F2; the block not selected since review R3-F1). Other keys pressed on the buttons are theirs: the delete / nudge / duplicate keys and the table's Delete / Backspace do not act from the group `[data-postr-history-buttons]` (`onHistoryButtons`, `editorHistory.ts:43`; fix 12 review R3-F1: an arrow had moved the selected block and Backspace removed it, the redo lost). First in the page's Tab order since they moved to the bar: Shift+Tab from the workspace or the text reaches them, Tab from the page's start; on a poster with a table forward Tab from the workspace stops in the table's last cell (`blocks.tsx` `onCellKeyDown`, older than fix 12, PLAN's Later list)
- [ ] `⌘S` / `Ctrl+S` — keyboard (edit mode only) — `PosterEditor.tsx` (the keydown effect after `restoreVersion`) — saves now: `autosave.flushNow()` writes any pending change at once (a failed one too), then the toast "Saved", or "Not saved — retrying…" when the write fails; the browser's save dialog is swallowed; a held key's auto-repeat saves once. In Layout › Poster name it saves the name being typed first (the field's own keydown, `Sidebar.tsx`; fix 27 review round 2). With a confirmation dialog open (e.g. "Restore this version?") ⌘S does nothing and says nothing: `ConfirmModal` cancels it, as it does every app shortcut behind a dialog (the autosave has written the change already; the same on main, MEASURED by fix 27's review round 2, R2-A5). Makes NO version since fix 27 (owner decision D8; `docs/fixes/27-keep-work-safe.md`): it used to call `saveVersionNow()` on every press, and 31 presses filled the database's 30-version cap, after which Restore (which saves "Before restore" first) failed (MEASURED, `keep-work-check.mjs` K4). Versions are made from the Versions tab only
- [ ] `Delete` / `Backspace` (selection active) — keyboard — `PosterEditor.tsx:2204-2212` — batch-deletes selected blocks (`filterDeletable`). This handler and the keys below follow record 36's key rule (`poster/selectionKeys.ts`, the MVP design doc §3.4 K0): with the focus in a text field — an input, a textarea, a menu (`SELECT`) or editable text (`canvasPaste.ts` `isEditing`, the one test canvas paste uses too) — every key is the field's; before record 36 a focused select passed Backspace, Delete, the arrows and ⌘D to the selected block (OF-11, item 22; MEASURED in three engines, `undo-history-check.mjs` K0). Not from the Undo / Redo buttons either (`onHistoryButtons`, fix 12 review R3-F1), nor while a dialog is open (`modalDialogOpen` → `dialogOpen`, which counts the shared modal markup since record 36's review, R36-4: the Staples dialog behind `EDITOR_EXTRAS_ENABLED` passed them to the selection; TESTED, `selectMoveAdjustments.test.tsx`)
- [ ] `⌘D` / `Ctrl+D` — keyboard — `PosterEditor.tsx:2215-2219` — duplicates selected block (`duplicateBlock`; title and authors refused silently); the clone is added at once in one undo step and selected; an image or logo holding a stored file is added holding its original's file, then gets its own copy of it (`copyPosterImage`, one attempt), which takes that file's place silently once made, while the clone still holds it (`settleCopiedFiles`; record 35 review round 2, R2-1: the clone used to wait for the copy, so a ⌘Z pressed meanwhile undid the step before and a second ⌘D stacked its clone on the first, MEASURED `C-r2-dup-*`); a copy that fails (storage unreachable, a refusal not about the file) leaves the clone its original's file, with no toast (R1-3: since record 35 nothing overwrites a file, so a Replace on either keeps the other's picture, MEASURED `C-r1-dup-copy-fails-replace`; correction 5, MEASURED `C-fc-dup-403`); a file storage says is not there empties the clone, with the paste's "1 image couldn't be copied, so its block is empty." while it is on the poster (`heldAfterCopy`, `emptyOnPoster`: one rule with ⌘V, record 35 correction 5, MEASURED `C-fc-dup-missing`). Record 35: the clone used to share the file and a Replace overwrote it, MEASURED `C-dup-file`
- [ ] `⌘C` / `Ctrl+C` and `⌘X` / `Ctrl+X` with blocks selected (record 35) — keyboard — `poster/useBlockClipboard.ts` (keydown on window), off while read-only, previewing, reviewing, while a dialog is open, while a table shows cells selected by dragging, while the user has text selected on the page (`selectedText`: words selected in the sidebar after the blocks, say; a press that began on the canvas, then its `pointerup`, clears a text selection unless a field has the focus, the press began in a table, or it was a double- or triple-click, its click count read at `mousedown` (record 35 R3-4: those words are the user's), so words WebKit's rubber band leaves selected and a selection older than a click on a block are gone by then), and when the target or the focused element is a field or editable text (then the browser's own copy) — writes `clipboardOf(copiedBlocks(…))` through the copy event (`execCommand('copy')`, the hook's `copy` listener sets `text/html` and `text/plain`): the selected blocks in the poster's order, but not the credit mark (⌘C with only the mark copies nothing) or charts (toast "Charts can't be copied, so the chart was left out.", "the charts" for several). Only a payload `readClip` accepts is written: blocks over its bounds copy and cut nothing, toast "These blocks are too large to copy." (review round 1, R1-4). ⌘X leaves on the canvas a picture whose source is an address or a data URL (`pictureTravels`: a preset or My Logos logo, a picture not stored as a file yet), toast "1 picture stays on the canvas: it can't be pasted back." (R1-2), then deletes the copied blocks and the selected locked ones through `cutBlocks` (`filterDeletable`: the credit mark stays, toast "This credit stays on the canvas."), one undo step. Writing the clipboard is not an undo step. MEASURED by `canvas-paste-check.mjs` C1, C2 in three engines (record 35 §8)
- [ ] `⌘A` / `Ctrl+A` (outside text) — keyboard — `PosterEditor.tsx:2190-2195` — selects every block but the locked credit mark (`isLocked`), from nothing selected too (record 36 K2; inside text it is the text's own select-all)
- [ ] `ArrowLeft/Right/Up/Down` — keyboard — `PosterEditor.tsx:2221-2232`, `selectionKeys.ts` `selectionKeyAction` — nudge selection by SNAP_GRID (½"), not snapped (a block on the grid stays on it, one off it stays off it); at the sheet's edge, where the block cannot move, no undo step (record 36's review, R36-1, K3e)
- [ ] `⌘`+Arrow on a Mac, `Ctrl`+Arrow elsewhere — keyboard — `selectionKeys.ts` `selectionKeyAction` — nudge by 1 unit (1/10"): Ctrl + arrow is PowerPoint's finer nudge on Windows (Microsoft's "Nudging" post); on a Mac, ⌘ + arrow by the same rule (Microsoft's PowerPoint for Mac list gives "Arrow keys or ⌘+Arrow keys" to move an object, no step size; record 36 §2); any other modifier with an arrow (Shift, Alt/⌥, Shift or Alt with the fine key, the other platform's key) does nothing to blocks (record 36 K3; before it Shift + arrow was the fine nudge and ⌘, Ctrl and Alt moved ½")
- [ ] `Esc` — keyboard — `selectionKeys.ts` `useSelectionEscape`, installed `PosterEditor.tsx:2243-2250` on the window in the capture phase — in editable text (a text block, the title, a table cell, the Content box): leaves the text, the block it was in selected (PowerPoint's "Select an object when the text inside the object is selected"); otherwise outside a field: deselects; in an input, a textarea or a menu: the field's. Something open takes Esc first and Esc then does nothing else: a dialog (`dialogOpen`) or an element marked `data-postr-takes-escape` (the slash menu, the block menu, the table's right-click menu, crop); inside an input method's composition Esc is the composition's; not in Preview or the Comments tab (record 36 K1; before it nothing deselected on Esc)
- [ ] `Shift` during resize drag — modifier — `PosterEditor.tsx:458-468` — locks aspect ratio
- [ ] `Shift` during rotate drag — modifier — `PosterEditor.tsx:389-391` — hard 15° snap steps
- [ ] block pointer drag (via `useBlockDrag`) — gesture — `PosterEditor.tsx:238-526` — move/resize/rotate with grid snap; ONE undo step at release, whose state is the blocks as they are then with their pre-drag place, size and rotation (`dragStep.ts` `atPreDragGeometry`; record 35 R3-3's sibling: the poster captured at pointerdown undid a pasted image's own file landing mid-drag, MEASURED `C-r3-swap-undo-drag`)
- [ ] `Sidebar` mount — panel — `PosterEditor.tsx:2255-2343` — §6.8
- [ ] `PaletteDesigner` mount — modal — `PosterEditor.tsx:2347-2366` — §6.13
- [ ] `StaplesPrintModal` mount — modal — `PosterEditor.tsx:2369-2377` — `onSavePdf` → `printPoster()`
- [ ] `GuidelinesPanel` mount — right rail — `PosterEditor.tsx:3456`
- [ ] `AutosaveStatusPill` mount — status pill — `PosterEditor.tsx:3204-3208` — §6.13
- [ ] `UndoToast` mount — toast — `PosterEditor.tsx:3157-3161`
- [ ] `OnboardingTour` mount (edit mode only) — tour — `PosterEditor.tsx:3521`
- [ ] `?publish=1` auto-open publish flow — feature-flagged (`GALLERY_PUBLIC_ENABLED`) — `PosterEditor.tsx:1221-1236` — opens `usePublishFlowStore` flow once on load

**Copy**
- [ ] "No poster loaded." — empty state — `PosterEditor.tsx:1091`
- [ ] `{POSTER_SIZES[sizeKey]!.label} · {doc.fontFamily} · {palName || 'Custom'}` — preview-mode footer — `PosterPreviewOverlay.tsx:213-215` (labels from `constants.ts:81-88`: `48"×36" Landscape`, `36"×48" Portrait`, `42"×36" Landscape`, `36"×42" Portrait`, `42"×42" Square`, `24"×36" Small`, `A0 Landscape`, `A0 Portrait`; font names from `constants.ts:110-123`)
- [ ] "Undo" / "Redo" — toast, only when a step was undone or redone (fix 12) — `PosterEditor.tsx:709`
- [ ] "Version saved" — toast — `PosterEditor.tsx` `saveVersionNow` — the Versions tab's Save version (no longer ⌘S, fix 27)
- [ ] "Could not save version" — toast — `PosterEditor.tsx` `saveVersionNow`
- [ ] "Saved" / "Not saved — retrying…" — toasts after ⌘S / Ctrl+S (`NOT_SAVED`), as the write went (fix 27)
- [ ] "Your latest changes are not saved yet, so no copy was made. Try again when the poster says Saved." — duplicate-error toast (`NOT_SAVED_FOR_COPY`) when the sidebar's Duplicate is pressed while a change is unsaved: `flushNow` resolved false, so no copy is made (it copied the older row after a failed save, MEASURED, fix 27 D1). With nothing pending, Duplicate writes nothing first and makes the copy: it used to queue a write of the poster for the name it passes along, and when that write failed (saves failing, nothing changed) this message showed, the pill said "Not saved — retrying…" and the tab warned before closing (MEASURED, `keep-work-check.mjs` K11 in three engines; fix 27, round 2 of the restarted review, N2-F3). A failure of the copy itself shows the error's own text (PLAN's Later list)
- [ ] "Version restored" — toast — `PosterEditor.tsx` `restoreVersion`; the restore is one undoable step (`restoreVersion` → `posterStore.restoreVersion`, fix 12), on the poster it was asked for and only while that one is open (`poster/openPosterDoc.ts`, `docs/bugs/2026-12-24-restored-version-lands-on-another-poster.md`)
- [ ] `Before restore — {stamp}` — auto-saved version name (visible in VersionPanel) — `PosterEditor.tsx:1058`
- [ ] "Failed to duplicate poster" — duplicate-error fallback — `PosterEditor.tsx:1004`
- [ ] `{duplicateError}` — dynamic error text in toast — `PosterEditor.tsx:2423`
- [ ] "Duplicated" — ConfirmModal title — `PosterEditor.tsx:2383`
- [ ] `Created "{title || 'Untitled Poster'}". Open the new copy now?` — ConfirmModal message — `PosterEditor.tsx:2384`
- [ ] "Open copy" — ConfirmModal confirm — `PosterEditor.tsx:2385`
- [ ] "Stay here" — ConfirmModal cancel — `PosterEditor.tsx:2386`
- [ ] "Popup blocked. Please allow popups for this site to use "Save PDF"." — alert() — `PosterEditor.tsx` `printPoster`, from every print entry (unchanged by record 30; the "or press Ctrl/⌘+P" ending this line used to list is not in the code)
- [ ] "Untitled Poster" — publish-flow fallback title — `PosterEditor.tsx:1217`
- [ ] `{N} block{s} outside poster bounds — details in Issues` — OOB banner, one line so it stays in the 64 px gutter above a fitted sheet — `PosterEditor.tsx:3415` (fix 03: the per-block lines moved to the Issues tab only)
- [ ] "FIGURE PREVIEW" — overlay label — `PosterEditor.tsx:3530`
- [ ] `{widthIn}" × {heightIn}"` — overlay dimensions — `PosterEditor.tsx:3532`
- [ ] "drag to move · corner to resize" — overlay hint — `PosterEditor.tsx:3535`
- [ ] "Drag to mark an area · Esc to cancel" — area-comment hint pill — `PosterEditor.tsx:3818`
- [ ] resize-warning toasts (`PosterEditor.tsx:494-498`): "Heading height is auto-sized from font", "Authors height adjusts to content", "References height adjusts to content"
- [ ] new-block default contents (`PosterEditor.tsx:1706`): "Section Title" (heading), "Enter your text here." (text)
- [ ] `Table {N}` — poster-table chip label for chart chooser (Figure tab, sidebar) — `PosterEditor.tsx:1393`
- [ ] posterIssues strings (defined here, rendered in sidebar Issues tab; `PosterEditor.tsx:1411-1524`): `{blockType} out of bounds` (category); "Past the bottom margin" / `The columns run {X} in² past the bottom margin, 1 in from the bottom edge. Shorten some text or make a figure smaller.` (warning, from 0.05 in²; per column, the widest block reaching past the margin times how far the lowest reaches, as drawn: `pastMarginArea`, `autoLayout.ts`; right after Auto-Arrange it is the plan's O; record 28); "Empty figure" / "Image block has no file attached — it will export as a dashed placeholder."; "Default title" / "Poster title is still the default placeholder."; "Empty block" / "Empty block: type in it or delete it." (info, an empty heading or text block); "Template text" / "This block still has the template's text." (info: the block holds a template prompt or Insert's old "Enter your text here." / "Section Title", so older posters are covered); "Sample numbers" / "This table still has the sample numbers." (warning: every cell still the old sample) — all three from `startingTextIssues` (`poster/startingText.ts`, record 29; the old "Placeholder text" row went); "Long title" / `Poster title is {N} characters — may wrap to 3+ lines at typical poster sizes.`; "Missing authors" / "No authors have been added yet. Use the Authors tab to add them."; "Missing institutions" / "Authors are listed but no institution affiliations are set."; "Empty references" / "References block is on the canvas but the Refs tab is empty."; "Reference missing title" / `Reference "{author} {year}" has no title.`; "Reference missing authors" / `Reference "{title}" has no authors listed.`
- [ ] `LOCKED_BLOCK_REFUSAL` — locked-block refusal toast (constant in `@/export/blockLock.ts`) — shown via `PosterEditor.tsx:1562,2097`
- [ ] `Postr` — publish flow fallback handled at `PosterEditor.tsx:1217` (see above); `Poster` — print-document title fallback — `PosterEditor.tsx:2162`

**Graphics**
- [ ] hamburger icon (3 lines) — inline-svg — `PosterEditor.tsx:2544-2546` — show-sidebar tab
- [ ] book icon — inline-svg — `PosterEditor.tsx:3280-3283` — show-guidelines button
- [ ] workspace grid (CSS repeating background, minor+major) — css — `PosterEditor.tsx:2655-2671`
- [ ] poster grid overlay — inline-svg lines ×(rows+cols) — `PosterEditor.tsx:2989-3021` — `data-postr-overlay="grid"` (corrected 2026-10-07: the old range pointed at the sidebar's Show button)
- [ ] drag guides (block edges, centerlines, canvas-center match ticks, dashed accent) — inline-svg — `PosterEditor.tsx:2799-2858` — visible while dragging
- [ ] rulers — rendered by `WorkspaceRulers.tsx` (below) when "Show ruler" is on and not on the phone share view — `PosterEditor.tsx:3328-3331` (`showRulerEffective`, `:809`: `RULERS_ENABLED`, `config/features.ts`, on again since fix 04, 2026-10-16; its tick labels are in that entry)
- [ ] comment hover/focus highlight rects (area: filled; block/text: dashed outline; sticky glow) — css overlays — `PosterEditor.tsx:2882-2970`
- [ ] area-comment live drag rect (dashed purple) — css overlay — `PosterEditor.tsx:3790-3803`
- [ ] pending/focused area anchor rect (purple outline + fill) — css overlay — `PosterEditor.tsx:3670-3701`
- [ ] mobile share bar backdrop (blur bar) — css — `PosterEditor.tsx:2447-2465` — Share view only: not reachable while `SHARING_ENABLED` is off (fix 23)
- [ ] ZoomBar divider — css — `PosterEditor.tsx:3396`

#### `poster/resizeHandles.tsx` — Shared 8-handle (or 4-corner) resize component

**Elements**
- [ ] resize handle ×(the `handles` given: up to 8, `nw,n,ne,e,se,s,sw,w`) — drag handles (`data-postr-resize-handle="<direction>"`) — `resizeHandles.tsx:56-88` — `onPointerDown(e, handle)`; cursors from `CURSORS` (`:19-28`); a 24 × 24 px hit area on screen at every zoom, centred on its corner or edge midpoint (half a hit area out, `ctl`, scaled back about that corner, `UNZOOM`; plan item 19, `docs/fixes/19-controls-one-size.md`)

**Copy** — none. **Graphics**
- [ ] 8×8 px white square with a 1 px accent border per handle — css — `resizeHandles.tsx:77-86`

#### `poster/selectionLayout.ts`, `poster/selectionRoom.ts` — one size on screen for a selected block's controls (plan item 19, `docs/fixes/19-controls-one-size.md`)

**Logic** (no elements of their own)
- [ ] `ctl(px)` — an offset in the zoomed sheet that is `px` CSS px on screen (`calc(px / var(--postr-zoom, 1))`); `UNZOOM` / `UNZOOM_X` / `UNZOOM_Y` — the transform that scales a box drawn in px back to screen size; `--postr-zoom` is set on `#poster-canvas` next to its `scale(zoom)` (`PosterEditor.tsx:2973-2977`)
- [ ] sizes (the owner's Q1): `HIT` 24 px hit areas, `HANDLE_MARK` 8 px squares, `BUTTON_MARK` 20 px circles; the row's and the rotate's hit areas start 14 px from the block (`ROW_LIFT`, `ROTATE_GAP`)
- [ ] `blockControls({ wPx, hPx, cornersOnly, row })` — which handles, whether the label, the delete/replace/crop buttons and the rotate control show, for a block's size on screen (Q2, plus one axis under 24 px); with `row` (the label's width, whether the block has replace and crop) and `zoom`, under `OVERVIEW_ZOOM` (0.35, measured with claim Fz) a row whose buttons are wider than the block (`handleRowWidth`) keeps only the move button (the lead's rule for review F3; a group's frame passes no `row`)
- [ ] `rotateFitsBelow(…)` — whether the rotate control's hit area below the block is inside the visible canvas and clear of the ZoomBar (`[data-postr-canvas-chrome]`, `PosterEditor.tsx:3623`), the block turned by its rotation (Q3)
- [ ] `useSelectionRoom` — the padding box as rendered (ResizeObserver), the rotate's room and the type label's width (its computed width, review F3), read on each render of a selected block and when the canvas resizes

#### `poster/RichTextEditor.tsx` — contentEditable editor with slash-command symbol menu

**Elements**
- [ ] contentEditable surface — text input — `RichTextEditor.tsx:338-368` — typing → `onChange(sanitized HTML)`; placeholder via `data-placeholder`; `historyKey` (`content:<block id>`) and `surface` (canvas, or the sidebar's Content box) put it in the one undo history: an undo or redo of its text is written in even while it has focus, and the caret goes back where the change was (`useEditableHistory.ts`, fix 12); a click or a caret key ends the typing step (`:243`, `:357`; not a key released inside a composition, fix 12 review R2-F1); its paste (`:256`) is a step of its own through the paste event, which the editor's document listener notes (the input event `execCommand` fires says '' or 'insertText', fix 12 review R1-F2); an image pasted with no text (`imageOnlyPaste`, `canvasPaste.ts`) is handed to `onPasteImage` when the editor has one (the canvas's title, headings and text blocks, `BlockFrame`), which places a new image block next to the text (`useCanvasPaste.ts` `pasteImageNextTo` → `nextTo`: to its right, top aligned, ½ in away, when it fits on the sheet there, else below the text as drawn, its top and height read from the frame's `offsetTop` / `offsetHeight`, not the stored `y` / `h`; the text is left and the new block selected; record 34, MEASURED by `canvas-paste-check.mjs` A3-right, A3-below, A3-title; it used to insert nothing). The sidebar's Content box has no `onPasteImage`: such a paste still does nothing there
- [ ] `/prefix` — slash-command trigger — `RichTextEditor.tsx:253-268` (`recomputeSlash`) — opens the symbol listbox at the caret only when the `/` starts a word: the first character of the block, or after white space or a line break (`slashCommand.ts` `matchSlashAtCaret` on `textBeforeCaretByLine`, a `<br>` or a line's `<div>` / `<p>` / list item read as "\n"); a `/` inside a word ("n/a", "mg/kg", "w/", "μg/d", "see Fig. 2/") is a slash; open only while it lists something ("/zq" closes it). Record 39 (before: "/" anywhere, and "n/a" + Enter gave "nα")
- [ ] symbol option `/{key}` (every match: 65 for a bare "/"; role="option", `aria-selected` on the highlighted one, drawn tinted and scrolled into view) — listbox item — `RichTextEditor.tsx:547-572` — mousedown inserts that symbol, replacing `/prefix`. The listbox (`:527`) opens below the caret, or above it when it would reach past the window's bottom there and there is more room above (`menuPlacement` `:147`; record 39 correction 1, R1-F5: it was drawn partly below the window)
- [ ] `↑` / `↓` (slash open) — keyboard — `RichTextEditor.tsx:323-329` — a plain one moves the highlight, round at the ends, and its keyup does not read the menu again (`menuArrow`, `:353-364`); Shift + ↑ ↓ is the text's: it moves the selection and its keyup reads the menu again, which closes over a selection (record 39 correction 1, R1-F6: the menu stayed open and Tab inserted a symbol). Record 39
- [ ] `Tab` (slash open) — keyboard — `RichTextEditor.tsx:331-335` — inserts the highlighted symbol (record 39: the first match before any arrow)
- [ ] `Enter` (slash open) — keyboard — `RichTextEditor.tsx:336-345` — inserts the highlighted symbol only after an arrow moved the highlight; otherwise closes the menu and does what Enter does in the block (a new line in text; nothing in a title or heading). Record 39 (before: inserted the first match)
- [ ] `Escape` (slash open) — keyboard — `RichTextEditor.tsx:318-322` — closes menu; the menu is marked `data-postr-takes-escape` (`RichTextEditor.tsx:529`), so that Esc only closes it and the caret stays in the text (record 36: a second Esc leaves the text)
- [ ] `Enter` (single-line mode) — keyboard — `RichTextEditor.tsx:348-350` — swallowed (keeps one line), the menu open or not
- [ ] Ctrl + Shift + = / Ctrl + = (Control on a Mac, ⌘ allowed with it) — keyboard — `RichTextEditor.tsx:308-313` (`scriptFormat.ts` `scriptKeyAction`) — superscript / subscript toggled on the selection, the key cancelled; with only a caret the key is cancelled and nothing changes; outside this text the keys are the browser's; the numeric keypad's + and = are never these keys (Ctrl + keypad + is Windows browsers' zoom-in; record 39 correction 1, R1-F3) (record 39)
- [ ] symbol insertion — `RichTextEditor.tsx:628` (`insertSymbol`, was `insertSymbolViaExec`) — finds the `/prefix` (the caret's offset minus its length; `rangeFromPlainOffset` `:202`, whose start side goes into the later text node at a boundary, so the range starts on the line the `/` is on, record 39) and replaces it in the DOM itself (`Range.deleteContents`, the symbol inserted into the text node, the caret after it), then commits: one undo step ("/al" → "α" reads as a letter typed over a selection). It used `execCommand('insertText')`, and Firefox's over the whole text of a line made with Shift + Enter deleted the `<br>` before it, in a list item too (record 39 correction 1, R1-F2; MEASURED, `keep-work-check.mjs` TE4jb, TE4jl; `TE-I-insert-variants`)
- [ ] selection state for the format bar — `RichTextEditor.tsx:451-467` (`emitSelection`, `formatsOf` `:158`) — on `selectionchange` and after every input (record 39)
- [ ] `Enter` (multi-line: text blocks, the Content box) — keyboard — the browser starts a new line in a `<div>` (Chromium and WebKit `…a<div>b</div>`, Firefox wraps the line before too); the commit stores it as a `<br>` (`read` → `sanitizeTyped(innerHTML, multiline)`, `sanitizeHtml.ts`), keeping every space typed; a blank line is two `<br>`; a line already ended (after a list left with Enter, after a `<br>` at its end, after a newline at its end) gets no extra `<br>` (`lineOpen`; the paste path too, the newline since fix 27's restarted review: a pasted `<p>a\n</p><p>b</p>` stored a blank line the source does not show). Shift+Enter puts a newline in the text in Chromium and Firefox (the fields are drawn `pre-wrap`; WebKit starts a `<div>` as for Enter), stored as typed; Enter after it gained a blank line once stored until fix 27's review round 2 (R2-A1, MEASURED, `keep-work-check.mjs` E12: 2.58 glyph heights while typing, 3.87 after a reload). Fix 27 (OF-01): the commit sanitized with no separator, so the words joined in the store ("ZQAZQB"), after a reload, in the dashboard's copy, the PDF and PowerPoint (MEASURED in three engines, `keep-work-check.mjs` E1–E6)
- [ ] copy and cut — clipboard — `RichTextEditor.tsx:416-431` (`handleCopy`; `scriptClipboard.ts`) — when every selected character lies inside one `<sup>` or `<sub>`, the editor writes the clipboard: the selected contents inside copies of the formatting elements around them, and their text; a cut it takes deletes the selection in the DOM (an empty sup or sub removed), keeps the caret there and commits, a step of its own (`inputHint.ts` `noteCut`, noted by `useEditorHistory.ts`'s `cut` listener). Every other copy and cut is the browser's. Record 39 correction 1 (R1-F1): Chromium and WebKit wrote such a selection as a bare `<span>`, so a "2" copied alone from H₂O pasted plain (MEASURED, `keep-work-check.mjs` TE3i, on main too); they write `<b>` around a selection inside bold, and a selection reaching outside the sup keeps it
- [ ] paste — clipboard — `RichTextEditor.tsx:380-411` — the poster's style wins (`pastedHtml` → `cleanPastedHtml` → `parsePasted` + `cleanPastedContent`, `poster/pasteClean.ts`; fix 32): bold, italic, underline, strikethrough, sub, sup, lists and line breaks kept; the source's colour and highlight (`style` attributes, `<mark>`) dropped with its font and size, on paste only (stored text keeps its colours); a style sheet, script or title on the clipboard dropped with its text (Google Sheets, Excel and Word put one there: its CSS was pasted as words); a `<b>`/`<strong>` whose style says it is not bold unwrapped (Google Docs wraps a paste in one: it drew bold), the style read by property name (`styleValue`: Word's bold `<b style='mso-bidi-font-weight:normal'>` stays bold; review round 1, R1-F1); the source markup's whitespace read as HTML draws it (a run is one space, none at a line's edges; kept inside `<pre>`, under `white-space: pre*` as Google Docs writes, and whenever the clipboard's plain text shows the HTML's text as written, as Firefox's copy of a field's own text), so a line wrapped in Word's HTML or a page Firefox copied is not a line break (R1-F3), and a Shift+Enter line or a double space copied between blocks stays (`F-text-inner-copy`); a paragraph boundary a `<br>`, or a space in a one-line field (the title, a heading); inserted via `execCommand('insertHTML')` (MEASURED before and after in three engines, `scripts/table-paste-check.mjs` C1–C5). The spaces that start a pasted line after a line break are dropped (main the same). A paragraph copied with a triple-click keeps its paragraph end (the engine's interchange `<br>`) in a text block, as before. Formatting a source sets by style (Docs' and Sheets' bold) is not kept

**Copy**
- [ ] "Tab or click to insert · ↑ ↓ then Enter" — slash-menu footer — `RichTextEditor.tsx:573-575` (record 39; was "Tab or Enter to insert")
- [ ] "Select text to format · / at the start of a word for symbols" — focus hint pill (portal) — `RichTextEditor.tsx:605-606` (record 39; was "· / for symbols")
- [ ] `/{k}` — symbol key label per option — `RichTextEditor.tsx:373`

**Graphics**
- [ ] symbol glyphs per option (from SYMBOLS, see symbols.ts) — text glyphs — `RichTextEditor.tsx:374`

#### `poster/SelectionRect.tsx` — Rubber-band marquee rectangle

**Elements** — none (pure visual, `pointerEvents: 'none'`).
**Copy** — none.
**Graphics**
- [ ] dashed accent rect with translucent fill — css — `SelectionRect.tsx:18-31`

#### `poster/symbols.ts` — Slash-command symbol library (constant; render site `RichTextEditor.tsx:353-376`)

**Copy** (65 entries, `symbols.ts:11-34`; rendered as `/{key}` + glyph; this file and the MVP inventory said 66, the stats row counted 16: record 39 counted the keys)
- [ ] Greek lowercase (21): alpha α, beta β, gamma γ, delta δ, epsilon ε, zeta ζ, eta η, theta θ, kappa κ, lambda λ, mu μ, nu ν, xi ξ, pi π, rho ρ, sigma σ, tau τ, phi φ, chi χ, psi ψ, omega ω — `symbols.ts:13-16`
- [ ] Greek uppercase (9): Alpha Α, Gamma Γ, Delta Δ, Theta Θ, Lambda Λ, Sigma Σ, Phi Φ, Psi Ψ, Omega Ω — `symbols.ts:19-20`
- [ ] Math operators (15): pm ±, times ×, div ÷, cdot ·, leq ≤, geq ≥, neq ≠, approx ≈, inf ∞, deg °, sqrt √, sum ∑, int ∫, partial ∂, nabla ∇ — `symbols.ts:23-25`
- [ ] Arrows (5): arrow →, larrow ←, darrow ↓, uarrow ↑, iff ⇔ — `symbols.ts:28`
- [ ] Stats shortcuts (15): eta2 η², chi2 χ², R2 R², p 𝑝, F 𝐹, t 𝑡, d 𝑑, r 𝑟, N 𝑁, M 𝑀, SD SD, SE SE, CI CI, df 𝑑𝑓, ns n.s. — `symbols.ts:31-33`

#### `poster/scriptFormat.ts` — superscript and subscript (logic; record 39)

- [ ] `scriptKeyAction(e, mac)` — the keys: Ctrl + Shift + = → `sup`, Ctrl + = → `sub`, the = key by its character or its physical key, never a key of the numeric keypad (`isEqualKey` `:54`, record 39 correction 1); Alt never; ⌘ with Control only on a Mac — `scriptFormat.ts:57`
- [ ] `scriptTitle(tag, mac)` — the buttons' titles, with the platform's key — `:66`
- [ ] `scriptState` / `listState` — the selection all `<sup>` / `<sub>`, all in a `<ul>` / `<ol>` (a caret: inside one), read from the markup — `:143`, `:151`
- [ ] `toggleScriptIn(host, range, tag)` — the change: the selection's text nodes cut at its ends, each lifted out of any sup or sub (the ancestor split around it; a part holding text or a line break kept), wrapped in `tag` unless the text was all `tag`; empty sup / sub unwrapped, neighbours of one kind joined (`tidy` `:193`), the same characters selected again — `:215`
- [ ] `toggleScript(tag)` — on the window's selection in its editing host, then the host's `input` event (`formatSuperscript` / `formatSubscript`), which the editor commits as one undo step — `:254`
- [ ] `coveredTexts`, `offsetsIn`, `pointIn`, `tidy` — exported for `scriptClipboard.ts` — `:96`, `:111`, `:125`, `:193`

#### `poster/scriptClipboard.ts` — a copy or cut of superscript or subscript text alone (logic; record 39 correction 1)

- [ ] `scriptedCopy(host, range)` — when every selected character lies inside one `<sup>` or `<sub>` below the host: `{ html, text }`, the selected contents inside copies of the inline formats around them (b, strong, i, em, u, s, strike, del, mark, span, sub, sup) and their text (a `<br>` a line break); null otherwise (the browser's own copy keeps the formats) — `scriptClipboard.ts:50`
- [ ] `deleteIn(host, range)` — a cut the editor took: the range deleted, an empty sup or sub left removed (`tidy`), the caret where the text was — `:81`

#### `poster/templates.ts` — Layout templates (logic; produces default on-canvas block content + picker names used by sidebar)

**Copy** (default block content rendered on canvas; names/descriptions rendered in sidebar Layout picker)
- [ ] the title starts empty (it stored "Your Poster Title" until record 29; its prompt is "Poster title") — `templates.ts` `makeBlocks`
- [ ] the text blocks' guidance sentences below are their `prompt`s, not their text, since record 29 (they start empty); the headings keep their names as text; the 3-column table keeps its header row ("Measure", "M (SD)", "𝑝") with empty body cells (its made-up results went) and the prompt "Type or paste" (`TABLE_PROMPT`)
- [ ] 3col (`templates.ts:54-79`): "Introduction", "Background and research question. Provide context, motivation, and the gap your work addresses.", "Hypotheses", "State your specific hypotheses or research aims here.", "Methods", "Participants, design, materials, procedure, and analysis approach.", "Results", "Conclusions", "Key findings, implications, and future directions."
- [ ] 2col (`templates.ts:95-102`): "Introduction", "Motivation and background.", "Methods", "Design and analysis approach.", "Key Results", "Discussion", "Interpretation of findings."
- [ ] billboard (`templates.ts:118-125`): "YOUR KEY FINDING IN ONE CLEAR SENTENCE. Make this the takeaway.", "Background", "Brief context.", "Methods", "Essential method details.", "Implications", "So what? Future directions."
- [ ] sidebar template (`templates.ts:143-154`): "Background", "Context and aims.", "Methods", "Design and analysis.", "Results", "Conclusions", "Key findings and implications."
- [ ] template names + descriptions (`templates.ts:43-44,87-88,110-111,132-133,161-162`): "3-Column Classic" / "Traditional conference layout."; "2-Col Wide Figure" / "Full-width figure zone."; "Billboard" / "Award-winning assertion-evidence."; "Sidebar + Focus" / "Narrow text, wide visuals."; "Blank" / "Title + authors only."

#### `poster/constants.ts` — Poster sizes / palettes / fonts / table border presets (constants; render sites noted)

**Copy**
- [ ] POSTER_SIZES labels (`constants.ts:81-88`) — `48"×36" Landscape`, `36"×48" Portrait`, `42"×36" Landscape`, `36"×42" Portrait`, `42"×42" Square`, `24"×36" Small`, `A0 Landscape`, `A0 Portrait` — rendered in preview footer `PosterPreviewOverlay.tsx:214` and sidebar size picker
- [ ] PALETTES names (`constants.ts:163-177`) — "Classic Academic", "Nature / Biology", "Medical / Clinical", "Engineering", "Psychology / Neuro", "Humanities / Arts", "Earth Sciences", "Clean Minimal" — rendered in sidebar Style tab; resolved name in preview footer
- [ ] FONTS names (`constants.ts:110-123`) — "Source Sans 3", "DM Sans", "IBM Plex Sans", "Fira Sans", "Libre Franklin", "Outfit", "Charter", "Literata", "Source Serif 4", "Lora" — sidebar Style tab + preview footer
- [ ] TABLE_BORDER_PRESETS names (`constants.ts:251-255`) — "None", "APA 3-Line", "All Lines", "H-Lines", "Header Box" — sidebar table editor (canvas reads flags only)

#### `poster/WorkspaceRulers.tsx` — The inch rulers along the canvas's top and left edges (fix 04)

**Elements**
- [ ] top and left ruler bars (`RULER_PX`, 24 px, over the canvas, under the top bar), each holding one layer of marks, and the corner square; a mark every inch, a label every 5 in — css/divs — `WorkspaceRulers.tsx:345-411` (top bar 345-374, its marks' layer 355; left bar 375-405, its layer 385; corner 406-411) — non-interactive (`pointerEvents: 'none'`); outside `#poster-canvas`, so the print document, the thumbnail and the PowerPoint file never hold them (`ruler-check.mjs --exports`); the three boxes carry `data-postr-ruler`, which `index.css:869-873` hides under print media, so the browser's own File › Print of the editor page shows none either (the review of the port, R1-F3; `ruler-check.mjs` `file-print-media`)

**How the marks follow the sheet** (record `docs/fixes/04-rulers-match-sheet.md`, sections 7 and 11)
- [ ] the reading: the sheet's layout slot (the untransformed parent of `[data-postr-canvas-frame]`, so the entrance animation cannot move it) against each bar's box, and the canvas's scrollable content (with the scrollbars that take space, and 1 px for a box's fractional width) — `readSheetInBars`, `WorkspaceRulers.tsx:92-114`; it also carries where each bar starts on the screen (`barX`, `barY`), for the rounding below
- [ ] when it is read: one `ResizeObserver` on the canvas, the sheet's frame and the workarea that centres the sheet, and a passive `scroll` listener of the rulers' own on the canvas, both set up only where `ResizeObserver` exists — `:263-282`; and a layout effect after a render that changed the zoom or the gutter — `:339-341`. The rulers take no scroll prop: the editor keeps its scroll state only for the text editor's focus hint (`PosterEditor.tsx:751-762`)
- [ ] a reading from bars with no size (Preview hides the editor) is ignored — `:242`
- [ ] each reading moves the marks' layers by layout, their `left` (top ruler) and `top` (left ruler), set inside the observer or the event before the browser paints, on the screen's whole device pixels (the layer's place on the screen rounded, `Math.round((bar + v) × devicePixelRatio + TIE) / devicePixelRatio − bar`; rounded within its bar, a layer was rounded again by the browser at a browser zoom, where the bars sit at a fraction of a device pixel: the review of the port, R1-F1; `TIE`, 1/128 device px, `:88`, rounds a reading a hair below a half up, as the browser paints a sheet laid out at a half, since Chromium reports boxes at single precision: the correction, record 04 section 11.9) — `place`, `:220-227`; placed again when the device pixel ratio changes with nothing resizing (a `(resolution: …dppx)` media query, re-armed at each change) — `:293-307`. Layout, not a transform: decided by the painted ticks, record 04 section 11
- [ ] which marks exist (the state `drawn`): the canvas's whole scrollable content as it was at the reading, plus min(the bar's length, 600 px) past each end of each bar (`MARGIN_PX`, `coveredSpan`) — `:133-151`, `inchesOf` `:313-317`; chosen again with a plain state update when the content changes or the bars leave them — `stillCovered` `:165-170`, `:260`
- [ ] a synchronous render only when a reading leaves a stretch of a bar, at either end, that the marks on the page do not cover (`covers`, `:154-158`): `flushSync` inside the observer or the event, or a plain `setState` when the reading is taken in React's commit (`read(true)`), where React refuses a flush — `:247-259`. Reached by leaving Preview after the window grew, by the window growing at the zoom floor (in width or in height alone), and by a scroll into content that grew with nothing observed resizing (a block nudged far off the sheet)

**Checked by** (paths from the repo root)
- [ ] `apps/web/scripts/ruler-check.mjs` — every visible mark against the sheet's inches, within half a device pixel plus layout's 1/64 px (`tickLimit` in `lib/frameRecorder.mjs`: 0.516 px at a ratio of 1): at rest (`--list` prints the scenarios; since the port onto main, 1024 × 768 windows, the sidebar hidden before Fit, hidden and shown, windows resized at a manual zoom, and the controls of a corner block against the bars; since its review, ratios 0.67, 0.9 and 1.1 and the page under print media, `file-print-media`), per frame with `--frames` (since the port, each of the user's inputs at 1024, 1280 and 1920 px wide with the sidebar shown and hidden), and the copies with `--exports` (`lib/rulerExports.mjs`); Chromium, Firefox or WebKit (`POSTR_BROWSER`), scrollbars that take space with `POSTR_SCROLLBARS=classic` (Chromium and WebKit); the guidelines panel's scenarios are skipped while `EDITOR_EXTRAS_ENABLED` is off
- [ ] `apps/web/scripts/lib/frameRecorder.mjs` — the per-frame sampler (after the page's resize observers, before paint) and judge used by `--frames`
- [ ] `apps/web/scripts/ruler-paint-check.mjs` with `lib/rulerPaint.mjs` — the ticks as painted, from screenshots at the device's pixels: smeared or crisp, the painted 0" against the painted sheet edge, Chromium at its own ratios 1, 1.25, 1.5 and 2 and at a browser zoom's 0.9, 1.1, 1.8 and 2.2 (since the review of the port), WebKit at emulated 1, 1.25, 1.5 and 2, and a ratio changed in mid-session; Firefox is not judged (its known-answer control reads crisp there, R1-F2)
- [ ] `apps/web/scripts/ruler-sync-check.mjs` — counts the rulers' synchronous path and React's refused flushes per input; `--mutant <name>` serves a mutant of the spec with it
- [ ] `apps/web/scripts/fit-check.mjs` claim Hr (both 0" marks within 0.5 px plus layout's 1/64 px of the sheet's corner after Fit), `apps/web/src/poster/__tests__/rulers.test.tsx`, `rulersHidden.test.tsx` (the switch off), and the mutants spec `docs/fixes/04-rulers-match-sheet.mutants.json`
- [ ] blind spots: `ruler-check.mjs` and the frame judge read layout boxes, not paint (`ruler-paint-check.mjs` reads paint, at rest only); record 04 section 10

**Copy**
- [ ] `{inch}"` — ruler labels, every 5 in — `WorkspaceRulers.tsx:367,398`

**Graphics** — none.

#### `poster/UndoToast.tsx` — Bottom-center toast (all editor toasts, not just undo)

**Elements**
- [ ] toast pill — non-interactive (`pointerEvents: 'none'`), auto-dismiss 1.2s — `UndoToast.tsx:32-60` — renders `{message}` from PosterEditor

**Copy** — none of its own (message prop). **Graphics** — none.

#### Adjunct constants whose strings render inside this slice

- [ ] `@/export/blockLock.ts` `LOCKED_BLOCK_REFUSAL` (locked-delete refusal toast; render `PosterEditor.tsx:1563,2098`)
- [ ] `@/export/attribution.ts:42,52,276` — "Poster made with postr.sh" + "https://postr.sh" (last References entry on canvas; render `blocks.tsx:1471-1491`)
- [ ] `@/export/ackBlock.ts` — locked logo-type ack mark (`__postr_ack_mark__`, `ackMarkDataUri` image) injected onto canvas; undeletable, movable — renders as a normal LogoBlock

#### Logic-only files in `poster/` (no UI)

- [ ] `academicMarkdown.ts`, `ackPlacement.ts`, `autoLayout.ts`, `citations.ts` (the styles and the sort modes; its sort-mode labels are shown nowhere, see §10), `colorDistance.ts`, `colorblind.ts`, `customPalettes.ts`, `fontLoader.ts`, `logoPresets.ts` (data for `LogoPicker`, §6.13), `paletteTools.ts`, `references/` (the reference list in APA 7: `apa.ts` writes an entry in pieces, upright or italic; `names.ts`, `order.ts`, `pasted.ts`, `yearLetters.ts`; `bibtex.ts` and `ris.ts` read files, with `latexText.ts`, `htmlText.ts`, `dates.ts`, `fileText.ts`, `astronomy.ts`, `preprints.ts` and `imported.ts`; `groups.ts` tells groups from people, `numbers.ts` writes pages and editions; `docs/features/2026-12-25-references-in-apa-7.md`), `readability.ts` (feeds sidebar `ReadabilityPanel`), `sanitizeHtml.ts`, `pasteClean.ts` (what a paste keeps, fix 32), `slashCommand.ts`, `snap.ts`, `styleExtraction.ts`, `tableOps.ts`, `tablePaste.ts` (a paste into a cell: `readCellPaste`, `pasteGrid`, fix 32; `htmlTableGrid`, exported for record 34), `canvasPaste.ts` (a paste or a drop on the canvas: table B's order, edit mode, Insert's sizes, where a new block goes; record 34), `imageFile.ts` (an image file's checks and messages, upload, size, the `postr:image-file` event; record 34), `useCanvasPaste.ts` (the canvas's paste and drop listeners; record 34), `blockClipboard.ts` (block copy and paste: the payload, its validation and cleaning, refusals, places, words, the toasts; record 35), `useBlockClipboard.ts` (⌘C, ⌘X, the copy event, `pasteBlocks`; record 35)

#### Flags / dead-ish UI notes (editor core)

- [ ] `GALLERY_PUBLIC_ENABLED=false` → `?publish=1` auto-publish flow (`PosterEditor.tsx:1221-1236`) and `handlePublish` entry are inert when flag off.
- [ ] `sortMode` hardcoded `'alpha'` — "no user-facing toggle" (`PosterEditor.tsx:652-654`).
- [ ] Review mode (`sidebarTab === 'comments'`) suppresses: block selection, drag/resize/rotate, delete/nudge/duplicate keys (`PosterEditor.tsx:1993`), and hides resize/rotate handles via CSS gate (`PosterEditor.tsx:2199-2202`).
- [ ] Mobile share view (`readOnly && isSmallScreen`) suppresses ruler, grid, guidelines rail, and desktop sidebar reveal tab (`PosterEditor.tsx:688-689,3303-3305`); ZoomBar gets 44px touch sizing. — Share view only: not reachable while `SHARING_ENABLED` is off (fix 23)
- [ ] Table context-menu docs mention "table border preset, clear range" (`GuidelinesPanel.tsx:949`) but the menu has no border-preset or clear-range items — stale cheatsheet copy.
- [ ] `UndoToast` is misnamed — it renders ALL editor toasts (undo, redo, version, lock refusals, resize warnings).
- [ ] `posterTables` label `Table {N}` (`PosterEditor.tsx:1394`) renders only in the sidebar Figure tab chart chooser.

---

### 6.8 Poster Sidebar (11 tabs, plus comments behind SHARING_ENABLED)

`poster/Sidebar.tsx` (4,306 lines — control panel with 11 tabs, plus comments behind `SHARING_ENABLED`, off since 2026-09-30, fix 23) + tab panels `CommentsPanel.tsx`, `VersionPanel.tsx`, `ReadabilityPanel.tsx` + `poster/sidebar/` satellite files: `EditableExportButtons.tsx` (paid export + paywall), `FigureTab.tsx`, `ImportSection.tsx`, `ImportTile.tsx`, `PostrExportButton.tsx`.

Slice-wide notes:
- `GALLERY_PUBLIC_ENABLED = false` (`config/features.ts:21`) → the Export tab's "Share to gallery" section (`Sidebar.tsx:1187-1206`) is **currently dead UI**, and the Layout tab footer tip uses the non-gallery copy branch.
- `HIGHLIGHT_PRESETS` imported at `Sidebar.tsx:29` but **never used** in the file — dead import (block-level highlight UI intentionally removed, see comment `Sidebar.tsx:4044-4052`).
- Header comment `Sidebar.tsx:1-18` gives the rail order: 11 tabs, plus comments behind `SHARING_ENABLED` (updated 2026-09-30, fix 23). Until 2026-09-10 it said "5-tab control panel" (§10).
- **Drafts outlive the tab (plan item 7, 2026-10-06, record `docs/fixes/07-figure-script-kept.md`):** only the active tab's panel is mounted, and selecting a block changes the tab (the selection effect, `Sidebar.tsx:346-368`), so a panel's own state died on every click on the poster. The panel area is keyed `${posterId}:${tab}` (`:701`, so another poster opened in the mounted editor starts its panels afresh) and text still being written lives outside the panels: the figure checker's script per poster in localStorage (`poster/figureScriptDraft.ts`, below), and for the session only, in memory (`hooks/useSessionDraft.ts`, §6.14), under the poster id: the Authors paste box with its parse in flight and feedback (`:1656-1662`), the References paste box, manual-entry fields, parse in flight and feedback (`:1972-2005`), the Layout poster-name draft (`:896-916`, tied to the name it was typed over, cleared on Save), the version name (`VersionPanel.tsx:53`) and the Make ladder (§6.10). Each tab gets the scope as `draftScope={props.posterId}` (`:704, 722, 736, 849`), the Figure tab as `posterId` (`:782`). Tests: `poster/__tests__/figureScriptKept.test.tsx`, `sidebarDraftsKept.test.tsx`; browser: `scripts/figure-script-check.mjs`.
- Out-of-slice components rendered from this slice (internals covered elsewhere): `CopyDesignModal` (`:2393`), `UpdateAvailableBanner`/`JustRefreshedBanner` (`:581-582`), `ChartChooser` (via `FigureTab`, §6.10), `RichTextEditor`/`DockedFormatToolbar`/`FloatingFormatToolbar` (`:3865,3881,3890`), `AuthorLine` (`:1245`), `ImportPosterModal`/`ImportConfirmReplaceModal` (via `ImportSection`), `BusyIndicator` (via `EditableExportButtons`). In-slice panels: `CommentsPanel`, `VersionPanel`, `ReadabilityPanel` — inventoried below.

```mermaid
flowchart LR
  PE["PosterEditor"] -->|"renders :2458-2540"| SB["Sidebar (11 tabs, plus comments behind SHARING_ENABLED)"]
  SB --> L1["layout"] --> SB
  SB --> S1["style"] --> SB
  SB --> A1["authors"] --> SB
  SB --> I1["insert"] --> SB
  SB --> E1["edit block"] --> SB
  SB --> R1["references"] --> SB
  SB --> F1["figure (check)"] --> SB
  SB --> I2["issues (count badge)"] --> SB
  SB -.->|"hidden: SHARING_ENABLED false"| C1["comments"] --> CP["CommentsPanel :769"]
  SB --> V1["versions"] --> VP["VersionPanel :795"]
  SB --> X1["export"] --> EEB["EditableExportButtons :1162"]
  F1 --> CC["ChartChooser (§6.10)"]
  F1 --> RP["ReadabilityPanel"]
  EEB -->|"checkout / credits"| B["/billing/* endpoints (§9)"]
  A1 -->|"Parse with AI: joins the lists as they are when the answer is there, while its poster is open"| PA["POST /api/import/parse-authors"]
  R1 -->|"Parse with AI: the same"| PR["POST /api/import/parse-references"]
```

#### `poster/CommentsPanel.tsx` — review-thread UI: doc/block/text/area-anchored comment threads with replies, resolve, delete, share-link copy (owner), guest display name

**Deactivated 2026-09-30 with sharing** (fix 23): while `SHARING_ENABLED` is false nothing opens this panel. The sidebar leaves out the comments tab (`Sidebar.tsx:644`) and renders the panel only with the flag on; the text toolbar has no "Comment on selection"; and `PosterEditor` ignores `postr:comment-text` and `postr:comment-area`. So no control in the app makes a poster public (its "Copy share link" was the only one). Kept, not removed; `isOwner` must become real ownership before it returns (fix 23's F1).

Mounted from: imported `Sidebar.tsx:63`, rendered `Sidebar.tsx:807-820` under `SHARING_ENABLED && tab === 'comments'` (`isOwner` hardcoded `true` at `Sidebar.tsx:819`). Guests reached it via `pages/Share.tsx` → `PosterEditor`; Share is unrouted since fix 23. Talks to canvas via window events (`postr:comment-area`, `postr:cancel-area-comment`, `postr:comment-edit-anchor`, `postr:comment-hover/focus/blur`).

**Elements**
- [ ] `▭ Comment on area` / active: `▣ Drag a rectangle on the canvas` — toggle button (`aria-pressed`) — `CommentsPanel.tsx:170-196` — dispatches `postr:start-area-comment` / `postr:cancel-area-comment` window events (canvas area-drag mode); hidden while `pendingAnchor` set
- [ ] `🔗 Copy share link` / `…` (loading) / `✓ Link copied` — button, owner-only — `CommentsPanel.tsx:309-334` — `ensureShareLink(posterId)` API (`data/posters`) then `navigator.clipboard.writeText(<origin>/s/<slug>)`; auto-resets after 2400ms
- [ ] Display name input — text input, `maxLength=60` — `CommentsPanel.tsx:352-361` — sets `name` state + `writeGuestName` (localStorage)
- [ ] `×` — anchor-preview clear button — `CommentsPanel.tsx:398-400` — `onClearPendingAnchor` prop
- [ ] Comment draft textarea (3 rows) — `CommentsPanel.tsx:422-438` — keyboard shortcut **Cmd/Ctrl+Enter** submits (`:425-430`)
- [ ] `Post comment` / `Posting…` — primary button — `CommentsPanel.tsx:440-447` — `state.addComment(...)` (useComments → API)
- [ ] `Show resolved` — checkbox — `CommentsPanel.tsx:228-233` — toggles `showResolved` filter
- [ ] Reply input (per thread) — `CommentsPanel.tsx:575-586` — keyboard shortcut **Enter** (without Shift) submits (`:578-583`)
- [ ] `Reply` — secondary button, disabled while replying/empty — `CommentsPanel.tsx:587-594` — `state.addComment` with `parentId`
- [ ] `Mark resolved` / `Reopen` — link-style button, owner-or-author only — `CommentsPanel.tsx:600-606` — `state.resolveComment(root.id, !resolved)`
- [ ] Anchor jump chip `📝 "{quote}"` / `▭ area` / `◧ block` with `title="Jump to anchor"` — button — `CommentsPanel.tsx:668-676` — `onJump(c)` → `onJumpToAnchor` prop → `Sidebar.tsx:775-781` → `onJumpToBlock`
- [ ] Thread card body — clickable region — `CommentsPanel.tsx:516-524` — hover dispatches `postr:comment-hover/blur`, click dispatches `postr:comment-focus` (canvas highlight); ignores clicks from INPUT/TEXTAREA/BUTTON
- [ ] Edit-mode textarea (per comment) — `CommentsPanel.tsx:680-685`
- [ ] `Save` — button — `CommentsPanel.tsx:687-694` — `onEdit(draft)` → `state.editComment`
- [ ] `Cancel` — link button — `CommentsPanel.tsx:695-704` — exits edit mode, resets draft
- [ ] `Edit` — link button (canEdit only) — `CommentsPanel.tsx:731-733`
- [ ] `Delete` — link button (canDelete only) — `CommentsPanel.tsx:736-742` — opens ConfirmModal
- [ ] Delete-comment ConfirmModal — modal — `CommentsPanel.tsx:746-758` — `danger`, `state.removeComment` on confirm
- [ ] Keyboard shortcut **Escape** cancels area mode (handled in PosterEditor, surfaced here via `postr:cancel-area-comment` listener `:66-74`)

**Copy**
- [ ] "Save your poster first — comments are attached to a specific poster." — empty state (no posterId) — `CommentsPanel.tsx:157-160`
- [ ] "Enter a display name first." — validation error — `CommentsPanel.tsx:131`
- [ ] "Write something before posting." — validation error — `CommentsPanel.tsx:135`
- [ ] "Display name" — field label — `CommentsPanel.tsx:351`
- [ ] "Your name (shown next to your comments)" — input placeholder — `CommentsPanel.tsx:358`
- [ ] "Commenting on: {label}" where label = `"{quote up to 60 chars}"` | "highlighted text" | `Area {W}×{H} in` | "Block" — anchor preview text — `CommentsPanel.tsx:374-379, 395-396`
- [ ] "What should change about this spot?" — draft placeholder (pending anchor) — `CommentsPanel.tsx:433`
- [ ] "Add a note about the poster (or highlight text / drag an area on the canvas to pin feedback)" — draft placeholder (no anchor) — `CommentsPanel.tsx:434`
- [ ] "{n} thread{s}" — thread counter — `CommentsPanel.tsx:225`
- [ ] "Couldn't load comments: {error}" — load error — `CommentsPanel.tsx:238`
- [ ] "Loading…" — loading state — `CommentsPanel.tsx:242`
- [ ] "No comments yet. Highlight text or drag a rectangle on the canvas to anchor feedback to a specific spot." — empty state — `CommentsPanel.tsx:248`
- [ ] "All threads resolved. Toggle "Show resolved" to review them." — empty-filtered state — `CommentsPanel.tsx:249`
- [ ] "Enter a display name above to reply." — reply validation error — `CommentsPanel.tsx:480`
- [ ] "Reply…" — reply input placeholder — `CommentsPanel.tsx:584`
- [ ] "just now" / "{m}m ago" / "{h}h ago" / "{d}d ago" / locale date — relative timestamps — `CommentsPanel.tsx:767-773`
- [ ] `📝 "{quote up to 40 chars}"` / `text` fallback / `▭ area` / `◧ block` — anchor chip labels — `CommentsPanel.tsx:643-650`
- [ ] "Delete comment?" — modal title — `CommentsPanel.tsx:748`
- [ ] "This will permanently remove the comment and any replies. This can't be undone." — modal message — `CommentsPanel.tsx:749`
- [ ] "Delete" / "Cancel" — modal button labels — `CommentsPanel.tsx:750-751`
- [ ] Share-link error: raw `{errMsg}` — inline error text — `CommentsPanel.tsx:336`
- [ ] Author name + `{formatRelative(createdAt)}` — per-comment meta line — `CommentsPanel.tsx:663-666`

**Graphics**
- [ ] 🔗 emoji — icon-in-label — `CommentsPanel.tsx:333` — share link button
- [ ] ✓ glyph — `CommentsPanel.tsx:333` — copied state of share button
- [ ] ▭ / ▣ glyphs — `CommentsPanel.tsx:195` — area-mode toggle button
- [ ] × glyph — `CommentsPanel.tsx:399` — anchor preview clear button
- [ ] 📝 emoji — `CommentsPanel.tsx:645` — text-anchor chip
- [ ] ▭ and ◧ glyphs — `CommentsPanel.tsx:647, 649` — area/block anchor chips

#### `poster/ReadabilityPanel.tsx` — "Check a figure" tab: paste R/Python plotting code → readability-at-print-size table + auto-fix snippet; optional Claude-Vision OCR scan of a selected image block

**Code it cannot place or read (fix 15, 2026-10-06):** detection reads `maskCodeForRewrite`'s output (comments and string contents blanked) and returns a plotting system beside the language: `readability.ts` `describePlotCode(code, picked?)` → `{ language, system, assumed }`, with `detectLanguage` its language and `languageSignals` the breakdown the harness prints. Systems: `ggplot2` and `matplotlib` (seaborn and pandas' plot methods count) are checked (`SUPPORTED_SYSTEMS`); `base`, `lattice`, `plotly`, `plotnine` and `altair` are named, not scored. `plot(x, y)` alone has no language. Since the review's rounds 1 and 2, one token another system shares places nothing on its own: plotnine is named outright only when imported; its hints (strings in `aes()`, underscore `theme()` names, `.save()`), with a `ggplot()` call and nothing in the code R's alone (an R signal, a line ending in `+` outside brackets), take the grammar's words out of R's score, so Python's own signals decide and with none the code cannot be placed (a pick of R checks it as ggplot2, of Python names plotnine); `import *` counts only as Python's `from x import *`; seaborn's `barplot()`, `heatmap()`, `stripplot()` and pylab's `histogram()` are base graphics or lattice only in R; a package name (`library(tidyverse)`) says R, not ggplot2; `ggplot(`, `geom_`, `theme_` and matplotlib's `subplots(` are anchored. The line beside ▶ Check names what the code is checked as ("Detected: R / base graphics", "Detected: Python (checked as matplotlib)" when no call named the system); pressing Check answers in that line, inside a `role="status"` live region: "Couldn’t tell R from Python — pick R (ggplot2) or Python (matplotlib)." or "Not supported yet: {system}. The check reads R (ggplot2) and Python (matplotlib)." (after a hand pick too), each press re-adding the node so it is heard again; a successful check is announced only (`sr-only`, "Checked as R / ggplot2: 2 of 7 text elements are below the minimum."). An answer is for its press: editing the code or pressing another language button drops it (`changeCode`, `changeLang`), so undoing an edit does not say it again. On the page a new print size hides the result (fix 13) and the line says "The print size changed: click Check again for a result at this size." unless an answer about the code is on screen; the result's announcement is dropped then, not repeated when the size goes back. Check stays enabled. A result already on screen is never wiped by Check: it stays, under "Out of date: this result is from your last check, before the code or the language changed.", whenever the code, or the language it reads as, differs from the checked one. Record `docs/fixes/15-checker-language.md`; instrument `scripts/language-detect-check.mjs` (corpus `scripts/fixtures/language-corpus/`).

**The script it hands back (fix 13b, replacing fix 13 part 1's helper):** `readabilityFullFix.ts` `generateTargetedFullFix(code, params, result, options)` returns '' when nothing needs setting (`offersScript`), else the user's own script with plain edits: Python (`readabilityPyFix.ts` `fixPythonScript`) changes each size where the code writes the one that wins, sets a size the code leaves out in one `rcParams.update({...})` placed before the text it sizes is made (after the last seaborn or style reset), gives a caption its own `fontsize=`, sets a canvas the code leaves out or cannot be read, sets a seaborn grid to the print size before its save and lays it out again, and, for a save cropped with `bbox_inches="tight"` (or a notebook's display), inserts the fit block (the figure resized until what it draws fits the canvas checked) and saves `bbox_inches=poster_box`, that canvas with everything drawn in it, with a save added before the first `show()` when the code has none (after the grid block for a seaborn grid); a size it cannot read and must not overwrite (a FontProperties, a `**` it cannot resolve) is left as written and its row stays marked (`FigureParams.assumedKept`, `ReadabilityElement.kept`); R (`readabilityRFix.ts` `fixRScript`) puts one `+ theme(...)` in the plot `ggsave()` saves (after every theme of the user's, never in a string or on `theme_update(`) naming only the elements below their minimum, plus the root text size when no base_size is set and the complete theme is ggplot2's, finds ggsave()'s plot argument by R's own matching (`matchR`), and appends a `ggsave()` at the checked size when there is none (review round 2: a device's `print(p)` becomes `print(p + theme(...))`; a combined figure's plots each get `p1 <- p1 + theme(...)` before they are combined; review round 3: a plot a device draws on a line of its own becomes `print(p + theme(...))`, and a device whose plot the check cannot find gets the appended `ggsave("poster_figure.png", ...)`). Every drawn size resting on a value the check cannot read is floored where it is written or set, read when the script runs: Python P21 `max(N, FontProperties(size=EXPR).get_size_in_points())`, or `max(N, float(EXPR))` for `font.size`; R R10 `max(N, calc_element(leaf, complete_theme(p$theme))$size)` (review rounds 2 and 3). No written size is smaller than the one the table shows; when the script would be the user's own, none is offered (`generateTargetedFullFix` returns ''). The rule tables are in the headers of `readabilityPyRules.ts` and `readabilityRModel.ts`, and in record 13b. Records `docs/fixes/13-checker-reads-its-own-fix.md` (part 1) and `docs/fixes/13b-checker-sizes.md`; instruments `scripts/checker-truth-check.mjs` (Python gate), `scripts/checker-r-truth-check.mjs` (R gate) and `scripts/checker-shape-check.mts` (the matplotlib shape harness).

Mounted from: imported `sidebar/FigureTab.tsx:25`, rendered `FigureTab.tsx:182-187` (both modes stay mounted, the inactive one `display:none`); `FigureTab` rendered at `Sidebar.tsx:781` under `tab === 'check'`. **Also mounted (2026-09-11) by the public page `pages/FigureReadability.tsx` (§6.10) with `layout="page"`.**

**Kept per poster (plan item 7, 2026-10-06, record `docs/fixes/07-figure-script-kept.md`):** the script, the language and the inputs of the last Check (`{ code, lang, picked, widthIn, heightIn, imageId }`) are no longer the panel's state but a draft (`poster/figureScriptDraft.ts`, `useScriptDraft(draftSlot)` at `ReadabilityPanel.tsx:330`), so they survive the sidebar unmounting the panel and a reload. New prop `draftSlot` (`:61`): the editor passes `posterScriptSlot(posterId)` (localStorage `postr.figure-script.<poster id>`, `FigureTab.tsx:186`), the page `PAGE_SCRIPT_SLOT` (sessionStorage `postr.figure-script-page`); omitted, it is component state. The table is computed from the kept inputs (`runReadabilityCheck`, `:286`; memo `:340`, which catches a parser error so a kept script cannot take the panel down), so a restored check shows the same table it showed, at the size it was checked at; `▶ Check` stores the inputs, with the figure it sized against (`imageId`: the selected image block, or null for the gray figure preview; `runCheck`, `:413`). In the editor a result checked against another figure than the one the sizing note names (an image block after a deselect or a reload, another image, or the preview while an image is selected) is not shown (`otherFigure`, `:474`) and a status line says what it is for and when it shows (`keptResultNote`, `ReadabilitySizingNote.tsx:72`, rendered at `:687`); a result kept at another size of the same figure (the preview dragged, or back at 10 × 7 after a reload; an image resized) stays, as the editor always kept it through a drag, and the line says the size it is for, compared as the pill shows sizes (review round 2, R2-01 and R1-08). Storage is written on every change, synchronously; a box with no code in it stores nothing (blank lines typed first, or a language picked before the code, stay in memory while the page is open); a script over 50,000 characters as stored (each copy counted on its own: the script, and the checked version when it differs; review round 2, R2-02), or one storage refuses, is kept in memory while the page is open (a reload loses it) and the older stored copy is removed; only the 10 most recently changed posters keep a script (`figureScriptDraft.ts:81-82, 178, 195`). A Check after an edit, in the other language or at another size computes the table again (the memo's inputs, `ReadabilityPanel.tsx:363`); an explicit Make/Check pick wins over a kept script. **With fix 15 (merged 2026-10-06):** `▶ Check` stores the inputs only for a system the check reads, with the language `describePlotCode` read and whether it was picked by hand (`picked`, `:438`); the could-not-tell and not-supported answers leave the kept check, so the old table stays, marked out of date, through a tab change and a reload; the mark compares the box with the kept check's code and language (`outOfDate`, `:484`); a kept check is read again as its Check read it (Auto, or the pick; `:348`) and shows no table when that reading would now be refused (another system, or Auto no longer placing it in that language: a check kept by an earlier reading). The answer itself is the panel's state, for its press: a remount does not say it again; in the editor a table hidden for another figure drops its announcement, as the page's does at a new print size, and the line about the kept result (a newly inserted `role="status"` line; whether screen readers read it is UNVERIFIED) stands in for "The print size changed…" (page only). The Figure tab opens on Check when the poster has a script (`PosterEditor.tsx:907, 1570`). Not kept: the image scan result (`scanState`, still the panel's state; record 07 §10).

**`layout` prop (added 2026-09-11):** `layout?: 'panel' | 'page'`, default `'panel'` so `FigureTab` is untouched. Tokens live in `poster/readabilityLayout.ts` (`layoutTokens(layout)`): `'page'` = 16px/24px monospace editor + gutter, 44px min-height on the language toggles / Check / Copy / "Open full edited code" / modal close, table 15px, muted `#8b8f99` (not `#6b7280`), Tab NOT intercepted in the code editor, scale suffix " (source canvas → printed size)", copied-banner tail "paste it into your script, re-run, and print at this size.", parser `defaultSizeLabel` "the print size you entered," (`readability.ts` `ParseOptions.defaultSizeLabel`, default "figure preview size"). The image-OCR scan section is hard-gated to `layout === 'panel'` (`isImage`). The sizing sentence under the intro moved to `poster/ReadabilitySizingNote.tsx` (image block / canvas overlay / page variants; re-keys the `postr-dimension-pill` on the dimensions). Results now render inside a `postr-rise-in` wrapper; language toggles carry `aria-pressed`. Pinned by `poster/__tests__/FigureTab.test.tsx` ("drag or resize it" still present in the editor) and `pages/__tests__/FigureReadability.test.tsx`.

**Split + a11y pass (2026-09-11, same day, review follow-ups):** `ReadabilityPanel.tsx` is now ~790 lines; four satellites carry what moved out — `poster/readabilityStyles.ts` (`panelStyle`/`labelStyle`/`btnStyle`/`primaryBtnStyle`), `poster/readabilityFullFix.ts` (`generateFullFix`: the appended `ggsave(...)` / `plt.rcParams['figure.figsize']` + `savefig` now carry the canvas the check was SCORED against — `params.canvasWidth/Height`, i.e. the typed print size on the page or the overlay in the editor — never a hardcoded 10 × 7; `__tests__/readabilityFullFix.test.ts`), `poster/ReadabilityCodeView.tsx` (`CopyButton` — `white-space: nowrap`, motion via `--dur-base`/`--ease-standard` — and `CodeView`, which takes `layout` so the snippet/modal code renders at the page's 16px), `poster/FullCodeModal.tsx` (a real dialog: `role="dialog" aria-modal="true" aria-labelledby` → "Full edited code", `×` is `aria-label="Close"`, focus lands on × on open and returns to the opener on close, Tab wraps inside, `document.body.style.overflow` locked while open; `__tests__/FullCodeModal.test.tsx`). The code textarea carries `aria-label="Your R or Python plotting code"` + `className="postr-code-editor"` and no longer resets `outline` — `textarea.postr-code-editor:focus-visible` in `index.css` draws the accent ring inset. `checked` is stamped with `{ widthIn, heightIn }`; in `layout="page"` a result computed at a different size than the live one is treated as stale and the table is dropped until Check runs again (the editor keeps results through an overlay drag). In page layout the fix-box label uses `tableFontSize`, "Copy snippet" / "Open full edited code" use `buttonFontSize` (15px).

**Elements**
- [ ] `Auto` / `R` / `Python` — language segment buttons (3) — `ReadabilityPanel.tsx` — sets the draft's `lang` (kept with the script, plan item 7), `aria-pressed`
- [ ] Code textarea (line-numbered CodeEditor, `aria-label="Your R or Python plotting code"`, `.postr-code-editor` focus ring) — `ReadabilityPanel.tsx` — keyboard: **Tab** inserts two spaces (panel layout only); scroll syncs number gutter
- [ ] `▶ Check` — primary button, disabled only when code empty (fix 15: enabled on code it cannot place) — `ReadabilityPanel.tsx` — `runCheck` → `describePlotCode`, then the could-not-tell or not-supported answer (neither touches the kept check), or the check's inputs stored in the draft (plan item 7); the table is `runReadabilityCheck` (local `parseRCode`/`parsePythonCode`/`computeReadability`) over them
- [ ] The line beside ▶ Check — a `role="status" aria-live="polite"` region holding Check's answer, and the detection label when there is no answer — `ReadabilityPanel.tsx` (fix 15)
- [ ] `Copy snippet` / `✓ Copied` — CopyButton — `ReadabilityPanel.tsx` (component def `ReadabilityCodeView.tsx`) — clipboard write, 2400ms feedback, opens copied banner
- [ ] `Open full edited code →` — button — `ReadabilityPanel.tsx` — opens FullCodeModal
- [ ] FullCodeModal — `role="dialog" aria-modal` — `FullCodeModal.tsx` — backdrop click closes, **Escape** closes, Tab trapped, focus restored to opener, body scroll locked
- [ ] `×` (`aria-label="Close"`, `title="Close (Esc)"`) — modal close button, focused on open — `FullCodeModal.tsx`
- [ ] `Copy full code` / `✓ Copied` — CopyButton inside modal — `FullCodeModal.tsx`
- [ ] Copied-to-clipboard banner — toast/status (`role="status" aria-live="polite"`, auto-dismiss 3s) — `ReadabilityPanel.tsx:684-701`
- [ ] `🔎 Scan image` / `Scanning…` — button (image block selected only) — `ReadabilityPanel.tsx:939-950` — API `POST /api/import/extract` (mode `measure-text`) via `postJson` (`:542-559`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Clear` — button (after scan result) — `ReadabilityPanel.tsx:952-955` — resets scan state

**Copy**
- [ ] "Code Readability Check" — section label — `ReadabilityPanel.tsx:583`
- [ ] "🔎 Paste your R or Python plotting code, then click **Check** to see if figure text will be readable at poster print size." — intro paragraph — `ReadabilityPanel.tsx:596-597`
- [ ] `Using selected image block {W}" × {H}".` — intro variant (image selected) — `ReadabilityPanel.tsx:599-613`
- [ ] `Sizing against the gray figure preview on the canvas {W}" × {H}" — drag or resize it to match your real figure, or click an existing image block to use its exact dimensions.` — intro variant (no image, editor) — `ReadabilitySizingNote.tsx` (was `ReadabilityPanel.tsx:615-625`)
- [ ] `Sizing against the print size you entered above {W}" × {H}". Change the width or height and click **Check** again.` — intro variant (`layout="page"`) — `ReadabilitySizingNote.tsx`
- [ ] "# Paste your ggplot / matplotlib code here..." — editor placeholder — `ReadabilityPanel.tsx:650`
- [ ] "Detected: {R|Python} / {ggplot2|matplotlib|base graphics|lattice|plotly|plotnine|Altair}" and "Detected: {R|Python} (checked as {ggplot2|matplotlib})" — detection status — `ReadabilityPanel.tsx` `plotLabel` (fix 15)
- [ ] "Auto-detect waiting for code…" — detection idle status, empty box only — `ReadabilityPanel.tsx`
- [ ] "Can’t tell R from Python. Pick one above." — detection status, code it cannot place — `ReadabilityPanel.tsx`
- [ ] "Couldn’t tell R from Python — pick R (ggplot2) or Python (matplotlib)." — Check's answer, code it cannot place — `ReadabilityPanel.tsx` `CANNOT_TELL` (fix 15)
- [ ] "Not supported yet: {base R graphics|lattice|plotly|plotnine|Altair}. The check reads R (ggplot2) and Python (matplotlib)." — Check's answer, an unsupported system — `ReadabilityPanel.tsx` `unsupportedAnswer` (fix 15)
- [ ] "Checked as {language} / {system}: {n} of {m} text elements are below the minimum." / "…: every text element meets its minimum." — Check's answer for screen readers only (`sr-only`) — `ReadabilityPanel.tsx` (fix 15)
- [ ] "Out of date: this result is from your last check, before the code or the language changed." — above a kept result — `ReadabilityPanel.tsx` (fix 15)
- [ ] "The print size changed: click Check again for a result at this size." — the line beside Check, page only, when a new print size hides a result — `ReadabilityPanel.tsx` `RESIZED` (fix 15, round 2)
- [ ] "✓ Copied to clipboard — paste it into your editor, re-run, and re-upload the image." — banner text — `ReadabilityPanel.tsx:698-699`
- [ ] "{warning}" rows prefixed with ⚠ — dynamic warnings from `computeReadability` — `ReadabilityPanel.tsx:705-717`
- [ ] "Scale factor: {x.xx}x" + " (default block size)" suffix when no image — `ReadabilityPanel.tsx:720-721`
- [ ] `*` after the scale (title "Your code does not fix the figure’s size, or saves it cropped: the edited script sets it.") and after a Source size (title "Your code does not set this size: the default is assumed."), with the legend line "Not in your code. The size shown is the default the check assumed. The edited script below sets it, so the figure prints as shown." (or, when the script leaves a marked size as written, "… sets it, except a size in a plot the check cannot find by name, such as one made inside the call that combines plots: check that one yourself." / with no script "… It is in a plot the check cannot find by name, such as one made inside the call that combines plots, so the edited script cannot set it: check it yourself.") — `ReadabilityPanel.tsx`, copy `i18n/readability.ts` `legend.assumed*` (fix 13b; `assumedBodySome`, `assumedBodyKept` review round 1, reworded review round 3: a theme that is not ggplot2's is now "Not read from your code" and floored)
- [ ] a size the code sets but the check cannot read: row title "Your code sets this size in a way the check cannot read: the default is assumed." and the legend line "Not read from your code. Your code sets this size in a way the check cannot read, such as a value from a configuration or a theme that is not ggplot2’s, so the size shown is the default it assumed. The edited script raises it to at least the size needed, read when the script runs, so never below what your code sets." (review round 3: every such size is floored, short or not), or, when one is a size the script cannot edit in place, "… never below what your code sets; a size in a FontProperties without a size, or in a ** or a fontdict= it cannot see into, can be left as written: check that one yourself." (`unreadBodyKept`)" — `ReadabilityPanel.tsx`, copy `i18n/readability.ts` `legend.unread*` (fix 13b review rounds 2 and 3)
- [ ] "The last result is for an image block at {W}" × {H}". Click Check to check the size above." / "The last result is for the figure preview at {W}" × {H}". Click Check to check the size above." (table hidden) / "This result is for {W}" × {H}", not the size above. Click Check to update it." (table kept) — `role="status"` line, editor only, above the results — `ReadabilitySizingNote.tsx:72` (`keptResultNote`), rendered `ReadabilityPanel.tsx:687` (plan item 7, review round 2)
- [ ] "Element" / "Source" / "Print" / "Min" — results table headers — `ReadabilityPanel.tsx:727-731`
- [ ] "{n}pt" ×3 per row — source/effective/min point cells — `ReadabilityPanel.tsx:745, 760, 769`
- [ ] "Raise these text elements" / "Set the sizes your code leaves out" (only assumed sizes to set) — fix list title; "Replace your code with this version: your script with the sizes above set, and the figure saved at the size checked." above the script; the R and Python lines on where the edits go (`fix.whereR`, `fix.wherePython`); "Or change one number: {base_size|font.size} = {n}" (never at or below the script's own, withheld when the scale is unknown) — `ReadabilityPanel.tsx`, copy `i18n/readability.ts` `fix` (fix 13b)
- [ ] "Every element in the table meets its minimum at this poster size." — all-pass success box; "Every element in the table meets its minimum, with the sizes marked * assumed. Replace your code with the version below so the figure prints this way." when a size or the canvas is assumed (fix 13b); "Every element in the table meets its minimum, with the sizes marked * assumed: check those yourself." when no script is offered (review round 1) — `ReadabilityPanel.tsx`, copy `i18n/readability.ts` `allPass`, `allPassAssumed`, `allPassAssumedKept`
- [ ] "Full edited code" — modal header (`aria-labelledby` target) — `FullCodeModal.tsx`
- [ ] "📷 Scan Image Text" — scan section label — `ReadabilityPanel.tsx:931`
- [ ] "Use Claude Vision to measure every text region in this image and compute its effective print size at the block's current dimensions. Useful for plots and tables you imported from a PDF or JPG and don't have the source code for." — scan explainer — `ReadabilityPanel.tsx:932-937`
- [ ] "{p} pass · {w} warn · {f} fail · {t} total" — scan summary — `ReadabilityPanel.tsx:958-959`
- [ ] "{error message}" (e.g. "Could not resolve image URL.", "Scan failed.") — scan error line — `ReadabilityPanel.tsx:567, 541, 963-967`
- [ ] "Status" / "Role" / "Text" / "Effective pt" / "Min" — scan table headers — `ReadabilityPanel.tsx:981-985`
- [ ] "{role}", "{region text}", "{effectivePt}", "{minPt}" — scan table row cells — `ReadabilityPanel.tsx:994-1003`; since fix 13c (2026-10-07) `{minPt}` and the status are the canonical minimums for figure text with the code check's 15% warning band (`MIN_PT_BY_ROLE` and `figureTextStatus` from `poster/figureTextMinimums.ts`: titles and axis titles 18, tick labels, legend, data labels and other text 14), not the scan's own 24/24/18 with a 25% band; since the merge into fix 13b the scale is the picture's printed box (`imageBox.ts` `printedImageBox`: the frame's border and a side caption's 35% off), not the block

**Graphics**
- [ ] 🔎 emoji — `ReadabilityPanel.tsx:596` — intro paragraph
- [ ] Animated dimension pill (`.postr-dimension-pill` span) — `ReadabilityPanel.tsx:608, 618-621` — inline in intro
- [ ] ⚠ warning glyph — `ReadabilityPanel.tsx:715` — warning rows
- [ ] ✓ / ⚠ / ✗ status glyphs — `ReadabilityPanel.tsx:772` — code results table status column
- [ ] ▶ glyph — `ReadabilityPanel.tsx:680` — Check button label
- [ ] ✓ glyph — `ReadabilityPanel.tsx:698` — copied banner
- [ ] ✓ Copied state glyph — `ReadabilityCodeView.tsx` — CopyButton feedback
- [ ] 📷 emoji — `ReadabilityPanel.tsx:931` — scan section label
- [ ] 🔎 emoji — `ReadabilityPanel.tsx:949` — scan button label
- [ ] ✓ / ! / ✗ status glyphs — `ReadabilityPanel.tsx:992` — scan table status column
- [ ] Line-number gutters (aria-hidden, decorative) — `ReadabilityPanel.tsx` (editor), `ReadabilityCodeView.tsx` (CodeView)

#### `poster/Sidebar.tsx` — editor control panel, 11 tabs plus comments behind SHARING_ENABLED: tab rail + per-tab panels (layout/style/authors/insert/edit/refs/figure/issues/versions/glow/export; comments only with the flag on)


**Elements**

*Chrome (always visible)*
- [ ] `Hide sidebar` (aria-label, title `Hide sidebar (⌘/)`) — button — `Sidebar.tsx:442-488` — calls `props.onToggleSidebar` (collapses sidebar; keyboard shortcut ⌘/ advertised in title)
- [ ] logo link (no label; contains logo SVG + "Postr") — link — `Sidebar.tsx:489-497` — navigates to `/dashboard` (plain href, full page load)
- [ ] `Back to My Posters` (title `Back to My Posters`) — link — `Sidebar.tsx:506-537` — navigates to `/dashboard`
- [ ] `Duplicate` (title `Duplicate this poster`) — button — `Sidebar.tsx:539-572` — calls `props.onDuplicatePoster` (owner runs confirm-and-navigate); hidden when `readOnly` or no handler
- [ ] `layout` — tab-rail button — `Sidebar.tsx:634` (rendered `:647-682`) — switches to Layout tab via `onChangeTab`
- [ ] `style` — tab-rail button — `Sidebar.tsx:635` — switches to Style tab
- [ ] `authors` — tab-rail button — `Sidebar.tsx:636` — switches to Authors tab
- [ ] `insert` — tab-rail button — `Sidebar.tsx:637` — switches to Insert tab
- [ ] `edit block` — tab-rail button (key `edit`) — `Sidebar.tsx:638` — switches to Edit tab
- [ ] `references` — tab-rail button (key `refs`) — `Sidebar.tsx:639` — switches to Refs tab
- [ ] `figure` — tab-rail button (key `check`) — `Sidebar.tsx:640` — switches to Figure tab
- [ ] `issues` — tab-rail button — `Sidebar.tsx:641` — switches to Issues tab; shows count badge (below)
- [ ] `comments` — tab-rail button — `Sidebar.tsx:644` — switches to Comments tab. **Shown only with `SHARING_ENABLED`** (off since 2026-09-30, fix 23), so the rail has 11 tabs today. Still the only tab in `readOnly` mode (`:630-631`), which only `pages/Share.tsx` sets, and Share is unrouted
- [ ] `versions` — tab-rail button — `Sidebar.tsx:645` — switches to Versions tab
- [ ] `glow up` (key `glow`; `GLOW_UP_ENABLED`) — tab-rail button right above Export, the one name with a light around it — switches to the Glow up panel (§6.18); pointing at it loads the drawings
- [ ] `export` — tab-rail button — `Sidebar.tsx:646` — switches to Export tab
- [ ] issue-count badge `{issueCount}` (non-interactive span inside issues tab button) — `Sidebar.tsx:660-680` — red bg if errors else yellow

*Layout tab (`LayoutTab`, :825-1101)*
- [ ] poster-name input (placeholder `e.g. Smith Lab — APA 2026`) — text input — `Sidebar.tsx` `LayoutTab` (`aria-label="Poster name"`) — local state; Enter commits via `saveTitle` → `onChangePosterTitle`; border turns red when empty / amber when dirty; ⌘S / Ctrl+S in it commits a non-empty name being typed the same way, then the editor's ⌘S saves the poster (fix 27 review round 2, R2-A4: ⌘S said "Saved" with the name typed not saved, MEASURED, `keep-work-check.mjs` K8). With the focus elsewhere ⌘S leaves a typed name a draft (kept for the tab; "Saved" said of the poster; no leave warning; MEASURED, H4). Enter in the emptied field commits a blank name, which the write stores as the title block's words ("Untitled Poster" became "Your Poster Title"), the field empty and its disabled button reading "✓ Saved" (MEASURED, `keep-work-check.mjs` H8, three engines, on main too in Chromium; older than fix 27; PLAN's Later list)
- [ ] `Save` / `✓ Saved` — button — `Sidebar.tsx` `LayoutTab` (`onClick={saveTitle}`) — commits poster title; disabled when blank; green flash state. Says "✓ Saved" only once the name is stored (`posterNameUnsaved` from the editor, `nameUnsaved` in `LayoutTab`: the poster's save is failing, or a write carrying the name is still out, `nameWritesOut` in `PosterEditor.tsx`): it said so while every save of the name failed and while the retry was out (MEASURED, `keep-work-check.mjs` K9 / K9r in three engines, on main too; fix 27, before the restarted review), and while the name's first write was out (MEASURED, K10, three engines, on main too; round 1 of the restarted review, N1-F1); then it reads "Save", and pressed writes the poster at once
- [ ] poster-size select — select — `Sidebar.tsx:920-934` — options from `POSTER_SIZES` (see Copy below) + `Custom Size`; calls `onChangePosterSize` ('custom' option is display-only, no handler call)
- [ ] width input — number input (min 10, max 100, step 0.1) — `Sidebar.tsx:938-949` — calls `onChangeCustomSize(w, h)`
- [ ] height input — number input (min 10, max 100, step 0.1) — `Sidebar.tsx:954-965` — calls `onChangeCustomSize(w, h)`
- [ ] `⬡ Auto-Arrange` — button — `Sidebar.tsx:970-1012` — calls `onAutoLayout` → `arrangeSheet` (`poster/arrangeMeasure.ts`) → `autoArrange` (`poster/autoLayout.ts`) → `planColumns` (`poster/arrangeColumns.ts`, the owner-approved prototype's function, `docs/fixes/28-auto-arrange-lab.html`): the body in reading order cut into the poster's own number of columns (a lone block dragged part-way across a column counts in that column: `posterColumns`), widths chosen on a ¼ in grid (½ in for 4+) and then refined in 0.05 in steps within ±0.5 in (2 to 4 columns; around the grid set with the lowest score without the keep term), for the lowest F = 1000·O + U + 8·moved + 2·Σ|w − w̄| (O: area past the bottom of the body, in²; U: uneven white space); each block measured on the sheet at its new width, in a host inside `#poster-canvas` (`onAutoLayout` passes the sheet, not the workspace `canvasRef`: since the merge of main, record 30, into record 29 an empty block's grey prompt, drawn inside `#poster-canvas` only, counts in its height) (a figure: what its caption adds as drawn, read through `data-postr-figure-area` in `blocks.tsx`, plus its image area at the width, its shape kept exactly); title, authors and logos stay: a title or authors block in the top half of the sheet is the header (the body starts 0.6 in under it), one in the bottom half is along the foot (the body ends 0.6 in above it); the credit mark moves to a free spot only when an arranged block now covers it; font sizes never change; one undo step, none when no block moves more than 0.01 in (`changesLayout`) (record 28, review round 1)
- [ ] template button `3-Column Classic` — button — `Sidebar.tsx:1035-1054` (data `templates.ts:43-44`) — calls `onApplyTemplate('3col')`-style key
- [ ] template button `2-Col Wide Figure` — button — `Sidebar.tsx:1035-1054` (data `templates.ts:87-88`) — calls `onApplyTemplate`
- [ ] template button `Billboard` — button — `Sidebar.tsx:1035-1054` (data `templates.ts:110-111`) — calls `onApplyTemplate`
- [ ] template button `Sidebar + Focus` — button — `Sidebar.tsx:1035-1054` (data `templates.ts:132-133`) — calls `onApplyTemplate`
- [ ] template button `Blank` — button — `Sidebar.tsx:1035-1054` (data `templates.ts:161-162`) — calls `onApplyTemplate`
- [ ] `Show grid` — checkbox — `Sidebar.tsx:1060-1068` — calls `onToggleGrid` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Show ruler` — checkbox — `Sidebar.tsx:1134-1144` — calls `onToggleRuler`; checked as the editor opens (`showRuler`, `useState(true)`, `PosterEditor.tsx:770`), not remembered across a reload (fix 04, `ruler-check.mjs --exports`); not shown while `RULERS_ENABLED` is off (shown since 2026-10-16)
- [ ] `ImportSection` (tile + 2 modals) — panel render site — `Sidebar.tsx:917` — see `sidebar/ImportSection.tsx` / `ImportTile.tsx` · **Hidden while `IMPORT_ENABLED` is off (record 29).**

*Export tab (`ExportTab`, :1146-1247)*
- [ ] `👁 Preview poster` — button — `Sidebar.tsx:1192-1194` — calls `onPreview`; the preview (`PosterPreviewOverlay.tsx`) draws the blocks outside `#poster-canvas`, so it shows no grey prompts, as the poster prints (record 29 review round 1); the editor's hints in empty authors, image and references blocks show there and print (older, PLAN's Later list)
- [ ] `⎙ Save PDF` — button (accent style) — `Sidebar.tsx` `ExportTab` — calls `onPrint` = `printPoster` (record 30: the same function as the top bar's Save PDF, Preview's Print and ⌘P)
- [ ] "When your browser’s print window opens, choose Save as PDF." — the one line under it (record 30; the print window holds the dialog's steps) — `Sidebar.tsx` `ExportTab`
- [ ] `EditableExportButtons` — panel render site — `Sidebar.tsx:1205` — see `sidebar/EditableExportButtons.tsx`
- [ ] `PostrExportButton` — render site — `Sidebar.tsx:1169` — see `sidebar/PostrExportButton.tsx` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] `🏪 Email to Staples kiosk` — button (red outline) — `Sidebar.tsx:1172-1181` — calls `onPrintAtStaples` · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**
- [ ] `↗ Publish to gallery` — button — `Sidebar.tsx:1229-1238` — calls `onPublish` — **DEAD UI: inside `GALLERY_PUBLIC_ENABLED &&` (flag = false)**

*Authors tab (`AuthorsTab` :1214-1264, `InstitutionManager` :1266-1343, `AuthorManager` :1554-1894)*
- [ ] `+ Logo` — button — `Sidebar.tsx:1260-1262` — calls `onAddBlock('logo')`
- [ ] institution-name input (placeholder `University`) — text input, one per institution — `Sidebar.tsx:1297-1302` — updates institution
- [ ] `×` remove-institution — button, one per institution — `Sidebar.tsx:1303-1308` — deletes institution
- [ ] dept input (placeholder `Department`) — text input, one per institution — `Sidebar.tsx:1311-1316` — updates institution
- [ ] location input (placeholder `City`) — text input, one per institution — `Sidebar.tsx:1317-1322` — updates institution
- [ ] `+ Add Institution` — button — `Sidebar.tsx:1326-1341` — appends blank institution
- [ ] `▲` move-author-up — button, one per author (dimmed at top) — `Sidebar.tsx:1691-1696` — swaps author order
- [ ] `▼` move-author-down — button, one per author — `Sidebar.tsx:1697-1707` — swaps author order
- [ ] author-name input (placeholder `Author name`) — text input, one per author — `Sidebar.tsx:1709-1714` — updates author
- [ ] `×` remove-author — button, one per author — `Sidebar.tsx:1715-1720` — deletes author
- [ ] affiliation chip (`{idx+1}` + `{inst.name || '?'}`) — toggle button, one per institution per author — `Sidebar.tsx:1727-1754` — toggles id in `affiliationIds`
- [ ] `Corresponding` — checkbox, one per author — `Sidebar.tsx:1760-1768` — sets `isCorresponding`
- [ ] `Equal contrib.` — checkbox, one per author — `Sidebar.tsx:1769-1777` — sets `equalContrib`
- [ ] `+ Add Author` — button — `Sidebar.tsx:1781-1796` — appends blank author
- [ ] bulk-paste textarea — textarea — `Sidebar.tsx:1825-1840` — local `pasteText` state
- [ ] `✨ Parse with AI` / `✨ Parsing…` — button — `Sidebar.tsx:1858-1881` — calls API `POST /api/import/parse-authors` (`:1368`) with regex-parser fallback (`parseAuthorBlock`); disabled when empty/parsing

*Refs tab (`RefsTab`, :2020-2306)*
- [ ] `Import .bib / .ris` — button — clicks hidden file input; parses via `parseBibtex` (`references/bibtex.ts`) / `parseRis` (`references/ris.ts`), appends references, and says how many below the button
- [ ] hidden file input (accept `.bib,.bibtex,.ris`) — file input — the same file can be chosen again
- [ ] citation-style select — select — `RefsTab` in `Sidebar.tsx` — options `APA 7`, `Vancouver`, `IEEE`, `Harvard` (keys of `CITATION_STYLES` in `citations.ts`); calls `onChangeCitationStyle` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `×` (aria-label `Remove reference`) — button, one per reference, in the order of the poster — deletes the reference beside it
- [ ] paste-references textarea — textarea — `Sidebar.tsx:2103-2120` — local `pasteText`
- [ ] `✨ Parse with AI` / `✨ Parsing…` — button — `Sidebar.tsx:2122-2142` — calls API `POST /api/import/parse-references` (`:1419`) with line-splitter fallback
- [ ] kind of reference (aria-label `Kind of reference`) — select — `references/ManualEntry.tsx` — `Journal article`, `Book chapter`, `Book, report or web page`; the fields below follow it, and what stands in a field of another kind stays out
- [ ] manual inputs for every kind (`Authors, comma-separated (e.g. Smith J, Doe A)`, `Year`, `Title`, `DOI or link`) — text inputs — `references/ManualEntry.tsx`
- [ ] manual inputs of an article (`Journal`, `Volume`, `Issue`, `Pages`), a chapter (`Editors of the book`, `Book title`, `Pages`, `Publisher`), another work (`Publisher or website`) — text inputs — `references/ManualEntry.tsx`
- [ ] `+ Add Reference` — button — `references/ManualEntry.tsx` — appends manual reference (no-op if title blank), empties the fields and keeps the kind

*Style tab (`StyleTab` :2210-2530, `StyleEditor` :2532-2632, `HeadingEditor` :2634-2699)*
- [ ] `🎨 Copy a design` — button — `Sidebar.tsx:2365-2384` — opens `CopyDesignModal` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `CopyDesignModal` — modal — `Sidebar.tsx:2397-2400` — external component; open/close via local state
- [ ] palette row button (4 swatches + `{p.name}`) — button, one per palette (8 built-in + custom) — `Sidebar.tsx:2256-2327` — calls `onChangePalette(palette, name)`
- [ ] `✏️` (title `Edit palette`) — button, custom palettes only — `Sidebar.tsx:2330-2340` — calls `onEditCustomPalette(name)` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `🗑️` (title `Delete palette`) — button, custom palettes only — `Sidebar.tsx:2341-2355` — `confirm()` dialog then `onDeleteCustomPalette(name)` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `➕ Create custom palette` — button — `Sidebar.tsx:2423-2441` — calls `onCreateCustomPalette` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] font select — select with `Sans`/`Serif` optgroups — `Sidebar.tsx:2457-2476` — options = 10 `FONTS` keys (`constants.ts:110-121`); calls `onChangeFont`
- [ ] size number input (title `Font size (points)`, min 12, max 200, step 2) — number input, one per level ×4 (Title/Heading/Authors/Body) — `Sidebar.tsx:2563-2573` — updates `styles[level].size` (pt ↔ units)
- [ ] weight select — select, one per level ×4 — `Sidebar.tsx:2576-2586` — options `300,400,500,600,700,800` (`FONT_WEIGHTS`, `constants.ts:216`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `I` italic toggle (aria-pressed) — button, one per level ×4 — `Sidebar.tsx:2587-2611` — toggles `styles[level].italic` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] line-height input (title `Line height (1.0–3.0)`, min 1, max 3, step 0.05) — number input, one per level ×4 — `Sidebar.tsx:2614-2626` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `None` / `Bottom` / `Left` / `Box` / `Thick` — heading-border pill buttons ×5 — `Sidebar.tsx:2665-2669` (factory `:2651-2655`) — sets `headingStyle.border` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `left` / `center` — heading-align pill buttons ×2 — `Sidebar.tsx:2677-2686` — sets `headingStyle.align` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Fill` — checkbox — `Sidebar.tsx:2687-2695` — sets `headingStyle.fill` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] preset-name input (placeholder `e.g. Smith Lab Green`) — text input — `Sidebar.tsx:2489-2494` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `💾 Save` / `✓ Saved!` — button — `Sidebar.tsx:2495-2513` — calls `onSavePreset(name)`; green flash ~1.6 s · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] saved-preset button `{p.name}` — button, one per saved preset — `Sidebar.tsx:2517-2526` — calls `onLoadPreset(p)` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

*Edit tab (`EditTab` :2705-2787 + sub-editors)*
- [ ] `💡 Tips for editing tables` — `<details>/<summary>` disclosure — `Sidebar.tsx:2801-2832` — native expand/collapse
- [ ] `Stretch to fit block` — checkbox (`ImageFitToggle`) — `Sidebar.tsx:2899-2908` — sets `imageFit` `fill`/`contain` on image/logo blocks · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Drag a corner of the logo to resize it, or press its Replace button to choose another." — a logo's note while `ADJUSTMENTS_ENABLED` is off (in place of Stretch and the crop hint); "… to choose one." while the logo is empty (Insert › Logo; review round 1, R1-06) — `Sidebar.tsx` `EditTab` (record 29)
- [ ] "Title · {pt} pt." / "Headings · {pt} pt, the same for every heading on this poster." / "Body text · {pt} pt, the same for all body text on this poster." and "Type on the poster to edit this block. A− / A+ in the top bar change the size of every text level together (title, headings, authors and body); the Style tab, under Typography, changes one level." (record 33; it named the Style tab only before) — a title, heading or text block's Edit tab while `ADJUSTMENTS_ENABLED` is off (in place of the font controls and the Content box) — `Sidebar.tsx` `TextLevelNote` (record 29)
- [ ] `Show caption` — checkbox (`CaptionEditor`, while `ADJUSTMENTS_ENABLED` is off, in place of the position buttons) — unticked stores `captionPosition: 'none'`, ticked `'top'`; a stored left, right or bottom shows ticked and is kept until unticked — `Sidebar.tsx` `CaptionEditor` (record 29)
- [ ] caption input (placeholder `{figure|table} description…`) — text input (`CaptionEditor`) — `Sidebar.tsx:3004-3012` — sets `block.caption`
- [ ] `Top` / `Bottom` / `Left` / `Right` / `Hide` — caption-position buttons ×5 — `Sidebar.tsx:3021-3043` (data `:2984-2993`) — sets `captionPosition` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] caption-spacing slider (0–24 px) — range input — `Sidebar.tsx:3164-3181` — sets `captionGap`; only when position ≠ `none`; a drag is ONE undo step (`onPointerDown={holdDragStep}`, `:3173`; fix 12, review R2-I1 and the merge review's F1: it was a step per value), each key press on it a step of its own · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `✨ Format {table|note}` / `✓ Formatted {table|note}` / `✓ {Table|Note} formatted` — button — `Sidebar.tsx` `CaptionEditor` — runs `autoFormatAPA` over caption+note+cells via `onUpdateBlock`; pulses; disabled when clean. `autoFormatAPA` strips every tag first, so a cell's line break (`<br>`, stored since fix 27) is joined (MEASURED in jsdom, fix 27 review round 1; PLAN's Later list; bounded-designs §3.2 takes the button out of the MVP) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] note textarea (placeholder `Error bars show 95% CI. **p** < .01.` for figures, `*Note.* *p* < .05. SD in parentheses.` for tables) — textarea — `Sidebar.tsx` `CaptionEditor` (`value={stripHtmlToPlainText(block.note …)}`) — sets `block.note` as typed, Enter's newline included; drawn under the figure or table with `white-space: pre-wrap` (`blocks.tsx` `noteStyle`), so a line typed with Enter is a line on the canvas and in the PDF, as in PowerPoint (fix 27 review round 1, R1-A1: drawn with `normal`, the lines ran together). Shows the stored note through `stripHtmlToPlainText`, so text between `<` and a later `>` vanishes as it is typed (PLAN's Later list)
- [ ] `−` (title `Remove last row`) — button — `Sidebar.tsx:3385-3392` — `deleteRowAt`; disabled at 1 row
- [ ] `+` (title `Add row at bottom`) — button — `Sidebar.tsx:3396-3402` — `insertRow`
- [ ] `−` (title `Remove last column`) — button — `Sidebar.tsx:3409-3416` — `deleteColAt`; disabled at 1 col
- [ ] `+` (title `Add column at right`) — button — `Sidebar.tsx:3420-3426` — `insertCol`
- [ ] border-preset buttons `None`, `APA 3-Line`, `All Lines`, `H-Lines`, `Header Box` — buttons ×5 — `Sidebar.tsx:3451-3472` (data `constants.ts:250-256`) — `setBorderPreset` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Custom` — border-preset button — `Sidebar.tsx:3473-3495` — switches to `borderPreset: 'custom'` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] outer-edge hit zones ×4 (aria/title `Add/Remove top edge line` `:3685`, `bottom` `:3690`, `left` `:3695`, `right` `:3700`) — transparent overlay buttons — `Sidebar.tsx:3687-3706` — toggles `topLine/bottomLine/leftLine/rightLine`
- [ ] header-row-box hit zone (title `Add/Remove header row box`) — overlay button — `Sidebar.tsx:3709-3719` — toggles `headerBox`
- [ ] header-separator hit zone (title `Add/Remove header separator`) — overlay button — `Sidebar.tsx:3722-3732` — toggles `headerLine`
- [ ] inner-horizontal hit zones (title `Add/Remove line between row {i+2} and row {i+3}`) — overlay buttons, one per inner row gap — `Sidebar.tsx:3739-3758` — toggles `innerH[i]`
- [ ] inner-vertical hit zones (title `Add/Remove line between col {i+1} and col {i+2}`) — overlay buttons, one per inner col gap — `Sidebar.tsx:3761-3778` — toggles `innerV[i]`
- [ ] `All borders` — bulk-preset button — `Sidebar.tsx:3793-3795` — `applyBulkPreset('all')` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `No borders` — bulk-preset button — `Sidebar.tsx:3796-3798` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Outer only` — bulk-preset button — `Sidebar.tsx:3799-3801` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Inner only` — bulk-preset button — `Sidebar.tsx:3802-3804` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Horizontal only` — bulk-preset button — `Sidebar.tsx:3805-3807` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Vertical only` — bulk-preset button — `Sidebar.tsx:3808-3810` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `APA 3-line` — bulk-preset button — `Sidebar.tsx:3811-3813` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `RichTextEditor` content editor (placeholder `Type here… (type / for symbols)`) — rich-text editor (`TextBlockEditor`) — `Sidebar.tsx:3889-3896` — sets `block.content` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `DockedFormatToolbar` — toolbar render site — `Sidebar.tsx:3873` — external component · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `FloatingFormatToolbar` — toolbar render site (selection-dependent) — `Sidebar.tsx:3898`
- [ ] font-size input (title `Font size (points)`) — number input — `Sidebar.tsx:3906-3921` — updates style-level size · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] weight select — select — `Sidebar.tsx:3924-3940` — options `FONT_WEIGHTS` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `I` (title `Italic`, aria-pressed) — button — `Sidebar.tsx:3941-3966` — toggles style-level italic · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] line-spacing slider (1–3, step 0.05) — range input — `Sidebar.tsx:4086-4097`; a drag is ONE undo step however long it is held still (`onPointerDown={holdDragStep}`, `:4094`; before, the 600 ms / 5 s windows split it); key presses keep the windows · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] line-spacing number (title `Line height (1.0–3.0)`) — number input — `Sidebar.tsx:3984-4002` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] text-color picker — color input — `Sidebar.tsx:4010-4023` — sets style-level color · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Reset to palette` — button — `Sidebar.tsx:4024-4040` — sets color to `null` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

*Insert tab (`AddBlockPanel`, :4056-4132)*
- [ ] `+ Heading` — button — `Sidebar.tsx:4085-4116` (data `:4065`) — calls `onAddBlock('heading')`
- [ ] `+ Text` — button — `Sidebar.tsx:4085-4116` (data `:4066`) — `onAddBlock('text')`
- [ ] `+ Image` — button — `Sidebar.tsx:4085-4116` (data `:4067`) — `onAddBlock('image')`
- [ ] `+ Chart` — button — `Sidebar.tsx:4085-4116` (data `:4068`) — routes to Figure tab Make mode via `onOpenChartChooser` (sets `figureMode='make'`, tab `check`, `:788-791`)
- [ ] `+ Table` — button — `Sidebar.tsx:4085-4116` (data `:4069`) — `onAddBlock('table')`
- [ ] `+ References` — button — `Sidebar.tsx:4085-4116` (data `:4070`) — `onAddBlock('references')`
- [ ] `+ Logo` — button — `Sidebar.tsx:4085-4116` (data `:4071`) — `onAddBlock('logo')`

*Issues tab (`IssuesTab`, :4138-4266)*
- [ ] issue card button (shows `{issue.category}` + `{issue.message}`) — button, one per issue — `Sidebar.tsx:4204-4254` — calls `onJumpToBlock(issue.blockId)` when a blockId exists (else non-clickable)

**Copy** (`poster/Sidebar.tsx`)
- [ ] "Postr" — wordmark text in logo link — `Sidebar.tsx:496`
- [ ] "Poster Name" — section label — `Sidebar.tsx:869`
- [ ] "A poster name is required for dashboard identification." — validation error — `Sidebar.tsx:905`
- [ ] "Dashboard label — separate from the poster's main title on the canvas." — helper — `Sidebar.tsx:909`
- [ ] "Name your poster for the dashboard. Try: presenter, event, date (e.g. \"Smith Lab — APA 2026\")." — dynamic tip (empty title) — `Sidebar.tsx:860`
- [ ] "Tip: Add the conference name or date for quick identification (e.g. \"Smith Lab — SfN Nov 2026\")." — dynamic tip (<10 chars) — `Sidebar.tsx:862`
- [ ] "Consider shortening — this name is for the dashboard, not the poster itself." — dynamic tip (>80 chars) — `Sidebar.tsx:864`
- [ ] "Poster Size" — section label — `Sidebar.tsx:919`
- [ ] `48"×36" Landscape`, `36"×48" Portrait`, `42"×36" Landscape`, `36"×42" Portrait`, `42"×42" Square`, `24"×36" Small`, `A0 Landscape`, `A0 Portrait` — size `<option>` labels (`POSTER_SIZES`, `constants.ts:80-89`, rendered `Sidebar.tsx:928-932`)
- [ ] "Custom Size" — select option — `Sidebar.tsx:933`
- [ ] "Width (in)" — field label — `Sidebar.tsx:937`
- [ ] "×" — dimension separator — `Sidebar.tsx:951`
- [ ] "Height (in)" — field label — `Sidebar.tsx:953`
- [ ] "Auto Layout" — section label — `Sidebar.tsx:969`
- [ ] "Lays your blocks out in columns, in reading order: down each column, then the next. It chooses where each column breaks and how wide it is, to keep blocks from running past the bottom margin and to spread the white space evenly. Text sizes never change and figures keep their shape. The title and authors stay where they are. If the blocks still don't fit, Issues lists the area past the bottom margin, or the blocks that overlap." — helper — `Sidebar.tsx:1043-1049` (record 28; last sentence since its review round 1)
- [ ] "Templates" — section label — `Sidebar.tsx:1019`
- [ ] "Pick a starting column layout. Apply anytime — blocks rearrange without losing their content." — helper — `Sidebar.tsx:1028-1029`
- [ ] template descriptions: "Traditional conference layout." / "Full-width figure zone." / "Award-winning assertion-evidence." / "Narrow text, wide visuals." / "Title + authors only." — template-button subtext (`templates.ts:44,88,111,133,162`, rendered `Sidebar.tsx:1053`)
- [ ] "📐 Canvas overlays" — section label — `Sidebar.tsx:1060`
- [ ] "Visual aids only — they never print or export." / "A visual aid only — it never prints or exports." — helper, the first while both `RULERS_ENABLED` and `ADJUSTMENTS_ENABLED` are on, the second otherwise (today: the rulers alone, the grid hidden by record 29) — `Sidebar.tsx:1145-1149`; true of the rulers: no print document, thumbnail or PowerPoint file holds them (fix 04, `ruler-check.mjs --exports`), and the browser's own File › Print of the editor page hides them (`index.css`'s print rule, `ruler-check.mjs` `file-print-media`)
- [ ] "💡 Done building? Head to the Export tab to preview, save a PDF or export to PowerPoint." — footer tip (while `GALLERY_PUBLIC_ENABLED` and `EDITOR_EXTRAS_ENABLED` are off; with them on it adds "print at Staples" and "publish to the gallery", record 29) — `Sidebar.tsx` `LayoutTab`
- [ ] "Preview" — section label — `Sidebar.tsx:1117`
- [ ] "See the poster at full size without the editor chrome. Great for a final sanity check before exporting." — helper — `Sidebar.tsx:1121-1124`
- [ ] "Save as PDF" — section label — `Sidebar.tsx:1126`
- [ ] ~~"🖨️ Browser Print dialog steps:" and its six-item list (Click Save PDF, Destination, Layout = Landscape, Margins = None, Background graphics, Click Save)~~ — removed by record 30: they disagreed with the print window's own steps; one line now (above)
- [ ] "✎ Editable formats" — section label — `Sidebar.tsx:1166`
- [ ] "📦 Lossless backup" — section label — `Sidebar.tsx:1168`
- [ ] "🏪 Print at Staples" — section label — `Sidebar.tsx:1171` · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**
- [ ] "Staples' Print & Go flow — email the PDF, get an 8-digit release code, print at any Staples kiosk without a USB drive." — helper — `Sidebar.tsx:1182-1185` · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**
- [ ] "↗ Share to gallery" — section label — **DEAD (flag false)** — `Sidebar.tsx:1189`
- [ ] "Publish to the public gallery at /gallery. You can retract at any time from your Profile → Gallery submissions." — helper — **DEAD (flag false)** — `Sidebar.tsx:1200-1204`
- [ ] "① Institutions" — section label — `Sidebar.tsx:1227`
- [ ] "② Authors" — section label — `Sidebar.tsx:1230`
- [ ] "Preview" — card heading (author line preview) — `Sidebar.tsx:1248`
- [ ] "Logos" — section label — `Sidebar.tsx:1259`
- [ ] "Paste author list" — card heading — `Sidebar.tsx:1823`
- [ ] "John Smith¹, Jane Doe¹,², (1) Acme State University, (2) Sample Research Institute\n\nWe parse:\n· author names — split on , ; / and / &\n· (N) institution names from the byline\n· trailing 1,2 superscripts → linked affiliations" — textarea placeholder — `Sidebar.tsx:1828-1830`
- [ ] "Paste an author list first." — feedback message — `Sidebar.tsx:1607`
- [ ] "Parsing with AI…" — feedback message — `Sidebar.tsx:1612`
- [ ] "No authors detected. Try cleaning up the formatting." — feedback message — `Sidebar.tsx:1628`
- [ ] "✓ Added {n} author{s} · {n} institution{s} · {n} linked to affiliations." — success feedback (parts joined) — `Sidebar.tsx:1669-1681`
- [ ] "AI-assisted parsing handles messy bylines — Unicode superscripts, mixed scripts, footnote markers, range affiliations (1-3), parenthesised nicknames. Detects a trailing (1) X, (2) Y institution list, creates the institutions, and links each author's 1,2 markers automatically. Falls back to the offline regex parser if the API is unreachable." — explainer — `Sidebar.tsx:1883-1891`
- [ ] "Import" — section label — `Sidebar.tsx:2020`
- [ ] "Display" — section label — `Sidebar.tsx:2044` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Style" — field label — `Sidebar.tsx:2047` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "References ({n})" — section label with count — `Sidebar.tsx:2064`
- [ ] formatted citation per reference (from `entriesOf(references, style)` in `citations.ts`, drawn by `references/Citation.tsx` with its italics) — dynamic row text
- [ ] "✓ Added {n} reference{s}." / "No references found in this file. Choose a .bib or .ris file, or paste your list below." — message after an import (`role="status"`)
- [ ] "Paste from Manuscript" — section label — `Sidebar.tsx:2096`
- [ ] "Already have your references formatted in a paper? Paste the whole block here, one per line or separated by blank lines. Each entry keeps the text you pasted, so your existing APA / Vancouver / in-house formatting is preserved. APA entries get their italics back. A leading number such as "1." may be dropped. References you type or import are shown in APA 7." — helper paragraph
- [ ] "Smith, J. (2023). Example paper title. Journal of Examples, 12(3), 42–69.\nDoe, A., & Roe, B. (2024). Another paper title. Journal of Samples, 8(1), 1–14." — textarea placeholder — `Sidebar.tsx:2106-2108`
- [ ] "Paste some references first." — feedback message — `Sidebar.tsx:1936`
- [ ] "No references detected." — feedback message — `Sidebar.tsx:1958`
- [ ] "✓ Added {n} reference{s}." — success feedback — `Sidebar.tsx:1967-1969`
- [ ] "Manual Entry" — section label — `Sidebar.tsx:2155`
- [ ] "Copy a design" — section label — `Sidebar.tsx:2364` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Upload a poster you admire and apply its colours and font to yours. Copies the look, not the content." — helper — `Sidebar.tsx:2394-2395` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Palette" — section label — `Sidebar.tsx:2402`
- [ ] palette names: "Classic Academic", "Nature / Biology", "Medical / Clinical", "Engineering", "Psychology / Neuro", "Humanities / Arts", "Earth Sciences", "Clean Minimal" — palette row labels (`PALETTES`, `constants.ts:160-178`, rendered `Sidebar.tsx:2298`)
- [ ] "custom" — badge on custom palette rows — `Sidebar.tsx:2310` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Under {type}, \"{a}\" and \"{b}\" may look alike (ΔE {n})." — colorblind-warning tooltip (title attr) — `Sidebar.tsx:2315`
- [ ] "Your palettes" — subsection heading — `Sidebar.tsx:2418` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Delete custom palette \"{name}\"? This cannot be undone." — `confirm()` dialog text — `Sidebar.tsx:2346` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Build your own with color-theory randomizer, paste from Coolors, or extract from an image." — helper — `Sidebar.tsx:2451-2452`
- [ ] "Font" — section label — `Sidebar.tsx:2456`
- [ ] "Sans" / "Serif" — optgroup labels — `Sidebar.tsx:2458,2467`
- [ ] font option labels: "Source Sans 3", "DM Sans", "IBM Plex Sans", "Fira Sans", "Libre Franklin", "Outfit", "Charter", "Literata", "Source Serif 4", "Lora" — (`FONTS`, `constants.ts:110-121`, rendered `Sidebar.tsx:2459-2475`)
- [ ] "Typography" — section label — `Sidebar.tsx:2478`
- [ ] "Title" / "Heading" / "Authors" / "Body" — style-level headings (`levels` array `Sidebar.tsx:2534-2539`, rendered `:2559`)
- [ ] "pt" — unit suffix — `Sidebar.tsx:2574` (also `:3917`)
- [ ] "LH" — field label — `Sidebar.tsx:2613` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Headings" — section label — `Sidebar.tsx:2481`
- [ ] "Border" — subsection heading — `Sidebar.tsx:2662` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Alignment" — subsection heading — `Sidebar.tsx:2674` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "🎨 Save as style preset" — section label — `Sidebar.tsx:2484` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Name your current font + palette + typography combo to reuse it on your next poster. Manage saved presets from your Profile → Preferences." — helper — `Sidebar.tsx:2485-2487` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "Click a text, table, or image block on the canvas to edit it here, or switch to the Insert tab to add a new one. Open the Figure tab to build a chart from your data or check figure readability." — Edit-tab empty state — `Sidebar.tsx:2777-2784`
- [ ] "✏️ Click any cell on the canvas to type directly." — tips list item — `Sidebar.tsx:2824`
- [ ] "🖱️ Click a row/column header strip to select the whole row or column." — tips list item — `Sidebar.tsx:2825` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "📋 Paste cells copied from Word, Excel, or Google Sheets into a cell: they replace the cells from that cell, across and down (a single copied cell replaces that cell's text), and the table grows to fit. Other text with no tabs or line breaks goes in at the cursor." — tips list item — `Sidebar.tsx` `TableTipsDropdown` (fix 32; review round 1, R1-F4: the sentence before said such text "goes into the cell itself", yet one copied spreadsheet cell, an HTML table, replaces the cell's text; matches the paste, `table-paste-check.mjs` T1, G1–G3, T-one-cell-html; Word, Excel and Sheets clipboard shapes, not a real copy from each: UNVERIFIED)
- [ ] "↔️ Drag column borders to resize." — tips list item — `Sidebar.tsx:2827` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "🗑️ Select a row/column and press Delete to remove it." — tips list item — `Sidebar.tsx:2828` · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] "⌨️ Tab / Shift+Tab to jump between cells." — tips list item — `Sidebar.tsx:2829`
- [ ] "✨ Type **bold**, *italic*, or M (SD)* in a cell, then click Format table in the Caption section below." — tips list item — `Sidebar.tsx:2830`
- [ ] "✂︎ Crop" — section label — `Sidebar.tsx:2848`
- [ ] "Click the ✂︎ button on the block's top toolbar to crop the image directly. Drag any edge to trim, press Enter to apply, Esc to cancel. The original is preserved — nothing is baked." — helper — `Sidebar.tsx:2948-2950` — under 35 % zoom the ✂︎ button shows only while the image is wider on screen than its row of buttons (108 px; review F3, record 19): zoomed that far out, the hint names a button that is not there (the Later list)
- [ ] "Image fit" — section label — `Sidebar.tsx:2886`
- [ ] "Off (default): keep the image's aspect ratio — block padding may appear if you resize freely. On: image fills the block exactly, distorting if needed. Use when the source image has whitespace baked in that you can't crop away." — helper — `Sidebar.tsx:2913-2917`
- [ ] "{Figure|Table} Caption" — section label — `Sidebar.tsx:2998`
- [ ] "The {Figure|Table} N. number is assigned automatically from reading order — drag this block on the canvas to renumber. Just type the descriptive text below." — helper — `Sidebar.tsx:2999-3003`
- [ ] "Caption position" — field label — `Sidebar.tsx:3013`
- [ ] "Caption spacing" — field label — `Sidebar.tsx:3061`
- [ ] "{n} px" — slider value readout — `Sidebar.tsx:3062-3064`
- [ ] "{Figure|Table} Note" — section label — `Sidebar.tsx:3083`
- [ ] "Longer footnote shown directly below the {figure|table}. Just paste or type normally — clicking ✨ Format {table|note} auto-italicizes APA stat symbols (p, t, F, M, SD, N, r, df, β, χ², …) in the caption, note, and every cell." — helper — `Sidebar.tsx:3084-3092`
- [ ] "💡 Tip: after typing markers like **bold** or *p*{ in the note or in any cell}, click ✨ Format {table|note} to convert them into bold / italic / superscript on the poster. Re-click anytime — it's safe to run more than once." — tip box (light-bg callout) — `Sidebar.tsx:3148-3166`
- [ ] "Editing: table · {rows} × {cols}" — status heading — `Sidebar.tsx:3376-3378`
- [ ] "Rows" — field label — `Sidebar.tsx:3383`
- [ ] "Columns" — field label — `Sidebar.tsx:3407`
- [ ] "Border Style" — section label — `Sidebar.tsx:3449`
- [ ] "Click any edge, gridline, or header cell to toggle it — each line is independent. Solid purple = on, faint dashed = off." — mockup instructions — `Sidebar.tsx:3614-3617`
- [ ] "Showing a {R}×{C} preview of your {r}×{c} table — bulk presets below apply to every line." — big-table notice — `Sidebar.tsx:3782-3784`
- [ ] "Bulk presets" — subsection heading — `Sidebar.tsx:3789-3791`
- [ ] "Editing: {block.type}" — status heading — `Sidebar.tsx:3858-3860`
- [ ] "Content" — field label — `Sidebar.tsx:3871`
- [ ] "Font" — field label — `Sidebar.tsx:3903`
- [ ] "Line spacing" — field label — `Sidebar.tsx:3973`
- [ ] "Text color" — field label — `Sidebar.tsx:4008`
- [ ] "Add a block" — heading — `Sidebar.tsx:4081-4083`
- [ ] block descriptions: "Section title with auto-numbering" / "Paragraph with slash-command symbols" / "Figure or photo: upload it, or paste or drop it on the canvas" (record 34; it read "Figure or photo upload") / "Build a figure from your data" / "Data table with border presets" / "Auto-formatted from Refs tab" / "Institution or sponsor mark" — (`blocks` array `Sidebar.tsx:4069-4077`, rendered `:4107`)
- [ ] "✨ Slash symbols" — card heading — `Sidebar.tsx:4120-4122`
- [ ] "Inside a text block type /alpha, /beta, /leq, /pm, or stats shortcuts like /p, /SD, /df." — card body — `Sidebar.tsx:4123-4125`
- [ ] "📋 Pasting tables" — card heading — `Sidebar.tsx:4384-4386`
- [ ] "Copy cells from Word, Excel, or Google Sheets, click a cell of a table block, then paste — the cells fill the table from there, and it adds the rows and columns they need. Pasted on the canvas while no text is being edited, they make a new table. No need to retype." — card body (record 34 added the sentence about the canvas: `canvas-paste-check.mjs` B2) — `Sidebar.tsx` `AddBlockPanel`, the card under "📋 Pasting tables" (fix 32: the sentence it replaced, "add a table block, then paste into any cell — Postr will expand the grid and fill every cell for you", described a growing grid while the paste replaced the table; now the paste fills and grows, `table-paste-check.mjs` G1–G3)
- [ ] "Issues" — section label (empty state) — `Sidebar.tsx:4158`
- [ ] "✓ No issues detected. Your poster passes all automated checks — ready to export." — empty-state banner — `Sidebar.tsx:4170-4172`
- [ ] "This tab scans for common pre-flight problems: blocks outside the canvas, columns past the bottom margin, missing authors or institutions, empty image blocks, very long titles, overlapping blocks, and references missing key fields. Issues refresh automatically as you edit." — empty-state explainer — `Sidebar.tsx:4286-4290`
- [ ] "Issues ({n})" — section label with count — `Sidebar.tsx:4261-4263`
- [ ] "Pre-flight checks scan for blocks outside the canvas, missing required content, empty figures, and other common problems. Click any issue to jump to the block it affects." — explainer — `Sidebar.tsx:4264-4268`
- [ ] "⛔ Errors ({n})" / "⚠ Warnings ({n})" / "ℹ Suggestions ({n})" — severity section headings — `Sidebar.tsx:4269-4271` (renderer `:4194`)
- [ ] "→ click to jump to this block" — issue-card hint — `Sidebar.tsx:4249-4251`

**Graphics** (`poster/Sidebar.tsx`)
- [ ] sidebar-collapse icon (rect + divider + left chevron) — inline-svg — `Sidebar.tsx:472-486` — inside Hide-sidebar button
- [ ] Postr logo mark (purple rounded square, two curved strokes, center dot) — inline-svg — `Sidebar.tsx:490-495` — logo link top-left
- [ ] left-arrow icon — inline-svg — `Sidebar.tsx:532-535` — "Back to My Posters" pill
- [ ] duplicate/copy icon (overlapping rects) — inline-svg — `Sidebar.tsx:567-570` — Duplicate button
- [ ] select chevron (`SELECT_ARROW`, data-URI SVG polyline) — css-background-svg — `Sidebar.tsx:258` — every styled `<select>` (size, font, citation style)
- [ ] `⬡` hexagon glyph — unicode-glyph — `Sidebar.tsx:1010` — Auto-Arrange button
- [ ] `📐` — emoji — `Sidebar.tsx:1060` — "Canvas overlays" label
- [ ] `💡` — emoji — `Sidebar.tsx:1094` — Layout-tab footer tip
- [ ] `👁` / `⎙` / `✎` / `🏪` / `↗` — glyphs in Export-tab buttons/labels — `Sidebar.tsx:1119,1128,1165,1171,1180,1189,1198`
- [ ] `🖨️` — emoji — `Sidebar.tsx:1142` — print-steps box
- [ ] `①` / `②` — unicode glyphs — `Sidebar.tsx:1227,1230` — Authors-tab labels
- [ ] institution index badge `{i+1}` (styled number chip) — css-badge — `Sidebar.tsx:1279-1296`
- [ ] `▲` / `▼` — unicode glyphs — `Sidebar.tsx:1695,1706` — author reorder buttons
- [ ] `×` remove glyphs — unicode — `Sidebar.tsx:1307,1719,2088`
- [ ] `✨` — emoji — `Sidebar.tsx:1880,2141` — Parse-with-AI buttons
- [ ] palette color swatches ×4 per palette row (bg/primary/accent/accent2 divs) — css-swatch — `Sidebar.tsx:2272-2285`
- [ ] `◐` not-colorblind-safe badge (aria-label `Not colorblind-safe`) — unicode-glyph — `Sidebar.tsx:2313-2325`
- [ ] `✏️` / `🗑️` — emoji — `Sidebar.tsx:2339,2354` — custom palette edit/delete
- [ ] `➕` / `🎨` / `💾` — emoji — `Sidebar.tsx:2440,2383,2512` — style-tab buttons
- [ ] italic `I` glyph (Georgia serif styled) — text-glyph — `Sidebar.tsx:2610,3965` — italic toggles
- [ ] `💡` table-tips + per-item emojis ✏️🖱️📋↔️🗑️⌨️✨ — emoji — `Sidebar.tsx:2821-2830`
- [ ] `✂︎` — unicode glyph — `Sidebar.tsx:2848,2850` — crop hint
- [ ] border-mockup mini-table grid (clickable line mockup) — css-rendered-diagram — `Sidebar.tsx:3619-3779` — CustomBorderMockup
- [ ] `✨` / `📋` — emoji — `Sidebar.tsx:4121,4130` — Insert-tab cards
- [ ] `⛔` / `⚠` / `ℹ` — emoji/glyphs — `Sidebar.tsx:4269-4271` — issue severity headings
- [ ] `✓` green check — unicode — `Sidebar.tsx:4170` — issues empty state

#### `poster/VersionPanel.tsx` — "Versions" sidebar tab: list named snapshots, save checkpoint, restore (non-destructive), delete

Mounted from: imported `Sidebar.tsx:64`, rendered `Sidebar.tsx:796-802` under `tab === 'versions'`; save/restore callbacks come from PosterEditor. Refetches on `postr:versions-changed` window event (`:68-73`).

**Elements**
- [ ] Version name input — text input, placeholder below, disabled when busy/at limit — `VersionPanel.tsx:152-171` — keyboard shortcut **Enter** → save (`:157-159`)
- [ ] `Save version` — primary button — `VersionPanel.tsx:172-191` — `onSaveVersion(name)` prop (PosterEditor → store/API); disabled at limit
- [ ] `Restore` — row button (per version) — `VersionPanel.tsx:249-256` — opens restore ConfirmModal
- [ ] `Delete` (aria-label `Delete version`) — row button (per version) — `VersionPanel.tsx:257-265` — opens delete ConfirmModal
- [ ] Restore ConfirmModal — modal — `VersionPanel.tsx:271-279` — `onRestoreVersion(id)` prop on confirm
- [ ] Delete ConfirmModal — modal, `danger` — `VersionPanel.tsx:281-290` — `deleteVersion(id)` API + dispatches `postr:versions-changed`

**Copy**
- [ ] "Versions ({count})" — heading — `VersionPanel.tsx:141`
- [ ] "Save a checkpoint you can return to. Restoring first auto-saves your current work, so nothing is lost." — explainer paragraph — `VersionPanel.tsx:145-148`
- [ ] "Save your poster first — versions are attached to a specific poster." — empty state (no posterId) — `VersionPanel.tsx:78`
- [ ] "Optional name (e.g. Before advisor review)" — input placeholder — `VersionPanel.tsx:155`
- [ ] "You've hit the {MAX_VERSIONS_PER_POSTER}-version limit. Delete an old version to save a new one." — limit warning — `VersionPanel.tsx:196-197`
- [ ] "{n} of {MAX_VERSIONS_PER_POSTER} versions used." — near-limit warning — `VersionPanel.tsx:201`
- [ ] "Could not load versions. Try reopening this tab." — error — `VersionPanel.tsx:62`
- [ ] "Could not save this version. Please try again." — error — `VersionPanel.tsx:96`
- [ ] "Could not restore this version. Your current work is unchanged." — error — `VersionPanel.tsx:113`
- [ ] "Could not delete this version. Please try again." — error — `VersionPanel.tsx:131`
- [ ] "Loading…" — loading state — `VersionPanel.tsx:209`
- [ ] "No versions yet. Save one above." — empty state — `VersionPanel.tsx` (it named Cmd/Ctrl+S, which makes no version since fix 27)
- [ ] "{v.name}" or timestamp e.g. "Jul 2, 5:30 PM" — version row label (+ `title` tooltip; timestamp sub-line when named) — `VersionPanel.tsx:239-246`
- [ ] "Restore this version?" — modal title — `VersionPanel.tsx:273`
- [ ] "This replaces your current poster with the saved snapshot. Your current state is auto-saved as a version first, so you can undo this by restoring it back." — modal message — `VersionPanel.tsx:274`
- [ ] "Restore" / "Cancel" — modal labels — `VersionPanel.tsx:275-276`
- [ ] "Delete this version?" — modal title — `VersionPanel.tsx:283`
- [ ] `"{name or timestamp}" will be permanently removed. This can't be undone.` — modal message template — `VersionPanel.tsx:284`
- [ ] "Delete" / "Cancel" — modal labels — `VersionPanel.tsx:285-286`

**Graphics**: none.

#### `poster/sidebar/EditableExportButtons.tsx` — paid PowerPoint (.pptx) export button with paywall, size-ceiling warnings, and credit spend; the LaTeX (.zip) button kept behind `LATEX_EXPORT_ENABLED` (off since 2026-10-06, fix 25)

(Mounted in `Sidebar.tsx:1167`, under the `✎ Editable formats` label at `Sidebar.tsx:1166`. See also the cross-listing in §6.11, which has the more exact export-flow copy.)

**Elements**
- [ ] withdrawal-consent checkbox (`id="withdrawal-ack"`) — checkbox — `EditableExportButtons.tsx` — gates both buy buttons; local state (paywall only)
- [ ] `Refund terms` — link — `EditableExportButtons.tsx` — opens `/terms#refunds` in new tab
- [ ] `Get the term` — button — `EditableExportButtons.tsx` — `startCheckout('term')` → API `createCheckout` (billing) then `window.location.href = url`; guests → `stashCheckoutIntent` + navigate `/auth?plan=term`; disabled until checkbox ticked
- [ ] `Get the pack` — button — `EditableExportButtons.tsx` — `startCheckout('pack')`, same flow
- [ ] `✓ Saved` / busy `Building slides…` / `▤ PowerPoint (.pptx)` — button (`data-postr-export-pptx`) — `EditableExportButtons.tsx` — dynamic-imports `@/export/pptx/writer`, and for a poster that wears a look also waits for the drawings (`glowup/loadParts.ts`) and hands the writer the look (`lookOnPaper`, §6.18); hands it for every poster where the sheet shows things (`placesOn`, §6.11), as the sheet is when the file is written, or as it was at the click behind Preview; builds the file, settles it with the server (`payForExport.ts`: `consumeExportCredit`, 1 export credit with or without a look, or `markPaidExport` on term), then downloads `{title}.pptx`; a guest's click opens the account window (`SecureWorkModal`, reason `export`); disabled when busy/over-112″/no plan
- [ ] `✓ Saved` / busy `Writing LaTeX…` / `⌨ LaTeX source (.zip)` — button (`data-postr-export-latex`) and its hint — **not rendered while `LATEX_EXPORT_ENABLED` is false** (fix 25); `handleLatex` imports `@/export/latex/exportLatex` only inside `if (LATEX_EXPORT_ENABLED)`, downloads `{title}-latex.zip`; same credit flow. Locked by `poster/__tests__/latexHidden.test.tsx` (guest, free, pack, term)
- [ ] paywall panel (heading + copy + checkbox + refund rule + 2 buy buttons) — conditional panel — `EditableExportButtons.tsx` — shown when `!plan.loading && !canExport && !isGuest && !plan.purchaseOnItsWay`; a purchase on its way has its own line in this place (`BILLING_COPY.en.onItsWay`, `i18n/billing.ts`)

**Copy**
- [ ] "Keep editing in PowerPoint" — paywall heading (fix 25)
- [ ] "Your plain PDF is free. Unlock PowerPoint and Glow up PDFs with the term at CA$18.99 + applicable taxes (renews every 4 months, cancel anytime), or a 3-credit pack at CA$9.99 + applicable taxes (its credits never expire). One credit saves one PowerPoint file, or unlocks a poster’s PDF with Glow up for good." — paywall body (Glow up, 2026-12-24; each price says tax is extra, `components/__tests__/pricesTax.test.tsx`)
- [ ] "I want access right away and understand I lose my 14-day refund right once I take a paid export or use a credit. Refund terms." — checkbox label (`ACCESS_NOW_LINE`, `data/refundCopy.ts`; the Glow up save window shows the same box, §6.18)
- [ ] "Term: full refund within 14 days of a charge, before any Glow up or PowerPoint export. Pack: full refund until you use an export credit, none after, even in part." — refund rule directly above the buy buttons (`REFUND_LINE_BOTH`, `data/refundCopy.ts`) — `EditableExportButtons.tsx` (2026-09-11)
- [ ] ~~"You're working as a guest — you'll create a free account (or sign in with Google) first, so your purchase and posters stay yours across devices." — guest note~~ — gone: a guest sees no paywall, and the click on PowerPoint opens the account window
- [ ] "{n} export credit{s} left in your pack — each PowerPoint export uses one. Credits never expire." — credits hint (Glow up, 2026-12-24)
- [ ] "This poster is {w}×{h} in — too large for PowerPoint even at half size (its limit is {PPTX_MAX_DIMENSION_IN} in per side). Save a PDF instead." — over-2×-ceiling error (fix 25: no LaTeX, and no size-limit claim for the PDF)
- [ ] "Your poster is {w}×{h} in. PowerPoint's limit is {n} in per side, so this file will be exactly half size ({w/2}×{h/2} in) — print at 200%. The note is also written inside the file." — over-ceiling warning; its "For a full-size editable export, use LaTeX below." is behind `LATEX_EXPORT_ENABLED` (fix 25)
- [ ] "One editable slide. Text, images and tables become PowerPoint text boxes, pictures and tables. Charts made in Postr become pictures. Glow up becomes shapes you can move, recolor or delete." — pptx hint — `EditableExportButtons.tsx` (record 31 wrote the sentence about charts, Glow up the last one)
- [ ] "A poster.tex for XeLaTeX or LuaLaTeX, with your images and, when the poster has references, a references.bib. Each block keeps its position. Charts made in Postr are not included. Full size at any poster dimension." — latex hint — not rendered while `LATEX_EXPORT_ENABLED` is false
- [ ] "{note/warning strings from the pptx/latex writers}" — dynamic notes list items — `EditableExportButtons.tsx`
- [ ] "Something went wrong. Try again, or send feedback from your profile page so we can look into it." — export error (role=alert) — `EditableExportButtons.tsx`
- [ ] "PowerPoint file saved" / "LaTeX source saved" (the second only with `LATEX_EXPORT_ENABLED`) — sr-only aria-live status

**Graphics**
- [ ] `▤` / `⌨` — unicode glyphs — `EditableExportButtons.tsx` — pptx/latex button labels
- [ ] `BusyIndicator` spinner (inline, tone-colored) — icon-component — `EditableExportButtons.tsx` — busy states of both buttons

#### `poster/sidebar/FigureTab.tsx` — Figure tab's two-mode segmented workbench ("Make a figure" chart chooser / "Check a figure" readability) + per-chart palette picker

**Elements**
- [ ] `ChartPalettePicker` — panel render site (above the mode toggle), shown only when the selected block is a **multi-series** chart (`distinctSeries(spec).length >= 2`) — `FigureTab.tsx:102` — `onChange` writes/clears `seriesPaletteId` via `onUpdateChartSpec(id, spec)` → `updateBlock` (§6.10)
- [ ] `Make a figure` — segmented-control button (aria-pressed) — `FigureTab.tsx:131-138` — `onChangeMode('make')`
- [ ] `Check a figure` — segmented-control button (aria-pressed) — `FigureTab.tsx:139-146` — `onChangeMode('check')`
- [ ] `ChartChooser` (action button label `Insert selected figures`, busy label `Inserting {n} figures…` / `Inserting…`) — panel render site — `FigureTab.tsx:151-176` — insert loops `onInsertChart(spec, caption)` per selected figure (§6.10); `draftScope={posterId}` (`:153`) keeps the ladder's progress for the session (plan item 7)
- [ ] `ReadabilityPanel` — panel render site (check mode) — `FigureTab.tsx:182-187` — this slice, above; `draftSlot={posterScriptSlot(posterId)}` (`:185`) keeps the checker's script per poster (plan item 7)
- [ ] `posterId` prop (`FigureTab.tsx:50`, passed by `Sidebar.tsx:783`) — the open poster: the checker's slot and the ladder's draft scope; omitted, both last only while the tab is mounted

**Copy**
- [ ] "Inserted on your poster" — ChartChooser confirmation string (prop) — `FigureTab.tsx:175`
- [ ] "Figure tools" — aria-label on segment group — `FigureTab.tsx:120`

**Graphics** — none.

#### `poster/sidebar/ImportSection.tsx` — wrapper owning the import-modal flow (confirm-replace → import) for the Layout tab · **Hidden while `IMPORT_ENABLED` is off (record 29).**

**Elements**
- [ ] `ImportTile` — button render site — `ImportSection.tsx:37` — click opens confirm modal if >2 blocks (`REPLACE_THRESHOLD = 2`, `:15`) else import modal directly
- [ ] `ImportConfirmReplaceModal` — modal render site — `ImportSection.tsx:38-47` — §6.13; confirm advances to import modal
- [ ] `ImportPosterModal` (mode `replace`) — modal render site — `ImportSection.tsx:48-53` — §6.13

**Copy** — none of its own (all strings live in the modals / ImportTile).
**Graphics** — none.

#### `poster/sidebar/ImportTile.tsx` — Layout-tab import entry tile: prominent purple tile on blank posters, subtle pill on populated ones · **Hidden while `IMPORT_ENABLED` is off (record 29).**

**Elements**
- [ ] `📥 Import existing poster` — prominent tile button (`data-postr-import-tile`, shown when ≤2 blocks) — `ImportTile.tsx:19-80` — calls `onClick` (opens import flow in `ImportSection`)
- [ ] `📥 Replace with PDF / image / .postr…` — subtle pill button (`data-postr-import-tile`, >2 blocks) — `ImportTile.tsx:84-107` — calls `onClick`

**Copy**
- [ ] "Drop a PDF, image, or .postr bundle. Text + headings land at their original positions — figures get re-added with the Insert tab." — prominent-tile subtext — `ImportTile.tsx:74-78`

**Graphics**
- [ ] `📥` — emoji — `ImportTile.tsx:65` — prominent tile title
- [ ] `📥` (aria-hidden) — emoji — `ImportTile.tsx:104` — subtle pill

#### `poster/sidebar/PostrExportButton.tsx` — Export-tab button downloading the poster as a lossless `.postr` zip bundle · **Hidden while `IMPORT_ENABLED` is off (record 29).**

**Elements**
- [ ] `✓ Saved` / `Packing…` / `📦 Save as .postr` — button (`data-postr-export-postr`) — `PostrExportButton.tsx:46-64` — calls `exportPostr(doc)`, triggers download `{title}.postr`; disabled while busy

**Copy**
- [ ] "Lossless backup that bundles the poster JSON + every image. Re-import from the dashboard \"+ New poster ▾\" menu to restore." — hint — `PostrExportButton.tsx:65-68`
- [ ] "{error message}" / fallback "Export failed" — error text — `PostrExportButton.tsx:38,70`

**Graphics**
- [ ] `📦` — emoji — `PostrExportButton.tsx:63` — button label

---

### 6.9 Import & Data

`import/` — the PDF/PPTX/image/.postr extraction pipelines (all progress `stage`/`detail` strings and `warnings[]` are rendered by `components/ImportPosterModal.tsx`, §6.13; thrown `Error.message` strings are shown by the modal's error state unless noted) — and `data/` — the Supabase repositories (no DOM UI; they throw the user-visible validation/rate-limit errors listed below). Billing-related data modules (`data/billing.ts`, `data/checkoutIntent.ts`, `data/talkWaitlist.ts`) are in §6.3.

```mermaid
flowchart LR
  IPM["ImportPosterModal (§6.13)"] -->|"extractFromPdf"| PDF["import/pdfImport.ts (tier-0 text layer)"]
  IPM -->|"extractFromImage"| IMG["import/imageImport.ts (tier-1 vision)"]
  IPM -->|"extractFromPptx"| PPTX["import/pptx/* (OOXML)"]
  IPM -->|"importPostr"| PF["import/postrFile.ts (.postr bundle)"]
  PDF -->|"vision fallback"| API1["POST /api/import/extract"]
  IMG --> API1
  CDM["CopyDesignModal (§6.13)"] --> SI["import/styleImport.ts"] --> API1
  DP["data/posters.ts"] --> T1["posters table"]
  DG["data/gallery.ts"] --> T2["gallery_entries table"]
  DF["data/feedback.ts"] --> T3["feedback table"]
  DC["data/comments.ts"] --> T4["poster_comments table"]
  DV["data/posterVersions.ts"] --> T5["poster_versions table"]
  DU["data/userLogos.ts"] --> T6["user_logos table + user-logos bucket"]
  DPI["data/posterImages.ts"] --> B1["poster-assets bucket"]
```

#### `import/bboxSanitize.ts` — bbox clamp/scale/caption-count helpers — no UI, logic only

#### `import/clusterText.ts` — PDF text clustering/role assignment — no UI, logic only

#### `import/imageImport.ts` — Tier-1 vision import (image/flattened-PDF OCR) — no DOM UI

**Copy**
- [ ] "Uploading…" — progress detail — `imageImport.ts:215`
- [ ] "Calling Claude Vision…" — progress detail — `imageImport.ts:257`
- [ ] "Could not encode upload image." — thrown error — `imageImport.ts:228`
- [ ] "Could not upload import: {message}" — thrown error — `imageImport.ts:239`
- [ ] "Could not sign upload URL for vision call." — thrown error — `imageImport.ts:246`
- [ ] "Daily AI import limit reached.{ Try again in {retryAfter}.}" — 429 error (daily) — `imageImport.ts:275-278`
- [ ] "Too many AI requests in the last minute.{ Try again in {retryAfter}.}" — 429 error (burst) — `imageImport.ts:277-278`
- [ ] "Vision call failed." — thrown error fallback — `imageImport.ts:280`
- [ ] "Text-only import — figures and tables were not captured. We detected {n} figure/table caption{s} in the source; you'll need to re-add the visuals manually using the Insert tab." — warning (captioned source) — `imageImport.ts:359`
- [ ] "Text-only import — figures, tables, and other graphics were not captured. Use the Insert tab to add visuals manually." — warning (no captions) — `imageImport.ts:360`
- [ ] "Imported via vision model — verify the extracted text against the source." — trailing warning — `imageImport.ts:377`
- [ ] "Could not parse PDF: {message}" — thrown error (rasterize helper) — `imageImport.ts:613`
- [ ] "Multi-page PDFs are not yet supported — this file has {n} pages." — thrown error — `imageImport.ts:619-620`
- [ ] "Image has no dimensions — it may be corrupt or unsupported." — thrown error — `imageImport.ts:654`
- [ ] "No 2D context available." — thrown error — `imageImport.ts:630,660`

#### `import/parseAuthors.ts` — author-line parsing — no UI, logic only

#### `import/pdfImport.ts` — Tier-0 text-layer PDF import — no DOM UI

**Copy**
- [ ] "Could not parse PDF: {message}" — `PdfImportError`, kind `parse-failed` — `pdfImport.ts:137`
- [ ] "Multi-page PDFs are not yet supported — this file has {n} pages." — `PdfImportError`, kind `multi-page` — `pdfImport.ts:146`
- [ ] "Could not rasterize page for vision fallback." — `PdfImportError`, kind `parse-failed` — `pdfImport.ts:175`
- [ ] "Daily AI import limit reached.{ Try again in {retryAfter}.}" — rate-limited error (daily) — `pdfImport.ts:93-95`
- [ ] "Too many AI requests in the last minute.{ Try again in {retryAfter}.}" — rate-limited error (burst) — `pdfImport.ts:94-95`
- [ ] "Reading order auto-detected from the column layout. To change it, move blocks where they belong; Auto-Arrange then tidies the columns in that order." — import warning — `pdfImport.ts:264` (record 28: Auto-Arrange keeps the reading order)
- [ ] "Source fonts ({first 3 font names}{…}) replaced with the editor default." — import warning — `pdfImport.ts:265`
- [ ] "{n} figure{s} couldn't be uploaded (storage timeout). Drop the PDF again to retry the missing figures — your text has already been imported." — import warning — `pdfImport.ts:268`
- [ ] "Verifying {n} small region{s}…" — progress detail — `pdfImport.ts:697`
- [ ] "Verifying figures {done}/{total}" — progress detail — `pdfImport.ts:727`
- [ ] "Splitting {n} multi-logo block{s}…" — progress detail — `pdfImport.ts:1076`

#### `import/postrFile.ts` — `.postr` bundle export/import — no DOM UI

**Copy**
- [ ] ".postr bundle is too large ({n} MB). Max supported size is 100 MB." — thrown error — `postrFile.ts:141-142`
- [ ] "Could not read .postr bundle — file may be corrupted." — thrown error — `postrFile.ts:150`
- [ ] ".postr bundle expands to {n} MB, over the 200 MB limit." — thrown error — `postrFile.ts:162-163`
- [ ] ".postr bundle is missing poster.json." — thrown error — `postrFile.ts:168`
- [ ] ".postr bundle is missing manifest.json." — thrown error — `postrFile.ts:170`
- [ ] "Unsupported .postr schema version {n}. Update the editor to import this file." — thrown error — `postrFile.ts:175-177`
- [ ] (note: `hashMatch` flag returned for a "bundle intact" badge in the preview modal — `postrFile.ts:40-43`; badge UI, if any, lives outside slice)

#### `import/pptx/ooxml.ts` — OOXML zip/XML helpers — no UI

- [ ] ⚠️ Per the house-rule comment (`ooxml.ts:25`), `PptxImportError` messages "never reach the user" — the modal shows generic copy. Internal messages: "PowerPoint file exceeds the size limit." (:43), "File is not a readable PowerPoint archive." (:50), "PowerPoint file expands beyond the size limit." (:56), "Archive is not a PowerPoint presentation." (:62), "PowerPoint file contains malformed XML." (:77).

#### `import/pptx/parsePptx.ts` — .pptx parsing — no DOM UI

**Copy** (user-visible warnings)
- [ ] "This PowerPoint file was exported at half size to fit PowerPoint’s 56-inch limit. It has been restored to its original dimensions." — half-scale restore warning — `parsePptx.ts:205-207`
- [ ] "This file has {n} slides. Only one was imported — {skipped} {slide was|slides were} skipped, because a poster is a single canvas." — multi-slide warning — `parsePptx.ts:260-264`
- [ ] "No text, images, or tables were found on the first slide — the imported poster is empty." — empty-import warning — `parsePptx.ts:295-297`
- [ ] (internal `PptxImportError`s, not shown verbatim: :70, :75, :225, :232, :253, :269, :271)

#### `import/pptx/pptxImport.ts` — .pptx import entry (media upload) — no DOM UI

**Copy**
- [ ] "An image from the slide could not be saved and was left as an empty frame." — upload-failure warning — `pptxImport.ts:67`
- [ ] (progress stages only: `reading` :39, `clustering` :42, `uploading-figures` :48, `building-preview` :76, `ready` :82 — labels mapped outside slice)

#### `import/pptx/shapes.ts` — slide shape-tree parser — no DOM UI

A group whose name starts with "Glow up: " (`LOOK_OBJECT`, `export/pptx/look/names.ts`) is a piece of a look from Postr's own PowerPoint file: the reader leaves it out and says nothing. A piece of one shape holds no text and is passed over like every drawn line. The words, figures and tables come back (`export/__tests__/pptxLook.test.ts`).

**Copy** (interpolated into the toBlocks unsupported-shape warning)
- [ ] "a chart" — `shapes.ts:221`
- [ ] "a SmartArt diagram" — `shapes.ts:222`
- [ ] "an embedded object" — `shapes.ts:223`
- [ ] "a grouped shape" — `shapes.ts:224`
- [ ] "an unsupported shape" — `shapes.ts:225`

#### `import/pptx/text.ts` — DrawingML text-body parser — no UI, logic only

#### `import/pptx/toBlocks.ts` — shapes → poster blocks — no DOM UI

**Copy**
- [ ] "An image on the slide could not be read and was left as an empty frame." — `UNREADABLE_IMAGE_WARNING` — `toBlocks.ts:76-77`
- [ ] "{Capitalized shape label} could not be imported — PowerPoint stores it in a format Postr can't edit. Re-add it from the Insert tab." — unsupported-shape warning — `toBlocks.ts:131`
- [ ] "PowerPoint stored the position of “{first 40 chars of text}” in the slide layout, so it was placed at the top-left corner. Drag it where you want it." — fallback-placement warning — `toBlocks.ts:143-146`

#### `import/styleImport.ts` — copy-a-design (style extraction) client pipeline — no DOM UI

**Copy** (`userMessage` strings are "safe to render verbatim" per :39; render site `poster/sidebar/ImportSection.tsx`, outside slice)
- [ ] "That doesn't look like a poster — try a photo or PDF of the whole thing." — `UNREADABLE_MESSAGE` — `styleImport.ts:65-66`
- [ ] "Sign-in expired. Please refresh and try again." — auth-expired userMessage — `styleImport.ts:84`
- [ ] "Daily design-copy limit reached.{ Try again in {retryAfter}.}" — 429 userMessage (daily) — `styleImport.ts:128-138`
- [ ] "Too many requests right now.{ Try again in {retryAfter}.}" — 429 userMessage (burst) — `styleImport.ts:136-138`
- [ ] "Could not encode upload image." — thrown error — `styleImport.ts:176`
- [ ] "Could not upload style source: {message}" — thrown error — `styleImport.ts:188`
- [ ] "Could not sign upload URL for the style call." — thrown error — `styleImport.ts:196`
- [ ] stage ids 'reading' / 'colours' / 'matching' — `styleImport.ts:36` — progress labels mapped by caller (outside slice)

#### `import/synthDoc.ts` — extraction output → PosterDoc synthesis — no DOM UI

**Copy**
- [ ] "Imported poster" — fallback poster title (both synth paths) — `synthDoc.ts:146,195`

#### `data/comments.ts` — `poster_comments` repository — no DOM UI; throws user-visible validation errors

**Copy**
- [ ] "Not signed in." — thrown error — `comments.ts:136`
- [ ] "Please enter a display name to comment." — validation error — `comments.ts:139`
- [ ] "Display name must be 60 characters or fewer." — validation error — `comments.ts:140`
- [ ] "Comment cannot be empty." — validation error — `comments.ts:142,225`
- [ ] "Comment is too long (4000 char max)." — validation error — `comments.ts:143`

#### `data/consent.ts` — signup research/marketing consent persistence — no UI, logic only

Storage: sessionStorage `postr.signupConsent` (const `:34`; write `:44`, read `:54`, remove `:69`) — see §8.

#### `data/feedback.ts` — `feedback` repository — no DOM UI; throws user-visible validation errors

**Copy**
- [ ] "Please add a short title." — validation error, title empty — `feedback.ts:61`
- [ ] "Title is too long (max 120 characters)." — validation error — `feedback.ts:64`
- [ ] "Please describe what you have in mind." — validation error, body empty — `feedback.ts:67`
- [ ] "Description is too long (max 4000 characters)." — validation error — `feedback.ts:70`
- [ ] "Could not start a session: {message}" — thrown error — `feedback.ts:93`
- [ ] "Could not establish a session. Please reload and try again." — thrown error — `feedback.ts:97`
- [ ] "You have reached the daily limit. Please try again tomorrow." — rate-limit error — `feedback.ts:141`
- [ ] "Could not send feedback: {message}" — thrown error — `feedback.ts:143`
- [ ] (not UI — stored in DB body for triage) "--- ATTACHMENT ---", "--- ATTACHMENT (upload failed; metadata only) ---", "--- CONSOLE LOG (last {n} chars) ---" — `feedback.ts:119-126`

#### `data/gallery.ts` — `gallery_entries` repository + field constants — no DOM UI

**Copy** (`FIELD_OPTIONS` rendered at `pages/Gallery.tsx` + `components/PublishGalleryModal.tsx`, outside slice)
- [ ] "Neuroscience" / "Psychology" / "Medicine" / "Biology" / "Computer Science" / "Physics" / "Chemistry" / "Engineering" / "Social Sciences" / "Humanities" / "Other" — field option labels — `gallery.ts:36-46`
- [ ] "Could not load gallery: {message}" — thrown error — `gallery.ts:120`
- [ ] "Could not load gallery entry: {message}" — thrown error — `gallery.ts:133`
- [ ] "Not signed in." — thrown error — `gallery.ts:142`
- [ ] "Could not load your gallery submissions: {message}" — thrown error — `gallery.ts:150`
- [ ] "You need to be signed in to publish to the gallery." — thrown error — `gallery.ts:183`
- [ ] "Please add a title." — validation error — `gallery.ts:188`
- [ ] "Title is too long (max 200 characters)." — validation error — `gallery.ts:189`
- [ ] "You have reached the daily limit of 5 gallery publishes." — rate-limit error — `gallery.ts:209`
- [ ] "Could not create gallery entry: {message}" — thrown error — `gallery.ts:211`
- [ ] "Upload failed, entry rolled back: {message}" — thrown error — `gallery.ts:257`
- [ ] "Could not retract entry: {message}" — thrown error — `gallery.ts:273,356`
- [ ] "Could not load admin gallery: {message}" — thrown error — `gallery.ts:322`
- [ ] "You need to be signed in as an admin." — thrown error — `gallery.ts:338`
- [ ] "A retraction reason is required." — validation error — `gallery.ts:342`
- [ ] "Reason is too long (max 500 characters)." — validation error — `gallery.ts:345`
- [ ] "Could not unretract entry: {message}" — thrown error — `gallery.ts:374`

#### `data/posterImages.ts` — image upload/signed-URL helpers — no UI, logic only (failures return null; only `console.warn` in `uploadPosterImage`)

Since record 35 every upload writes a new name, `{user}/{poster}/{block}-{random}.{ext}` (`newImagePath`; `imageExt`: the file's own plain extension, else its type's, else png), in `uploadPosterImage` and `uploadBase64Image`; `copyPosterImage` copies a poster-assets file into a poster's folder under a new block's name (a pasted or cloned image block, retried like an upload on a transient error, `attempts`: ⌘D makes one; each try under a new name, since a try whose answer was lost may have made its copy and storage refuses a name that exists: record 35's final check, F35-FC-1); it gives `{ path, busy }` (`CopyResult`): no path for another account's file, a missing one, or a source that is not `isPosterAssetSrc`'s shape, and `busy` when every try met a transient error, so a pasted image keeps showing its own-folder source (record 35 R3-1). `isPosterAssetSrc` takes every name the app wrote, the older `{block}.{ext}` with the extension the old rule took from a file's name included (`im1.plot_final`; review round 1, R1-3), and nothing with a further folder, `..`, `?`, `#`, `%` or a backslash; a copy's new name takes a plain extension, else png (`copiedExt`). Old `{block}.{ext}` paths keep working; nothing deletes a file.

#### `data/posterVersions.ts` — `poster_versions` repository — no DOM UI

**Copy**
- [ ] "Failed to list versions: {message}" — `posterVersions.ts:59`
- [ ] "Cannot save version — no active user: {message}" — `posterVersions.ts:79`
- [ ] "Failed to save version: {message}" — `posterVersions.ts:89`
- [ ] "Failed to delete version: {message}" — `posterVersions.ts:96`
- [ ] "Failed to load version: {message}" — `posterVersions.ts:110`
- [ ] constants driving Versions-sidebar copy (outside slice): `MAX_VERSIONS_PER_POSTER = 20` (:42), `VERSION_WARNING_THRESHOLD = 15` (:45)

#### `data/posters.ts` — `posters` repository — no DOM UI; throws user-visible errors

A save's failure is a `SaveError` (`posters.ts:306`, record 38's correction 3: the answer's HTTP status on the error, 0 with no answer; the autosave hook reads it, and its `autosave_failed` diagnostic carries it, always 0 before).

**Copy**
- [ ] "Anonymous re-sign-in failed: {message}" — `posters.ts:38`
- [ ] "Failed to load poster: {message}" — `posters.ts:93`
- [ ] "Failed to load shared poster: {message}" — `posters.ts:120` (`loadPosterBySlug`, share path; its only caller, `pages/Share.tsx`, is unrouted since fix 23)
- [ ] "Cannot load the most recent poster — no active user: {message}" — `posters.ts:143-145` (fix 23; `/p/new` reads only the user's own posters). Shown raw on the editor's error screen (`Editor.tsx:310-312` takes the message, `:496` shows it)
- [ ] "Failed to load most recent poster: {message}" — `posters.ts:156`
- [ ] "Cannot list posters — no active user: {message}" — `posters.ts:185-187`
- [ ] "Failed to list posters: {message}" — `posters.ts:207`
- [ ] "Cannot create poster — no active user: {message}" — `posters.ts:250-252`
- [ ] "Failed to create poster: {message}" — `posters.ts:267`
- [ ] "Failed to create poster after re-authenticating" — `posters.ts:272`
- [ ] "Failed to save poster: {message}" — `posters.ts:370` (the client's update); `posters.ts:408` (the save sent with keepalive as the page is left, fix 38: the error's message as the client words it); both a `SaveError` with the answer's status (record 38's correction 3)
- [ ] "Cannot duplicate poster {id}: not found" — `posters.ts:429`
- [ ] "Cannot duplicate poster — no active user: {message}" — `posters.ts:437-439`
- [ ] "Cannot duplicate poster — not found" — `posters.ts:445` (fix 23: only the user's own posters are copied; the read policy also returns shared posters). Callers: `pages/Home.tsx:95`, `poster/PosterEditor.tsx:1201`
- [ ] "{source.title} (copy)" — duplicated-poster title template — `posters.ts:460`
- [ ] "Failed to duplicate poster: {message}" — `posters.ts:469`
- [ ] "Poster {posterId} not found" — `posters.ts:520` (`ensureShareLink`, share path; its only caller, `CommentsPanel`, is not rendered while `SHARING_ENABLED` is false, fix 23)
- [ ] "Failed to publish share link: {message}" — `posters.ts:540` (`ensureShareLink`, same)
- [ ] "Could not mint a unique share link after 3 tries" — `posters.ts:544` (same)
- [ ] "Failed to delete poster: {message}" — `posters.ts:561`

#### `data/seedWelcomePoster.ts` — welcome-poster seeder — no UI, logic only

**Copy**
- [ ] "Welcome — sample poster" — fallback seeded-poster title — `seedWelcomePoster.ts:88`

Storage: localStorage `postr.welcome-seeded:{userId}` (prefix const `:36`; read `:40`, write `:50`) — see §8.

#### `data/thumbnails.ts` — poster thumbnail capture/upload — no UI, logic only (failures return null)

Strips the editor's chrome from its copy of the sheet with `export/stripEditorChrome.ts`, shared with "⎙ Save PDF" since fix 13c's review round 1.

#### `data/userLogos.ts` — user logo library client — no DOM UI; throws user-visible errors

**Copy**
- [ ] ""{file.name}" isn't an image. Upload PNG, JPEG, SVG, or WebP." — validation error — `userLogos.ts:60-62`
- [ ] ""{file.name}" is {n} MB — logos must be under 10 MB." — validation error — `userLogos.ts:65-67`
- [ ] "Not signed in." — thrown error — `userLogos.ts:72`
- [ ] "Upload failed: {message}" — thrown error — `userLogos.ts:90`
- [ ] "Failed to save logo metadata." — thrown error fallback — `userLogos.ts:120`
- [ ] "Storage delete failed: {message}" — thrown error — `userLogos.ts:177`
- [ ] "Couldn't create signed URL for {path}: {message}" — thrown error — `userLogos.ts:192-194`

---

### 6.10 Charts

**Standalone page DEACTIVATED 2026-09-10 — `charts/*` stays LIVE.** `pages/ChartChooser.tsx` (`/chart-chooser`, alias `/plot-picker`) is no longer mounted: both routes `<Navigate to="/" replace>`, the lazy import is gone, `vercel.json` rewrites `/chart-chooser` → `/` with `X-Robots-Tag: noindex` and 308s `/plot-picker` → `/`, the `routes.json` static record is deleted (out of prerender + sitemap; the page reads `metaFor()` → `null`). The file, its test (`pages/__tests__/ChartChooser.test.tsx`, renders the component directly) and the JSON-LD stay on disk. The picker is being revamped in another worktree. **The standalone figure-readability check is LIVE (2026-09-11)** — `pages/FigureReadability.tsx` at `/tools/figure-readability`, inventoried at the end of this section. Restore recipe for the picker: `apps/web/src/routes.tsx` header; summary in §10. The `pages/ChartChooser.tsx` inventory below is kept verbatim as the reactivation reference.

The plot-picker engine: ~~standalone `/chart-chooser` page~~ (deactivated), the embedded ladder questionnaire (`charts/ladder/*`), recommender + design-shape copy, SVG rendering (`renderChart`/`plotOptions`), the on-canvas `ChartBlock`, sample-data labels, the CVD-tested series palettes, and the per-chart `ChartPalettePicker`. `ChartChooser` is embedded in three places: the standalone page (**deactivated**), the sidebar Figure tab Make mode (§6.8 — the only LIVE render site), and the manuscript ChartPanel (§6.12 — deactivated with the manuscript pipeline).

**Print size of chart text and the caption (fix 13c, 2026-10-07; `docs/fixes/13c-chart-text-minimums.md`):** an inserted chart never prints its text below the canonical minimums for figure text (tick labels, legend text and line-end labels 14 pt, axis titles 18 pt; `poster/figureTextMinimums.ts`, the one module the code check's tables in `poster/readability.ts`, the image scan in `ReadabilityPanel.tsx` and the charts read), and its caption is never clipped. `ChartBlock` draws at the box its host is laid out in (a `ResizeObserver`: the block less its frame's border and a side caption's share; it waits for that box, and a box of zero, the editor hidden behind Export › Preview poster, keeps the last one). `charts/chartLayout.ts` lays the legend's rows, the tick labels and the axis titles out inside that box and gives the plot what is left: text at 18 pt (axis titles 24), never rounded; only in a box too small for the legend at that size does the text scale, in quarter-point steps, and never below the minimums. Category labels, line-end labels, legend labels and a long title wrap so none runs past the svg (a word wider than its room breaks after its hyphens, then between characters); `renderChart` places the axis titles on the lines the margins hold. A chart block has the caption chrome an image block has: its body is pinned to the block's height and the frame grows with a caption (side captions too) or a note (`blocks.tsx` `CaptionWrapper`, `chartHasGrowingChrome`). Since its review round 1 (2026-10-07): text widths are measured in the chart's own font on a canvas at the size drawn, padded 2 % and 0.16 em (`charts/textMeasure.ts`, after waiting up to 3 s for the font; `ChartBlock` draws again when a face of its font finishes loading), not counted at 0.6 em; where a band under the plot cannot hold one character of its labels, every k-th band is labelled; the chart's own floor sits 0.5 % above the minimums (print's rounding); the tick labels Plot drew on a continuous axis are read back (`charts/tickFit.ts`) and the chart laid out again with the margins and the tick spacing they need (a "1,000,000" y label no longer runs past the left edge); each band of a category axis on the left holds its label's lines; the y title stops short of the line-end labels; and a chart whose text at the minimums does not fit its block's height reports the least height it takes (`ChartBlock` `onMinHeight`) and the block grows to it, the frame without a caption and the pinned body under one, instead of the svg being scaled below the minimums. "⎙ Save PDF" strips the editor's chrome as the thumbnail does (`export/stripEditorChrome.ts`): no resize handles, handle row or accent border, and a selected or out-of-bounds frame prints with the 1 px border the editor drew (a 1.5 px border, drawn 1 px wide on a 1x screen, printed 1.458 units wide under the print's zoom and shrank the chart). Measured in the editor and in the "⎙ Save PDF" document laid out in print media by `scripts/chart-print-size-check.mjs`, on the chooser's and confirmer's sets and on the review's pasted tables.

**Series-palette override (wired 2026-07-29):** a chart's categorical series fills normally resolve from the poster theme's `paletteSlots` at render time ("restyle poster → restyle charts"). An optional `ChartSpec.seriesPaletteId` overrides that for one chart, pinning its series fills to a fixed CVD-tested palette from `seriesPalettes.ts` (Simplified Science + Okabe-Ito + Paul Tol). `chartColors.ts::resolveSeriesColors` resolves it (categorical fills only — heatmap/Likert ramps stay slot-based); a stale/removed id falls back to slots, visibly. The `ChartPalettePicker` (Figure tab, shown only for a selected **multi-series** chart) writes the choice into `posters.data` via `updateBlock`; "Poster theme (default)" clears it.

```mermaid
flowchart LR
  P["ChartChooserPage /chart-chooser (DEACTIVATED — route → /)"] -.->|"rendered, when mounted"| CC["charts/ladder/ChartChooser"]
  FT["Sidebar FigureTab Make mode"] --> CC
  CP["manuscript ChartPanel"] --> CC
  CC --> DS["DataStep"] --> VS["VariablesStep"]
  CC --> PS["PreviewStep"] --> RC["recommend.ts + designShape.ts"]
  PS --> RN["renderChart.ts → live SVG"]
  P -->|"Download SVG/PNG/zip"| DL["charts/download.ts"]
  FT -->|"Insert selected figures"| CB["ChartBlock on canvas"]
  CB -->|"render error"| FB["FeedbackModal 'Chart failed to render'"]
```

#### `pages/ChartChooser.tsx` — /chart-chooser standalone plot picker (public, no session) — **DEACTIVATED 2026-09-10, not mounted; inventory frozen as the reactivation reference**

**Elements**
- [ ] palette swatch buttons — one per `PALETTES` entry (from `@/poster/constants`, §6.7), `title={p.name}`, `aria-pressed` — `ChartChooser.tsx:130-168` — sets palette for previews/downloads
- [ ] `Send feedback` — button in error banner — `ChartChooser.tsx:183-189` — `openFeedback('bug')`
- [ ] `Download SVG` / `Download PNG` — action labels passed via `actions` prop, busy labels `Zipping {n} figures…` / `Drawing your figure…` / `Rendering the image…` — `ChartChooser.tsx:199-213` — rendered inside `ChartChooser` component (below); trigger `downloadChartSvg`/`downloadChartPng`/`downloadChartsZip`
- [ ] `Start a poster` — router link — `ChartChooser.tsx:230-235` — `/auth`

**Copy**
- [ ] "Which chart fits your data?" — h1 (must match routes.json) — `ChartChooser.tsx:110`
- [ ] "Paste a table, upload a CSV or Excel file, or answer three short questions — the picker ranks the figures that fit your data, drawn as journal-style panels with captions. Download any panel as SVG or PNG. No account, and your data never leaves the browser." — lede — `ChartChooser.tsx:112-117`
- [ ] "Palette" — switcher label — `ChartChooser.tsx:123-125`
- [ ] "{paletteName}" — active palette name — `ChartChooser.tsx:172-174`
- [ ] "Chart palette" — aria-label on swatch group — `ChartChooser.tsx:126`
- [ ] "Something went wrong preparing that download." — error banner — `ChartChooser.tsx:182`
- [ ] "Need the figure on a conference poster?" — CTA h2 — `ChartChooser.tsx:223`
- [ ] "Postr is a free academic poster editor with this same chart engine built in — plus a print-readability check for figures you already have." — CTA para — `ChartChooser.tsx:225-229`
- [ ] "Saved — vector SVG scales to any print size" — download confirmation string (prop) — `ChartChooser.tsx:214`
- [ ] JSON-LD: "Postr Plot Picker" + "Paste a table or answer three short questions and get ranked, journal-style chart suggestions with captions. Download SVG or PNG." — structured data — `ChartChooser.tsx:36-41`

**Graphics**
- [ ] Palette swatch dots (accent + accent2 circles) — aria-hidden spans — `ChartChooser.tsx:147-166` — inside each swatch button

#### `charts/ChartBlock.tsx` — renders a chart block's `ChartSpec` to live SVG on the poster canvas

**Elements**
- [ ] `Send Feedback` — button — `ChartBlock.tsx:178-191` — calls `useFeedbackStore.open('bug', { title: 'Chart failed to render' })` (opens feedback modal, prefilled); only rendered in the error state

**Copy**
- [ ] "Rendering chart…" — loading state text (first draw only: a chart on screen stays while it redraws for a new box) — `ChartBlock.tsx:173` — editor only: the overlay carries `data-postr-editor-ui`, so the PDF and the thumbnail drop it (record 31)
- [ ] "Something went wrong rendering this chart." — error state text — `ChartBlock.tsx:176` — editor only (as above; the PowerPoint file leaves such a chart out and says so)
- [ ] "Chart failed to render" — feedback-modal prefill title passed to the store — `ChartBlock.tsx:179`

**Graphics**
- [ ] none in-file — the chart `<svg>` is injected by `renderChartLaidOut()` into `hostRef` (`ChartBlock.tsx:139`), drawn at the host's laid-out box (fix 13c), which `BlockFrame` grows to the chart's least height when its text at the minimums does not fit (`onMinHeight`, review round 1); error/loading frame is a CSS dashed border, no glyph

**State for the export** (record 31's review round 1, R1-F2): the block's outer div carries `data-postr-chart-drawing` (`charts/chartDrawing.ts` `CHART_DRAWING_ATTR`) from the start of each drawing, a redraw for a new box, palette or font included, until the svg is on screen or the drawing failed; Export › PowerPoint waits for none to carry it, and for the sheet to be shown (Preview hides it; review round 2), ≤ 10 s. Not shown; `status` stays `ready` through a redraw (no loading flash), so it is a state of its own.

#### `charts/declaredVariables.ts` — declared-variable (mobile) data synthesis; no DOM UI

**Copy** (surface indirectly as generated column headers / axis labels / category ticks in previews)
- [ ] "Measure" — fallback outcome column name (`FALLBACK_OUTCOME`) — `declaredVariables.ts:112`
- [ ] "Group" — fallback factor column name (`FALLBACK_FACTOR`) — `declaredVariables.ts:113`
- [ ] "Timepoint" — fallback ordered column name (`FALLBACK_ORDERED`) — `declaredVariables.ts:114`
- [ ] "Group A", "Group B", "Group C", "Group D", "Group E", "Group F", "Group G", "Group H", "Group I" — bogus category levels (`BOGUS_LEVELS`) — `declaredVariables.ts:91-101`

#### `charts/designShape.ts` — design-shape → treatment ruleset; `label` + `rationale` shown verbatim by PreviewStep

**Copy** (render sites: `PreviewStep.tsx:198-203` empty state, `PreviewStep.tsx:260-265` header line)
- [ ] "No columns of numbers were found, so there is nothing to plot. Add a column of measured values and try again." — rationale, treatment `nothing-to-plot` — `designShape.ts:287`
- [ ] "Every column is a label or a grouping factor, with no measured outcome. Counts of each combination belong in a table, not a chart." — rationale, `summary-table` — `designShape.ts:291`
- [ ] "Crossing the factors gives {cells} cells — too many for one set of bars or lines. Splitting into panels keeps each comparison legible." — rationale, `faceted` — `designShape.ts:301`
- [ ] "One measured outcome and no grouping factor — a single distribution figure carries the whole table." — rationale, `single-chart` (iv=0) — `designShape.ts:308`
- [ ] "One measured outcome against {one factor|two factors} — a single figure carries this without dropping anything." — rationale, `single-chart` — `designShape.ts:309`
- [ ] "One outcome across {ivCount} factors — two factors fit in a single figure, so the remaining {ivCount − 2} become panels rather than extra colours nobody can separate." — rationale, `faceted` — `designShape.ts:317`
- [ ] "{dvCount} outcomes share the same factor{s}, but they are measured on different scales — one small panel per outcome compares them honestly, where a shared axis would not." — rationale, `small-multiples` — `designShape.ts:325`
- [ ] "{dvCount} outcomes across {ivCount} factors — one panel per outcome, with the two strongest factors inside each panel. Report the remaining factors in the text." — rationale, `small-multiples` — `designShape.ts:334`
- [ ] "{dvCount} outcomes across {ivCount} factors is wider than any single figure can show honestly — a chart covering all of it would either drop most columns or overplot into noise. Pick the one or two outcomes your claim rests on and chart those{, or plot the time course of a single outcome}; put the rest in a summary table." — rationale, `no-single-chart` — `designShape.ts:341`
- [ ] "{n} outcome{s} × {n} factor{s}" — shape label template, e.g. "1 outcome × 3 factors" — `designShape.ts:345-349`

#### `charts/download.ts` — SVG/PNG/zip download helpers — no UI, logic only

- [ ] Thrown `Error` messages are internal (not rendered verbatim): `'chart image failed to load'` (:80), `'canvas 2d context unavailable'` (:87), `'png encode failed'` (:92), `'no figures selected'` (:135). Filenames/zip names come from callers outside this slice.

#### `charts/inferColumns.ts` — no UI — logic only

#### `charts/ladder/ChartChooser.tsx` — the auto-scrolling questionnaire ladder (panel + page layouts)

**Kept for the session in the editor (plan item 7, 2026-10-06):** new prop `draftScope` (FigureTab passes the poster id, `FigureTab.tsx:153`). With it the ladder's source, answers, step-1 summary, picked-but-unused grouping columns and the variables-form switch (`ChartChooser.tsx:88-100`), DataStep's typed table and an uploaded workbook's sheet choice (`DataStep.tsx:105, 114`) and VariablesStep's rows (`VariablesStep.tsx:176`) are session drafts (`hooks/useSessionDraft.ts`), so a click on a block (which unmounts the Figure tab) no longer resets the ladder. They outlive a tab change, not the step: a used table or sheet clears step 1's drafts (`DataStep.tsx:122`) and leaving the variables form resets its rows (`VariablesStep.tsx:183`), as before. Not kept: the figures chosen in the last step (PreviewStep picks the top-ranked one again when it mounts). Without `draftScope` (the deactivated `/chart-chooser` page, the manuscript panel) nothing changed.

**Elements**
- [ ] `▸ change` (via StepSection) — button — rendered for every answered step — `ChartChooser.tsx:217,265` — `onReopen` (`resetData` for step 1, `reopen(rung)` for the rest); invalidates all rungs below
- [ ] chips from `SHAPE_OPTIONS` (7 labels, enumerated at `steps.ts:270-278`) — chip buttons — `ChartChooser.tsx:274-279` — synthetic branch measure rung; `answer('measure', { shape })`
- [ ] `Pick the outcome column` chip per numeric column (dynamic, `{c.name}`) — chip buttons — `ChartChooser.tsx:281-292` — data branch; `answer('measure', { measure })`
- [ ] `Just the measure` — chip — `ChartChooser.tsx:52` (rendered :301-307) — `answer('grouping', { vars: 0 })`
- [ ] `One grouping variable` — chip — `ChartChooser.tsx:53` — `vars: 1`
- [ ] `Two grouping variables` — chip — `ChartChooser.tsx:54` — `vars: 2`
- [ ] `Pick up to two columns to compare across` chips (dynamic grouping column names, multi, max 2) — chip buttons — `ChartChooser.tsx:310-322` — toggles `pendingGroups`
- [ ] `Use these` — button — `ChartChooser.tsx:324-340` — `answer('grouping', { groupings: pendingGroups })`; disabled when none picked
- [ ] `Don't split` — button — `ChartChooser.tsx:341-355` — `answer('grouping', { groupings: [] })`
- [ ] `What do you want people to take away?` chips from `EMPHASIS_OPTIONS` (5 labels, enumerated at `steps.ts:262-268`) — chip buttons — `ChartChooser.tsx:366-371` — `answer('emphasis', { emphasis })`

**Copy**
- [ ] "Your data" — step 1 title — `ChartChooser.tsx:192`
- [ ] "What are you showing?" — step 2 title, synthetic branch — `ChartChooser.tsx:194`
- [ ] "What did you measure?" — step 2 title, data branch — `ChartChooser.tsx:194`
- [ ] "How many variables?" — step 3 title, synthetic branch — `ChartChooser.tsx:196`
- [ ] "Compare across which columns?" — step 3 title, data branch — `ChartChooser.tsx:196` (+ helper line via StepSection `hint`)
- [ ] "What should the figure emphasise?" — step 4 title — `ChartChooser.tsx:198`
- [ ] "Pick your figure" — step 5 title — `ChartChooser.tsx:200`
- [ ] "Worked example — swap in your numbers after inserting" — step-1 collapsed summary after "I don't have data yet" — `ChartChooser.tsx:132`
- [ ] "{dataSummary} — {SAMPLE_DATA_LABEL}" — collapsed-summary template when values synthesised — `ChartChooser.tsx:171`
- [ ] "None" — collapsed grouping summary when no groupings — `ChartChooser.tsx:181`
- [ ] "Pick the outcome column" — ChipRow group aria-label — `ChartChooser.tsx:282`
- [ ] "Pick up to two grouping columns" — ChipRow group aria-label — `ChartChooser.tsx:311`
- [ ] "What do you want people to take away?" — ChipRow group aria-label — `ChartChooser.tsx:367`

**Graphics** — none

#### `charts/ladder/ChipRow.tsx` — accessible chip-option row for ladder questions

**Elements**
- [ ] `{option.label}` chips — button, `aria-pressed`, class `postr-chart-chip` — `ChipRow.tsx:45-75` — `onPick(option.value)` (single-select auto-advances; multi toggles)

**Copy** — none of its own (labels arrive via props)

**Graphics**
- [ ] "✓ " checkmark prefix — text glyph — `ChipRow.tsx:72` — prepended to selected chips in `multi` mode

#### `charts/ladder/ChartPreview.tsx` — one candidate spec rendered as live SVG preview

**Elements** — none interactive

**Copy**
- [ ] "Drawing the figure…" — BusyIndicator label while rendering — `ChartPreview.tsx:81`
- [ ] "Something went wrong rendering this preview." — render-failure text — `ChartPreview.tsx:96`

**Graphics** — none in-file (`BusyIndicator` imported from `@/components/BusyIndicator`, §6.13)

#### `charts/ladder/DataStep.tsx` — ladder step 1: paste/upload/poster-table/synthetic data input

**Elements**
- [ ] `Paste your table` (aria-label) — textarea — `DataStep.tsx:198-236` — ⌘V paste parses immediately; blur parses if it looks like a table
- [ ] `Use this table` — button — `DataStep.tsx:240-247` — parses the draft; only rendered when draft non-empty
- [ ] `Upload CSV or Excel` — button — `DataStep.tsx:248-255` — clicks hidden file input; disabled while reading
- [ ] `List my variables` — button — `DataStep.tsx:260-267` — `onListVariables()` → swaps in VariablesStep
- [ ] `I don’t have data yet` — button — `DataStep.tsx:268-275` — `onSynthetic()` (worked-example branch)
- [ ] (hidden) file input `accept=".csv,.tsv,.txt,.xlsx,.xls"` — input[type=file] — `DataStep.tsx:276-284` — `handleFile`
- [ ] `{ref.label}` poster-table chips — button per table block on the poster — `DataStep.tsx:298-307` — `parsePending({ kind: 'block' })`
- [ ] `{sheet.name}` sheet chips — button per non-empty Excel sheet (multi-sheet workbooks) — `DataStep.tsx:316-325` — `parsePending({ kind: 'sheet' })`
- [ ] `Use the first {CHART_MAX_ROWS.toLocaleString()} rows` — button — `DataStep.tsx:348-355` — re-parse with `allowTruncate: true`; only inside too-large failure banner

**Copy**
- [ ] "Paste cells from Excel, Sheets, or Numbers (⌘V) — include the header row" — textarea placeholder — `DataStep.tsx:200`
- [ ] "We couldn’t find any rows in that. Try pasting the cells, including the header row." — error, reason `empty` — `DataStep.tsx:68`
- [ ] "That looks like prose, not a table — paste cells from a spreadsheet, or upload a CSV or Excel file." — error, reason `no-delimiter` — `DataStep.tsx:70`
- [ ] "That’s {rowCount} rows — charts cap at 2,000 so the poster stays fast." — error, reason `too-large` — `DataStep.tsx:72`
- [ ] "That’s a legacy .xls file. In Excel, save it as .xlsx (or CSV) and try again." — error, reason `legacy-xls` — `DataStep.tsx:74`
- [ ] "Something went wrong reading that file. Try CSV, or paste the cells directly." — error, reason `unreadable` — `DataStep.tsx:76`
- [ ] "{rows} rows × {cols} columns" + optional " (first 2,000 rows)" — success summary handed to step-1 collapsed summary — `DataStep.tsx:112-113`
- [ ] "Reading your spreadsheet…" — BusyIndicator label (Excel path) — `DataStep.tsx:149`
- [ ] "Reading your file…" — BusyIndicator label (CSV/TSV path) — `DataStep.tsx:168`
- [ ] "Large spreadsheets can take a few seconds." — BusyIndicator hint — `DataStep.tsx:290`
- [ ] "Or use a table from this poster:" — section label — `DataStep.tsx:296`
- [ ] "Which sheet?" — section label — `DataStep.tsx:314`

**Graphics** — none in-file

#### `charts/ladder/PreviewStep.tsx` — ranked candidate figures as journal-style panels A/B/C + selection + actions

**Elements**
- [ ] panel-select checkbox — input[type=checkbox], 22px, per panel — `PreviewStep.tsx:311-329` — `toggle(rec.form)`; disabled while an action runs
- [ ] "☑ {letter} {form name}" label row — label (whole row is the click target) — `PreviewStep.tsx:298-343`
- [ ] `{action.label}` / `{action.label} ({count})` — action buttons from `actions` prop (labels defined by callers outside slice) — `PreviewStep.tsx:388-415` — `runAction` → `action.run(selection)`; disabled when nothing selected or busy; `aria-describedby="postr-chart-selection-hint"` when empty

**Copy**
- [ ] "{SAMPLE_DATA_LABEL}" banner heading (constant text at `sampleData.ts:30`) — `PreviewStep.tsx:251`
- [ ] "These values were generated from the columns we detected, so you can see the shape of the figure. Replace them with your own numbers before using it." — sample banner body (`role="status"`) — `PreviewStep.tsx:252-255`
- [ ] "{advice.shape.label}" — design-shape readback (templates at designShape.ts) — `PreviewStep.tsx:198,261`
- [ ] "We couldn’t find a numeric measure to chart in this table. Add a column of numbers and try again." — empty-state fallback note — `PreviewStep.tsx:201-202`
- [ ] "{advice.note}" — treatment rationale (designShape.ts strings) — `PreviewStep.tsx:201,264`
- [ ] "Recommended" — uppercase badge on panel A — `PreviewStep.tsx:358`
- [ ] "{letter}. {panel.caption}" — journal-style figcaption (caption templates at `buildSpec.ts:378-424`) — `PreviewStep.tsx:366`
- [ ] "{panel.rec.why}" — methods-voice justification (templates at `recommend.ts:461-495`) — `PreviewStep.tsx:370`
- [ ] "Preparing {count} figures…" — busy label, multi — `PreviewStep.tsx:424`
- [ ] "Preparing your figure…" — busy label, single — `PreviewStep.tsx:425`
- [ ] "✓ {confirmation}" / "✓ {count} figures — {confirmation}" — post-action confirmation (`role="status"`, text from `confirmation` prop) — `PreviewStep.tsx:437`
- [ ] "Tick at least one figure above to continue." — empty-selection hint (id `postr-chart-selection-hint`) — `PreviewStep.tsx:447`

**Graphics**
- [ ] "✓" check glyph — text glyph — `PreviewStep.tsx:437` — confirmation line
- [ ] Panel letters "A"/"B"/"C" (`PANEL_LETTERS`) — text, 800-weight — `PreviewStep.tsx:87,338` — panel headers + figcaptions

#### `charts/ladder/StepSection.tsx` — one rung of the ladder (collapsed summary ↔ active reveal)

**Elements**
- [ ] `▸ change` — button — `StepSection.tsx:131-152` — `onReopen()`; only on answered steps

**Copy**
- [ ] "Step {index}: {title}" — section aria-label (both states) — `StepSection.tsx:106,160`
- [ ] "{summary}" — one-line answer summary in collapsed state (text from ChartChooser `summaryFor`) — `StepSection.tsx:128`

**Graphics**
- [ ] "▸" triangle glyph — text glyph — `StepSection.tsx:150` — reopen button

#### `charts/ladder/VariablesStep.tsx` — declare-your-variables form (mobile entry path)

**Elements**
- [ ] `Remove` (aria-label `Remove variable {i + 1}`) — button, one per variable row — `VariablesStep.tsx:215-229` — removes row; hidden when only 1 row
- [ ] name input (aria-label `Variable {i + 1} name`) — input[type=text] — `VariablesStep.tsx:232-241` — updates `variable.name`
- [ ] `Measured` / `Compared` segmented buttons (group `What is it?`) — buttons, `aria-pressed` — `VariablesStep.tsx:243-256` via `Segmented` :99-146 — sets role (+ coherent type default)
- [ ] `Number` / `Groups` / `Time / order` segmented buttons (group `Type`) — buttons — `VariablesStep.tsx:258-263` — sets type
- [ ] `2` / `3–5` / `6+` segmented buttons (group `How many groups?`) — buttons — `VariablesStep.tsx:265-272` — sets level band; only for categorical factors
- [ ] `+ Something measured` — button — `VariablesStep.tsx:278-280` — adds outcome row; hidden at capacity (4)
- [ ] `+ Something compared` — button — `VariablesStep.tsx:281-283` — adds factor row; hidden at capacity
- [ ] `Show me the figure` — button — `VariablesStep.tsx:298-312` — `onDeclare(variables, describeVariables(variables))`; disabled until a numeric outcome exists
- [ ] `Back` — button — `VariablesStep.tsx:313-315` — `onCancel()` → returns to DataStep

**Copy**
- [ ] "Name what you measured and what you compared it across. We’ll draw the figure with stand-in numbers so you can see the shape before you have results." — intro paragraph — `VariablesStep.tsx:191-195`
- [ ] "Measured" / hint "dependent" — role option — `VariablesStep.tsx:39`
- [ ] "Compared" / hint "independent" — role option — `VariablesStep.tsx:40`
- [ ] "Number" / "Groups" / "Time / order" — type options — `VariablesStep.tsx:44-46`
- [ ] "2" / "3–5" / "6+" — level-band options — `VariablesStep.tsx:50-52`
- [ ] "What is it?" — segmented group legend + aria-label — `VariablesStep.tsx:244`
- [ ] "Type" — segmented group legend + aria-label — `VariablesStep.tsx:259`
- [ ] "How many groups?" — segmented group legend + aria-label — `VariablesStep.tsx:267`
- [ ] "Variable {i + 1}" — row label — `VariablesStep.tsx:212`
- [ ] "e.g. Reaction time (ms)" — outcome name placeholder — `VariablesStep.tsx:236`
- [ ] "e.g. Caffeine dose" — factor name placeholder — `VariablesStep.tsx:236`
- [ ] "Add at least one measured variable that’s a number — that’s the value the figure plots." — disabled-state explainer — `VariablesStep.tsx:291-294`
- [ ] "{n} outcome{s} × {n} factor{s}" — `describeVariables` collapsed-summary template — `VariablesStep.tsx:163-168`

**Graphics** — none

#### `charts/ladder/steps.ts` — ladder planning + option constants — no DOM UI

**Copy** (rendered as chips/titles in ChartChooser)
- [ ] "Difference between groups" — `steps.ts:263`
- [ ] "Change over time" — `steps.ts:264`
- [ ] "Spread / variability" — `steps.ts:265`
- [ ] "Relationship between two measures" — `steps.ts:266`
- [ ] "Share of a whole" — `steps.ts:267`
- [ ] "A number compared across groups" — `steps.ts:271`
- [ ] "A measure tracked over time" — `steps.ts:272`
- [ ] "The relationship between two measures" — `steps.ts:273`
- [ ] "Parts of a whole" — `steps.ts:274`
- [ ] "Ratings on an agreement scale" — `steps.ts:275`
- [ ] "Before-and-after values" — `steps.ts:276`
- [ ] "The spread of one measure" — `steps.ts:277`

#### `charts/parseData.ts` — tabular input parsing — no UI, logic only

**Copy** (generated headers surface in chips, axes, captions)
- [ ] "Column {index + 1}" — fallback header name for empty/headerless columns — `parseData.ts:61,103`

#### `charts/parseExcel.ts` — .xlsx reader — no UI, logic only (failure reasons mapped to copy in DataStep)

#### `charts/plotOptions.ts` — Observable Plot option builder — no DOM UI; emits in-SVG strings

**Copy** (rendered inside the chart SVG)
- [ ] "Count" — histogram y-axis label — `plotOptions.ts:413`
- [ ] "All responses" — fallback y category for single-statement Likert — `plotOptions.ts:270,463`
- [ ] "Before" / "After" — fallback dumbbell legend labels when encoding names absent — `plotOptions.ts:525-526`
- (fix 13c) no copy of its own about sizes: the text sizes, the legend's rows, wrapping, the margins and the chart's least height come from `charts/chartLayout.ts` (no UI, logic only), whose floor is `poster/figureTextMinimums.ts` (no UI); text widths from `charts/textMeasure.ts` (no UI: a canvas in the chart's font, an estimate in jsdom); a drawn chart's continuous-axis tick labels are read back by `charts/tickFit.ts` (no UI) for the margins and tick spacing they need

#### `charts/recommend.ts` — hardcoded chart recommender; `FORM_NAMES` + `whyText` shown verbatim in PreviewStep

**Copy**
- [ ] "Bar chart" — `recommend.ts:85`
- [ ] "Grouped bar chart" — `recommend.ts:86`
- [ ] "Stacked bar chart" — `recommend.ts:87`
- [ ] "Diverging stacked bar" — `recommend.ts:88`
- [ ] "Line chart" — `recommend.ts:89`
- [ ] "Area chart" — `recommend.ts:90`
- [ ] "Scatter plot" — `recommend.ts:91`
- [ ] "Histogram" — `recommend.ts:92`
- [ ] "Box plot" — `recommend.ts:93`
- [ ] "Heatmap" — `recommend.ts:94`
- [ ] "Dumbbell plot" — `recommend.ts:95`
- [ ] "One categorical variable ({k} levels) against one continuous measure — a bar chart maps magnitude to length, which is read more accurately than area or angle." — why, bar — `recommend.ts:470`
- [ ] "One measure across two categorical factors — grouping keeps the primary comparison adjacent within each cluster." — why, bar-grouped — `recommend.ts:472`
- [ ] "Parts of a whole — stacked segments preserve the part-to-whole reading while keeping every share on a common scale." — why, bar-stacked — `recommend.ts:474`
- [ ] "An ordered agreement scale — a diverging stack anchors the neutral point so agreement and disagreement read in opposite directions." — why, bar-diverging — `recommend.ts:476`
- [ ] "An ordered axis with one measure per group — lines encode change as slope, and hue separates the {k} series." — why, line (multi) — `recommend.ts:479`
- [ ] "An ordered axis with one continuous measure — a line encodes change between adjacent points as slope, the fastest-read cue for trend." — why, line (single) — `recommend.ts:480`
- [ ] "A single ordered series — filling under the line adds visual weight to cumulative magnitude without adding a second encoding." — why, area — `recommend.ts:482`
- [ ] "Two continuous measures per observation (n = {rowCount}) — position on both axes shows the joint distribution and any association directly." — why, scatter — `recommend.ts:484`
- [ ] "A single continuous measure (n = {rowCount}) — binning shows the full distribution rather than a single summary statistic." — why, histogram — `recommend.ts:486`
- [ ] "Repeated observations per group — boxes show median and spread, which a bar of means would hide." — why, box (grouped) — `recommend.ts:489`
- [ ] "A compact distribution summary — median, quartiles, and outliers in one mark." — why, box (single) — `recommend.ts:490`
- [ ] "A magnitude across two factors — a matrix of shaded cells stays legible where dozens of bars or lines would not." — why, heatmap — `recommend.ts:492`
- [ ] "Paired before/after values per item — a dumbbell shows each item’s change as a distance along a common scale, more accurate than paired bars." — why, dumbbell — `recommend.ts:494`

#### `charts/renderChart.ts` — ChartSpec → SVG renderer — no UI, logic only

**Copy**
- [ ] "legend" — aria-label set on the generated legend `<g>` — `renderChart.ts:113`
- [ ] (thrown errors `'chart spec has no rows'` :175, `'chart render produced no svg'` :158 are internal, caught by ChartBlock/ChartPreview error states)

#### `charts/sampleData.ts` — seeded sample-data generators + the mandatory sample-data labels — no DOM UI

**Copy**
- [ ] "Sample data — not your results" — `SAMPLE_DATA_LABEL`, rendered at `PreviewStep.tsx:251` and `ChartChooser.tsx:171` — `sampleData.ts:30`
- [ ] "Sample data, not real results." — `SAMPLE_CAPTION_PREFIX`, baked into captions via `buildSpec.captionFor` (survives into the inserted block's caption field) — `sampleData.ts:37`
- [ ] "One number per group" — dataset label — `sampleData.ts:98` — ⚠️ dead copy: `SampleDataset.label` is never read in production UI (chips use `SHAPE_OPTIONS`; grep confirms only tests read `label`)
- [ ] "Change over time" — dataset label — `sampleData.ts:115` — ⚠️ dead copy (same)
- [ ] "Change over time, several groups" — dataset label — `sampleData.ts:136` — ⚠️ dead copy
- [ ] "Two measures per participant" — dataset label — `sampleData.ts:153` — ⚠️ dead copy
- [ ] "One measure, many observations" — dataset label — `sampleData.ts:170` — ⚠️ dead copy
- [ ] "One number across two groupings" — dataset label — `sampleData.ts:195` — ⚠️ dead copy
- [ ] "Parts of a whole" — dataset label — `sampleData.ts:208` — ⚠️ dead copy
- [ ] "Agreement ratings" — dataset label — `sampleData.ts:237` — ⚠️ dead copy
- [ ] "Before and after" — dataset label — `sampleData.ts:256` — ⚠️ dead copy
- [ ] "Sample values for your columns" — dataset label — `sampleData.ts:417` — ⚠️ dead copy
- [ ] sample-table headers (appear as axis labels/ticks in previews + captions): "Condition", "Mean reaction time (ms)" (:99); "Week", "Symptom severity (0–10)" (:116); "Month", "Site", "Participants enrolled" (:137); "Sleep duration (h)", "Recall accuracy (%)" (:154); "Response time (ms)" (:171); "Condition", "Timepoint", "Mean anxiety score" (:196); "Activity", "Share of shift" (:209); "Statement", "Response", "Respondents (%)" (:238); "Outcome", "Baseline (T-score)", "Follow-up (T-score)" (:257)
- [ ] sample category values (visible as ticks/legend entries in previews): "Control", "Placebo", "Low dose", "High dose", "Combined", "Waitlist" (:90,179); "Acme State University", "Sample Research Institute", "Acme Community Clinic" (:124,286-290); "The intervention was easy to follow", "I would recommend it to others", "The sessions fit my schedule", "The materials were clear" (:216-221); "Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree" (:222); "Anxiety", "Depression", "Sleep quality", "Fatigue", "Pain interference" (:246); "Direct care", "Documentation", "Coordination", "Training", "Other" (:203); "Baseline", "Week 6" (:180); "Group A"–"Group F" (:277-284); "John Smith", "Jane Doe" (:292)

#### `charts/seriesPalettes.ts` — CVD-tested series-palette constants — rendered by `ChartPalettePicker`

- [ ] **Wired (2026-07-29):** `seriesPalettesFor(seriesCount)` feeds the `ChartPalettePicker` (Figure tab); `findSeriesPalette(id)` resolves a chart's `seriesPaletteId` at render time. Names/notes below render as swatch labels in that picker. Simplified Science sets (3/6) plus the named CVD-safe sets: Okabe-Ito (8), Tol bright (7), Tol muted (9), Tol high-contrast (3) — `SERIES_PALETTES_NAMED`.

**Copy**
- [ ] "Blue · Orange · Gray" / note "The most robust pair under red-green CVD, plus a neutral." — `seriesPalettes.ts:62,65`
- [ ] "Teal · Red · Gray" / "Strong separation when a "bad" category should read as red." — `seriesPalettes.ts:69,72`
- [ ] "Purple · Gray · Gold" / "Muted alternative when blue is already used elsewhere." — `seriesPalettes.ts:76,79`
- [ ] "Blues (light → dark)" / "Ordered categories — dose, time bin, or severity." — `seriesPalettes.ts:83,86`
- [ ] "Reds (light → dark)" / "Ordered categories where intensity should read as risk." — `seriesPalettes.ts:90,93`
- [ ] "Teals (light → dark)" / "Ordered categories in a cooler register." — `seriesPalettes.ts:97,100`
- [ ] "Contrasting six" / "Six unordered categories — the general-purpose choice." — `seriesPalettes.ts:111,114`
- [ ] "Blue → Red (divergent)" / "Change from a midpoint — heat maps, gain vs loss." — `seriesPalettes.ts:118,121`
- [ ] "Teal ramp" / "Six ordered levels, light to dark." — `seriesPalettes.ts:125,128`
- [ ] "Grayscale" / "Mono printing, or when colour carries no meaning." — `seriesPalettes.ts:132,135`

**Graphics** — palette hex colours across all sets (Simplified Science + `SERIES_PALETTES_NAMED`) — rendered as swatch strips in `ChartPalettePicker`.

#### `charts/ChartPalettePicker.tsx` — per-chart series-palette picker (Figure tab)

- [ ] "Chart colours" — section label — `ChartPalettePicker.tsx`
- [ ] "Poster theme (default)" — reset option (clears `seriesPaletteId`) — `ChartPalettePicker.tsx`
- [ ] "This chart's saved palette is no longer available — showing the poster theme." — stale-id note — `ChartPalettePicker.tsx`
- [ ] Multi-colour swatch buttons — one per `seriesPalettesFor(seriesCount)` entry; `aria-pressed` on the active palette. Shown only for a selected **multi-series** chart (single-series charts fill from one slot, so the picker is gated out in `FigureTab.tsx`).

#### `charts/chartColors.ts` — palette-slot resolution/color math (incl. `resolveSeriesColors` override) — no UI, logic only

#### `pages/FigureReadability.tsx` — /tools/figure-readability standalone figure-readability check (public, no session) — **LIVE 2026-09-11** (alias `/plot-checker` → 308)

**Kept for the tab (plan item 7, 2026-10-06):** the script, its language, the last check (`ReadabilityPanel` `draftSlot={PAGE_SCRIPT_SLOT}`, `FigureReadability.tsx:97`) and the typed size (`readPageSize` / `writePageSize`, `:56-58`) are kept in sessionStorage (`postr.figure-script-page`, `postr.figure-size-page`): a reload keeps them, closing the tab forgets them. A very long script (over 50,000 characters as stored) is not stored: a reload loses it; a long one that fits stays stored when it is edited after a Check (review round 2, R2-02). Not localStorage, by the owner's decision: library guides send students here from shared computers. A new tab starts empty (`scripts/figure-script-check.mjs` P1).

The editor's Figure › Check tab (`poster/ReadabilityPanel.tsx`, §6.8) as a public page: the printed figure size is TYPED (`poster/PrintSizeFields.tsx` + `poster/printSize.ts`) instead of dragged on a canvas; the image-OCR scan path is never mounted (`selectedBlock={null}` + the panel's `layout === 'page'` gate); nothing leaves the browser and no Supabase session is created (`PublicHeader` only reads one). Code-split (`lazy`). SEO: static `routes.json` record (title "Figure Font Size Checker for Posters — R & Python | Postr", description "Paste ggplot2 or matplotlib code. Get the printed point size of every label at your poster size, and the exact base_size to fix it. Free, no signup.", h1 + 4 copy lines; prerendered to `dist/tools/figure-readability/index.html`, in `sitemap-static.xml`) + `WebApplication` JSON-LD "Postr Figure Readability Check". Surfaces: `PublicHeader` `TOOL_LINKS` ({ to, label "Figure readability", blurb "Check figure text at poster print size" }), `PublicFooter` Product column, `Landing` tools section + feature-card link (§6.2). Tests: `pages/__tests__/FigureReadability.test.tsx`, `poster/__tests__/printSize.test.ts`, `src/__tests__/routes.test.tsx`, `toolDiscoverability.test.tsx` (`TOOL_PATHS`), `siteMeta.test.ts`, `vercelRouting.test.ts` (`CLIENT_ROUTES` / `ALIAS_REDIRECTS` / `UNKNOWN_PATHS` `/tools`), `PublicPageOutline.test.tsx` (`auditedFiles`), `redactUrl.test.ts`. Scripts: `verify-prerender.sh` (prerendered loop, distinct-title loop, `/tools` 404, `check_alias /plot-checker /tools/figure-readability`), `mobile-audit.mjs` ROUTES, `scripts/text-audit/scrape.mts` ROUTES.

**Elements**
- [ ] `PublicHeader` / `PublicFooter` — shared chrome (§6.13)
- [ ] `Width` / `Height` — `<input type="text" inputMode="decimal" pattern="[0-9]*[.,]?[0-9]*" autoComplete="off">` with `<label htmlFor>`, suffix "in", 16px, `min-h-11`, 2-col grid — `PrintSizeFields.tsx` — draft while focused; commit clamped (`clampInches`, [1, 96], 0.1") on blur/Enter; Escape reverts; empty/garbage reverts. **Text, not number** (2026-09-11 follow-up): Chromium drops "," in a number input, so "7,5" committed 75; as a text field the comma reaches `parseInches` → 7.5 (pinned through the DOM in `FigureReadability.test.tsx`)
- [ ] Preset chips — `role="group" aria-label="Print size presets"`, `aria-pressed` via `matchingPresetId` (tolerance 0.05"), 15px — `PrintSizeFields.tsx` — "Small figure — 10 × 7", "Quarter of a 48 × 36 poster — 24 × 18", "Quarter of an A0 landscape — 23.4 × 16.5", "One column of a 36 × 48 portrait — 11 × 8" (`PRINT_SIZE_PRESETS`, the quarters derived from `POSTER_SIZES` and FLOORED to a tenth — `floorTenth`, so 33.1/2 reads 16.5 as the blueprint says); default `DEFAULT_PRINT_SIZE = { w: 10, h: 7 }` = the panel defaults
- [ ] `ReadabilityPanel layout="page" selectedBlock={null} defaultFigureWidthIn/HeightIn={size}` — embedded (its elements belong to §6.8) under `<h2 class="sr-only">Check your code</h2>` — a preset click / new number drops a results table computed at the old size (stale gate, §6.8); the full-fix `ggsave`/`figsize` carries the typed size
- [ ] `MobileNotice` — NOT rendered here: `isPhoneOptimisedPath('/tools/figure-readability')` is true (`components/MobileNotice.tsx`, `MobileNotice.test.tsx`) — the page is phone-first and the strip would cover the results table
- [ ] `Open the editor` — Link — `/p/new` (the header's guest entry) — editor upsell card

**Copy**
- [ ] "Will your figure labels be readable at poster size?" — h1 (= `routes.json` h1)
- [ ] "Paste your R (ggplot2) or Python (matplotlib, seaborn) plotting code, type the size the figure will print at, and see the point size of every label on paper — axis titles need 18 pt, tick labels 14 pt, captions 12 pt. If anything falls short, copy the base_size fix. No account, and your code never leaves the browser." — lede (= `routes.json` copy[0])
- [ ] "Printed figure size" — section label; "Measure the space the figure will fill on the printed poster, not the image file. If your code sets ggsave() or figsize, the check scales from that canvas to this size; otherwise it assumes the figure renders at this size." — helper — `PrintSizeFields.tsx`
- [ ] "How the check works" — h2 + two paragraphs (source canvas → printed size; thresholds 18/14/12 pt; smallest passing base_size as snippet or full script)
- [ ] "Need this check while you build the poster?" — h2; "Postr is a free academic poster editor with this same check in its Figure tab — drag a figure box on the canvas and the check sizes against it, or select an image block to use its exact print dimensions." — upsell body

**Graphics**
- [ ] 🔍 — Landing ToolCard icon (§6.2); the page itself reuses the panel's glyphs (§6.8)

---

### 6.11 Export & Attribution

`export/` — the print-window shell, the PPTX and LaTeX writers, the look of a dressed poster as PowerPoint shapes (Glow up), the `.postr` bundle, the "Poster made with postr.sh" attribution system (ack mark + locked canvas block + references entry + colophon), and the PowerPoint 56-inch ceiling policy. The paid-export buttons + paywall live in `poster/sidebar/EditableExportButtons.tsx` (cross-listed from §6.8).

```mermaid
flowchart LR
  EEB["EditableExportButtons (§6.8)"] -->|"exportPosterPptx"| PW["export/pptx/writer.ts → {title}.pptx"]
  EEB -->|"waitForChartsReadable (record 31 R1-F2, R2-F1)"| CD["charts/chartDrawing.ts (the sheet shown, no chart on it drawing, ≤ 10 s; gone: stop)"]
  EEB -->|"the poster wears a look"| LP["glowup/dress.ts lookOnPaper (§6.18): the look as a paid print shows it"]
  LP -->|"look: its SVG layer and its colors"| PW
  EEB -->|"glowup/measure.ts, at the click and again when the file is written"| PS["export/pptx/placesOnSheet.ts: where the sheet drew the words, of every poster"]
  PS -->|"places"| PW
  PW --> LO["export/pptx/look/lookObjects.ts (readLayer.ts → paths.ts, area.ts, lines.ts → shapeXml.ts): a group of shapes per piece"]
  LO --> SP["export/pptx/finishFile.ts (the look first on the slide, behind the words; every file: paragraphs, theme colors, forbidden characters)"]
  PW --> SP
  PW -->|"drawChart (record 31): read all, then draw"| CP["export/pptx/chartPicture.ts (the editor's chart svg, in the colors the sheet shows → PNG, 300 px/in)"]
  CP --> CF["export/pptx/chartFont.ts (the poster's web font inside the picture)"]
  CP --> RS["export/pptx/rasterizeSvg.ts"]
  PW --> CS["export/pptx/chartShape.ts (picture + caption + note on the slide)"]
  PW --> SK["export/pptx/shapeKit.ts (shared emitter pieces)"]
  EEB -.->|"exportLatex (only with LATEX_EXPORT_ENABLED, off since fix 25)"| LW["export/latex/exportLatex.ts → {title}-latex.zip"]
  PE["PosterEditor printPoster() (record 30: the one print function)"] -->|"stripEditorChrome (clone)"| PD["export/printDocument.ts (popup + window.print)"]
  SB["Sidebar ⎙ Save PDF"] --> PE
  TB["EditorTopBar Save PDF"] --> PE
  PV["Preview Print / Save PDF"] --> PE
  KP["⌘P / Ctrl+P (usePrintShortcut)"] --> PE
  SPM["StaplesPrintModal (§6.13)"] --> PE
  PD --> PSB["export/printSheetBase.ts (the editor's base styles for the sheet)"]
  PEB["PostrExportButton (§6.8)"] --> PF["import/postrFile.ts exportPostr → {title}.postr"]
  PW --> AT["export/attribution.ts (ack copy)"]
  LW --> AT
  PD --> AT
  AT --> AB["export/ackBlock.ts locked canvas block"]
  EEB -->|"payForExport.ts: consume credit / mark export, then the file"| B["/billing/consume-credit, /billing/mark-export (§9)"]
```

#### `export/ackBlock.ts` — builds/places the locked acknowledgement `logo` block on the doc

No UI — logic only. Constructs `Block` with `imageSrc: ackMarkDataUri()`, `locked: true` (ackBlock.ts:52-65). No user-visible strings.

#### `export/ackMark.ts` — the acknowledgement mark SVG (monochrome muted-grey brand geometry)

**Copy**
- [ ] `aria-label="Poster made with postr.sh"` — aria-label on the exported SVG root — `ackMark.ts:53` — rides every exported ack-mark image

**Graphics**
- [ ] Ack mark — two crossing curved strokes (`M14 14 C32 14, 32 50, 50 50` / `M14 50 C32 50, 32 14, 50 14`, `#6b7280`, opacity 0.85/0.6) + centre dot circle — inline-svg (generated string, emitted as base64 data URI) — `ackMark.ts:34-42` — appears as the on-poster acknowledgement logo block and inside PPTX exports

#### `export/attribution.ts` — single source of truth for the "Poster made with postr.sh" credit across all export formats

**Copy** (all emitted into exported artifacts, not DOM)
- [ ] `Poster made with postr.sh` — frozen ack copy, `ACKNOWLEDGEMENT_TEXT` — `attribution.ts:42` — rendered in print colophon, PPTX text box, LaTeX footer, .bib entry, references entry, SVG aria-label
- [ ] `https://postr.sh` — canonical URL, `ATTRIBUTION_URL` — `attribution.ts:52`
- [ ] `Poster made with postr.sh (https://postr.sh)` — document-property/generator value (PPTX app.xml, .postr bundle) — `attribution.ts:182`
- [ ] `%% Poster made with postr.sh` — LaTeX header comment — `attribution.ts:190`
- [ ] `Postr` — `ACK_REFERENCE_AUTHOR`, author field of the software citation — `attribution.ts:239`
- [ ] `Poster made with postr.sh https://postr.sh` — `rawText` of the appended references entry — `attribution.ts:276`
- [ ] `@misc{postr, title = {Poster made with postr.sh}, author = {Postr}, howpublished = {\url{https://postr.sh}}, }` — .bib entry — `attribution.ts:332-338`
- [ ] `ATTRIBUTION_TEXT` = alias of ACKNOWLEDGEMENT_TEXT (`@deprecated`, attribution.ts:49); back-compat aliases `attributionPrintHtml` etc. (attribution.ts:345-351) — dead-compat surface, still exported (§10)

#### `export/blockLock.ts` — locked-block delete guard shared by all six editor delete paths

**Copy**
- [ ] `LOCKED_BLOCK_REFUSAL` — toast copy returned to callers for surfacing in the editor toast — `blockLock.ts:33`

#### `export/latex/bib.ts` — references.bib generator for the LaTeX bundle

**Copy**
- [ ] `% Generated by Postr (postr.sh)` + `% Every poster reference, ready for \bibliography.` — .bib header comment — `bib.ts:94`

#### `export/latex/escape.ts` — LaTeX character escaper

No UI — logic only.

#### `export/latex/exportLatex.ts` — LaTeX zip assembly (poster.tex + figures/ + references.bib + README.txt)

**Copy** (README.txt shipped inside the zip)
- [ ] `{title} — LaTeX export from Postr (https://postr.sh)` — README first line — `exportLatex.ts:50`
- [ ] `Compile:` — README line — `exportLatex.ts:52`
- [ ] `  xelatex poster.tex` — README compile command — `exportLatex.ts:53`
- [ ] `(LuaLaTeX also works: lualatex poster.tex. The document uses fontspec, so plain pdflatex needs the commented fallback block near the top of poster.tex.)` — README paragraph — `exportLatex.ts:55-57`
- [ ] `Fonts: the poster uses "{doc.fontFamily}". Install it from Google Fonts if your system lacks it:` + `  https://fonts.google.com/specimen/{Family+Name}` — README lines — `exportLatex.ts:59-61`
- [ ] `figures/ holds every image at the resolution stored in Postr.` — README conditional line — `exportLatex.ts:64`
- [ ] `references.bib mirrors the poster reference list for \bibliography workflows; the .tex renders the same list as literal text so the compiled poster matches the original.` — README conditional lines — `exportLatex.ts:68-70`
- [ ] `Every \begin{textblock}{W}(X,Y) uses poster coordinates where one module = 0.1 inch — edit the numbers to nudge a block.` — README lines — `exportLatex.ts:74-75`

#### `export/latex/writer.ts` — PosterDoc → compilable poster.tex

**Copy** (user-facing warnings surfaced in the export UI via `warnings[]`)
- [ ] `Figure "{path}" uses cover fit — LaTeX cannot crop to fill, so it is scaled to fit instead.` — warning — `writer.ts:298`
- [ ] `"{path}" is an SVG — compile with the svg package (\usepackage{svg}) or convert it to PNG first.` — warning — `writer.ts:303`
- [ ] `An inline image crop is not applied in the LaTeX export — the full image is included.` — warning — `writer.ts:308`
- [ ] `An image block had no resolvable file — exported as a placeholder box.` — warning — `writer.ts:313`
- [ ] `A side caption (left/right) was exported above its figure — textpos stacks caption and figure vertically.` — warning — `writer.ts:322`
- [ ] `Custom per-line table borders are approximated in LaTeX (all-or-nothing inner rules).` — warning — `writer.ts:352`

**Copy** (text inside the generated .tex)
- [ ] `missing image` — placeholder box text for unresolved images — `writer.ts:316`
- [ ] `Figure {n}. ` / `Table {n}. ` — bold caption labels — `writer.ts:259,267`
- [ ] `References` — bold heading inside the references block — `writer.ts:409`
- [ ] `%% {title}` — header comment — `writer.ts:493`
- [ ] `%% Generated by Postr (https://postr.sh) — editable LaTeX export.` — header comment — `writer.ts:495`
- [ ] `%% Compile:  xelatex poster.tex   (or: lualatex poster.tex)` — header comment — `writer.ts:496`
- [ ] `%% Geometry: 1 textpos module = 0.1 in = 1 Postr unit, so every \begin{textblock}{W}(X,Y) below carries the poster's own coordinates verbatim. Nudge a block by editing its numbers.` — header comment — `writer.ts:498-500`
- [ ] `%% References also ship as references.bib for \bibliography use.` — conditional header comment — `writer.ts:501`
- [ ] `%% ── pdfLaTeX fallback ─────…`, `%% On a locked-down TeX install without XeLaTeX, comment the`, `%% fontspec lines above and uncomment:`, `%%   \usepackage[T1]{fontenc}`, `%%   \usepackage[opts]{pkg}`, `   % nearest TeX-native match for {family}` — fallback comment block — `writer.ts:439-444`
- [ ] `\usepackage{fontspec}          % XeLaTeX / LuaLaTeX` — inline comment — `writer.ts:448`
- [ ] `\setlength{\TPHorizModule}{0.1in}   % 1 Postr unit` — inline comment — `writer.ts:504`

#### `export/posterContent.ts` — pure content derivations (caption/heading numbers, authors lines, formatted references)

**Copy**
- [ ] `*Equal contribution` — footnote part — `posterContent.ts:119`
- [ ] `†Corresponding author` — footnote part — `posterContent.ts:120`
- [ ] ` · ` — footnote separator (e.g. "*Equal contribution · †Corresponding author") — `posterContent.ts:125`
- [ ] `poster` — fallback download filename base — `posterContent.ts:188`

#### `export/pptx/masters.ts` — PPTX slide-layout definitions + theme colour scheme

**Copy** (layout names — appear in PowerPoint's New Slide / Layout gallery)
- [ ] `Poster (as exported)` — layout name — `masters.ts:95`
- [ ] `3-Column Classic` — layout name — `masters.ts:96`
- [ ] `2-Col Wide Figure` — layout name — `masters.ts:97`
- [ ] `Billboard` — layout name — `masters.ts:98`
- [ ] `Sidebar + Focus` — layout name — `masters.ts:99`
- [ ] `Blank` — layout name — `masters.ts:100`

**Copy** (placeholder prompt texts inside layouts)
- [ ] `Click to add title` — title placeholder — `masters.ts:207`
- [ ] `Authors and affiliations` — authors placeholder — `masters.ts:221`
- [ ] `Click to add text` — body placeholder (reused in every column) — `masters.ts:262`
- [ ] `Figure caption` — caption placeholder — `masters.ts:344`
- [ ] `Your key finding in one clear sentence` — Billboard assertion placeholder — `masters.ts:374`
- [ ] `Introduction` — column heading (3-Col col1; 2-Col left) — `masters.ts:322,337`
- [ ] `Methods` — column heading (3-Col col2; 2-Col right; Billboard bb2; Sidebar side2) — `masters.ts:323,338,385,401`
- [ ] `Results` — column heading (3-Col col3; Sidebar main-heading) — `masters.ts:324,406`
- [ ] `Discussion` — 2-Col discussion column heading — `masters.ts:354`
- [ ] `Background` — Billboard bb1 / Sidebar side1 heading — `masters.ts:384,400`
- [ ] `Implications` — Billboard bb3 heading — `masters.ts:386`
- [ ] `Conclusions` — Sidebar main-concl heading — `masters.ts:423`
- [ ] `Postr` — theme colour scheme name (`<a:clrScheme name="Postr">`) — `masters.ts:467`

**Graphics**
- [ ] Dashed figure guide rectangle — muted dashed `rect` marking figure slots in 2-Col/Billboard/Sidebar layouts — pptx shape (not DOM) — `masters.ts:183-191,339,383,415`

#### `export/pptx/rasterizeSvg.ts` — SVG→PNG rasterizer for PPTX (pptxgenjs can't embed SVG)

No UI — logic only. An SVG gets the dots that its room on the sheet takes at 300 an inch (`pixelsFor`); every other picture that PowerPoint shows empty, such as AVIF, HEIC and WebP, is drawn with the dots it has (`docs/bugs/2026-12-25-pictures-differ-in-powerpoint-files.md`). (Internal error `'svg image failed to load'` never reaches the user; failures degrade to the missing-image placeholder.)

#### `export/pptx/photo.ts` — a photo with a camera's note stands upright in the file

No UI — logic only. `photoToTurn` reads which side of a JPEG is up and `frameBefore` turns the frame of the picture, as PowerPoint does when somebody inserts a photo; `addImage` in `writer.ts` uses both.

#### `export/pptx/tableBorders.ts` — canvas table border rules → pptxgenjs BorderProps

No UI — logic only. Lines are as pale as on the sheet, and as thick as its styles say (`THICKNESS`, `THIN_STRENGTH`).

#### `export/pptx/templateMarker.ts` — slide-name marker distinguishing Postr's appended slides from user content

**Copy**
- [ ] `Postr template - ` — `TEMPLATE_SLIDE_PREFIX`, written into each appended slide's `<p:cSld name>` — `templateMarker.ts:16`
- [ ] `APPENDED_SLIDE_COUNT = 6` — count constant (not a string; importer cap) — `templateMarker.ts:27`

#### `export/pptx/templateSlides.ts` — explainer slide + one empty template slide per layout (talk deck; the poster export no longer appends these — module retained for the talk path)

**Copy**
- [ ] `Postr template - About these slides` — `EXPLAINER_SLIDE_NAME`, slide name — `templateSlides.ts:46`
- [ ] `The slides after this one are empty templates.` — `EXPLAINER_HEADING`, on-slide heading — `templateSlides.ts:65`
- [ ] `They already use your poster’s fonts and colours. Right-click the one you want and choose Duplicate Slide to add a section, then type over it. Delete any you don’t use — including this slide.` — `EXPLAINER_BODY`, on-slide body — `templateSlides.ts:66-69`
- [ ] `{layoutName}` (one of the six names from masters.ts) — small muted label at top-right of each empty template slide — `templateSlides.ts:202`
- [ ] Each appended slide is named `{TEMPLATE_SLIDE_PREFIX}{layoutName}` — `templateSlides.ts:198`

#### `export/pptx/finishFile.ts` — the steps over the finished file

No UI — logic only. For every file: the poster's palette as the theme's colors (an unknown theme keeps the Office swatches, by design), each paragraph's settings once at its start, numbers that count for themselves, line breaks as tall as their letters, tables past the edge in their place, and no character that XML forbids. For a dressed poster: the look's objects first on the slide; a slide with another form than expected ends the export: no file, no credit spent.

#### `export/pptx/placesOnSheet.ts` — where the sheet shows things

No UI — logic only. `placesOn(measured, doc)`: how far a long title pushes the rest down, how tall headings, turned texts and tables are, how much room a heading's words have, and where a figure's picture, caption and note are. `NOT_MEASURED` for a sheet that was never on screen: the saved blocks count then.

#### `export/pptx/writer.ts` — PosterDoc → .pptx via pptxgenjs

Lines stand as far apart as on the poster, and every word stands where the sheet shows it: below a title with more lines than its block, inside a table as tall as on the sheet, in a caption and a note (the option `places`, `placesOnSheet.ts`). `headingShape.ts` draws the poster's own line, bar, box or tint of a heading as thick and as pale as the sheet. The option `look` is a dressed poster's look (`glowup/dress.ts` `lookOnPaper`; a plain poster has none): the title, the names, the headings and "References" take its colors by the sheet's own rules (`glowup/blockColors.ts`, `glowup/lostWords.ts`), its heading lines replace the poster's own, and its pieces go in as shapes (`look/*`, below).

**Copy** (user-facing warnings surfaced in the export UI via `warnings[]`)
- [ ] `Fonts are referenced by name, not embedded — install "{doc.fontFamily}" (https://fonts.google.com/specimen/{Family+Name}) before opening, or PowerPoint will substitute and reflow lines.` — always-on warning — `writer.ts:617-619`
- [ ] `An inline image crop is not applied in the PowerPoint export — the full image is included.` — warning — `writer.ts:391`
- [ ] `An image could not be loaded — exported as a placeholder box.` — warning — `writer.ts:408`
- [ ] `PowerPoint tables cannot rotate — a rotated table was exported upright.` — warning — `writer.ts:430`
- [ ] `A chart could not be drawn, so the PowerPoint file leaves it out.` — warning (`CHART_LEFT_OUT`) — `pptx/chartShape.ts` (record 31): a chart not drawn on the sheet (its failure message showing; a chart still drawing is waited for, below), or whose picture could not be read or made
- [ ] `A chart is still drawing, so nothing was exported. Try again in a moment.` — note under the PowerPoint button (`CHARTS_STILL_DRAWING`, `charts/chartDrawing.ts`; shown by `EditableExportButtons.tsx`) — record 31's review round 1 (R1-F2): a chart still drawing 10 s after the click; no file, no credit spent, no paid export recorded; not "Something went wrong" (editor copy: English only, as the editor)
- [ ] `The poster was hidden in Preview, so it could not be copied and nothing was exported. Try again.` — note under the PowerPoint button (`SHEET_HIDDEN`, `charts/chartDrawing.ts`; shown by `EditableExportButtons.tsx`) — record 31's review round 2 (R2-F1): Preview still open 10 s after the click on a poster with charts; no file, no credit spent, no paid export recorded (editor copy: English only)
- [ ] `The poster was closed before its file was ready, so nothing was exported.` — `SHEET_GONE`, the message of the error that ends an export of a dressed poster or one with charts whose editor was left (R2-F1); it waits on the Export tab of the poster it is about. A plain poster without charts is written as it was clicked
- [ ] `A chart’s font could not be loaded for its picture, so the picture draws its text in another font.` — warning (`CHART_FONT_MISSING`) — `pptx/chartShape.ts` (record 31): the page had the poster's web font and its files could not be fetched again

**Copy** (text inside the generated deck)
- [ ] `Poster` — fallback document title — `writer.ts:596`
- [ ] `missing image` — italic muted placeholder text — `writer.ts:409`
- [ ] `References` — bold accent heading run — `writer.ts:486` — only when the poster has references (record 31: an empty references block writes nothing)
- [ ] `Figure {n}. {caption}` — a chart picture's alternative text (`descr`) — `pptx/chartShape.ts` (record 31)
- [ ] `Figure {n}. ` / `Table {n}. ` — bold caption prefixes — `writer.ts:354`
- [ ] `⚠ {plan.note}` — red off-slide warning text box (half-scale note; note text from units.ts) — `writer.ts:702`
- [ ] `Poster made with postr.sh` — colophon text box near bottom edge (from attribution.ts) — `writer.ts:686`
- [ ] `Poster made with postr.sh (https://postr.sh)` — `company`/`subject` doc properties — `writer.ts:606,613`

#### `export/pptx/chartPicture.ts` — a chart block's picture, from the editor's own drawing (record 31)

No UI. `editorChartPicture` (the writer's default `drawChart`), in two steps since review round 1 (R1-F1): synchronously, it finds the chart's svg in its frame on `#poster-canvas` (not a handle's icon), its host's box (computed size, centred where drawn, so a turned chart is read before its turn; the svg's viewBox where the page gives no size), the caption's (`[data-postr-caption]`) and note's (`[data-postr-note]`) boxes, and copies the svg at `picturePixels` (300 px per printed inch, fewer past `CHART_MAX_PIXELS` = 4096²); it answers a function that later puts the poster's web font in the copy when the page has one loaded (`chartFont.ts`) and draws it with `rasterizeSvg.ts`. The picture has the colors that the sheet shows, on a dressed poster the look's. The writer reads every chart before its first await (a box read after an await moved with a scroll made meanwhile: 5 in). Null when the chart is not drawn; throws `SheetNotShownError` when the sheet is not shown (Preview) or not there (review round 2, R2-F1), and the writer then writes nothing (any other reading failure leaves that chart out with the warning).

#### `charts/chartDrawing.ts` — whether the sheet's charts can be copied (record 31, review rounds 1 and 2)

No UI. `CHART_DRAWING_ATTR` (`data-postr-chart-drawing`, on a `ChartBlock` from the start of a drawing, a redraw for a new box, palette or font included, until it is on screen or has failed); `editorSheet()` (`#poster-canvas`), `sheetShown(sheet)` (its box wider than 0: Preview's `display: none` reads 0), `chartsDrawing()` (how many on it); `waitForChartsReadable(timeoutMs = CHART_DRAW_WAIT_MS)` (10 000 ms; polls every 100 ms; resolves once the sheet is shown and no chart draws, at once when so; past the wait throws `ChartsStillDrawingError` or `SheetNotShownError('hidden')`, and `SheetNotShownError('gone')` at once when the sheet is gone; Export › PowerPoint calls it only for a poster with chart blocks); their copy `CHARTS_STILL_DRAWING`, `SHEET_HIDDEN`, `SHEET_GONE` (listed under `writer.ts`'s warnings). Used by Export › PowerPoint only: the free PDF copies the sheet inside the click (its window must open there) and does not wait (record 31 §10).

#### `export/pptx/chartFont.ts` — the poster's web font inside a chart's picture (record 31)

No UI. `documentHasWebFont(family)` (a loaded FontFace of that family); `embeddedFontCss(family, text)`: the family's Google Fonts stylesheet (`fontLoader.ts` `googleFontsUrl`, fetched once per page), only its normal weight-400 faces whose unicode-range holds a character of the chart's text, each file inlined as a `data:` URL; null when a fetch fails.

#### `export/pptx/chartShape.ts` — a chart block on the slide (record 31)

`addChart`: the picture at its box × the export's scale, turned with the block, alternative text `Figure N. {caption}`; the caption (`captionText`, image rules) and note as muted text boxes where the editor draws them (the image blocks' layout when not read); with no picture, the `CHART_LEFT_OUT` warning. Copy: the two warnings listed under `writer.ts`.

#### `export/pptx/shapeKit.ts` — the emitters' shared pieces (record 31)

No UI. Moved from `writer.ts`: `Ctx`, `rect`, `pt`, `hex`, `captionSplit`, `captionText`, `addMutedText` (with an optional turn), `normalizeRotation` (re-exported), `bytesToBase64`. `Ctx.places` has the places and heights that the sheet drew, `Ctx.colors` the colors of a look; `inset` and `wordBox` are the sheet's margin of 0.1 in; `widerAtLeft` begins a box further left for the marks of a list, also in a turned block. `lineSpacing`: PowerPoint counts from its own single spacing, about 1.2 times the size of the letters, so a line height is divided by that (`docs/bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md`).

#### `export/pptx/words.ts` — the words of a text as runs for the PowerPoint file

No UI. `shownWords`: lists in PowerPoint's own levels, with the sheet's marks, indents and room; a dot stands as far from its words as a browser puts it, 7 units and six tenths of a letter, where its box can be made wider (`besideText`) (`docs/bugs/2026-12-25-lists-lose-their-marks-in-files.md`). Letters stay see-through (`asFill`); a color behind single words is mixed with all that lies below it, since PowerPoint has only full ones there (`docs/bugs/2026-12-25-colors-behind-words-differ-in-files.md`).

#### `export/pptx/look/*` — a look as PowerPoint's own shapes (Glow up, 2026-12-24)

No UI. Feature document: `docs/features/2026-12-24-glow-up-in-powerpoint.md`. Every piece of the look can be moved, recolored and deleted in PowerPoint, and the words stay text.
- [ ] `readLayer.ts` — the look's SVG layer as plain shapes: outline, fill, line, and the outlines that cut it off
- [ ] `paths.ts`, `area.ts`, `lines.ts` — outlines and their transforms; what cut-off shapes have in common, worked out as polygons (PowerPoint has no clips); lines as areas, broken lines as strokes
- [ ] `shapeXml.ts` — a shape as a PowerPoint freeform; each object is marked as decoration, so a screen reader passes over it
- [ ] `lookObjects.ts`, `names.ts` — a group per piece, under its name in the panel: "Glow up: Banner" ("Glow up: Title line" in Close-up), "Glow up: Scenery", "Glow up: Drawing", "Glow up: Bottom border"; the line and the icon of each heading are objects of their own, "Glow up: Heading lines" and "Glow up: Heading icons", to move along with it. Half as large for a poster over 56 in
- [ ] `../finishFile.ts` puts them into the finished file as the first objects on the slide
- Tests: `export/__tests__/pptxAsOnSheet.test.ts` (what holds for a plain and for a dressed poster), `export/__tests__/pptxLook.test.ts` (what a look adds), `export/pptx/look/__tests__/*` (each step), `glowup/save/__tests__/powerPointFile.test.tsx` and `powerPointLoading.test.tsx` (from the click). Harness: `scripts/glow-up-pptx-check.mjs` compares each look on the poster with LibreOffice's drawing of the file, and `scripts/glow-up-pptx-words.mjs` compares the place, the letters and the color behind every word, the marks of lists, and every uploaded picture; PowerPoint itself is opened by hand (`docs/manual-test-flows.md` §47)

#### `export/stripEditorChrome.ts` — no UI, logic only

Takes the editor's own marks out of a copy of `#poster-canvas` before it leaves the editor: (a PDF with Glow up goes through `glowup/save/copySheet.ts` first, §6.18) resize handles (`[data-postr-resize-handle]`), the selection's controls (`[data-postr-selection-ui]`), the in-sheet grid and comment overlays (`[data-postr-overlay]`; the workspace rulers are outside `#poster-canvas`, so no copy holds them, fix 04), a block's own editing controls inside its content (`[data-postr-editor-ui]`: the table's strips, grips, hover "+" bars and active-cell bands; record 30's review round 2, R2-F1; since record 31 also the editor's hints and prompts inside blocks — an empty figure's and logo's buttons, "Add authors in sidebar →", "Add references in Refs tab →", a chart's loading and failure overlay — so an empty block prints no prompt; its numbering, a heading's "1." or a figure's "Figure N.", still prints: record 31's R2-F3), and a selected or out-of-bounds frame's 1.5 px border, set back to the unselected 1 px transparent one. Used by `PosterEditor` `printPoster` ("⎙ Save PDF", Preview's Print) and by `data/thumbnails.ts`. Fix 13c review round 1 (Q-R5, Q-R7): the print path stripped only the overlays, so a selected block (a block just inserted is) printed its handles, and a chart in a selected frame printed 0.94 % smaller than drawn.

#### `export/printDocument.ts` — print-window HTML shell (editor print/PDF flow)

Since record 30: `@page` at the poster's size, no margin (unchanged); `print-color-adjust: exact` and `-webkit-print-color-adjust: exact` on every element (backgrounds print with the dialog's "Background graphics" unticked: MEASURED in Chromium's dialog and Firefox's silent print, `print-dialog-check.mjs`); the sheet's base styles from `printSheetBase.ts`, scoped to `#poster-print-root > #poster-canvas`; in print the root is scaled by `transform: scale(96/PX)` with `transform-origin: 0 0` (it was CSS `zoom`, which laid the sheet out again at 9.6 times its size: a table 0.07 in taller, a line of Charter broken differently; MEASURED, `print-path-check.mjs`); the toolbar and the steps in one header (`.print-header`; the steps used to sit partly under the toolbar), `position: sticky` in the page's flow, so the poster starts 30 px below it however tall it wraps (review round 1, R1-F4: fixed over a stage 220 px down, it covered 29 to 31 px of the poster at 700 px wide and 95 to 97 px at 500 px with a long poster name, 17 px at 500 px with a short one; HEADER 0 since, three engines).

**Elements** (inside the popup window)
- [ ] `🖨 Print / Save as PDF` — button `#postr-print-btn` — `printDocument.ts:212` — re-triggers `window.print()` (printDocument.ts:247-250)
- [ ] `Close tab` — button `#postr-close-btn`, `.secondary` — `printDocument.ts:213` — calls `window.close()` (printDocument.ts:251-254)

**Copy**
- [ ] `{title} — Print` — popup `<title>` — `printDocument.ts:65`
- [ ] `{title}` — toolbar title (`.print-toolbar-title`) — `printDocument.ts:208`
- [ ] `{w} × {h} in` — toolbar size line — `printDocument.ts:209`
- [ ] "In your browser’s print window:" then a numbered list: "Destination or printer: **Save as PDF** (in Firefox, Save to PDF; in Safari, the PDF menu at the bottom › Save as PDF).", "Margins, if it shows them: **None**.", "Paper size, if it shows one: **{w} × {h} in**.", "**Save**."; then "Your browser’s print window opens by itself once the poster’s fonts have loaded. Closed it? Press Print / Save as PDF above." — the steps under the toolbar (`printDialogSteps`, record 30; the only list of them: the Export tab says one line). Chromium's dialog offers no paper size once `@page` is set and its default margins give none (MEASURED); Firefox's dialog calls its PDF printer "Save to PDF" (its own strings, MEASURED by `print-dialog-check.mjs` LABEL); Firefox's and Safari's dialogs themselves UNVERIFIED, hence "if it shows". Before: "Before printing: … Paper size to {w} × {h} in, Margins = None, and enable Background graphics." 
- [ ] `made with postr.sh` — colophon line pinned bottom-RIGHT of the sheet, in the margin band, on every plain PDF; a PDF saved with Glow up has none (§6.18) (from attribution.ts `acknowledgementPrintHtml`, inside a `postr-attribution-page` layer the sheet's size; in print that layer is laid out at the page's own scale, 96 px per inch, and scaled back, so the mark prints at `colophonGeometry()`'s size: record 30's review round 2, R2-F2) — `printDocument.ts` (`#poster-print-root`)

**Graphics**
- [ ] `🖨` — emoji in print button label — `printDocument.ts:212`
- [ ] ~~`💡` — emoji leading the hint banner~~ — removed with the old hint (record 30)

#### `export/resolveAssets.ts` — image-src → bytes resolver (storage://, data:, URL)

No UI — logic only.

#### `export/richText.ts` — sanitized-HTML → styled-run parser shared by both writers

No UI — logic only. `linesAsShown` gives the lines of PowerPoint files, `parseRichText` those of LaTeX files (hidden); both ask `export/listWalker.ts` where a line stands in its lists. `readColor` knows every form of a color that a poster can have, with how much of it covers what lies below; `onTop` puts two on each other, `colorOnPaper` one on the paper. Paragraph boundaries: `<br>`, a newline, `<li>`, and since fix 27 `<div>` and `<p>` (a table cell saved before fix 27 can hold the browser's `<div>` from Enter; it was written into the PowerPoint cell as text). The PowerPoint writer's table cells keep their paragraphs (`wordsOf`, `pptx/writer.ts addTable`; they were flattened into one run list, which joined a cell's lines: fix 27).

#### `export/units.ts` — unit conversions + the PowerPoint 56-inch ceiling policy

**Copy**
- [ ] `This poster is {widthIn}×{heightIn} in. PowerPoint cannot represent it even at half size (its limit is 56 in per side). Save a PDF instead.` — `PptxSizeLimitError.userMessage` (>112 in; fix 25: no LaTeX, no size-limit claim for the PDF) — `units.ts`
- [ ] `This poster is {widthIn}×{heightIn} in. PowerPoint's limit is 56 in per side, so this file is exactly half size ({halfW}×{halfH} in). Print at 200% to restore full size.` — `PptxScalePlan.note` (shown in export UI AND written into the file's core properties + off-slide box) — `units.ts:141-144`
- [ ] `Invalid poster dimensions: {widthIn}×{heightIn} in` — internal Error (not product copy) — `units.ts:115`

#### `poster/sidebar/EditableExportButtons.tsx` — CROSS-LISTING (paywall + export flow; full element list in §6.8)

**Copy** (paywall panel, shown when `!plan.loading && !canExport && !isGuest && !plan.purchaseOnItsWay`)
- [ ] `Keep editing in PowerPoint` — paywall heading (fix 25) — `EditableExportButtons.tsx`
- [ ] `Your plain PDF is free. Unlock PowerPoint and Glow up PDFs with the term at CA$18.99 + applicable taxes (renews every 4 months, cancel anytime), or a 3-credit pack at CA$9.99 + applicable taxes (its credits never expire). One credit saves one PowerPoint file, or unlocks a poster’s PDF with Glow up for good.` — paywall body (a tax note beside each price) — `EditableExportButtons.tsx`
- [ ] `I want access right away and understand I lose my 14-day refund right once I take a paid export or use a credit.` — checkbox label, `ACCESS_NOW_LINE` (followed by Refund terms link + `.`) — `EditableExportButtons.tsx`
- [ ] `Term: full refund within 14 days of a charge, before any Glow up or PowerPoint export. Pack: full refund until you use an export credit, none after, even in part.` — refund rule directly above the buy buttons (`REFUND_LINE_BOTH`) — `EditableExportButtons.tsx` (2026-09-11)
- [ ] ~~`You're working as a guest — you'll create a free account (or sign in with Google) first, so your purchase and posters stay yours across devices.` — guest note~~ — gone (§6.8)

**Copy** (export area)
- [ ] `{plan.credits} export credit{s} left in your pack — each PowerPoint export uses one. Credits never expire.` — credit-holder reassurance (usesCredit only) — `EditableExportButtons.tsx`
- [ ] `✓ Saved` — transient done label on both buttons (2.5 s) — `EditableExportButtons.tsx`
- [ ] `Building slides…` — BusyIndicator label during PPTX export — `EditableExportButtons.tsx`
- [ ] `Writing LaTeX…` — BusyIndicator label during LaTeX export — only with `LATEX_EXPORT_ENABLED` (off since fix 25)
- [ ] `This poster is {w}×{h} in — too large for PowerPoint even at half size (its limit is 56 in per side). Save a PDF instead.` — red hint, beyond-half (>112 in; fix 25) — `EditableExportButtons.tsx`
- [ ] `Your poster is {w}×{h} in. PowerPoint's limit is 56 in per side, so this file will be exactly half size ({w/2}×{h/2} in) — print at 200%. The note is also written inside the file.` — yellow hint, over the ceiling; its ` For a full-size editable export, use LaTeX below.` only with `LATEX_EXPORT_ENABLED` (fix 25) — `EditableExportButtons.tsx`
- [ ] `One editable slide. Text, images and tables become PowerPoint text boxes, pictures and tables. Charts made in Postr become pictures. Glow up becomes shapes you can move, recolor or delete.` — PPTX hint (hidden when beyond-half) — `EditableExportButtons.tsx` (record 31; Glow up)
- [ ] `A poster.tex for XeLaTeX or LuaLaTeX, with your images and, when the poster has references, a references.bib. …` — LaTeX hint — only with `LATEX_EXPORT_ENABLED` (off since fix 25)
- [ ] `Something went wrong. Try again, or send feedback from your profile page so we can look into it.` — `role="alert"` failure line — `EditableExportButtons.tsx`
- [ ] `PowerPoint file saved` / `LaTeX source saved` — sr-only `role="status"` aria-live announcement — `EditableExportButtons.tsx`
- [ ] writer notes/warnings (`state.notes`, from units.ts/writer.ts above) rendered as a yellow `<ul>` — `EditableExportButtons.tsx`

**Graphics**
- [ ] `✓` — text glyph in done label — `EditableExportButtons.tsx`
- [ ] `▤` — text glyph in PPTX button label — `EditableExportButtons.tsx`
- [ ] `⌨` — text glyph in LaTeX button label — `EditableExportButtons.tsx`
- [ ] BusyIndicator inline dot — component (components/BusyIndicator, §6.13) — `EditableExportButtons.tsx`

#### Flag notes for refactoring (export slice)

- [ ] `ATTRIBUTION_TEXT` + 7 back-compat aliases (`attributionPrintHtml`, …) are deprecated-compat surface — `attribution.ts:49,345-351`.
- [ ] `paidPlan` seam in `AttributionOptions` was written pre-billing; EditableExportButtons passes `{ paidPlan: canExport }`, so paid users' PowerPoint files drop the ack mark, and `PosterEditor` passes `{ paidPlan: true }` for a PDF saved with Glow up (§6.18). Everything else passes nothing and carries it.
- [ ] `figureCheck.ts` pass-message is dead UI by design (filtered at PaperToPoster.tsx:268).
- [ ] No feature flags in this slice but Glow up's own (§6.18); nothing commented-out.

---

### 6.12 Manuscript → Poster — DEACTIVATED 2026-09-10 (not deleted)

> **DEACTIVATED 2026-09-10 — not deleted.** `/paper-to-poster` and its alias `/manuscript-to-poster` redirect to `/` (`routes.tsx` header has the restore recipe). The lazy import is gone so the chunk leaves the build; the static SEO record (prerender + sitemap) was deleted; the header/footer/landing/dashboard entries were removed; `POST /api/narrative/condense` is mounted only behind `FEATURE_MANUSCRIPT`. `pages/PaperToPoster.tsx` and every `manuscript/*` module below remain on disk and unit-tested. The inventory below is the pre-deactivation state, kept as the reactivation reference.

> Sibling pipeline: **§6.16 Manuscript → Slides** (`/paper-to-slides`) — same manuscript ingest, a slide-deck output instead of a poster.

The `/paper-to-poster` standalone pipeline: chat interviewer script (`manuscript/interviewer.ts` — every interviewer message quoted below), ingest parsers, deterministic mapper/rubric/relevance, the one LLM call (`POST /api/narrative/condense`), outline checkpoint, static preview, and downloads. `pages/PaperToPoster.tsx` is the pipeline host.

```mermaid
flowchart LR
  P2P["PaperToPoster /paper-to-poster"] --> CH["ChatPane (chat + chips + .docx)"]
  CH -->|"manuscript text / docx"| IN["interviewer.ts state machine"]
  IN -->|"condense(interview)"| API["POST /api/narrative/condense (gpt-5.6-terra)"]
  IN -->|"Q2 plot branch"| CP["ChartPanel → ChartChooser (§6.10)"]
  API --> BP["buildPoster.ts → PosterDoc"]
  P2P --> OC["OutlineCard (editable outline)"]
  P2P --> PV["PosterStatic preview"]
  P2P -->|"Save PDF"| PW["printPosterWindow.ts"]
  P2P -->|"Download .postr"| EX["exportPostr"]
  BP -->|"warnings[]"| P2P
  FC["figureCheck.ts"] -->|"legibility warnings"| P2P
```

#### `pages/PaperToPoster.tsx` — pipeline host — route /paper-to-poster (chat + outline + preview + downloads)

(Inventory note: this page was covered by two slices — the pages slice and the export+manuscript slice. Entries merged below; where line refs differed between slices both are noted.)

**Elements**
- [ ] `<ChatPane>` — interview chat (text input, chips, .docx upload) — `PaperToPoster.tsx:293-301` — internals below; handlers `handleManuscriptText`/`handleDocxFile` here
- [ ] `<ChartPanel onClose>` — inline chart chooser (Q2 branch) — `PaperToPoster.tsx:309-314`
- [ ] `Try drafting again` — button — `PaperToPoster.tsx:324-330` — retries `condense()` (LLM call via `requestCondense`); shown only in condense-error phase
- [ ] `<OutlineCard onEdit>` — editable outline — `PaperToPoster.tsx:334-338`
- [ ] `Save PDF` — button — `PaperToPoster.tsx:344-350` — `handleSavePdf` → `openPosterPrintWindow` (print dialog flow)
- [ ] `Download .postr` — button — `PaperToPoster.tsx:351-357` — `exportPostr(poster.doc)` → downloads `{slug}.postr`
- [ ] `aria-label="Interview"` on chat section — `PaperToPoster.tsx:290-291`
- [ ] `aria-label="Poster preview"` on preview section — `PaperToPoster.tsx:320-321`
- [ ] `aria-label="Figure legibility warnings"` on warning list — `PaperToPoster.tsx:367-368`

**Copy**
- [ ] "From paper to poster" — h1 (must match routes.json) — `PaperToPoster.tsx:279`
- [ ] "Paste your manuscript, answer a few short questions, download a poster draft — a structured first pass you can print or refine in the editor." — lede/intro paragraph — `PaperToPoster.tsx:281-285`
- [ ] `That looks shorter than a manuscript — paste the full text (or upload the .docx) and I will take it from there.` — chat message (<50 words paste) — `PaperToPoster.tsx:86-87`
- [ ] `That file is too large. Export a lighter copy from Word, or paste the text instead.` — chat message (docx too_large) — `PaperToPoster.tsx:107-108`
- [ ] `Something went wrong reading that file. Try exporting it again from Word, or paste the text instead.` — chat message (docx parse_failed/empty) — `PaperToPoster.tsx:108-109`
- [ ] `You have reached the daily drafting limit — try again later.` — chat message (condense 429) — `PaperToPoster.tsx:141`
- [ ] `Something went wrong drafting your poster text. You can try again, or use Send Feedback if it keeps happening.` — chat message (condense failure) — `PaperToPoster.tsx:142`
- [ ] `Your browser blocked the print window — allow popups for this site and try again.` — chat message (popup blocked) — `PaperToPoster.tsx:227`
- [ ] `Something went wrong preparing the file. Try again, or use Send Feedback if it keeps happening.` — chat message (.postr export failure) — `PaperToPoster.tsx:253`
- [ ] `Reading your manuscript…` — busy string (docx ingest) — `PaperToPoster.tsx:262-263`
- [ ] `Drafting your poster text…` — busy string (condense) — `PaperToPoster.tsx:265-266`
- [ ] `Drafting your poster text…` — BusyIndicator label (empty preview pane) — `PaperToPoster.tsx:410-411`
- [ ] `This usually takes a few seconds.` — BusyIndicator hint — `PaperToPoster.tsx:412-414`
- [ ] `Your poster preview appears here once the questions are done.` — empty-state text — `PaperToPoster.tsx:416`
- [ ] `The .postr file opens in the editor for full control.` — helper text next to download buttons — `PaperToPoster.tsx:358-360`
- [ ] `Pinned section` — descriptor for pinned outline entries — `PaperToPoster.tsx:463`
- [ ] `Untitled section` — cut-list fallback heading — `PaperToPoster.tsx:487`
- [ ] `Little overlap with your main message` — cut-list fallback reason — `PaperToPoster.tsx:488`
- [ ] Dynamic `{warning}` list from `buildPosterDoc` — `PaperToPoster.tsx:377-383`
- [ ] Figure-legibility warning items are dynamic `{check.message}` from `figureCheck` (below) — `PaperToPoster.tsx:367-374`

**Graphics** — none directly; `<PosterStatic>` canvas preview render site `PaperToPoster.tsx:398`; `BusyIndicator` reused from components/ (§6.13).

#### `manuscript/audiencePresets.ts` — deterministic Q3-"Other" audience keyword matching

**Copy** (preset labels echoed back in the chat as `Got it — {label}.`; render site interviewer.ts:521)
- [ ] `Children` — preset label — `audiencePresets.ts:39`
- [ ] `Adolescents` — preset label — `audiencePresets.ts:55`
- [ ] `Undergraduates` — preset label — `audiencePresets.ts:71`
- [ ] `Clinicians` — preset label — `audiencePresets.ts:88`
- [ ] `Policymakers` — preset label — `audiencePresets.ts:112`
- [ ] `Industry` — preset label — `audiencePresets.ts:132`
- [ ] `General public` — preset label — `audiencePresets.ts:153`
- [ ] `Specialists in my subfield` — preset label — `audiencePresets.ts:178`
- [ ] `General researchers in my field` — preset label — `audiencePresets.ts:195`

#### `manuscript/buildDocumentModel.ts` — shared IngestItem[] → DocumentModel builder

No UI — logic only.

#### `manuscript/buildPoster.ts` — condensed narrative → PosterDoc (fixed 3-column 48×36 layout)

**Copy** (warnings surfaced in the yellow warning list on PaperToPoster)
- [ ] `Not enough room for the "{heading}" panel — it was left off. Open the poster in the editor to rearrange.` — warning — `buildPoster.ts:96`
- [ ] `The "{heading}" panel was clipped to fit — trim its text or rearrange in the editor.` — warning — `buildPoster.ts:118`
- [ ] `No room for the main figure next to the findings — add it in the editor.` — warning — `buildPoster.ts:226`
- [ ] `Only your highest-impact figure fit on the poster — {n} other {figure was|figures were} left out. Open it in the editor to add them.` — warning — `buildPoster.ts:238-240`
- [ ] `References trimmed to the 5 most relevant — the full list stays in your manuscript.` — warning — `buildPoster.ts:277`
- [ ] `No room for the reference list — add it in the editor.` — warning — `buildPoster.ts:293`
- [ ] `Untitled poster` — fallback title block content — `buildPoster.ts:155`

#### `manuscript/condenseClient.ts` — client for POST /api/narrative/condense (the one LLM call)

No UI — logic only. Failures map to `CondenseError('rate_limited'|'failed')`; user copy lives in PaperToPoster.tsx:141-142. API: `POST /api/narrative/condense` (condenseClient.ts:40).

#### `manuscript/coreRelevance.ts` — deterministic core-message relevance scoring

**Copy** (one-phrase reasons; render sites: OutlineCard entry reason via PaperToPoster entriesFrom, "Left off" cuts list)
- [ ] `This is your main message` — reason (core override) — `coreRelevance.ts:322`
- [ ] `You chose this to lead` — reason (user-ranking override) — `coreRelevance.ts:323`
- [ ] `You asked to keep this` — reason (pinned override) — `coreRelevance.ts:324`
- [ ] `Credits — rarely earns poster space` — reason (tier-4 acknowledgements) — `coreRelevance.ts:330`
- [ ] `Supplementary detail` — reason (tier-4 appendix) — `coreRelevance.ts:331`
- [ ] `Background reading, not your finding` — reason (tier-4 literature-review) — `coreRelevance.ts:332`
- [ ] `Little overlap with your main message` — reason (tier-4 default) — `coreRelevance.ts:333`
- [ ] `Shares the numbers behind your point` — reason (numbers signal dominant) — `coreRelevance.ts:335`
- [ ] `Direct evidence for your main message` — reason (tier 2) — `coreRelevance.ts:336`
- [ ] `Context readers need to trust the result` — reason (kind signal dominant) — `coreRelevance.ts:337`
- [ ] `Related to your main message` — reason (fallback) — `coreRelevance.ts:338`

#### `manuscript/docxIngest.ts` — .docx → DocumentModel via mammoth (dynamic import)

No UI — logic only. Error codes `docx_ingest_too_large|parse_failed|empty` (docxIngest.ts:24) are mapped to chat copy in PaperToPoster.tsx:106-109.

#### `manuscript/figureCheck.ts` — figure legibility (effective-DPI) gate

**Copy** (messages render in the orange warning list next to the download buttons, PaperToPoster.tsx:366-375; 'pass' is filtered out and never shown)
- [ ] `Your figure is sharp enough to print at this size.` — pass message (suppressed in UI) — `figureCheck.ts:90`
- [ ] `Your figure prints at about {dpi} DPI at this size — readable, but soft up close. Export it larger from your plotting software for a crisper result.` — warn message — `figureCheck.ts:92`
- [ ] `Your figure prints at about {dpi} DPI at this size, which will look blurry and its axis labels may be unreadable. Export it at a higher resolution and swap it in the editor.` — fail message — `figureCheck.ts:94`
- [ ] `We could not measure your figure’s resolution — check it looks sharp before printing.` — unknown message (note curly `’`) — `figureCheck.ts:96`

#### `manuscript/interviewer.ts` — the scripted interview state machine (the entire chat script)

**Elements** (chips — rendered as buttons in ChatPane.tsx:104-121; ids in parens)
- [ ] `A plot` — chip (`plot`) — `interviewer.ts:98` — sets resultDisplay=plot, opens ChartPanel
- [ ] `A table` — chip (`table`) — `interviewer.ts:99` — sets resultDisplay=table
- [ ] `{i+1}. {finding text, truncated to 90 chars}` — dynamic finding chips — `interviewer.ts:246-249` — sets finding ranking override
- [ ] `Keep this order` — chip (`keep-order`) — `interviewer.ts:250` — declines to reorder findings
- [ ] `Specialists in my subfield` — chip (`specialists`) — `interviewer.ts:113`
- [ ] `General researchers in my field` — chip (`general`), hint `Conference or department talk` — `interviewer.ts:114-118`
- [ ] `Other` — chip (`audience-other`) — `interviewer.ts:119` — goes to free-text audience step
- [ ] `Back to the options` — chip (`audience-back`) — `interviewer.ts:261` — returns to Q3 chips
- [ ] `Course requirement` — chip (`requirement`) — `interviewer.ts:133`
- [ ] `One-time presentation` — chip (`one-time`), hint `Present it once, no follow-up` — `interviewer.ts:134`
- [ ] `Committee meeting` — chip (`committee`) — `interviewer.ts:135`
- [ ] `Lab presentation` — chip (`lab-meeting`) — `interviewer.ts:136`
- [ ] `Getting feedback` — chip (`feedback`), hint `You want people to push back` — `interviewer.ts:137`
- [ ] `Finding collaborators` — chip (`collaborators`) — `interviewer.ts:138`
- [ ] `Job market` — chip (`job-market`) — `interviewer.ts:139`
- [ ] `Keeping: {heading}` / `Add: {heading}` — dynamic Q5 toggle chips, hint = section reason — `interviewer.ts:272-278` — toggles a pinned section
- [ ] `Looks right` — chip (`sections-done`) — `interviewer.ts:279` — confirms Q5 selection
- [ ] `No limit` — chip (`req-none`) — `interviewer.ts:284`
- [ ] `5 minutes` — chip (`req-5`) — `interviewer.ts:285`
- [ ] `10 minutes` — chip (`req-10`) — `interviewer.ts:286`
- [ ] `15 minutes` — chip (`req-15`) — `interviewer.ts:287`

**Copy** (every interviewer message, in script order)
- [ ] `Paste your manuscript below, or drop a .docx — I will read it and ask a few short questions about what to emphasise.` — opening message — `interviewer.ts:187`
- [ ] `Got it — {wordCount} words, {figureCount} figure{s}, {findingCount} finding{s} detected.` — ingest summary — `interviewer.ts:213`
- [ ] `What's the one thing someone should remember from your poster? One sentence, up to 25 words.` — Q1 — `interviewer.ts:231`
- [ ] `That's {words} words — can you get it under 25? The takeaway works hardest when it fits in one breath.` — Q1 over-length retry — `interviewer.ts:418`
- [ ] `How should your key results appear — as a table, or as a plot?` — Q2a — `interviewer.ts:301`
- [ ] `A plot usually condenses results better than a table on a poster.` — Q2a follow-up — `interviewer.ts:302`
- [ ] `I have opened the chart builder beside this chat — it walks you through picking the right figure.` — Q2a plot branch note — `interviewer.ts:446`
- [ ] `Which result leads? Pick one, or keep the order I found.` — Q2b — `interviewer.ts:313`
- [ ] `Who's reading this poster?` — Q3 — `interviewer.ts:318`
- [ ] `Who are they? A few words is enough.` — Q3-other — `interviewer.ts:324`
- [ ] `Noted — writing for {typed text}.` — Q3-other custom audience ack — `interviewer.ts:520`
- [ ] `Got it — {preset label}.` — Q3-other preset match ack — `interviewer.ts:521`
- [ ] `What's the poster for?` — Q4 — `interviewer.ts:329`
- [ ] `Beyond the main sections, these look closest to your point: {headings, comma-joined}. Add or remove anything, then confirm.` — Q5 with suggestions — `interviewer.ts:367`
- [ ] `Beyond the main sections, nothing else looks essential. Add anything you need, then confirm.` — Q5 without suggestions — `interviewer.ts:368`
- [ ] `2 extra sections is the most the poster can hold — drop one first, or confirm what you have.` — Q5 pin cap — `interviewer.ts:571`
- [ ] `Any limit on the presentation — a number of slides, or a time slot? Pick one or type it.` — Q6 — `interviewer.ts:375`
- [ ] `I could not read a number there — try "10 minutes" or "12 slides", or tap No limit.` — Q6 unparseable retry — `interviewer.ts:616`
- [ ] `Here is the outline I will build from — each panel shows which section it came from. Edit anything that reads wrong, then build your poster.` — outline handoff — `interviewer.ts:406`
- [ ] `I can help with your poster's structure — shall we keep going?` — bounded off-script reply (`OFF_SCRIPT_REPLY`) — `interviewer.ts:93-94`

**Copy** (user-echo bubbles composed by the machine — appear as user turns)
- [ ] `Keeping: {kept headings}` / `Nothing extra` — Q5 confirm echo — `interviewer.ts:547`
- [ ] `Drop: {heading}` / `Add: {heading}` — Q5 toggle echoes — `interviewer.ts:564,570,575`
- [ ] `{minutes} minutes` — Q6 chip echo — `interviewer.ts:597`
- [ ] `Back to the options` — audience-back echo — `interviewer.ts:665`

#### `manuscript/mapper.ts` — deterministic narrative mapper (roles, findings, cuts, warnings)

**Copy** (warnings — pushed into the chat transcript via ingestManuscript, interviewer.ts:226-228)
- [ ] `Background dropped — your title already carries the hook.` — warning — `mapper.ts:443`
- [ ] `No explicit research question found. A poster without a question is the most common structural failure — the outline lets you write one in.` — warning — `mapper.ts:470`
- [ ] `No quantitative findings detected in the Results section — the Key Findings panel will need your input.` — warning — `mapper.ts:520`
- [ ] `No discussion or conclusion found for the take-home message.` — warning — `mapper.ts:546`
- [ ] `Working from your title and abstract for now — your answer below will sharpen what gets kept.` — warning (derived core) — `mapper.ts:698`

**Copy** (role reasons — OutlineCard reason lines)
- [ ] `This is your main message` — core role reason — `mapper.ts:389`
- [ ] `Sets up why your point matters` — hook floor reason — `mapper.ts:429`
- [ ] `Every poster needs its question` — question floor reason — `mapper.ts:430`
- [ ] `Context readers need to trust the result` — methods floor reason — `mapper.ts:431`
- [ ] `The evidence for your main message` — keyResult floor reason — `mapper.ts:432`
- [ ] `This is your main message` — takeaway floor reason — `mapper.ts:433`

**Copy** (cut-kind reasons after blocklist penalty — "Left off" list)
- [ ] `Credits — rarely earns poster space` — acknowledgements — `mapper.ts:651`
- [ ] `Supplementary detail` — appendix — `mapper.ts:653`
- [ ] `Background reading, not your finding` — literature-review — `mapper.ts:655`
- [ ] `Caveats — kept only if they bound your claim` — limitations — `mapper.ts:657`
- [ ] `Little overlap with your main message` — default — `mapper.ts:659`

**Copy** (misc fallbacks)
- [ ] `Abstract` — source-heading label for abstract-sourced roles — `mapper.ts:450,480,553`
- [ ] `Additional Notes` — fallback heading for a pinned section with empty heading — `mapper.ts:725`
- [ ] `You asked to keep this` — pinned-section fallback reason — `mapper.ts:730`

#### `manuscript/parseManuscriptText.ts` — pasted-text ingest

No UI — logic only.

#### `manuscript/requirements.ts` — Q6 slides↔minutes derivation

**Copy** (echoed into the transcript via applyRequirements, interviewer.ts:623)
- [ ] `No limit noted — I will aim for a standard poster.` — describeRequirements none-branch — `requirements.ts:93`
- [ ] `{n} minute{s} is about {m} slide{s}, at a minute each. I will keep the poster to that much content.` — duration branch — `requirements.ts:98`
- [ ] `{m} slide{s} is about {n} minute{s}, at a minute each. I will keep the poster to that much content.` — slides branch — `requirements.ts:99`

#### `manuscript/rubric.ts` — the five-role poster spine as data (budgets, headings, descriptors)

**Copy** (displayHeading/descriptor render on the OutlineCard via PaperToPoster entriesFrom:445-446 and as poster panel headings via buildPoster)
- [ ] `Background` — hook displayHeading — `rubric.ts:36`
- [ ] `Why anyone should care` — hook descriptor — `rubric.ts:37`
- [ ] `Research Question` — question displayHeading — `rubric.ts:42`
- [ ] `The actual question or hypothesis` — question descriptor — `rubric.ts:43`
- [ ] `Methods` — methods displayHeading — `rubric.ts:48`
- [ ] `Only what is needed to trust the result` — methods descriptor — `rubric.ts:49`
- [ ] `Key Findings` — keyResult displayHeading — `rubric.ts:54`
- [ ] `Figure-led, 1-3 findings max` — keyResult descriptor — `rubric.ts:55`
- [ ] `Take-Home Message` — takeaway displayHeading — `rubric.ts:60`
- [ ] `What changes now` — takeaway descriptor — `rubric.ts:61`

#### `manuscript/sectionLexicon.ts` — heading → SectionKind classifier

No UI — logic only.

#### `manuscript/sectionRelevance.ts` — Q5 section ranking (derive-then-adjust)

**Copy** (reason strings — render as Q5 chip hints, interviewer.ts:277)
- [ ] `Its heading matches your main point` — reason — `sectionRelevance.ts:205`
- [ ] `Closely tied to your key result` — reason — `sectionRelevance.ts:206`
- [ ] `Shares wording with your takeaway` — reason — `sectionRelevance.ts:207`
- [ ] `Limitations — often expected in your field` — reason — `sectionRelevance.ts:208`
- [ ] `Background reading — usually cut` — reason — `sectionRelevance.ts:209`
- [ ] `Supplementary — usually cut` — reason — `sectionRelevance.ts:210`
- [ ] `Credits — usually a small footer` — reason — `sectionRelevance.ts:211`
- [ ] `Loosely related to your main point` — reason — `sectionRelevance.ts:212`
- [ ] `Untitled section` — fallback heading — `sectionRelevance.ts:248`

#### `manuscript/tableExtract.ts` — offers manuscript tables to the chart chooser

**Copy** (render in ChartPanel's offer list, ChartPanel.tsx:123-126)
- [ ] `{caption, truncated to 60 chars with …}` — table label — `tableExtract.ts:58`
- [ ] `Table {index+1}` — fallback label — `tableExtract.ts:60`
- [ ] `{rows} rows × {cols} columns` — summary line — `tableExtract.ts:95`

#### `manuscript/ui/ChatPane.tsx` — chat transcript, chip row, .docx upload, text input (presentational)

**Elements**
- [ ] Chip buttons — button — `ChatPane.tsx:105-120` — calls `onChip(chip.id)`; labels/hints from interviewer.ts chip constants (see above); rendered only when `chips.length > 0 && !busy`
- [ ] file input (`accept=".docx"`, visually hidden) — input — `ChatPane.tsx:128-138` — calls `onDocxFile(file)`; only on the manuscript step
- [ ] `Upload a .docx` — button — `ChatPane.tsx:139-146` — clicks the hidden file input; only on manuscript step
- [ ] message textarea — textarea — `ChatPane.tsx:150-168` — local draft state; Enter sends (not on manuscript step; Shift+Enter = newline)
- [ ] `Read it` (manuscript step) / `Send` (other steps) — button — `ChatPane.tsx:169-176` — calls `onSubmitText(text)`; disabled while busy or draft empty

**Copy**
- [ ] `Paste your manuscript here…` — textarea placeholder (manuscript step) — `ChatPane.tsx:18`
- [ ] `e.g. school nurses, policymakers…` — textarea placeholder (q3-audience-other) — `ChatPane.tsx:20`
- [ ] `e.g. 10 minutes, or 12 slides` — textarea placeholder (q6-requirements) — `ChatPane.tsx:22`
- [ ] `Type your answer…` — textarea placeholder (default) — `ChatPane.tsx:24`
- [ ] `{busy}` string prop — busy bubble text, e.g. "Reading your manuscript…" / "Drafting your poster text…" (values from PaperToPoster.tsx:263-265) — `ChatPane.tsx:97`
- [ ] `aria-live="polite"` on transcript container — `ChatPane.tsx:73`

**Graphics**
- [ ] busy dot — `span.postr-busy-dot` (CSS-animated dot, `aria-hidden`) — css — `ChatPane.tsx:96` — busy bubble in transcript

#### `manuscript/ui/ChartPanel.tsx` — Q2 plot-branch side panel hosting the ChartChooser inline

**Elements**
- [ ] `Open the full tool` — link (`<a href="/chart-chooser" target="_blank">`) — `ChartPanel.tsx:88-95` — opens /chart-chooser in a new tab (dormant with the manuscript pipeline; while the standalone picker is also deactivated that URL lands on `/`)
- [ ] `Close` — button, `aria-label="Close chart builder"` — `ChartPanel.tsx:96-103` — calls `onClose()` (closes panel via closeChartPanel)
- [ ] `{table.label}` + `{table.summary}` — dynamic per-extracted-table buttons — `ChartPanel.tsx:117-127` — picks that manuscript table as chart data
- [ ] `Use different data` — button — `ChartPanel.tsx:129-135` — dismisses the table offer, falls back to chooser's own ingest
- [ ] `<ChartChooser layout="panel" actions={[]}>` — embedded component (its internal elements belong to §6.10) — `ChartPanel.tsx:140-146`

**Copy**
- [ ] `Build your figure` — panel heading — `ChartPanel.tsx:82`
- [ ] `A plot usually reads better than a table at three feet.` — panel subheading — `ChartPanel.tsx:84`
- [ ] `I found a table in your manuscript. Use it?` — offer text (1 table) — `ChartPanel.tsx:112`
- [ ] `I found {n} tables in your manuscript. Use one?` — offer text (n tables) — `ChartPanel.tsx:113`
- [ ] `aria-label="Chart builder"` on the aside — `ChartPanel.tsx:77`

#### `manuscript/ui/OutlineCard.tsx` — the editable outline checkpoint (five panels + pins + cuts)

**Elements**
- [ ] per-entry textarea — textarea — `OutlineCard.tsx:115-125` — calls `onEdit(entry.key, value)`; placeholder only when entry.missing

**Copy**
- [ ] `Poster outline` — card eyebrow heading — `OutlineCard.tsx:48`
- [ ] `Left off` — cuts section label — `OutlineCard.tsx:58`
- [ ] `{cut.heading} — {cut.reason}` — cut list item — `OutlineCard.tsx:63`
- [ ] `from {provenance}` — provenance line per entry — `OutlineCard.tsx:91`
- [ ] `shortened to fit` — badge (truncated entries) — `OutlineCard.tsx:96`
- [ ] `core` — badge (tier-1 entry) — `OutlineCard.tsx:101`
- [ ] `needs your input` — badge (missing entries) — `OutlineCard.tsx:106`
- [ ] `Write the {heading, lowercased} here — {descriptor, lowercased}.` — missing-entry textarea placeholder — `OutlineCard.tsx:120`
- [ ] `{words}/{budgetWords} words` — word counter under each textarea — `OutlineCard.tsx:129`
- [ ] ` — over budget, the poster will clip this` — over-budget suffix — `OutlineCard.tsx:130`

#### `manuscript/ui/PosterStatic.tsx` — read-only natural-size PosterDoc renderer (preview + print source)

**Copy**
- [ ] `Figure {n}. ` — bold auto-number caption prefix — `PosterStatic.tsx:186`
- [ ] `Figure` — fallback img alt text (when no caption) — `PosterStatic.tsx:168`

**Graphics**
- [ ] `<img src={block.imageSrc}>` — user figure images — img — `PosterStatic.tsx:166-175` — inside image blocks

#### `manuscript/ui/printPosterWindow.ts` — lean print-window shell for the standalone page

**Copy**
- [ ] `{title} — Print` — popup `<title>` — `printPosterWindow.ts:45`
- [ ] (No toolbar in this variant — auto-opens `window.print()` once fonts load; no buttons.)

---

### 6.16 Manuscript → Slides — DEACTIVATED 2026-09-10 (not deleted)

> **DEACTIVATED 2026-09-10 — not deleted.** `/paper-to-slides` and its aliases `/paper-to-present` / `/paper-to-presentation` redirect to `/` (`routes.tsx` header has the restore recipe). The lazy import is gone; the static SEO record was deleted; vercel.json now rewrites `/paper-to-slides` → `/` with `X-Robots-Tag: noindex` and the alias 308s point at `/`; the header/footer entries were removed; the three `/api/narrative/*` deck endpoints are mounted only behind `FEATURE_MANUSCRIPT`. `pages/PaperToSlides.tsx`, `manuscript/slides/*`, `manuscript/deck/*`, `export/deck/*`, `export/pdf/deckPdf.ts` and `export/pptx/deckWriter.ts` remain on disk and unit-tested. The inventory below is the pre-deactivation state.

The `/paper-to-slides` standalone pipeline: a chat wizard that walks 6 steps (Constraints → Star finding → Figures & tables → Narrative → Visuals & notes → Tweaks) to turn a manuscript into an ordered slide deck. Phase 1 builds a plain deck — LLM ranked-findings extraction via `POST /api/narrative/extract-findings`, a deterministic talk arc through `buildDeck`, a hard ≤30-word-per-slide gate, and speaker notes drawn (with provenance) from the paper. Phase 2 is an automatic design pass: Arm P (`POST /api/narrative/style-deck`) picks a device + positioned elements per slide and Arm T (`POST /api/narrative/theme`) returns a field-appropriate theme + 4 palettes; the two merge through the pure `applyTheme` into one shared `StyledSlideDeck` that feeds the PPTX writer, the client-side PDF writer, and the live preview — the `vibe` field re-runs Arm T alone to re-theme, PPTX-only utility slides (palette + icon library + 5 layout templates) are appended on export, and a count-mismatched styled response degrades gracefully to the plain deck. `pages/PaperToSlides.tsx` is the page shell host and `SlidesWizard.tsx` owns the whole flow (state, auto-design-pass effect, build/vibe/export handlers, the aligned-styled-deck trust guard). Monetization split: the polish is free to both formats (PDF *and* the styled preview), and only the editable `.pptx` is paid (spec §6).

```mermaid
flowchart LR
  P2S["PaperToSlides /paper-to-slides"] --> SW["SlidesWizard (flow owner)"]
  SW --> STEPS["6 steps: Constraints · Star · Figures · Narrative · Visuals+Notes · Tweaks"]
  STEPS -->|"runExtraction"| EF["extractFindings → POST /api/narrative/extract-findings"]
  EF --> BD["buildDeck → SlideDeck"]
  BD --> SSD["StyledSlideDeck (shared)"]
  SW -->|"runDesignPass"| SD["styleDeck → POST /api/narrative/style-deck (Arm P)"]
  SW -->|"runDesignPass"| TG["themeGen → POST /api/narrative/theme (Arm T)"]
  SD --> AT["applyTheme"]
  TG --> AT
  AT --> SSD
  SSD --> SV["SlideViewer preview"]
  SV --> VF["VibeField → re-run Arm T only"]
  VF --> AT
  SSD --> ED["ExportDrawer"]
  ED -->|"PDF (free)"| PDF["exportStyledDeckPdf"]
  ED -->|"PPTX (paid)"| PPTX["exportStyledDeckWithUtilitySlides"]
```

#### `apps/web/src/pages/PaperToSlides.tsx` — public page shell (header + crawler H1/intro + footer) around `<SlidesWizard/>`, lazy-loaded

**Elements**
- [ ] `<main>` page root — layout container — `PaperToSlides.tsx:28`
- [ ] `<PublicHeader />` — shared marketing header — `PaperToSlides.tsx:29`
- [ ] `<h1>` "From paper to slides" — page heading (must match routes.json `/paper-to-slides`.h1) — `PaperToSlides.tsx:35`
- [ ] `<SlidesWizard />` — the whole wizard flow — `PaperToSlides.tsx:43`
- [ ] `<PublicFooter />` — shared marketing footer — `PaperToSlides.tsx:46`

**Copy**
- [ ] "From paper to slides" — H1 (crawler-visible; mirrors routes.json injected string) — `PaperToSlides.tsx:35`
- [ ] "Paste your manuscript, answer a few short questions, and build an ordered slide deck — one finding per slide, with speaker notes drawn from your paper. Download a free PDF, or an editable PowerPoint." — lede/intro paragraph — `PaperToSlides.tsx:36-40`

**Graphics** — none directly; document meta (title/description) set via `useDocumentMeta(STATIC_ROUTE_META['/paper-to-slides'])` — `PaperToSlides.tsx:25`.

#### `apps/web/src/routes.tsx` — /paper-to-slides route + canonical-slug redirects (DEACTIVATED 2026-09-10)

No UI — logic only. **Now:** `/paper-to-slides`, `/paper-to-present` and `/paper-to-presentation` each render `<Navigate to="/" replace />`; the `PaperToSlides` lazy import is removed so the wizard/pptx chunk leaves the build. **Before:** lazy-imported `PaperToSlides` and mounted it at `/paper-to-slides`, with the two aliases funnelling to it via `<Navigate to="/paper-to-slides" replace />`. The header comment carries the restore recipe.

#### `apps/web/src/manuscript/slides/SlidesWizard.tsx` — wizard shell: owns all flow state, the auto-design-pass effect, build/vibe/export handlers, and the styled-deck alignment guard

**Elements**
- [ ] `<StepBar>` — left step spine (foldable cards), `onToggle` sets active + toggles open — `SlidesWizard.tsx:353-361`
- [ ] `<section aria-label="Slide deck">` — main column container — `SlidesWizard.tsx:363-366`
- [ ] `<ProgressBar>` — top progress indicator (`current`/`total`/`label`) — `SlidesWizard.tsx:368-372`
- [ ] `<WizardStepBody>` — active step body / SlideViewer, wired to all handlers — `SlidesWizard.tsx:388-412`
- [ ] `<ExportDrawer>` — bottom drawer, `exportReady={Boolean(alignedStyledDeck)}`, `onExportPdf`/`onExportPptx` — `SlidesWizard.tsx:415-422`

**Copy**
- [ ] "PDF export is free." — Turn-1 tip (bold span) — `SlidesWizard.tsx:376`
- [ ] "PowerPoint (.pptx) export is paid." — Turn-1 tip (continuation) — `SlidesWizard.tsx:376-378`
- [ ] "Your manuscript is never stored on our servers, and is never used to train AI." — persistent privacy line — `SlidesWizard.tsx:382-383`

**Graphics** — none directly; slide thumbnails/preview and vibe UI live in `<SlideViewer>` (via `WizardStepBody`).

Logic notes (this file owns the flow):
- Wizard state: `activeStep`/`openSteps`, `constraints`, `docModel`, `findings`/`starIndex`, `builtDeck`, `styledDeck`/`palettes`/`vibe`, `designLoading`/`designError`, `exportOpen` — `SlidesWizard.tsx:96-130`.
- `runExtraction` — parses manuscript (cached `.docx` model or `parseConstraints`), calls `extractRankedFindings` (or `testHooks.extractClient`), advances to `starFinding` — `SlidesWizard.tsx:168-192`.
- `buildFromFindings` — promotes star to front, `deriveDeckInput` → `buildDeck`, resets prior styled state, advances to `narrative`, then fires `runDesignPass` — `SlidesWizard.tsx:195-236`.
- `runDesignPass` — Phase-2 auto design pass: `styleDeck` (Arm P) + `generateTheme` (Arm T) in `Promise.all`, `applyTheme` merges into one `StyledSlideDeck`; `designPassSeq` ref guards stale responses; failure keeps last-good styled deck (viewer degrades to plain) — `SlidesWizard.tsx:244-272`.
- `handleVibeSubmit` — re-runs `generateTheme(topic, vibe)` and re-`applyTheme`s to the EXISTING styled structure only (Arm P never re-runs); no-op if no styled deck — `SlidesWizard.tsx:278-296`.
- `alignedStyledDeck` trust guard — `styledDeck && styledDeck.slides.length === deck.slides.length ? styledDeck : null`; gates preview, vibe re-theme, AND export together so a count-mismatched styled response can never be exported when the viewer fell back to plain — `SlidesWizard.tsx:140-141`, consumed at `326-345`, `419`.
- `handleExportPptx` — `exportStyledDeckWithUtilitySlides(alignedStyledDeck, palettes)` → downloads `presentation.pptx`; guarded on `alignedStyledDeck` — `SlidesWizard.tsx:326-336`.
- `handleExportPdf` — `exportStyledDeckPdf(alignedStyledDeck)` → downloads `presentation.pdf` (omits pptx-only utility slides); guarded on `alignedStyledDeck` — `SlidesWizard.tsx:341-345`.

#### `apps/web/src/manuscript/slides/WizardStepBody.tsx` — main-column step switch; renders Constraints/StarFinding live, later steps as stubbed notes above the live `SlideViewer`

**Elements**
- [ ] `<ConstraintsStep>` — constraints step (paste/.docx, duration, format) — `WizardStepBody.tsx:84-89`
- [ ] "Find the key findings" `<button>` — runs extraction; disabled until manuscript text present — `WizardStepBody.tsx:90-97`
- [ ] `<StarFindingStep>` — ranked-findings picker — `WizardStepBody.tsx:105-112`
- [ ] "Build the deck" `<button>` — builds deck from findings; shown once findings exist and not loading — `WizardStepBody.tsx:113-121`
- [ ] `<SlideViewer>` — live deck preview + styled stage + vibe field — `WizardStepBody.tsx:135-145`

**Copy**
- [ ] "Find the key findings" — extraction trigger button label — `WizardStepBody.tsx:96`
- [ ] "Build the deck" — deck-build button label — `WizardStepBody.tsx:120`
- [ ] "The narrative arc is derived from your paper automatically. Editing the gap and resolution comes next." — `narrative` stub note — `WizardStepBody.tsx:51-52`
- [ ] "Figure and table selection is coming next." — `figures` stub note — `WizardStepBody.tsx:53`
- [ ] "Speaker notes are drawn from your paper. Visual styling comes next." — `visualsNotes` stub note — `WizardStepBody.tsx:54-55`
- [ ] "Per-slide tweaks are coming next." — `tweaks` stub note — `WizardStepBody.tsx:56`

**Graphics** — none directly; preview thumbnails render inside `<SlideViewer>`.

#### `apps/web/src/manuscript/slides/StepBar.tsx` — left step spine: one foldable card per step, documenting each step's collected input

**Elements**
- [ ] `<aside aria-label="Wizard steps">` — step-bar container — `StepBar.tsx:48-51`
- [ ] per-step `<div data-motion-card>` — card, accent-highlighted when active — `StepBar.tsx:59-67`
- [ ] header `<button>` (`aria-expanded`, `aria-current="step"`) — navigates/toggles the step — `StepBar.tsx:68-90`
- [ ] `<StepChip>` — numbered chip (ordinal, or ✓ when complete/active accent) — `StepBar.tsx:75`, def `126-159`
- [ ] `▸` disclosure caret (`aria-hidden`, rotates 90° when open) — `StepBar.tsx:83-89`
- [ ] open body `<div data-step-body data-active>` — lists input `<dl>` k/v rows — `StepBar.tsx:92-117`

**Copy**
- [ ] "Nothing recorded yet." — empty-state when a step has no input rows — `StepBar.tsx:99-100`
- [ ] "▸" — disclosure caret glyph — `StepBar.tsx:88`
- [ ] "✓" — completed-step chip glyph — `StepBar.tsx:143`

**Graphics** — none directly; chip/caret are text glyphs (✓, ▸); `data-motion-card`/`data-step-body` hooks drive GSAP entrances via the shell's `useWizardMotion`.

#### `apps/web/src/manuscript/slides/ProgressBar.tsx` — top progress indicator (label + count + filled track), one ARIA progressbar

**Elements**
- [ ] `<div role="progressbar">` (`aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-label`) — progress container — `ProgressBar.tsx:36-42`
- [ ] label `<span>` — current step label — `ProgressBar.tsx:45`
- [ ] count `<span>` — "{now} / {total}" — `ProgressBar.tsx:46-48`
- [ ] fill `<div>` — CSS width-transition track fill (`width: percent%`) — `ProgressBar.tsx:51-54`

**Copy**
- [ ] `Wizard progress — ${label}, step ${now} of ${total}` — progressbar `aria-label` template — `ProgressBar.tsx:41`
- [ ] `{now} / {total}` — visible step-count text — `ProgressBar.tsx:47`

**Graphics** — none directly; the fill is a styled `<div>` width transition, no SVG/icon.

#### `apps/web/src/manuscript/slides/stepConfig.ts` — authoritative ordered wizard step list, labels, and total

No UI — logic only. Exports `WIZARD_STEPS` (`['constraints','starFinding','figures','narrative','visualsNotes','tweaks']`, `stepConfig.ts:10-17`), the `StepId` type (`:19`), `STEP_TOTAL = WIZARD_STEPS.length` (`:22`), and `STEP_LABELS` (`:24-31`). Consumed by StepBar (render order + completion), ProgressBar (count), and SlidesWizard (active-index/labels). Note the on-screen spine order is constraints → star-finding → figures → narrative → visuals & notes → tweaks, but `buildFromFindings` advances directly to `narrative` after star-finding.

Label strings (Copy, `stepConfig.ts:25-30`):
- [ ] "Constraints" — `constraints` label — `stepConfig.ts:25`
- [ ] "Star finding" — `starFinding` label — `stepConfig.ts:26`
- [ ] "Figures & tables" — `figures` label — `stepConfig.ts:27`
- [ ] "Narrative" — `narrative` label — `stepConfig.ts:28`
- [ ] "Visuals & notes" — `visualsNotes` label — `stepConfig.ts:29`
- [ ] "Tweaks" — `tweaks` label — `stepConfig.ts:30`

#### `apps/web/src/manuscript/slides/ConstraintsStep.tsx` — wizard step 1: manuscript paste + .docx upload, talk length, aiming-for format

**Elements**
- [ ] Manuscript `<textarea id="p2s-manuscript">` — paste box — `ConstraintsStep.tsx:96-108`
- [ ] Hidden `<input type="file" accept=".docx">` — file picker — `ConstraintsStep.tsx:110-120`
- [ ] "Upload a .docx" trigger — button (opens file picker) — `ConstraintsStep.tsx:121-128`
- [ ] File-error `<p role="alert">` — error region — `ConstraintsStep.tsx:129-133`
- [ ] Talk length `<select id="p2s-duration">` — duration dropdown (options 5/10/15/20/30) — `ConstraintsStep.tsx:145-159`
- [ ] Format toggle buttons (pptx/pdf, `aria-pressed`) — segmented control — `ConstraintsStep.tsx:170-185`

**Copy**
- [ ] "Manuscript" — textarea label — `ConstraintsStep.tsx:94`
- [ ] "Paste your manuscript here…" — textarea placeholder — `ConstraintsStep.tsx:102`
- [ ] "Reading…" — busy button label — `ConstraintsStep.tsx:127`
- [ ] "Upload a .docx" — button label — `ConstraintsStep.tsx:127`
- [ ] "Something went wrong reading that file. Try pasting the text instead." — generic file-read error — `ConstraintsStep.tsx:81`
- [ ] "Talk length" — select label — `ConstraintsStep.tsx:143`
- [ ] "{m} minutes" — duration option label — `ConstraintsStep.tsx:156-157`
- [ ] "One slide per minute — {value.durationMinutes} content slides." — helper text — `ConstraintsStep.tsx:160-162`
- [ ] "Aiming for" — format group label — `ConstraintsStep.tsx:167`
- [ ] "PowerPoint" / "PDF" — format button labels — `ConstraintsStep.tsx:183`

**Graphics**
- none directly.

#### `apps/web/src/manuscript/slides/StarFindingStep.tsx` — wizard step 2: ranked finding cards, star selection, loading/error/empty branches

**Elements**
- [ ] Loading region `<div aria-live="polite">` with busy dot — busy state — `StarFindingStep.tsx:37-45`
- [ ] Error `<p role="alert">` — error region — `StarFindingStep.tsx:51-53`
- [ ] "Try again" retry button — button — `StarFindingStep.tsx:54-60`
- [ ] Empty-state `<p>` — empty region — `StarFindingStep.tsx:66-71`
- [ ] Finding card buttons (`aria-pressed={isStar}`) — selectable list — `StarFindingStep.tsx:84-110`

**Copy**
- [ ] "Finding the key findings in your results…" — loading message — `StarFindingStep.tsx:43`
- [ ] "Something went wrong. Please try again." — generic error — `StarFindingStep.tsx:52`
- [ ] "Try again" — retry button label — `StarFindingStep.tsx:59`
- [ ] "No clear findings were detected in the results. Check that the manuscript includes a results section, then try again." — empty state — `StarFindingStep.tsx:68-70`
- [ ] "Pick your star finding — it leads the talk. The rest follow in order." — instruction — `StarFindingStep.tsx:76-78`
- [ ] "Star" — star badge label — `StarFindingStep.tsx:100`
- [ ] `“{finding.sourceQuote}”` — verbatim source quote on card — `StarFindingStep.tsx:108`

**Graphics**
- [ ] `postr-busy-dot` span — CSS busy indicator — `StarFindingStep.tsx:42`

#### `apps/web/src/manuscript/slides/SlideViewer.tsx` — deck preview: thumbnail rail, plain/styled active stage, word-count gate, speaker notes w/ provenance, VibeField mount

**Elements**
- [ ] ThumbnailRail `<div role="tablist" aria-label="Slides">` — thumbnail rail — `SlideViewer.tsx:161-166`
- [ ] Thumbnail buttons (`role="tab"`, `aria-selected`, `aria-label={`Slide ${i+1}: ...`}`) — per-slide select — `SlideViewer.tsx:170-190`
- [ ] Design-loading region `<div aria-live="polite">` w/ busy dot — busy state — `SlideViewer.tsx:110-118`
- [ ] Design-error `<p role="alert">` — error region — `SlideViewer.tsx:119-123`
- [ ] StyledSlideStage `<div aria-label={`Slide ${index+1} preview (styled)`}>` — styled stage — `SlideViewer.tsx:269-274`
- [ ] SlideStage `<div aria-label={`Slide ${index+1} preview`}>` — plain stage — `SlideViewer.tsx:287-291`
- [ ] WordCount badge — N/30 word indicator — `SlideViewer.tsx:336-346`
- [ ] VibeField mount (gated on aligned styled deck) — re-theme input — `SlideViewer.tsx:141-145`
- [ ] SpeakerNotesStrip — speaker-notes list — `SlideViewer.tsx:349-372`

**Copy**
- [ ] "{i + 1} · {ROLE_LABEL}" — thumbnail role caption — `SlideViewer.tsx:184`
- [ ] ROLE_LABEL map: "Title", "Hook", "Question", "Methods", "Result", "Takeaway", "References" — role labels — `SlideViewer.tsx:55-63`
- [ ] "Styling your deck…" — design-loading message — `SlideViewer.tsx:116`
- [ ] "Something went wrong. Showing your deck unstyled for now." — design-error message — `SlideViewer.tsx:121`
- [ ] "Your slides will appear here once the deck is built." — empty stage — `SlideViewer.tsx:137`
- [ ] "{words}/{SLIDE_WORD_CAP} words" + " — trimmed to fit" (when cut) — word-count badge — `SlideViewer.tsx:344`
- [ ] "Evidence / figure" — figure placeholder — `SlideViewer.tsx:328`
- [ ] "Speaker notes" — notes heading — `SlideViewer.tsx:353`
- [ ] "No notes for this slide." — empty notes — `SlideViewer.tsx:356`
- [ ] `{note.provenance}` — provenance tag on each note — `SlideViewer.tsx:364`

**Graphics**
- [ ] `postr-busy-dot` span — CSS busy indicator (design-loading) — `SlideViewer.tsx:115`
- [ ] StyledElementView — positioned styled elements (background full-bleed, shape rects, text) rendered at (x,y)-inch→percent — `SlideViewer.tsx:209-252`
- [ ] Dashed "Evidence / figure" framed region — figure-slot placeholder — `SlideViewer.tsx:326-330`

#### `apps/web/src/manuscript/slides/ExportDrawer.tsx` — upward-expanding export surface: free-PDF card + paid-PPTX card (monetization copy contract)

**Elements**
- [ ] Export toggle button (`aria-expanded={open}`) — drawer toggle — `ExportDrawer.tsx:61-82`
- [ ] Not-ready `<p role="status">` — styling-in-progress notice — `ExportDrawer.tsx:95-99`
- [ ] Free PDF ExportCard — free card — `ExportDrawer.tsx:102-127`
- [ ] "Download PDF" button (`disabled={!exportReady}`) — free CTA — `ExportDrawer.tsx:118-125`
- [ ] Paid PowerPoint ExportCard — paid card — `ExportDrawer.tsx:129-164`
- [ ] "Export PowerPoint (.pptx)" button (`disabled={!exportReady}`) — paid CTA — `ExportDrawer.tsx:154-161`

**Copy**
- [ ] "Export" — toggle label — `ExportDrawer.tsx:68`
- [ ] "{slideCount} slide{s}" — slide-count suffix — `ExportDrawer.tsx:71-72`
- [ ] "The polish is free." — promise (bold) — `ExportDrawer.tsx:89-91`
- [ ] "You never pay for beauty — you pay only for the editable file." — promise continuation — `ExportDrawer.tsx:92`
- [ ] "Styling your deck — export unlocks once it's done." — not-ready notice — `ExportDrawer.tsx:97`
- [ ] "Free" — PDF badge — `ExportDrawer.tsx:104`
- [ ] "PDF" — PDF card title — `ExportDrawer.tsx:106`
- [ ] "The full polished deck, print-ready." — PDF subtitle — `ExportDrawer.tsx:107`
- [ ] "Full polished deck — identical to paid" — PDF feature (incl) — `ExportDrawer.tsx:109`
- [ ] "Print-ready, final-form pages" — PDF feature (incl) — `ExportDrawer.tsx:110`
- [ ] `“Made by Postr.sh” mark on the acknowledgement slide (never over your content)` — PDF feature (incl) — `ExportDrawer.tsx:113`
- [ ] "Editable in PowerPoint" — PDF feature (excl) — `ExportDrawer.tsx:114`
- [ ] "Empty layout slides to duplicate" — PDF feature (excl) — `ExportDrawer.tsx:115`
- [ ] "Download PDF" — free button label — `ExportDrawer.tsx:124`
- [ ] "Paid" — PPTX badge — `ExportDrawer.tsx:130`
- [ ] "PowerPoint (.pptx)" — PPTX card title — `ExportDrawer.tsx:132`
- [ ] "The same polished deck — now yours to edit." — PPTX subtitle — `ExportDrawer.tsx:133`
- [ ] "Same polished deck — identical to the PDF" — PPTX feature (incl) — `ExportDrawer.tsx:135`
- [ ] "Real, editable text boxes" — PPTX feature (incl) — `ExportDrawer.tsx:136`
- [ ] "5 empty layout slides to duplicate" — PPTX feature (incl) — `ExportDrawer.tsx:137`
- [ ] "Icon-library slide, ready to reuse" — PPTX feature (incl) — `ExportDrawer.tsx:138`
- [ ] "4-palette slide, ready to reuse" — PPTX feature (incl) — `ExportDrawer.tsx:139`
- [ ] "No watermark" — PPTX feature (incl) — `ExportDrawer.tsx:140`
- [ ] "$18.99 CAD every 4 months + applicable taxes · or $9.99 CAD for 3 exports + applicable taxes" — canonical price line (PRICE_LINE const; fix 25: tax note after each price and after the period) — `ExportDrawer.tsx:47`, rendered `ExportDrawer.tsx:149`
- [ ] "Account asked only here — no card to preview." — account note — `ExportDrawer.tsx:152`
- [ ] "Export PowerPoint (.pptx)" — paid button label — `ExportDrawer.tsx:160`

**Graphics**
- [ ] "▴" chevron (rotates 180deg when open) — toggle affordance — `ExportDrawer.tsx:80`
- [ ] "✓" / "—" FeatureRow markers — included/excluded glyphs — `ExportDrawer.tsx:222`

#### `apps/web/src/manuscript/slides/VibeField.tsx` — optional vibe text input + 2 suggestion chips (re-runs theme only)

**Elements**
- [ ] Vibe `<input type="text">` (Enter submits) — vibe input — `VibeField.tsx:47-54`
- [ ] Suggestion buttons (tap fills+submits) — suggestion chips — `VibeField.tsx:58-66`

**Copy**
- [ ] "Describe the vibe, or leave blank to follow your narrative" — input placeholder — `VibeField.tsx:49`
- [ ] "Clean & minimal, lots of whitespace" — default suggestion 1 — `VibeField.tsx:23`
- [ ] "Confident & bold, strong headline emphasis" — default suggestion 2 — `VibeField.tsx:24`

**Graphics**
- none directly.

#### `apps/web/src/manuscript/slides/useWizardMotion.ts` — wizard's GSAP motion layer (scoped hook)

No UI — logic only. Scoped `useGSAP` hook driving: first-mount staggered fade+rise of step-bar cards (`[data-motion-card]`, 40ms stagger, `EASE_OUT`, 220ms), active-step body reveal (`[data-step-body][data-active="true"]`, `animateStepIn` 220ms), and export-drawer open reveal (`[data-export-body]`, `playExportDrawer` 280ms enter / 180ms exit, `EASE_DRAWER`). Gates every hide-then-reveal on `entranceAllowed()` (prefers-reduced-motion no-preference + `canAnimate()` hidden-tab guard); transform/opacity only via `autoAlpha`+`y`. Consumes `@gsap/react` useGSAP and `@/motion/canAnimate`; consumed by `SlidesWizard.tsx`.

#### `apps/web/src/manuscript/slides/wizardHelpers.ts` — pure/DOM utilities for the wizard shell

No UI — logic only. `placeholderDeck()` builds a placeholder `SlideDeck` through the real `buildDeck` (bogus author "Jane Doe", title "Your talk will appear here", plus placeholder gap/resolution/methods copy) so the shell renders before a real deck; `downloadBytes(bytes, filename, mimeType)` triggers a browser download via Blob + object URL. Wires to `../deck/buildDeck` and `../deck/types`; consumed by `SlidesWizard.tsx`. Note: placeholder copy strings live here — "Your talk will appear here" (title, `wizardHelpers.ts:16`), "Paste a manuscript to begin — the arc builds from your paper." (gap, `wizardHelpers.ts:20`), "Answer a few short questions and the deck assembles itself." (resolution, `wizardHelpers.ts:21`), "Methods, figures, and speaker notes come from your text." (methodsSummary, `wizardHelpers.ts:22`).

#### `apps/web/src/manuscript/deck/types.ts` — Phase-1 SlideDeck domain types (Slide/SlideDeck/SpeakerNote)

No UI — logic only.
Defines the dependency-free deck shape shared by the deterministic builder (`buildDeck.ts`) and the multi-slide PPTX writer (`export/pptx/deckWriter.ts`): `SlideRole` union (`types.ts:17-24`), `SpeakerNote` (`types.ts:26-29`), `Slide` with the anti-invention `sourceQuote` + `wordCapCut` fields (`types.ts:31-39`), `SlideDeck` (`types.ts:41-44`). No API, no consumer wiring beyond being imported by builder + writers.

#### `apps/web/src/manuscript/deck/styledTypes.ts` — Phase-2 StyledSlideDeck model + device vocabulary + shared `SHAPE_KINDS` classifier

No UI — logic only.
Defines the Phase-2 data model consumed by both writers (PPTX + PDF) and the live preview: `DeviceKind` (`styledTypes.ts:14`), `StyledElement` (`styledTypes.ts:16-23`), `StyledSlide` (`styledTypes.ts:25-29`), `Theme` (`styledTypes.ts:31-39`), `StyledSlideDeck` (`styledTypes.ts:41-45`), and the `SUPPORTED_DEVICES` vocabulary Arm P selects from (`styledTypes.ts:47-53`). `SHAPE_KINDS` is the single source of truth for which `kind` values render as a vector shape (rect/line/dot) vs text — shared by all three renderers (pptx `deckWriter.ts` `addKnownElement`, pdf `deckPdf.ts`, preview `SlideViewer.tsx` `StyledElementView`); it MUST stay in exact sync with `deckWriter.ts`'s switch, exact-match not substring (`styledTypes.ts:73-82`). `isShapeKind()` is the exact-match test (`styledTypes.ts:88-90`). No API call — pure types + one classifier.

#### `apps/web/src/manuscript/deck/buildDeck.ts` — deterministic Phase-1 deck assembly + ≤30-word gate application

No UI — logic only.
Assembles the fixed talk arc (title → hook → question → methods → one slide per ranked finding → references) from `BuildDeckInput` (`buildDeck.ts:18-33`); every CONTENT slide passes through `enforceSlideWordCap` via `gated()` (`buildDeck.ts:35-38`), finding count capped by `contentSlideCount(durationMinutes)` (`buildDeck.ts:118-119`). Intro references ride onto hook + question as provenance-tagged speaker notes; methods references onto the methods slide (`buildDeck.ts:40-43`, `88-100`, `112`). References slide merges + case-insensitively dedupes all reference lists and is NOT word-capped (`buildDeck.ts:50-64`, `132-143`). No API — imports `contentSlideCount` + `enforceSlideWordCap` from `./slideBudget`, consumes the shared manuscript pipeline's DocumentModel-derived findings.

**Copy**
- [ ] "References" — references-slide `assertion` label — `buildDeck.ts:137`

#### `apps/web/src/manuscript/deck/deriveDeckInput.ts` — deterministic DocumentModel → BuildDeckInput mapper (no LLM)

No UI — logic only.
Turns a parsed `DocumentModel` + duration + user-ranked findings into a `BuildDeckInput` with no model call: `gap` = first sentence of introduction/literature-review, else abstract, else title (`deriveDeckInput.ts:49-56`); `resolution` = first abstract sentence, else a paper-agnostic fallback (`deriveDeckInput.ts:63-67`); `methodsSummary` = first methods sentence (`deriveDeckInput.ts:73-77`); `references` in document order (`deriveDeckInput.ts:80-84`). `deriveDeckInput()` is pure/reproducible and routes all pasted refs onto the references slide in Phase 1 (`deriveDeckInput.ts:98-114`). `resultsTextForExtraction()` concatenates Results + Discussion prose for the extraction client (`deriveDeckInput.ts:121-125`). No API — feeds `buildDeck` + `extractFindings`.

**Copy**
- [ ] "The problem this work addresses." — `deriveGap` last-resort fallback — `deriveDeckInput.ts:55`
- [ ] "This study takes up that question directly." — `deriveResolution` fallback — `deriveDeckInput.ts:66`
- [ ] "Methods as described in the manuscript." — `deriveMethodsSummary` fallback — `deriveDeckInput.ts:76`
- [ ] "Untitled manuscript" — `title` fallback — `deriveDeckInput.ts:101`

#### `apps/web/src/manuscript/deck/slideBudget.ts` — slide-count-from-duration + ≤30-word content-slide gate

No UI — logic only.
`SLIDE_WORD_CAP = 30` (`slideBudget.ts:15`); `contentSlideCount(durationMinutes)` = one content slide per spoken minute, floor, min 3 (`slideBudget.ts:18-20`); `enforceSlideWordCap(text)` cuts at a word boundary after the LLM condense, never mid-word, returning `{ text, cut }` (`slideBudget.ts:23-27`). No API — consumed by `buildDeck.ts`.

#### `apps/web/src/manuscript/deck/extractFindings.ts` — client for POST /api/narrative/extract-findings (Phase-1 LLM ranked-findings extraction, Arm-independent)

No UI — logic only.
`extractRankedFindings(resultsText, opts)` ensures an anonymous-first Supabase session then POSTs to `/api/narrative/extract-findings` with `resultsText` + optional `context`, auth on (`extractFindings.ts:53-70`). Returns gated `RankedFinding[]` (`extractFindings.ts:19-24`); empty array is a legitimate non-error outcome. Fallback: 429 → throws `ExtractFindingsError('rate_limited', retryAfterSec)`; any other error → `console.error` then throws `ExtractFindingsError('failed')` — never surfaces raw error text (`extractFindings.ts:30-40`, `71-77`).

#### `apps/web/src/manuscript/deck/applyTheme.ts` — pure Arm-T recolor/re-size layer over a styled deck

No UI — logic only.
`applyTheme(deck, theme)` returns a new `StyledSlideDeck` (no mutation) recoloring every element to palette slot semantics and re-sizing text to the theme type scale; P's structure/positions/device/text untouched — this is what makes "re-vibe = re-run T only" cheap (`applyTheme.ts:99-128`). `roleToColorSlot` maps title/heading→ink[1], accent-*→accent[2], muted/footer→muted[3], bg/background→bg[0] (`applyTheme.ts:22-28`); `kindToTypeScaleKey` maps title→heading, body/quote→body, label→label (`applyTheme.ts:37-42`); `remapColor` deterministically re-slots known kinds (guards the invisible-on-dark-background re-vibe bug) and only preserves an existing off-slot color when the kind has no mapping and the color is already in the new palette (`applyTheme.ts:72-94`). No API — pure function; consumed by `SlidesWizard.tsx` `handleVibeSubmit`.

#### `apps/web/src/manuscript/deck/styleClient.ts` — client for POST /api/narrative/style-deck (Arm P: plain deck → structured StyledSlide[])

No UI — logic only.
`styleDeck(plainDeck, opts)` ensures an anonymous-first Supabase session then POSTs the plain `SlideDeck` to `/api/narrative/style-deck`, auth on, returning `StyledSlide[]` (one device + positioned elements per slide, same order) (`styleClient.ts:49-63`). Trusts the server's device-vocabulary gate (`coerceDevices` in `styleDeck.ts`) rather than re-validating. Fallback: 429 → throws `StyleDeckError('rate_limited', retryAfterSec)`; any other error → `console.error` then throws `StyleDeckError('failed')` (`styleClient.ts:29-39`, `64-70`).

#### `apps/web/src/manuscript/deck/themeClient.ts` — client for POST /api/narrative/theme (Arm T: field-appropriate Theme + 4 palette variations)

No UI — logic only.
`generateTheme(topic, vibe, opts)` ensures an anonymous-first Supabase session then POSTs `topic` + optional `vibe` to `/api/narrative/theme`, auth on, returning `{ theme, palettes }` where `palettes` are the 4 variations for the palette slide / re-vibe UI (`themeClient.ts:68-93`). Deliberately drops the api's extra `RawTheme.rationale` field by mapping only `palette`/`typeScale`/`accentTreatment` — an explicit, type-checked omission (`themeClient.ts:29-34`, `87-93`). Fallback: 429 → throws `ThemeGenError('rate_limited', retryAfterSec)`; any other error → `console.error` then throws `ThemeGenError('failed')` (`themeClient.ts:46-56`, `94-100`).

#### `apps/web/src/export/deck/exportStyledDeckWithUtilitySlides.ts` — orchestrates the FULL styled-deck pptx: styled content slides + palette + icon-library + 5 layout template slides, in one file

No UI — logic only.
`exportStyledDeckWithUtilitySlides(deck, palettes, options)` (`exportStyledDeckWithUtilitySlides.ts:179-213`) builds one `PptxGenJS` via `buildStyledDeckPptxInstance` (deckWriter), then appends in order: `addPaletteSlide` (`:187`), `await addIconLibrarySlide` with `pickIcons(topicKeywordsFromDeck(deck))` (`:189-192`), and `addTemplateSlides` (1 explainer + 5 named layouts) (`:210`); returns a single `pptx.write({outputType:'uint8array'})` (`:212`).
- `paletteStyleFromTheme` (`:57-65`), `masterPaletteFromTheme` maps the 4-slot `Theme.palette` → 7-field `MasterPalette` (`:111-125`), `templateStyleFromTheme` (`:131-139`), `topicKeywordsFromDeck` (`:147-160`).
- PDF path never sees these utility slides — pptx-only by construction (`:16-20`). `SLIDE_WIDTH_IN = 13.333` / `SLIDE_HEIGHT_IN = 7.5` (`:51-52`), `UTILITY_FONT = 'Arial'` (`:44`).

#### `apps/web/src/export/deck/paletteSlide.ts` — PPTX-only palette-swap utility slide (one labeled swatch row per curated palette)

No UI — logic only. `addPaletteSlide(pptx, palettes, style)` (`paletteSlide.ts:141-177`) appends one slide named `PALETTE_SLIDE_NAME` (`:27`, = `TEMPLATE_SLIDE_PREFIX + 'Palette swatches'`), white background, and one `addPaletteRow` per palette (`:71-120`) drawing real `rect` swatches (editable, never rasterized) plus a per-swatch hex label whose color is chosen by `readableLabelColor` luminance heuristic (`:127-134`).

**Copy**
- [ ] "Swap the deck’s palette" — slide heading (`HEADING_TEXT`) — `paletteSlide.ts:42`
- [ ] "Pick a row below, then select each shape in the deck and repaint it with these colors (Format Shape → Fill / Font Color). Delete this slide when you’re done." — slide body (`BODY_TEXT`) — `paletteSlide.ts:43-45`
- [ ] "Palette ${rowIndex + 1}" — per-row label — `paletteSlide.ts:80`
- [ ] "#${toHex6(color, 'CCCCCC')}" — per-swatch hex caption — `paletteSlide.ts:108`

**Graphics** — `rect` swatch shapes with solid theme-color fill, one per palette color (`paletteSlide.ts:100-107`). No icons.

#### `apps/web/src/export/deck/iconLibrarySlide.ts` — PPTX-only icon-library utility slide; ASYNC SVG→PNG raster of theme-recolored curated icons in a 6-column grid

No UI — logic only. `addIconLibrarySlide(pptx, icons, theme, options)` (`iconLibrarySlide.ts:158-202`) appends one slide named `ICON_LIBRARY_SLIDE_NAME` (`:38`, = `TEMPLATE_SLIDE_PREFIX + 'Icon library'`), background = theme `palette[0]`, and places up to `MAX_ICONS = 12` (`:41`) icons via `addIconCell` (`:106-145`). Each icon SVG is recolored by wrapping in `<svg style="color:#hex">` (`recolorIconSvg`, `:97-99`), rasterized to PNG through an injectable `SvgRasterizer` defaulting to `browserRasterizeSvg` (`:164`) — pptxgenjs cannot embed SVG; raster failures are dropped silently, never thrown (`:124`). Accent stroke = `themeAccentHex` (`palette[1]` → `palette[0]`, `:77-80`); label color = last palette entry (`:169`).

**Copy**
- [ ] "Icon library" — slide heading (`HEADING_TEXT`) — `iconLibrarySlide.ts:50`
- [ ] "Copy any icon below into your own slides. They already match the deck’s theme color. Delete this slide when you’re done." — slide body (`BODY_TEXT`) — `iconLibrarySlide.ts:51-53`
- [ ] `icon.label` — per-icon caption (from `iconSet.ts`) — `iconLibrarySlide.ts:135`

**Graphics** — theme-recolored curated icons rasterized to PNG and placed via `addImage` in a 6-col grid (`iconLibrarySlide.ts:127-133`); icon SVG sources come from `iconSet.ts`.

#### `apps/web/src/export/deck/iconSet.ts` — the 11 curated original CC0 icons + `pickIcons` tag-matcher

No UI — logic only. Exports `CURATED_ICONS` (`iconSet.ts:50-159`) — 10 hand-authored monochrome `currentColor` line glyphs (`flask`, `brain`, `chart`, `dna`, `book`, `clock`, `magnifier`, `bars`, `molecule`, `person`), each on a 24×24 grid via shared `ICON_ATTRS` (`:45-48`) — and `pickIcons(topicKeywords)` (`:172-199`) which tag-matches case-insensitively substring-both-ways (min keyword length 3, `:186`), de-dups by id, preserves order, and falls back to the full set on no match / empty input (`:177`, `:198`). `CuratedIcon` interface at `:34-43`. Icons are declared original work, CC0-equivalent, `currentColor` stroke (`:1-32`). Consumed by `iconLibrarySlide.ts` and `exportStyledDeckWithUtilitySlides.ts`.

#### `apps/web/src/export/pdf/deckPdf.ts` — client-side pdf-lib styled-deck PDF writer (real selectable text + vector shapes; utility slides omitted; trailing ack page)

No UI — logic only. `exportStyledDeckPdf(deck)` (`deckPdf.ts:246-261`) renders the shared `StyledSlideDeck` to PDF (13.33×7.5in, one page per slide) with embedded Helvetica / Helvetica-Bold, filtering out any slide flagged by `isUtilitySlide` (`:64-66`, marker kind `'template-marker'`, `:62`), then appends `addAckPage` (`:219-236`). `drawSlide` (`:188-215`) always fills the page with `themeBgHex` (= `deck.theme.palette[0]`) first, then dispatches per element: `background` → full-bleed rect; `isShapeKind` → `drawShapeElement` (kind wins over text, mirroring deckWriter's `addKnownElement`); else `text` → `drawTextElement`. Uses the shared `isShapeKind` from `styledTypes.ts` (`:41`). Ack mark = `ackMarkPngDataUri` embedded only on its own trailing page (`:32-38`, `:220-235`).

**Graphics** — vector text/rectangles via pdf-lib `drawText`/`drawRectangle` (never rasterized content); ack-mark PNG on the trailing page only (`deckPdf.ts:230-235`).

#### `apps/web/src/export/pptx/deckWriter.ts` (styled path) — the styled-deck pptx writer; `addKnownElement` switch is the authority for shape-vs-text

No UI — logic only. Styled path: `exportStyledDeckPptx(deck, options)` (`deckWriter.ts:343-350`) is a thin wrapper over `buildStyledDeckPptxInstance(deck, options)` (`:362-381+`), which is the seam `exportStyledDeckWithUtilitySlides` uses to append utility slides before the single `pptx.write()`. `defineLayout` sets `SLIDE_WIDTH_IN = 13.333` / `SLIDE_HEIGHT_IN = 7.5` (`:33-34`, `:368-372`); background = `deck.theme.palette[0]` (`:379`). `addStyledSlide` (`:320-328`) sets `slide.background` then `addElements` (`:291-302`), the single graceful-degradation choke point (unknown kind → plain text box or skipped, never thrown, `:296-300`). `addKnownElement` (`:218-282`) is THE AUTHORITY switch mapping element `kind` → shape vs text and MUST match `SHAPE_KINDS` in `styledTypes.ts` (the 8 shape-returning cases: `background`, `top-rule`/`accent-line`/`quote-rule`, `accent-dot`, `progress-track`, `progress-fill`, `callout-box`) (`:208-217`); text kinds via `addStyledText` (`:167-190`), shapes via `addStyledRect` (`:193-206`). `STYLED_FONT_FACE = 'Arial'` (`:156`). No images on this path (`:330-336`).

#### `apps/web/src/export/pptx/templateMarker.ts` — the `TEMPLATE_SLIDE_PREFIX` marker + `APPENDED_SLIDE_COUNT` cap

No UI — logic only. Exports `TEMPLATE_SLIDE_PREFIX = 'Postr template - '` (`templateMarker.ts:16`) — stamped by exporters, read by `import/pptx/parsePptx.ts` to avoid "skipped slide" warnings — and `APPENDED_SLIDE_COUNT = 8` (`templateMarker.ts:36`), the importer's CAP on how many prefixed slides count as Postr's own (explainer + 5 layouts + palette slide + icon slide). ASCII-only / no XML metacharacters because pptxgenjs interpolates the name into `<p:cSld name>` unescaped (`:9-15`).

#### `apps/api/src/narrative/styleDeck.ts` — Arm P provider: LLM deck-styling (device + positioned elements per slide) with the device-vocabulary gate

No UI — logic only. Provider-agnostic Arm P: `createOpenAiStyleProvider` (`styleDeck.ts:296-385`) posts a forced-tool-use `style_deck` call to `/chat/completions` with `reasoning_effort:'none'` (`:324`) and `max_completion_tokens: STYLE_MAX_TOKENS`; mirrors extractFindings/condense (injected `fetch`, zod-validated args, `StyleUpstreamError` with machine-readable `code`, `:114-127`). `SUPPORTED_DEVICES` = `plain`/`quote-block`/`progress-bar`/`stat-emphasis`/`callout` (`:52-58`, redefined by hand from web `styledTypes.ts`). `coerceDevices` (`:276-283`) is the device-vocabulary gate coercing any out-of-vocab device to `'plain'` (graceful degradation). `parseStyleOutput`/`RawStyleSchema` (`:234-264`), `STYLE_SYSTEM_PROMPT` (`:140-165`), `STYLE_TOOL_SCHEMA` (`:181-222`). Wired to route `POST /api/narrative/style-deck` (narrative.ts). Model `gpt-5.6-terra` via `STYLE_MODEL` (config.ts).

#### `apps/api/src/narrative/themeGen.ts` — Arm T provider: LLM theme generation (palette + type scale + exactly 4 palette variations); the `vibe` re-theme input

No UI — logic only. Provider-agnostic Arm T: `createOpenAiThemeProvider` (`themeGen.ts:255-345`) posts a forced-tool-use `generate_theme` call to `/chat/completions` with `reasoning_effort:'none'` (`:284`) and `max_completion_tokens: THEME_MAX_TOKENS`; mirrors styleDeck/extractFindings/condense (injected `fetch`, zod-validated args, `ThemeUpstreamError`, `:86-99`). `ThemeGenInput` carries optional `vibe` steering text — a "vibe" re-run re-invokes this arm alone (`:66-75`, `:1-8`). THE PALETTES-LENGTH-4 GUARD is `.length(4)` in `RawThemeOutputSchema` (`:225-228`) — a reply with 3 or 5 variations fails as `bad_tool_json`, no safe fallback (unlike styleDeck's device gate). `THEME_SYSTEM_PROMPT` (`:113-132`), `THEME_TOOL_SCHEMA` (`:187-202`), `parseThemeOutput` (`:236-242`). Feeds the deterministic `applyTheme` recolor step (web). Wired to route `POST /api/narrative/theme`. Model `gpt-5.6-terra` via `THEME_MODEL` (config.ts).

#### `apps/api/src/narrative/config.ts` — model + token/timeout config for all four narrative LLM arms

No UI — logic only. Single source of the model ids and ceilings the narrative routes swap by config, not code. `STYLE_MODEL = 'gpt-5.6-terra'` / `STYLE_MAX_TOKENS = 3000` (`config.ts:78`, `:84`); `THEME_MODEL = 'gpt-5.6-terra'` / `THEME_MAX_TOKENS = 1500` (`:103`, `:109`); `EXTRACTION_MODEL = 'gpt-5.6-terra'` / `EXTRACTION_MAX_TOKENS = 2048` (`:55`, `:61`); `CONDENSER_MODEL = 'gpt-5.6-terra'` / `CONDENSER_MAX_TOKENS = 4096` (`:29`, `:33`); shared `CONDENSER_TIMEOUT_MS = 60_000` used by all arms (`:38`); `CONDENSER_PROVIDER: 'openai'` (`:11`).

#### `apps/api/src/narrative.ts` (route registrations only) — registers the 3 Phase-1/2 endpoints, each mirroring the `/condense` middleware stack

No UI — logic only. Three route registrations, each `requireAuth(getSupabase)` (anonymous-ok) → `createRateLimiter({ maxPerWindow: 6, maxPerDay: 30 })` → zod validation → provider call → generic errors, mirroring `POST /api/narrative/condense` (`narrative.ts:247`). Error passthrough on all three: statuses 401/429/529 reach the client, everything else is a generic 502.
- `POST /api/narrative/extract-findings` (`narrative.ts:344-401`) — Phase-1 talk-path extraction; runs the verbatim fidelity gate `rankAndGate` after the model reply (`:374-377`); provider `createOpenAiExtractionProvider`, model `EXTRACTION_MODEL` (gpt-5.6-terra), error `extract_failed`.
- `POST /api/narrative/style-deck` (`narrative.ts:415-470`) — Arm P; runs `coerceDevices` device-vocabulary gate after the reply (`:444`); provider `createOpenAiStyleProvider`, model `STYLE_MODEL` (gpt-5.6-terra, `reasoning_effort:'none'`), error `style_failed`.
- `POST /api/narrative/theme` (`narrative.ts:486-533+`) — Arm T; palettes-length-4 guard lives in themeGen.ts's zod schema (rejected as `bad_tool_json` before the route); returns `{ theme, palettes }` (`:512`); provider `createOpenAiThemeProvider`, model `THEME_MODEL` (gpt-5.6-terra, `reasoning_effort:'none'`), error `theme_failed`.

**Copy**
- [ ] "The extraction provider API key is missing on the server." — provider-not-configured message (extract-findings) — `narrative.ts:362`
- [ ] "The style provider API key is missing on the server." — provider-not-configured message (style-deck) — `narrative.ts:434`
- [ ] "The theme provider API key is missing on the server." — provider-not-configured message (theme) — `narrative.ts:505`

#### `apps/web/src/components/PublicHeader.tsx` — shared public-page header; Tools nav + mobile overflow menu (Paper to poster / Paper to slides / Plot picker entries ALL REMOVED 2026-09-10 — deactivated; `TOOL_LINKS` = the one live tool `{ to: '/tools/figure-readability', label: 'Figure readability', blurb: 'Check figure text at poster print size' }` (2026-09-11) and `NAV_LINKS` is Figure readability · Pricing · Why posters · About)

**Elements**
- [ ] `PublicHeader` header container — `<header>` — `PublicHeader.tsx:118`
- [ ] Brand wordmark link to `/` — `<Link>` — `PublicHeader.tsx:119`
- [ ] `NAV_LINKS.map` top-level nav links (`/tools/figure-readability` first, then the Learn pages; no longer includes `/paper-to-poster`, `/paper-to-slides` or `/chart-chooser` — removed 2026-09-10) — `<Link>` (flat row, `xl:`-gated) — `PublicHeader.tsx`
- [ ] `Plot checker` + blurb "Check figure text at poster print size" — mobile-menu tool row — `<Link>` `/tools/figure-readability` — `PublicHeader.tsx` `TOOL_LINKS.map`
- [ ] `MobileNav` overflow trigger — `<MobileNav>` — `PublicHeader.tsx:151`
- [ ] Feedback button (signed-in, desktop) — `<button>` title "Send feedback" — `PublicHeader.tsx:155-165`
- [ ] Profile link `/profile` — `<Link>` title "Profile & Settings" — `PublicHeader.tsx:166-175`
- [ ] Sign in link `/auth` (signed-out) — `<Link>` — `PublicHeader.tsx:178-184`
- [ ] Mobile overflow trigger — `<button>` `aria-label="Menu"`, `aria-expanded`, `aria-haspopup`, `aria-controls` — `PublicHeader.tsx:250-284`
- [ ] Mobile menu panel — `<ul>` `aria-labelledby` — `PublicHeader.tsx:287-311`
- [ ] `TOOL_LINKS.map` blurbed tool rows — `<Link>` — `PublicHeader.tsx` — renders NOTHING since 2026-09-10 (list empty; no separator or empty group is left behind)
- [ ] Learn-page rows (NAV_LINKS minus tools) — `<Link>` — `PublicHeader.tsx:332-344`
- [ ] Mobile "Send feedback" (signed-in) — `<button>` — `PublicHeader.tsx:351-361`

**Copy**
- [ ] ~~"Paper to slides" — tool link label (TOOL_LINKS + NAV_LINKS)~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Turn a manuscript into a talk (coming soon)" — tool blurb (mobile menu row)~~ — removed 2026-09-10
- [ ] ~~"Paper to poster" — tool link label~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Turn a manuscript into a poster draft" — tool blurb~~ — removed 2026-09-10
- [ ] ~~"Plot picker" — tool link label~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Find the figure that fits your data" — tool blurb~~ — removed 2026-09-10
- [ ] "Pricing" — nav link label — `PublicHeader.tsx:72`
- [ ] ~~"Why posters" — nav link label — `PublicHeader.tsx:111-113`~~ — hidden 2026-10-29 (`WHY_POSTERS_NAV_ENABLED = false`; the label stays in `i18n/chrome.ts`)
- [ ] "About" — nav link label — `PublicHeader.tsx:74`
- [ ] "Postr" — brand wordmark — `PublicHeader.tsx:127`
- [ ] "Feedback" — desktop feedback button label — `PublicHeader.tsx:164`
- [ ] "Sign in" — auth button label — `PublicHeader.tsx:183`
- [ ] "Send feedback" — mobile feedback button label — `PublicHeader.tsx:359`

**Graphics**
- [ ] Brand logo (rounded-rect + double-curve + center dot) — inline `<svg>` — `PublicHeader.tsx:120-125`
- [ ] Feedback speech-bubble icon — inline `<svg>` — `PublicHeader.tsx:161-163`
- [ ] Profile person icon — inline `<svg>` — `PublicHeader.tsx:171-174`
- [ ] Hamburger/close icon (toggles by `open`) — inline `<svg>` — `PublicHeader.tsx:261-283`

#### `apps/web/src/components/PublicFooter.tsx` — shared 4-column site footer (Paper to poster / Paper to slides / Plot picker Product links ALL REMOVED 2026-09-10 — deactivated; Product column is Home · Pricing)

**Elements**
- [ ] `PublicFooter` footer container — `<footer>` — `PublicFooter.tsx:20`
- [ ] Brand link to `/` — `<Link>` — `PublicFooter.tsx:25`
- [ ] Product column — `<FooterColumn>` — `PublicFooter.tsx:42-48`
- [ ] ~~`/paper-to-slides` footer link — `<FooterLink>`~~ — removed 2026-09-10 (deactivated)
- [ ] ~~`/paper-to-poster` footer link — `<FooterLink>`~~ — removed 2026-09-10 (deactivated)
- [ ] ~~`/chart-chooser` footer link — `<FooterLink>`~~ — removed 2026-09-10 (deactivated)
- [ ] `/tools/figure-readability` footer link "Plot checker" — `<FooterLink>` — `PublicFooter.tsx` Product column (added 2026-09-11)
- [ ] Learn column (About, Send feedback; Why posters between them only while `WHY_POSTERS_NAV_ENABLED` is on, hidden 2026-10-29) — `<FooterColumn>` — `PublicFooter.tsx:71-81`
- [ ] Account column (Sign in, Profile) — `<FooterColumn>` — `PublicFooter.tsx:58-61`
- [ ] Legal column (Privacy, Cookies, Terms) — `<FooterColumn>` — `PublicFooter.tsx:63-67`

**Copy**
- [ ] ~~"Paper to slides" — Product column link~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Paper to poster" — Product column link~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Plot picker" — Product column link~~ — removed 2026-09-10 (deactivated)
- [ ] "Home" — Product column link — `PublicFooter.tsx:43`
- [ ] "Pricing" — Product column link — `PublicFooter.tsx:44`
- [ ] "Product" — column heading — `PublicFooter.tsx:42`
- [ ] "Postr" — brand wordmark — `PublicFooter.tsx:32`
- [ ] "Built by researchers. Built for researchers." — brand tagline — `PublicFooter.tsx:35`
- [ ] "Send feedback" — Learn column button — `PublicFooter.tsx:54`
- [ ] "© {CURRENT_YEAR} Resila Technologies Inc." — copyright line — `PublicFooter.tsx:71`

**Graphics**
- [ ] Brand logo (rounded-rect + double-curve + center dot) — inline `<svg>` — `PublicFooter.tsx:26-31`

#### `apps/web/src/components/NewPosterButton.tsx` — dashboard entry point ("Import manuscript" link + privacy notice REMOVED 2026-09-10 — deactivated; "+ New poster" / "Import…" / ▾ menu unchanged)

**Elements**
- [ ] Primary "+ New poster" button — `<button>` — `NewPosterButton.tsx:60-67`
- [ ] "Import…" button — `<button>` `aria-label="Import an existing poster"` `data-postr-import-cta` — `NewPosterButton.tsx:68-78` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] Chevron "more options" button — `<button>` `aria-label="More poster options"` `aria-haspopup="menu"` `aria-expanded` — `NewPosterButton.tsx:79-89` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] ~~"Import manuscript" link to `/paper-to-poster` — `<Link>` `data-postr-import-manuscript-cta`~~ — removed 2026-09-10 (deactivated)
- [ ] ~~Privacy-notice paragraph — `<p>`~~ — removed 2026-09-10
- [ ] Options dropdown — `<div role="menu">` — `NewPosterButton.tsx:117-149` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] "New blank poster" menu item — `<button role="menuitem">` — `NewPosterButton.tsx:127-134` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] "Import PDF / image / .postr…" menu item — `<button role="menuitem">` — `NewPosterButton.tsx:135-147` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] Error message — `<p>` — `NewPosterButton.tsx:151`
- [ ] `ImportPosterModal` (mode="new") — `<ImportPosterModal>` — `NewPosterButton.tsx:153-157` · **Hidden while `IMPORT_ENABLED` is off (record 29).**

**Copy**
- [ ] "+ New poster" — primary button label — `NewPosterButton.tsx:66`
- [ ] "Creating…" — primary button busy label — `NewPosterButton.tsx:66`
- [ ] "Import…" — import button label — `NewPosterButton.tsx:77` · **Hidden while `IMPORT_ENABLED` is off (record 29).**
- [ ] ~~"Import manuscript" — paper-to-poster link label~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Your manuscript is never stored on our servers, and is never used to train AI." — privacy notice~~ — removed 2026-09-10
- [ ] "Failed to create poster" — fallback error message — `NewPosterButton.tsx:46`
- [ ] "New blank poster" — menu item label — `NewPosterButton.tsx:133`
- [ ] "Import PDF / image / .postr…" — menu item label — `NewPosterButton.tsx:142`
- [ ] "Text-only for image inputs · figures stay manual" — menu item sub-label — `NewPosterButton.tsx:145`

**Graphics**
- [ ] 📥 emoji (Import button + menu item) — inline emoji — `NewPosterButton.tsx:76,142`
- [ ] 📄 emoji (Import manuscript link) — inline emoji — `NewPosterButton.tsx:108`
- [ ] ▾ chevron glyph — text glyph — `NewPosterButton.tsx:88`
- [ ] ＋ glyph (New blank poster item) — text glyph — `NewPosterButton.tsx:133`

#### `apps/web/src/seo/routes.json` — per-route SEO meta; `/paper-to-slides` record DELETED 2026-09-10

No UI — data only. **Now:** the `static["/paper-to-slides"]` record is gone, so the route is no longer prerendered, no longer in `dist/sitemap-static.xml`, and no longer a fallback nav link on other prerendered pages; `pages/PaperToSlides.tsx` reads `metaFor('/paper-to-slides')` → `null`. Restore the record from git history (pre-2026-09-10) on reactivation. **Before** (kept for reference):

**Copy** (verbatim from the deleted `/paper-to-slides` entry)
- [ ] "Paper to Slides: Turn a Manuscript into a Deck | Postr" — title — `routes.json:109`
- [ ] "Turn a paper into an editable slide deck. Paste a manuscript or upload a Word file, answer a few short questions, and download a free PDF or a PowerPoint." — description — `routes.json:110`
- [ ] "index,follow" — robots — `routes.json:111`
- [ ] "From paper to slides" — h1 — `routes.json:112`
- [ ] "Turn a paper into a slide deck. Paste your manuscript or upload a .docx, answer a few short questions about your talk, and build an ordered deck — no editor session required." — copy[0] — `routes.json:114`
- [ ] "The deck follows the arc a research talk needs: the most important result first, the gap and tension it resolves, then methods and figures as fill-ins. One finding per slide, each under a hard word budget so the slide never competes with the speaker." — copy[1] — `routes.json:115`
- [ ] "Every slide carries speaker notes taken from your paper, each showing which section it came from, so nothing on a slide is invented." — copy[2] — `routes.json:116`
- [ ] "Your manuscript is never stored on our servers and is never used to train models. Download a free PDF, or an editable PowerPoint you can open in PowerPoint, Keynote, Google Slides, or LibreOffice." — copy[3] — `routes.json:117`

#### `apps/web/vercel.json` — Vercel edge config; alias redirects → `/` (DEACTIVATED 2026-09-10)

No UI — config only. **Now:**
- [ ] `/paper-to-present` → `/` (`"permanent": true`) and `/paper-to-presentation` → `/` (`"permanent": true`) — one hop to the landing page instead of a 308 onto a route that itself redirects
- [ ] rewrite `/paper-to-slides` → `/` (the prerendered file no longer exists, so without it a cold hit would 404) + `X-Robots-Tag: noindex, nofollow` header block; the same pair exists for `/paper-to-poster`
- [ ] `/manuscript-to-poster` → `/` (`"permanent": true`) — the previously live sitemap URL must not 404

**Before:** the two talk aliases 308'd to `/paper-to-slides`, which had no rewrite because it was a real prerendered route. Contract locked by `src/seo/__tests__/vercelRouting.test.ts` (`ALIAS_REDIRECTS`, `DEACTIVATED_ROUTES`).

---

### 6.17 Presentation Checker — DEACTIVATED 2026-09-10 (not deleted)

> **DEACTIVATED 2026-09-10 — not deleted.** `/presentation-checker` redirects to `/` (its rewrite + noindex header stay; the `app` SEO record was deleted); the editor `review` rail tuple and its mount branch are commented out in `poster/Sidebar.tsx` (import / union member / selection guard kept); `data/checkoutIntent.ts` VALID no longer accepts `review_pack` / `review_addon`, so `/auth?plan=review_*` renders the plain auth page; `apps/api` mounts `createReviewRouter` only behind `FEATURE_REVIEW` and `/billing/create-checkout` refuses the review SKUs with `400 invalid_sku` while that flag is off (webhook fulfilment is NOT gated). `pages/PresentationChecker.tsx`, `review/*`, `poster/sidebar/ReviewTab.tsx`, `apps/api/src/review*`, the `poster_reviews` migration and every test remain. The launch checklist (`docs/plans/experiments/presentation-checker/launch-checklist.md`) is the reactivation recipe on top of the `routes.tsx` header. The inventory below is the pre-deactivation state.

The standalone reviewer for posters AND talks (spec §1: one unified surface). Two surfaces share one pipeline: the `/presentation-checker` page (upload a poster PDF, a talk deck `.pptx` / `.pdf`, or an image) and the editor's `review` sidebar tab (the Postr-native input — the review gets both the rendered capture AND the structured PosterDoc, so its fix cards jump straight to the block). A review returns per-dimension scores (narrative / design / content, each /5), an attention summary, an optional priority call, and anchored fix cards with a personalized rewritten example each. Paywall (D4, resolved server-side): the one-time **review pack** (`review_pack`, payment-mode SKU → `grant_review_credits` +`REVIEW_PACK_CREDITS = 3`, `apps/api/src/billing.ts:54`) or the term-riding **weekly add-on** (`review_addon`, subscription-mode SKU → a 7-day-window quota enforced API-side, `REVIEW_ADDON_WEEKLY_QUOTA = 4` placeholder pending repricing, `apps/api/src/review/config.ts:54`). One follow-up is included in the initial credit and disclosed up front ("This is your one follow-up — the review closes after it."); the follow-up closes the review and a third critique is refused server-side (`409 review_closed`, `apps/api/src/review.ts:610` — terminal in the DB, not just hidden in UI). Credits are consumed AFTER a successful critique (D6) with compensation on a persistence failure — typed ingest/upstream failures never burn one. Route gating (D12): registered and public but deliberately unlinked + noindex until the launch checklist flips the SEO record to `static`. PPTX input renders server-side via LibreOffice + pdftoppm and ships last (D10 — needs the Docker-based Render service). User-visible copy names the workflow, never "AI" (D15).

```mermaid
flowchart LR
  PCHK["PresentationChecker /presentation-checker"] --> ING["review/ingest: ingestFileForReview (pdf/pptx/image)"]
  RT["ReviewTab (editor review tab)"] --> INGP["ingestPosterForReview (canvas capture + PosterDoc)"]
  ING --> RC["requestCritique → POST /api/review/critique"]
  INGP --> RC
  PPTXB[".pptx bytes"] --> RP["POST /api/review/render-pptx (soffice + pdftoppm)"]
  RP --> ING
  RC -->|"402 no_credit / weekly_quota_exceeded"| PAY["Paywall panel → createCheckout(review_pack / review_addon)"]
  RC --> RES["CritiqueResponse { reviewId, stage, critique }"]
  RES --> FC["ReviewScoreHeader + FindingCards (shared)"]
  FC -->|"region anchor"| OV["bbox overlay on page strip"]
  FC -->|"block anchor"| JB["onJumpToBlock → selectOne + scrollIntoView"]
  RES -->|"reviewId → included follow-up"| CL["stage closed — 3rd critique refused (review_closed)"]
  RC --> DB["public.poster_reviews (service_role write; owner-SELECT RLS)"]
```

#### `apps/web/src/routes.tsx` — /presentation-checker route (DEACTIVATED 2026-09-10 — redirects to /)

No UI — logic only. **Now:** `/presentation-checker` renders `<Navigate to="/" replace />` and the `PresentationChecker` lazy import is removed (chunk leaves the build). **Before:** lazy-imported and mounted, "public, code-split, noindex; registered but not linked from nav — D12". The header comment carries the restore recipe.

#### `apps/web/src/pages/PresentationChecker.tsx` — standalone review page: upload card, score header, finding cards with region overlays, one-follow-up flow, paywall panel, past-reviews list

**Elements**
- [ ] `<main>` page root + `<PublicHeader />` / `<PublicFooter />` chrome — `PresentationChecker.tsx:244-245`, `:543`
- [ ] `<h1>` "Presentation Checker" — page heading — `PresentationChecker.tsx:247`
- [ ] Always-mounted sr-only `<input id="review-file" type="file" accept=".pdf,.pptx,.png,.jpg" aria-label="File to review">` — the ONE input; every trigger is a real button forwarding the click (the follow-up needs it during the results phase) — `PresentationChecker.tsx:257-270`
- [ ] Upload card `<section aria-label="Start a review">` with `busyProps(busy)` — `PresentationChecker.tsx:443-447`
- [ ] "Choose a file" `<button>` — opens the picker — `PresentationChecker.tsx:483-489`
- [ ] `<BusyIndicator>` — ingesting/reviewing busy state — `PresentationChecker.tsx:448-460`
- [ ] Error `<p role="alert">` + "Try again" `<button>` — `PresentationChecker.tsx:461-473`
- [ ] Results `<section aria-label="Review results">` — `PresentationChecker.tsx:280`
- [ ] `<ReviewScoreHeader scores={…}>` — three /5 dimension tiles — `PresentationChecker.tsx:281`
- [ ] "How a first-time viewer reads it" attention-summary block — `PresentationChecker.tsx:283-290`
- [ ] "Priority call" banner (when `prioritization` present) — `PresentationChecker.tsx:292-301`
- [ ] Page strip `<div aria-label="Reviewed pages">` — thumbnails + `data-testid="region-overlay"` bbox overlay (normalized [x, y, w, h] fractions, D7) — `PresentationChecker.tsx:305-327`
- [ ] "Fix cards ({n})" severity-grouped `<FindingCard>` list — region anchors wire `onJump` → `setActiveRegion` — `PresentationChecker.tsx:329-367`
- [ ] Follow-up `<section aria-label="Follow-up review">` (stage 'initial') — "Request your one follow-up" → disclosure → "Choose the revised file" / "Not yet" — `PresentationChecker.tsx:369-421`
- [ ] Closed `<section aria-label="Review closed">` — "Start a new review" (`resetForNewReview`) — `PresentationChecker.tsx:422-438`
- [ ] Past-reviews `<section aria-label="Your past reviews">` — signed-in only, non-empty only — `PresentationChecker.tsx:512-539`
- [ ] `<ReviewPaywallPanel>` — replaces the working view on 402; the artifact stays in state so a successful purchase can simply re-run — `PresentationChecker.tsx:272-278`, def `:557-660`

**Copy**
- [ ] "Presentation Checker" — H1 — `PresentationChecker.tsx:247`
- [ ] "Get feedback on your poster or talk — scores for narrative, design, and content, plus fix cards anchored to the exact spots to change." — lede — `PresentationChecker.tsx:248-251`
- [ ] "Upload a poster PDF, talk deck, or image" — upload card title — `PresentationChecker.tsx:476-478`
- [ ] "PDF, PPTX, PNG, or JPG — up to 24 pages. Nothing is published; the review is only for you." — upload helper — `PresentationChecker.tsx:479-482`
- [ ] "Choose a file" — upload button label — `PresentationChecker.tsx:488`
- [ ] "Preparing your file for review…" / "Reading your poster or talk…" — busy labels (ingesting / reviewing) — `PresentationChecker.tsx:449-454`
- [ ] "Large files can take a moment." / "A full review usually takes under a minute." — busy hints — `PresentationChecker.tsx:455-459`
- [ ] "Working on a poster in Postr? Open it in the editor and run the review from the new review tab in the sidebar." — editor cross-link (signed-in only; "review" bolded) — `PresentationChecker.tsx:491-500`
- [ ] "You're browsing as a guest — upload a file to start; you'll create a free account to run the review." — guest note — `PresentationChecker.tsx:502-507`
- [ ] "How a first-time viewer reads it" — attention heading — `PresentationChecker.tsx:284-286`
- [ ] "Priority call" — prioritization label — `PresentationChecker.tsx:294-296`
- [ ] "Fix cards ({result.critique.findings.length})" — findings heading — `PresentationChecker.tsx:330-332`
- [ ] "Your one follow-up" — follow-up heading — `PresentationChecker.tsx:374-376`
- [ ] "Revise against these cards, then run the follow-up — it checks your revision against these exact findings." — follow-up body — `PresentationChecker.tsx:379-382`
- [ ] "Request your one follow-up" — follow-up arm button — `PresentationChecker.tsx:388`
- [ ] "This is your one follow-up — the review closes after it." — disclosure (`role="note"`) — `PresentationChecker.tsx:393-395`
- [ ] "Pick the revised file — the follow-up reads it against the findings above." — disclosure body — `PresentationChecker.tsx:396-399`
- [ ] "Choose the revised file" / "Not yet" — disclosure buttons — `PresentationChecker.tsx:409`, `:416`
- [ ] "This review is closed — the follow-up was its last pass. A fresh review uses a new credit." — closed body — `PresentationChecker.tsx:427-430`
- [ ] "Start a new review" — reset button — `PresentationChecker.tsx:436`
- [ ] "Try again" — error dismiss — `PresentationChecker.tsx:471`
- [ ] `INGEST_ERROR_MESSAGES` — one typed line per failure kind (never a silent truncation): "That file has more than 24 pages — trim it to 24 pages or fewer and try again." (too-many-pages) · "That file type is not supported — upload a PDF, PPTX, PNG, or JPG." (unsupported-mime) · "That file is too large to review — export a lighter copy and try again." (file-too-large) · "We couldn't read that file — try exporting it again from the app that made it." (unreadable-file) · "That file rendered blank — check it opens correctly and try again." (blank-render) · "Something went wrong uploading your file. Try again, or use Send Feedback if it keeps happening." (upload-failed) · "Something went wrong preparing your file. Try again, or use Send Feedback if it keeps happening." (server-render-failed) — `PresentationChecker.tsx:73-88`
- [ ] Critique-error mapping: "That review is already closed — start a new one instead." (`review_closed`) · "That review is not ready for its follow-up yet — run the initial review first." (`review_not_complete`) · "One of the page images is too large to review — export a lighter copy and try again." (`image_too_large`) · 429 arrives with the human wait already in the message · generic "Something went wrong reviewing your file. Try again, or use Send Feedback if it keeps happening." — `PresentationChecker.tsx:90-108`
- [ ] "Your past reviews" — history heading — `PresentationChecker.tsx:513-516`
- [ ] `STAGE_LABELS`: "Initial review" / "Follow-up" / "Closed" — history stage labels — `PresentationChecker.tsx:66-70`
- [ ] `SOURCE_LABELS`: "Postr poster" / "PDF" / "Slides" / "Image" — fallback filename by source kind — `PresentationChecker.tsx:59-64`
- [ ] "Narrative {n}/5 · Design {n}/5 · Content {n}/5" — history score line — `PresentationChecker.tsx:528-533`
- [ ] Paywall (`aria-label="Unlock reviews"`): "Get feedback on your poster or talk" — heading — `PresentationChecker.tsx:587-593`
- [ ] "A review scores your narrative, design, and content, then walks you through fix cards anchored to the exact spots to change — each with a rewritten example from your own content. One follow-up review is included, so you can check your revision." — paywall body — `PresentationChecker.tsx:594-599`
- [ ] "You've used this week's reviews — your next weekly review opens up in {formatRetryAfter(retryAfterSec)}. A review pack works right away." — weekly-quota line (`role="status"`; the wait clause only with `retryAfterSec`) — `PresentationChecker.tsx:600-611`
- [ ] "Get the review pack" — `buy('review_pack')` — `PresentationChecker.tsx:613-619`
- [ ] "Add weekly reviews to your term" — `buy('review_addon')`, term holders only (D4 — without an active term the weekly quota unlocks nothing) — `PresentationChecker.tsx:620-627`
- [ ] "The weekly review add-on rides on the semester term — start the term to add it." — non-term note (`<a href="/pricing">`) — `PresentationChecker.tsx:628-636`
- [ ] "You're working as a guest — you'll create a free account (or sign in with Google) first, so your purchase and reviews stay yours across devices." — paywall guest note — `PresentationChecker.tsx:638-644`
- [ ] "Something went wrong starting checkout. Try again, or use Send Feedback so we can look into it." — checkout-failure alert — `PresentationChecker.tsx:645-650`
- [ ] "Back to the upload" — paywall dismiss — `PresentationChecker.tsx:651-657`

**Graphics**
- [ ] `data-testid="region-overlay"` — absolute orange bbox highlight (`border-[#f97316] bg-[#f9731622]`) over the active page thumbnail — `PresentationChecker.tsx:313-324`

Logic notes (this file owns the standalone flow):
- `startReview(job, { reviewId })` — the ONE path every review takes: ingest → critique; ingest failures map to typed messages, 402 → paywall (phase back to 'idle'), everything else console-logged first then a generic line (the export-flow house rule) — `PresentationChecker.tsx:163-219`.
- `tempPathsRef` — review-temp storage paths of every ingested page, deleted fire-and-forget on unmount and on "Start a new review" (`cleanupReviewTemp` — never awaited; navigation must not wait on storage) — `PresentationChecker.tsx:127-130`, `:146-155`, `:227-239`.
- Follow-up — "Choose the revised file" sets `pendingFollowup` and reuses the always-mounted input; `handleFile` forwards `result.reviewId` — `PresentationChecker.tsx:221-225`, `:400-418`.
- Entitlements are NOT pre-gated here — the server resolves them (D4); the client plan read only decides which checkout path a button takes (guest → stash + `/auth?plan={sku}`, signed-in → `createCheckout`) — `PresentationChecker.tsx:19-22` header, `:572-584`.
- History — `listMyReviews()` on mount (signed-in, non-guest) + after each completed review — `PresentationChecker.tsx:132-144`, `:206`.

#### `apps/web/src/review/FindingCards.tsx` — shared score header + finding card (BOTH review surfaces — one component so they can never drift)

**Elements**
- [ ] `<ReviewScoreHeader>` — `aria-label="Review scores"`; three tiles `data-testid="score-narrative|score-design|score-content"` — `FindingCards.tsx:116-143`
- [ ] `<FindingCard>` — whole card becomes `role="button"` + Enter/Space keyboard jump when `onJump` set — `FindingCards.tsx:59-113`
- [ ] dimension + severity + action `<Chip>`s — `FindingCards.tsx:48-57`, `:89-93`
- [ ] personalized-example `<blockquote>` — `FindingCards.tsx:100-102`

**Copy**
- [ ] `DIMENSION_LABELS`: "Narrative" / "Design" / "Content" — `FindingCards.tsx:21-25`
- [ ] `SEVERITY_LABELS`: "High impact" / "Medium" / "Polish" — `FindingCards.tsx:27-31`
- [ ] `ACTION_LABELS`: "Cut" / "Demote to appendix" / "Show visually" / "Condense" / "Keep as primary" / "Add" — `FindingCards.tsx:39-46`
- [ ] "Tradeoff: {tradeoff}" — optional reviewer tradeoff line — `FindingCards.tsx:103-107`
- [ ] "→ click to see it" — jump hint on `onJump` cards — `FindingCards.tsx:108-110`
- [ ] "{score}/5" — per-dimension score text — `FindingCards.tsx:137-139`

**Graphics** — none directly; chips are colored text (`SEVERITY_COLORS` `#f38ba8` / `#f9e2af` / `#89b4fa` — `FindingCards.tsx:33-37`).

#### `apps/web/src/poster/sidebar/ReviewTab.tsx` — the editor `review` tab: Postr-native review with block-jump fix cards

**Elements**
- [ ] "Review this poster" `<button>` — runs capture + critique; disabled while `!doc || !posterId || running` — `ReviewTab.tsx:204-218`
- [ ] `<BusyIndicator inline label="Reading your poster…">` — busy button state — `ReviewTab.tsx:213-215`
- [ ] Failure `<div role="alert">` — `ReviewTab.tsx:225-230`
- [ ] `<ReviewScoreHeader>` + "How a first-time viewer reads it" + "Priority call" + severity-grouped `<FindingCard>`s — block anchors wire `onJump` → `onJumpToBlock(blockId)` (`jumpFor`) — `ReviewTab.tsx:232-306`, `:160-164`
- [ ] Follow-up block — "Request your one follow-up" → disclosure → "Run the follow-up" / "Not yet" — `ReviewTab.tsx:308-359`
- [ ] "Start a new review" — `startFresh` (temp cleanup + `run()`) — `ReviewTab.tsx:360-375`
- [ ] `<PaywallPanel>` — reached from the plan pre-gate (`!plan.canReview && !result`) OR a 402 — the pre-gate never hides a mid-review result (the included follow-up must stay reachable at zero credits); never flashes while the plan loads — `ReviewTab.tsx:176-190`, def `:388-447`

**Copy**
- [ ] "Get a scored review of this poster — narrative, design, and content — with fix cards that jump to the block they affect. One follow-up is included." — tab intro — `ReviewTab.tsx:199-203`
- [ ] "Review this poster" — run button label — `ReviewTab.tsx:216`
- [ ] "Reading your poster…" — busy label — `ReviewTab.tsx:214`
- [ ] "Uses one review credit, or your weekly add-on review." — credit hint — `ReviewTab.tsx:219-221`
- [ ] "Something went wrong. Try again, or use Send Feedback so we can look into it." — failure line — `ReviewTab.tsx:226-229`
- [ ] "Revise the poster, then run the follow-up — it checks your revision against these exact findings." — follow-up body — `ReviewTab.tsx:315-318`
- [ ] "Request your one follow-up" — follow-up arm button — `ReviewTab.tsx:324`
- [ ] "This is your one follow-up — the review closes after it." — disclosure — `ReviewTab.tsx:329-331`
- [ ] "The follow-up re-reads your poster exactly as it is now — make your edits first." — disclosure body — `ReviewTab.tsx:332-335`
- [ ] "Run the follow-up" / "Not yet" — disclosure buttons — `ReviewTab.tsx:346`, `:353`
- [ ] "This review is closed — the follow-up was its last pass. A fresh review uses a new credit." — closed body — `ReviewTab.tsx:362-365`
- [ ] "Start a new review" — closed reset button — `ReviewTab.tsx:372`
- [ ] Paywall: "Get feedback on your poster" — heading — `ReviewTab.tsx:409-411`
- [ ] "A review scores narrative, design, and content, then gives you fix cards that jump to the exact block to change — each with a rewritten example from your own poster. One follow-up review is included." — paywall body — `ReviewTab.tsx:412-416`
- [ ] "You've used this week's reviews — your next weekly review opens up in {formatRetryAfter(retryAfterSec)}. A review pack works right away." — quota line (`role="status"`) — `ReviewTab.tsx:417-428`
- [ ] "Get the review pack" / "Add weekly reviews" — SKU buttons (add-on term-holders only) — `ReviewTab.tsx:429-438`
- [ ] "Something went wrong starting checkout. Try again, or use Send Feedback so we can look into it." — checkout-failure alert — `ReviewTab.tsx:439-445`

**Graphics** — none.

Logic notes:
- `inFlightRef` — synchronous check-and-set lock on `run()`: React batches `running`, so a state guard alone would allow duplicate captures and, critically, duplicate credit spends — `ReviewTab.tsx:83-86`, `:102-111`.
- Guest `buy()` stashes the SKU (`stashCheckoutIntent`) and routes account-first to `/auth?plan={sku}` — same as the export paywall — `ReviewTab.tsx:143-158`.
- `tempPathsRef` — capture paths deleted fire-and-forget on unmount and on "Start a new review" — `ReviewTab.tsx:87-100`, `:166-174`.

#### `apps/web/src/poster/Sidebar.tsx` + `apps/web/src/poster/PosterEditor.tsx` — review tab wiring (host files, counted in §6.8 / §6.7)

- [ ] `'review'` in the `SidebarTab` union — `Sidebar.tsx:82`
- [ ] Rail entry `['review', 'review']` — after `['issues', 'issues']`, before `['comments', 'comments']`; absent from the `readOnly` (comments-only) rail — `Sidebar.tsx:626-628` vs `:615-616`
- [ ] Panel mount `{tab === 'review' && (<ReviewTab onJumpToBlock={props.onJumpToBlock} />)}` — `Sidebar.tsx:785-787`
- [ ] Auto-switch exemption `if (tab === 'review') return;` — the review tab is never yanked away on selection: finding clicks select blocks, and without the exemption the first click would bounce the sidebar to Edit — mirrors the `'check'` image/chart precedent at `Sidebar.tsx:338` — `Sidebar.tsx:339-343`
- [ ] `onJumpToBlock` prop — `selectOne(id)` + `scrollIntoView({ behavior: 'smooth', block: 'center' })` on `[data-block-id]` — `PosterEditor.tsx:2331-2337`

#### `apps/web/src/review/reviewApi.ts` — critique API client — no UI, logic only

`requestCritique` wraps `POST /api/review/critique` in `postJson` and translates the two statuses the UI handles specially: 402 → `ReviewPaymentRequiredError` (`reason` `'no_credit' | 'weekly_quota_exceeded'`, optional `retryAfterSec` — tells the panel which pitch to show); 429 rethrown as an `ApiError` whose message carries the human wait from `formatRetryAfter`; everything else propagates the route's snake_case error code (`reviewApi.ts:1-17` header, `:48-58`, `:60`). `listMyReviews` reads `public.poster_reviews` directly via supabase-js — the table's RLS is owner SELECT-only (D3), all writes go through the API's service_role client, so there is nothing to wrap (`reviewApi.ts:18-21` header, `:127`). Response shape `CritiqueResponse { reviewId, stage: 'initial' | 'closed', critique }` (`reviewApi.ts:41-45`).

#### `apps/web/src/review/ingest/*` — client ingest layer — no UI, logic only

Nine modules (`index.ts`, `types.ts`, `normalizeInput.ts`, `guards.ts`, `fromPoster.ts`, `fromPdf.ts`, `fromPptx.ts`, `fromImage.ts`, `uploadReviewPage.ts`): normalize a PDF/PPTX/PNG/JPG (or the live poster) into `NormalizedArtifact { pages, posterDoc?, meta }` ≤ 24 pages; each page lands in the `poster-assets` bucket at `{userId}/review-temp/{sessionId}/page-{n}.jpg` (concurrent ingests never collide) with a 10-minute signed URL (`SIGNED_URL_TTL_SEC = 600`, `uploadReviewPage.ts:20-23`) that the critique call re-fetches through the SSRF guard; failures throw the typed `IngestError` kinds the page maps to `INGEST_ERROR_MESSAGES` (spec §3: typed errors, never silent nulls); `cleanupReviewTemp` best-effort deletes the temp objects (`ingest/index.ts:61`). `fromPoster.ts` is the Postr-native path (canvas capture + structured PosterDoc — the richest input; the standalone page never mounts `#poster-canvas`, so it cannot run there — `PresentationChecker.tsx:5-8` header). `fromPptx.ts` routes through `POST /api/review/render-pptx`.

#### `apps/web/src/seo/routes.json` + `apps/web/vercel.json` — noindex record + edge config (D12)

No UI — data/config only.
- [ ] `app` record `"/presentation-checker"` — title "Presentation Checker — Poster & Talk Review | Postr", description "Upload a poster or talk (PDF, PPTX, PNG) and get narrative, design, and content scores with anchored, personalized fix cards you apply by hand.", robots "noindex,nofollow" — `routes.json:196-200`; consumed defensively via `APP_ROUTE_META['/presentation-checker'] ?? null` — `PresentationChecker.tsx:111`
- [ ] SPA-shell rewrite `/presentation-checker` → `/` — `vercel.json:40`
- [ ] `X-Robots-Tag: noindex, nofollow` header on `/presentation-checker` — `vercel.json:75-78`

#### Gating note (D12) — registered, unlinked; the static flip is the launch checklist

- [ ] The route is registered but deliberately NOT linked from nav; the SEO record stays an `app` (noindex) entry until the launch checklist flips it to a prerendered static record — header comment `PresentationChecker.tsx:13-17`.
- [ ] Launch checklist (`docs/plans/experiments/presentation-checker/launch-checklist.md`, GO-only): move the record to `static` with `index,follow` + h1/copy, prerender + sitemap via the normal build, add the `PublicHeader` nav entry + `/pricing` review tiers/links, extend `BillingResult`'s granted check with `|| plan.canReview`, create the LIVE Stripe prices (`STRIPE_PRICE_REVIEW_PACK` / `STRIPE_PRICE_REVIEW_ADDON`), price `REVIEW_PACK_CREDITS` / `REVIEW_ADDON_WEEKLY_QUOTA` from day-one `[review.critique]` cost lines, and ship the PPTX Docker service (D10) before enabling the PPTX input.

---

### 6.13 Shared Components & Motion

Everything reusable under `components/` + the `motion/` animation module. Cross-referenced elsewhere: `ConsentNotice` (§6.1), `AuthGuard`/`AuthBootstrap`/`SessionExpiredModal` (§6.5), `PricingSection` (§6.3).

**Slice-wide notes**
- No `dialog primitives` file exists. Every modal hand-rolls the same pattern: `data-postr-modal-backdrop` + `data-postr-modal-content` divs driven by `useModalTransition` (§6.14). `LogoPicker` additionally portals to `document.body`. `FeedbackModal`'s panel is `role="dialog" aria-modal="true"` since record 34's review round (R34-7). Since record 36's review round (R36-4) the editor's shortcuts and a paste on the canvas wait for any of these modals, marked or not: `PosterEditor` `modalDialogOpen` calls `editorHistory.ts` `dialogOpen`, which counts the shared markup (`[data-postr-modal-content]`) as undo, ⌘P and Esc already did. `PresetEditModal`, `CopyDesignModal`, `ImportPosterModal`, `ImportConfirmReplaceModal`, `PublishGalleryModal`, `PublishConsentModal`, `InputModal` and `StaplesPrintModal` are still not `role="dialog" aria-modal`, which assistive technology reads; none of them opens in the editor while its switch is off (INSPECTED: `ADJUSTMENTS_ENABLED`, `IMPORT_ENABLED`, `GALLERY_PUBLIC_ENABLED`, `EDITOR_EXTRAS_ENABLED`, or not in the editor); mark one before its switch is turned on.
- **`GALLERY_PUBLIC_ENABLED = false`** (`config/features.ts:21`) makes the entire publish flow dead UI: `PublishFlow` is mounted in `App.tsx:15`, but every trigger is flag-gated (Sidebar "Share to gallery" `Sidebar.tsx:1187`, Profile "Upload external PDF or image" `Profile.tsx:589`, `?publish=1` auto-open `PosterEditor.tsx:1222`). `PublishConsentModal`'s `mode="share"` has **no caller anywhere** — also dead.
- `AuthBootstrap` is **defined but never mounted** anywhere in `src/` (only referenced in a comment in `pages/Share.tsx:4`) — dead component (§10).
- Mount sites: `FeedbackModal`, `PublishFlow`, `SessionExpiredModal`, `ConsentNotice` in `App.tsx:14-24`; `OnboardingTour` in `PosterEditor.tsx:3521`; `UpdateAvailableBanner`/`JustRefreshedBanner` in `Sidebar.tsx:582-583`; `PasswordStrength` in `Auth.tsx:483` + `Profile.tsx:1252`; `RotatingWord` in `Landing.tsx:147`; `AuthGuard` wraps routes in `routes.tsx:152-167`.

```mermaid
flowchart LR
  FB["FeedbackModal"] -->|"submitFeedback"| DT["data/feedback.ts → feedback table"]
  FBS["feedbackStore"] -->|"open(kind, context)"| FB
  IPM["ImportPosterModal"] -->|"pipelines"| IMP["import/* (§6.9)"]
  IPM -->|"success"| ED["/p/:posterId"]
  ICR["ImportConfirmReplaceModal"] -->|"backup first"| PF["exportPostr (.postr)"]
  CDM["CopyDesignModal"] -->|"applyExtractedStyle"| PS["posterStore"]
  LP["LogoPicker"] -->|"user logos"| UL["user_logos table + bucket"]
  NPB["NewPosterButton"] -->|"createPoster / import"| ED
  OT["OnboardingTour"] -->|"finish"| LS["localStorage postr.onboarding-done"]
  PD["PaletteDesigner"] -->|"custom palettes"| LS2["localStorage postr.custom-palettes"]
  UAT["UpdateAvailableToast"] -->|"poll /version.json"| VJ["version.json + __BUILD_ID__"]
```

#### `components/AutosaveStatusPill.tsx` — non-interactive save-state pill (top-right overlay)

**Elements** — none (`pointerEvents: 'none'`; informational `role="status"` only). `PosterEditor.tsx` places it, in a row at the top right with `Glow up preview` (§6.18)

**Copy**
- [ ] "Saving…" — status label — `AutosaveStatusPill.tsx:44`
- [ ] "Not saved — retrying…" — status label while a change is unsaved after a failed write, kept while a retry is out (fix 27; before, "Save failed. Recent changes are not saved." while nothing was retried); no tooltip, the raw error is never shown
- [ ] "Saved · {formatRelative(lastSavedAt)}" — status label template — `AutosaveStatusPill.tsx:55`
- [ ] "just now" — relative time — `AutosaveStatusPill.tsx:23`
- [ ] "{seconds}s ago" — relative time template — `AutosaveStatusPill.tsx:24`
- [ ] "{minutes}m ago" — relative time template — `AutosaveStatusPill.tsx:26`
- [ ] "{hours}h ago" — relative time template — `AutosaveStatusPill.tsx:28`
- [ ] "Saved" — idle label — `AutosaveStatusPill.tsx:61`

**Graphics**
- [ ] yellow pulsing dot — css-dot — `AutosaveStatusPill.tsx:91` — saving state
- [ ] red dot — css-dot — `AutosaveStatusPill.tsx:103` — error state
- [ ] green dot — css-dot — `AutosaveStatusPill.tsx:114` — saved/idle state

#### `components/BusyIndicator.tsx` — labelled indeterminate loading indicator (block + inline variants)

**Elements** — none interactive

**Copy**
- [ ] "{label}" — prop-driven status text (callers supply, e.g. "Reading your spreadsheet…") — `BusyIndicator.tsx:86,101`
- [ ] "{hint}" — prop-driven second line — `BusyIndicator.tsx:102`

**Graphics**
- [ ] `postr-busy-dot` pulsing dot — css-dot — `BusyIndicator.tsx:85` — inline variant
- [ ] `postr-busy-track`/`postr-busy-shuttle` sweeping bar — css-bar — `BusyIndicator.tsx:98-100` — block variant

#### `components/ConfirmModal.tsx` — dark confirmation dialog w/ optional typed confirmation

**Elements**
- [ ] backdrop click — overlay — `ConfirmModal.tsx:66` — calls `onCancel`
- [ ] `Escape` — keyboard shortcut — `ConfirmModal.tsx:47` — calls `onCancel`
- [ ] typed-confirmation input — text input — `ConfirmModal.tsx:117` — placeholder = the required phrase; gates confirm button
- [ ] `{cancelLabel}` (default "Cancel") — button — `ConfirmModal.tsx:139` — calls `onCancel`
- [ ] `{confirmLabel}` (default "Confirm") — button — `ConfirmModal.tsx:154` — calls `onConfirm`; disabled until typed phrase matches; red when `danger`

**Copy**
- [ ] "{title}" — prop heading — `ConfirmModal.tsx:99`
- [ ] "{message}" — prop body — `ConfirmModal.tsx:109`
- [ ] "Type **{typedConfirmation}** to confirm:" — instruction — `ConfirmModal.tsx:114-116`

**Graphics** — none

#### `components/CopyDesignModal.tsx` — "Copy a design": drop poster → extract style → before/after preview → apply palette/font · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

**Elements**
- [ ] backdrop click — overlay — `CopyDesignModal.tsx:184` — `onClose`
- [ ] `Escape` — keyboard shortcut — `CopyDesignModal.tsx:84` — `onClose`
- [ ] `×` (`aria-label="Close"`) — button — `CopyDesignModal.tsx:351` — `onClose`
- [ ] drop zone (click/drag-drop) — dropzone — `CopyDesignModal.tsx:385` — click opens file picker; drop → `handleFile` → `extractStyleFromFile` (`@/import/styleImport`)
- [ ] hidden file input — file input — `CopyDesignModal.tsx:295` — accept `.pdf,.png,.jpg,.jpeg,application/pdf,image/*` (constant `:43`)
- [ ] `Send feedback` — button — `CopyDesignModal.tsx:235` — `useFeedbackStore.open('bug', …)` with title "Copy a design failed", captured log + source file (`:142-149`)
- [ ] `Colours` — checkbox toggle — `CopyDesignModal.tsx:268` — toggles palette adoption
- [ ] `Font — {extracted.fontFamily}` / `Font` — checkbox toggle — `CopyDesignModal.tsx:273` — toggles font adoption; disabled when no font matched
- [ ] `Cancel` — button — `CopyDesignModal.tsx:309` — `onClose`
- [ ] `Apply — undo with ⌘Z` — button — `CopyDesignModal.tsx:313` — `posterStore.applyExtractedStyle({palette, fontFamily})` then `onClose`

**Copy**
- [ ] "Copy a design" — dialog heading + `aria-label` — `CopyDesignModal.tsx:343,193`
- [ ] "Upload a poster you admire — we lift its colours and type and apply them to *your* poster. Copies the look, not the content." — subheading — `CopyDesignModal.tsx:345-349`
- [ ] "Something went wrong." — generic failure notice — `CopyDesignModal.tsx:128`
- [ ] "{StyleImportError.userMessage}" — dynamic notice — `CopyDesignModal.tsx:125,199`
- [ ] "Something went wrong reading the full design." — colours-only alert heading — `CopyDesignModal.tsx:229-231`
- [ ] "You can still apply the colours we found on the page." — colours-only alert body — `CopyDesignModal.tsx:232-234`
- [ ] "We weren't sure about this one — starting with colours only. Toggle fonts on if the match looks right." — low-confidence notice — `CopyDesignModal.tsx:246-249`
- [ ] "◐ Heads up: under {cb.worstPair.type}, “{a}” and “{b}” in the copied palette may look alike. You can still apply it." — colorblind warning template — `CopyDesignModal.tsx:286-290`
- [ ] "Reading the file" / "Reading the colours" / "Matching the design" — extraction stage labels (constant `STAGE_LABELS :45-49`; rendered `:219` with trailing "…")
- [ ] "Reading a PDF or a large image can take a few seconds." — busy hint — `CopyDesignModal.tsx:220`
- [ ] "Drop a poster here or click to browse" — dropzone primary — `CopyDesignModal.tsx:410-412`
- [ ] "PDF · PNG / JPG — a photo of the whole poster works" — dropzone secondary — `CopyDesignModal.tsx:413-415`
- [ ] "Now" / "With copied style" — StyleMiniPreview card labels — `CopyDesignModal.tsx:257,263`

**Graphics**
- [ ] 🎨 — emoji — `CopyDesignModal.tsx:409` — drop zone
- [ ] × — glyph — `CopyDesignModal.tsx:367` — close button
- [ ] ◐ — glyph — `CopyDesignModal.tsx:287` — colorblind warning

#### `components/EditorErrorBoundary.tsx` — editor crash fallback (class error boundary)

**Elements**
- [ ] `Try again` — button — `EditorErrorBoundary.tsx:142` — resets boundary state (`this.reset`)
- [ ] `Back to dashboard` — Link — `EditorErrorBoundary.tsx:158` — navigates to `/dashboard`

**Copy**
- [ ] "Something broke while rendering your poster" — heading — `EditorErrorBoundary.tsx:103`
- [ ] "Your work is safe — Postr auto-saves every few seconds, so nothing you typed before the error has been lost. The error details below help us track down what went wrong." — reassurance — `EditorErrorBoundary.tsx:113-116`
- [ ] "{error.message}" (fallback "Unknown error" `:67`) — error `<pre>` — `EditorErrorBoundary.tsx:132`

**Graphics**
- [ ] ⚠️ — emoji — `EditorErrorBoundary.tsx:93` — above heading

#### `components/FeedbackModal.tsx` — global bug/feature/other feedback form (mounted in App.tsx:14)

**Elements**
- [ ] backdrop click — overlay — `FeedbackModal.tsx:87` — `close()`
- [ ] `Escape` — keyboard shortcut — `FeedbackModal.tsx:52` — `close()`
- [ ] `Bug` — kind-select button — `FeedbackModal.tsx:157` (constant `KINDS :12-16`, render `:154-187`) — `setKind('bug')`
- [ ] `Feature` — kind-select button — same — `setKind('feature')`
- [ ] `Other` — kind-select button — same — `setKind('other')`
- [ ] title input — text input — `FeedbackModal.tsx:206` — maxLength 120
- [ ] details textarea — textarea — `FeedbackModal.tsx:245` — maxLength 4000, 6 rows
- [ ] `Attach {filename}` — checkbox, ticked on every open — `FeedbackModal.tsx:316` — toggles attachment inclusion
- [ ] `Include console log` — checkbox, **unticked on every open** (privacy by default, Law 25 s. 9.1; record 24) — `FeedbackModal.tsx:350` — the log is sent only when ticked (`:76`); `components/__tests__/FeedbackModal.privacyDefault.test.tsx` enters at Copy a design's failed read → "Send feedback"
- [ ] `Cancel` — button — `FeedbackModal.tsx:382` — `close()`
- [ ] `Send` / `Sending…` — submit button — `FeedbackModal.tsx:398` — `submitFeedback(...)` (`@/data/feedback`); disabled while submitting or title/body blank
- [ ] `Close` — button (success view) — `FeedbackModal.tsx:459` — `close()`

**Copy**
- [ ] "Send feedback" — heading — `FeedbackModal.tsx:125`
- [ ] "Bug reports and feature requests go straight to the developer. We read everything — thank you for taking the time." — intro — `FeedbackModal.tsx:135-137`
- [ ] "Type" — field label — `FeedbackModal.tsx:151`
- [ ] "Something broken or unexpected" — Bug hint (constant `:13`) — `FeedbackModal.tsx:183`
- [ ] "An idea or missing capability" — Feature hint (constant `:14`) — `:183`
- [ ] "Questions, praise, anything else" — Other hint (constant `:15`) — `:183`
- [ ] "Title" — field label — `FeedbackModal.tsx:204`
- [ ] "Short summary of the issue" / "A one-line headline" — title placeholders (bug/other) — `FeedbackModal.tsx:211-213`
- [ ] "Details" — field label — `FeedbackModal.tsx:243`
- [ ] "What did you expect to happen? What actually happened? Steps to reproduce if you remember." — bug body placeholder — `FeedbackModal.tsx:250-251`
- [ ] "Describe what you would like to see. The more context the better." — non-bug body placeholder — `FeedbackModal.tsx:252`
- [ ] "{body.length} / 4000" — char counter — `FeedbackModal.tsx:273`
- [ ] "Diagnostic context" — section label — `FeedbackModal.tsx:299`
- [ ] "({formatBytes(size)})" — attachment size — `FeedbackModal.tsx:331` (helper `:427-431`)
- [ ] "({n} chars)" — log size — `FeedbackModal.tsx:354`
- [ ] "Helps us reproduce the bug. Nothing is sent until you click Send." — privacy note — `FeedbackModal.tsx:359`
- [ ] "Unknown error. Please try again." — submit error fallback — `FeedbackModal.tsx:78` (rendered `:377`)
- [ ] "Thanks — got it." — success heading — `FeedbackModal.tsx:453`
- [ ] "Your feedback is in the queue. If you left contact info in your profile, we may reach out with follow-up questions." — success body — `FeedbackModal.tsx:456-458`

**Graphics**
- [ ] ✓ in purple circle — glyph/css — `FeedbackModal.tsx:436-451` — success view

#### `components/ImportConfirmReplaceModal.tsx` — "replace non-empty poster?" guard w/ .postr backup shortcut

**Elements**
- [ ] backdrop click — overlay — `ImportConfirmReplaceModal.tsx:72` — `onCancel`
- [ ] `Escape` — keyboard shortcut — `ImportConfirmReplaceModal.tsx:39` — `onCancel`
- [ ] `Download .postr` / `Saving…` / `✓ Saved` — button — `ImportConfirmReplaceModal.tsx:96` — `exportPostr(doc)` → triggers browser download of `{title}.postr`
- [ ] `Cancel` — button — `ImportConfirmReplaceModal.tsx:116` — `onCancel`
- [ ] `Replace poster` — danger button — `ImportConfirmReplaceModal.tsx:119` — `onConfirm`

**Copy**
- [ ] "Replace this poster?" — heading — `ImportConfirmReplaceModal.tsx:75`
- [ ] "The current poster's blocks will be removed and replaced with the imported content. **This cannot be undone.**" — warning — `ImportConfirmReplaceModal.tsx:77-80`
- [ ] "Save current as .postr first?" — backup callout — `ImportConfirmReplaceModal.tsx:93`
- [ ] "A losslessly-restorable backup of the current poster." — backup callout — `ImportConfirmReplaceModal.tsx:93-94`

**Graphics**
- [ ] 💾 — emoji — `ImportConfirmReplaceModal.tsx:93` — backup callout

#### `components/ImportPosterModal.tsx` — PDF/PPTX/image/.postr import wizard (pick → extracting → preview → committing) · **Hidden while `IMPORT_ENABLED` is off (record 29).**

**Elements**
- [ ] backdrop click — overlay — `ImportPosterModal.tsx:326` — `onClose` (inert while committing)
- [ ] `Escape` — keyboard shortcut — `ImportPosterModal.tsx:112` — `onClose` (blocked while committing)
- [ ] `×` (`aria-label="Close"`) — button — `ImportPosterModal.tsx:454` — `onClose`
- [ ] drop zone (click/drag-drop) — dropzone — `ImportPosterModal.tsx:488` — click opens picker; drop → `handleFile` (routes to `importPostr` / `extractFromPptx` / `extractFromPdf` / `extractFromImage` by extension)
- [ ] hidden file input — file input — `ImportPosterModal.tsx:402` — accept `.pdf,.postr,.pptx,.png,.jpg,.jpeg,…` (constant `ACCEPT :50-52`)
- [ ] `Send feedback` — button — `ImportPosterModal.tsx:343` — opens FeedbackModal with title "Import failed{: filename}", stack + captured log + source file
- [ ] `Dismiss` — button — `ImportPosterModal.tsx:359` — clears failure banner
- [ ] `Cancel` — button — `ImportPosterModal.tsx:930` — `onClose`
- [ ] `Create poster from import` (new) / `Replace current poster` (replace) — confirm button — `ImportPosterModal.tsx:921` (labels `:420-422`) — `upsertPoster` → `posterStore.setPoster` → sets `sessionStorage['postr.autoArrangeOnLoad']` → navigates to `/p/{id}` (new mode only, `:314`)

**Copy**
- [ ] "Import poster" — heading — `ImportPosterModal.tsx:446`
- [ ] "Drop a PDF, PowerPoint, image, or .postr file. We extract the content into editable blocks at their original positions." — sub (new mode) — `ImportPosterModal.tsx:450`
- [ ] "Replace the current poster with content from a PDF, PowerPoint, image, or .postr file." — sub (replace mode) — `ImportPosterModal.tsx:451`
- [ ] "Something went wrong." — failure banner heading — `ImportPosterModal.tsx:335`
- [ ] "We couldn't finish importing this file. The error details and the file you uploaded are ready to share with our team — click below to review and send." — failure body — `ImportPosterModal.tsx:337-341`
- [ ] "Sign-in expired. Please refresh and try again." — error — `ImportPosterModal.tsx:178`
- [ ] "Unsupported file type. Drop a .pdf, .pptx, image, or .postr file." — error — `ImportPosterModal.tsx:238-240`
- [ ] "{PdfImportError.message}" — verbatim user-actionable error — `ImportPosterModal.tsx:263`
- [ ] "{commit error}" (fallback "Save failed." `:317`) — commit error — `:318`
- [ ] "Drop file here or click to browse" — dropzone primary — `ImportPosterModal.tsx:512-514`
- [ ] "PDF · PowerPoint · PNG / JPG · .postr bundle" — dropzone secondary — `ImportPosterModal.tsx:515-517`
- [ ] "**What comes across.** PowerPoint files bring their text, images, and tables. PDF and image imports are text-only — we capture titles, headings, authors, body text, captions, and references at their original positions, but figures, charts, and logos must be re-added from the Insert tab. Image-based imports take ~30–90s." — expectations callout — `ImportPosterModal.tsx:531-536`
- [ ] "Reading file" / "Detecting text blocks" / "Processing page" / "Calling vision model" / "Building preview" / "Ready" / "Error" — stage labels (constant `STAGE_LABELS :542-554`; rendered `:688,773`)
- [ ] "Reading the page layout…" / "Locating the title and authors…" / "Detecting section headings…" / "Mapping the reading order…" / "Capturing body text…" / "Cross-checking column boundaries…" / "Inspecting captions and footnotes…" / "Aligning text to its original position…" / "Tidying up the block structure…" / "Almost there — finalising blocks…" — rotating typewriter phrases (constant `LLM_WORKING_PHRASES :579-590`; rendered `:748`)
- [ ] "This is taking a little longer than usual ({elapsedSec}s) — hang tight, your work won't be lost." — long-wait hint (≥30s) — `ImportPosterModal.tsx:764-767`
- [ ] "{stage} — still working, this is taking longer than usual" — sr-only live-region template — `ImportPosterModal.tsx:772-775`
- [ ] "{textBlocks} text block{s} (incl. {n} heading{s}) · {n} image{s} · {w}″ × {h}″" — preview stats template — `ImportPosterModal.tsx:844-848`
- [ ] "preview" — thumbnail fallback text — `ImportPosterModal.tsx:837`
- [ ] "Source preview" — thumbnail img alt — `ImportPosterModal.tsx:833`
- [ ] "Bundle hash check failed — the file may have been edited outside Postr." — .postr warning — `ImportPosterModal.tsx:204-205`
- [ ] "Saving poster…" — committing state — `ImportPosterModal.tsx:887`
- [ ] "This usually takes a second or two." — committing sub — `ImportPosterModal.tsx:877`

**Graphics**
- [ ] 📥 — emoji — `ImportPosterModal.tsx:511` — drop zone
- [ ] ✓ / ● / ○ — glyphs — `ImportPosterModal.tsx:669` — stage list bullets
- [ ] ▍ blinking caret — glyph/css — `ImportPosterModal.tsx:749-761` — typewriter line
- [ ] × — glyph — `ImportPosterModal.tsx:470` — close button
- [ ] source thumbnail — img (pdfjs canvas render) — `ImportPosterModal.tsx:831-835` — preview panel

#### `components/InputModal.tsx` — dark prompt dialog (window.prompt replacement)

**Elements**
- [ ] backdrop click — overlay — `InputModal.tsx:55` — `onCancel`
- [ ] `Escape` — keyboard shortcut — `InputModal.tsx:42` — `onCancel`
- [ ] `Enter` — keyboard shortcut — `InputModal.tsx:43` — `onConfirm(value)` when non-empty
- [ ] text input — input — `InputModal.tsx:86` — placeholder from prop
- [ ] `Cancel` — button — `InputModal.tsx:107` — `onCancel`
- [ ] `{confirmLabel}` (default "Save") — button — `InputModal.tsx:122` — `onConfirm(value)`; disabled when blank

**Copy**
- [ ] "{title}" — prop heading — `InputModal.tsx:81`
- [ ] "{message}" — prop body — `InputModal.tsx:84`

**Graphics** — none

#### `components/LogoPicker.tsx` — 3-tab institution-logo picker (Presets / My Logos / Upload), portaled to body

**Elements**
- [ ] backdrop click — overlay — `LogoPicker.tsx:227` — `onClose`
- [ ] `Escape` — keyboard shortcut — `LogoPicker.tsx:93` — `onClose`
- [ ] `×` (`aria-label="Close"`) — button — `LogoPicker.tsx:282` — `onClose`
- [ ] `Presets` — tab button — `LogoPicker.tsx:315` (tab list `:310-313`) — switches tab
- [ ] `My Logos` — tab button — same — switches tab; triggers `listUserLogos()` (`:81`)
- [ ] `Upload` — tab button — same — switches tab
- [ ] search input — search input — `LogoPicker.tsx:411` — filters preset catalog
- [ ] `All` — region filter button — `LogoPicker.tsx:421` (regions constant `:400-407`) — filters presets
- [ ] `US Northeast` — region button — same (label from `REGION_LABELS`, `poster/logoPresets.ts:167`)
- [ ] `US South` — region button — same (`logoPresets.ts:168`)
- [ ] `US Midwest` — region button — same (`logoPresets.ts:169`)
- [ ] `US West` — region button — same (`logoPresets.ts:170`)
- [ ] `Canada` — region button — same (`logoPresets.ts:171`)
- [ ] preset card (`{p.name}` / `Loading…` + `{p.location}`) — button (repeater over `LOGO_PRESETS`) — `LogoPicker.tsx:471` — `resolvePresetLogo(preset)` → `onPick(url)` → `onClose`
- [ ] `+ Upload a logo` — empty-state button — `LogoPicker.tsx:592` — switches to Upload tab
- [ ] my-logo card button (`{logo.name}` + "Click to insert") — button — `LogoPicker.tsx:649` — `onPick(logo.signedUrl)` → `onClose`
- [ ] `×` (`title="Delete logo"`, `aria-label="Delete {logo.name}"`) — button — `LogoPicker.tsx:678` — native `window.confirm("Delete "{name}" from your logo library?")` (`:201`) → `deleteUserLogo`
- [ ] upload dropzone label — label/file trigger — `LogoPicker.tsx:720` — opens file picker
- [ ] hidden file input — file input — `LogoPicker.tsx:749` — accept `image/*`; pick → base64 → `onPick(dataUrl)` → `onClose` + background `uploadUserLogo` (`:153-198`)

**Copy**
- [ ] "Pick a logo" — heading — `LogoPicker.tsx:275`
- [ ] "Search a preset university, reuse one from your library, or upload a new file." — subheading — `LogoPicker.tsx:277-280`
- [ ] "Search 80+ North American universities…" — search placeholder — `LogoPicker.tsx:415`
- [ ] "**Heads up:** preset previews pull 256 × 256 favicons from Google's public service. Some schools return a letter mark instead of their crest, and none are print quality. For your final export, switch to the **Upload** tab and use your institution's official logo." — quality warning — `LogoPicker.tsx:452-456`
- [ ] "{filtered.length} / {LOGO_PRESETS.length} presets" — count line — `LogoPicker.tsx:459`
- [ ] "Loading…" — preset button loading text — `LogoPicker.tsx:536`
- [ ] "{p.name} logo" — preset img alt template — `LogoPicker.tsx:500`
- [ ] "Loading your logos…" — My Logos loading — `LogoPicker.tsx:570`
- [ ] "Your logo library is empty. Upload a logo once and it'll be available here across every poster on your account." — empty state — `LogoPicker.tsx:588-591`
- [ ] "Click to insert" — logo card hint — `LogoPicker.tsx:675`
- [ ] "Upload a PNG, JPEG, SVG, or WebP file. It'll be saved to your logo library so you can reuse it on future posters — up to 25 logos per account, 10 MB each." — upload explainer — `LogoPicker.tsx:715-719`
- [ ] "Uploading…" — upload busy text — `LogoPicker.tsx:736`
- [ ] "Click to pick an image file" — dropzone primary — `LogoPicker.tsx:742`
- [ ] "It'll be inserted straight into the logo block." — dropzone secondary — `LogoPicker.tsx:744`
- [ ] ""{name}" isn't an image. Upload PNG, JPEG, SVG, or WebP." — validation error template — `LogoPicker.tsx:160`
- [ ] ""{name}" is {x} MB — logos must be under 10 MB." — validation error template — `LogoPicker.tsx:164-166`
- [ ] "Could not read the picked file." / "Upload failed." / "Delete failed." / "Failed to load logos." / "Failed to load logo." — error fallbacks — `LogoPicker.tsx:176,194,206,84,120`
- [ ] "Delete "{logo.name}" from your logo library?" — native confirm text — `LogoPicker.tsx:201`

**Graphics**
- [ ] ⚠️ — emoji — `LogoPicker.tsx:350` — error banner
- [ ] 🖼 — emoji — `LogoPicker.tsx:586` — My Logos empty state
- [ ] 📁 — emoji — `LogoPicker.tsx:739` — upload dropzone
- [ ] × — glyph — `LogoPicker.tsx:295` — header close
- [ ] preset favicon — img (Google s2 256px) — `LogoPicker.tsx:498` — preset cards
- [ ] user logo thumb — img (signed URL) — `LogoPicker.tsx:633` — My Logos cards

#### `components/NewPosterButton.tsx` — dashboard "+ New poster" + "Import…" pair w/ chevron menu

**Elements**
- [ ] `+ New poster` / `Creating…` — button — `NewPosterButton.tsx:60` — `createPoster()` → navigate `/p/{id}` (the row's `data` is the posters table's column default, not `DEFAULT_STYLES`: record 37 R37-1, PLAN's Later list)
- [ ] `Import…` (`aria-label="Import an existing poster"`, `data-postr-import-cta`) — button — `NewPosterButton.tsx:68` — opens ImportPosterModal (mode "new")
- [ ] `▾` (`aria-label="More poster options"`, `aria-haspopup="menu"`) — button — `NewPosterButton.tsx:79` — toggles menu
- [ ] `＋ New blank poster` — menuitem — `NewPosterButton.tsx:102` — same as primary
- [ ] `📥 Import PDF / image / .postr…` — menuitem — `NewPosterButton.tsx:110` — opens ImportPosterModal

**Copy**
- [ ] "Text-only for image inputs · figures stay manual" — menu sublabel — `NewPosterButton.tsx:119-121`
- [ ] "{error}" (fallback "Failed to create poster" `:46`) — error line — `NewPosterButton.tsx:126`

**Graphics**
- [ ] 📥 — emoji — `NewPosterButton.tsx:76,117` — import button + menu item
- [ ] ▾ — glyph — `NewPosterButton.tsx:88` — chevron trigger
- [ ] ＋ — glyph — `NewPosterButton.tsx:108` — menu item

#### `components/OnboardingTour.tsx` — 8-step click-through editor tour (spotlight + tooltip)

**Elements**
- [ ] `Skip tour` — button — `OnboardingTour.tsx:393` — `finish()` → sets `localStorage['postr.onboarding-done']`
- [ ] `Back` — button — `OnboardingTour.tsx:397` — previous step (hidden on step 1)
- [ ] `Next →` / `Done` — button — `OnboardingTour.tsx:400` — advance / finish
- [ ] Behaviour (fix 03): each step names its targets in order of preference and highlights the first present in the page; the highlight follows its target and the window every frame while a step is shown; a step is prepared once (opens a collapsed sidebar, picks the tab by its label, scrolls the target vertically inside its own panel), not again when a modal closes; the dimming strips are clamped to the window on all four sides

**Copy** (all in `STEPS` constant `:44-109`; rendered `:379-390`)
- [ ] "Your poster canvas" — step 1 title — `:47`
- [ ] "Click any block to select it, drag to move, and resize from the corner handle." — step 1 body — `:48`
- [ ] "Already have a poster? Import it" — step 2 title — `:54`
- [ ] "Drop a PDF, image, or .postr bundle. Text-layer PDFs land every paragraph AND embedded figure as editable blocks. Image-based files (flattened PDFs, JPG/PNG scans) bring in the text only — figures and tables need to be re-added with the Insert tab…" (full string 380 chars, trimmed) — step 2 body — `:55`
- [ ] "Author list & institutions" — step 3 title — `:61`
- [ ] "Define institutions once, then assign each author to one or more — the byline auto-formats with superscript footnotes (¹University A · ²University B). No other poster tool gets this right." — step 3 body — `:62`
- [ ] "References with citation styles" — step 4 title — `:68`
- [ ] "Import .bib or .ris files, add citations manually, or paste pre-formatted references straight from your manuscript. Imported and typed references come out in APA 7 …" — step 4 body — `:69`
- [ ] "Plot code readability check" — step 5 title — `:78`
- [ ] "Paste your R or Python plotting code to verify figure text will be legible at print size. Drag the gray rectangle on the canvas, or select an image block to lock to its exact dimensions." — step 5 body — `:79`
- [ ] "Pre-flight issues" — step 6 title — `:85`
- [ ] "Automated lint scans for blocks off-canvas, empty figures, missing authors, leftover placeholder text, and more. The red badge counts pending problems — click any issue to jump to the offending block." — step 6 body — `:86`
- [ ] "Export, print, or save .postr" — step 7 title — `:92`
- [ ] "Save as PDF, email to any Staples kiosk, publish to the gallery — or download a lossless .postr bundle (poster JSON + every figure) you can re-import later from any browser." — step 7 body (flag-ON variant) — `:94`
- [ ] "Save as PDF, email to any Staples kiosk — or download a lossless .postr bundle (poster JSON + every figure) you can re-import later from any browser." — step 7 body (**active**, `GALLERY_PUBLIC_ENABLED=false`) — `:95`
- [ ] "Conference guidelines" — step 8 title — `:102`
- [ ] "Quick reference for poster sizes and font minimums from APA, SfN, APS, ECNP, and more. Open it with this button when you need it." — step 8 body on the closed panel's toggle — `:104`
- [ ] "Quick reference for poster sizes and font minimums from APA, SfN, APS, ECNP, and more. Close it to give the canvas more room." — step 8 body on the open panel — `:105`
- [ ] "{step + 1}/8" — step counter — `OnboardingTour.tsx:385`

**Graphics**
- [ ] pulsing purple highlight border — css-animation (`postr-tour-pulse`, injected `:193-198`) — `:360-376` — around target element
- [ ] 4 dark overlay rects — css — `:346-358` — spotlight cutout, clamped to the window on all four sides (fix 03)

#### `components/PaletteDesigner.tsx` — custom-palette builder modal (Manual / Random / From text / From image) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

**Elements**
- [ ] backdrop click — overlay — `PaletteDesigner.tsx:272` — `onCancel`
- [ ] `Escape` — keyboard shortcut — `PaletteDesigner.tsx:186` — `onCancel`
- [ ] `🎨 Manual` — tab button — `PaletteDesigner.tsx:328` (constant `TABS :62-67`) — switches panel
- [ ] `🎲 Random` — tab button — same
- [ ] `📝 From text` — tab button — same
- [ ] `🖼️ From image` — tab button — same
- [ ] Background color input — color input — `PaletteDesigner.tsx:587` (roles from `ROLE_LABELS :69-77`, render `:570-621`) — `updateRole('bg', hex)`
- [ ] Background hex input — text input — `PaletteDesigner.tsx:601` — same
- [ ] Primary text color + hex inputs — same pair — `updateRole('primary', …)`
- [ ] Accent color + hex inputs — same pair — `updateRole('accent', …)`
- [ ] Accent 2 color + hex inputs — same pair — `updateRole('accent2', …)`
- [ ] Muted color + hex inputs — same pair — `updateRole('muted', …)`
- [ ] Header BG color + hex inputs — same pair — `updateRole('headerBg', …)` (auto-flips headerFg for contrast, `:213-215`)
- [ ] Header text color + hex inputs — same pair — `updateRole('headerFg', …)`
- [ ] strategy select — select — `PaletteDesigner.tsx:644` — options from `STRATEGY_LABELS` (`poster/paletteTools.ts:234-240`): `Monochromatic`, `Analogous`, `Complementary`, `Triadic`, `Split complementary`
- [ ] `Colorblind-friendly only` — checkbox — `PaletteDesigner.tsx:688` — persists `localStorage['postr.cb-random-pref']`
- [ ] `🎲 Shuffle palette` — button — `PaletteDesigner.tsx:701` — `generateRandomPalette`/`generateRandomCBSafePalette`
- [ ] hex-paste textarea — textarea — `PaletteDesigner.tsx:771` — feeds `parsePaletteText`
- [ ] `Apply` — button — `PaletteDesigner.tsx:802` — `hexListToPalette` → jumps to Manual tab
- [ ] image dropzone (click/drag-drop) — dropzone — `PaletteDesigner.tsx:839` — `extractPaletteFromImage(file)`
- [ ] hidden image file input — file input — `PaletteDesigner.tsx:873` — accept `image/*`
- [ ] `×` (`aria-label="Dismiss warning"`) — button — `PaletteDesigner.tsx:416` — dismisses CB collision warning
- [ ] palette-name input — text input — `PaletteDesigner.tsx:497` — placeholder "Palette name (e.g. Lab Green)", maxLength 60
- [ ] `Save palette and apply` — button — `PaletteDesigner.tsx:520` — `onSave({name, ...palette})`
- [ ] `Cancel` — button — `PaletteDesigner.tsx:527` — `onCancel`

**Copy**
- [ ] "🎨 Edit "{initialName}"" / "🎨 Create custom palette" — heading template — `PaletteDesigner.tsx:309`
- [ ] "Build a 7-role palette by hand, generate one from color theory, paste hex codes from Coolors / Adobe, or extract dominant colors from any image." — subheading — `PaletteDesigner.tsx:311-315`
- [ ] "Background" / "Primary text" / "Accent" / "Accent 2" / "Muted" / "Header BG" / "Header text" — role labels (constant `ROLE_LABELS :69-77`, render `:580`)
- [ ] "Poster canvas color" / "Body + title color" / "Main accent / links" / "Secondary accent" / "Borders, captions" / "Heading fill color" / "Heading text color" — role help (same constant, render `:583`)
- [ ] ""{a}" and "{b}" look nearly identical under {type}. Shift one toward blue or yellow to keep them distinguishable." — CB warning template — `PaletteDesigner.tsx:412-415`
- [ ] "Introduction" — preview header chip — `PaletteDesigner.tsx:457`
- [ ] "Sample poster heading" — preview heading — `PaletteDesigner.tsx:467`
- [ ] "Body text looks like this — muted text like this — with accent and accent 2 highlights." — preview body — `PaletteDesigner.tsx:475-483`
- [ ] "Color theory strategy" — section label — `PaletteDesigner.tsx:643`
- [ ] "Single hue, varied saturation and lightness. Calm and focused." — monochromatic help — `PaletteDesigner.tsx:745`
- [ ] "Adjacent hues on the wheel (±30°). Natural and harmonious." — analogous help — `:747`
- [ ] "Opposite hues (180°). High contrast, grabs attention." — complementary help — `:749`
- [ ] "Three evenly spaced hues (120°). Balanced and vibrant." — triadic help — `:751`
- [ ] "Base + two adjacent to its complement. Less harsh than pure complementary." — split-complementary help — `:753`
- [ ] "— filters out palettes whose accents collapse under red-green or blue-yellow deficiency" — CB checkbox hint — `PaletteDesigner.tsx:695-698`
- [ ] "{key}: {hex}" — swatch tooltip template — `PaletteDesigner.tsx:716`
- [ ] "Keep rolling until it feels right — then tweak individual roles in the Manual tab before saving." — random-tab footnote — `PaletteDesigner.tsx:734-736`
- [ ] "Paste hex codes or a palette URL" — text-tab label — `PaletteDesigner.tsx:770`
- [ ] "e.g.\n#264653, #2A9D8F, #E9C46A, #F4A261, #E76F51\n\nor https://coolors.co/palette/264653-2a9d8f-e9c46a-f4a261-e76f51" — textarea placeholder — `PaletteDesigner.tsx:774`
- [ ] "Works with Coolors.co URLs, Adobe swatch exports, JSON arrays, or any text containing hex codes. Colors are assigned to roles by luminance — lightest becomes background, darkest becomes primary." — text-tab help — `PaletteDesigner.tsx:797-801`
- [ ] "No hex codes detected. Paste something like #264653, #2A9D8F, #E9C46A… or a Coolors.co URL." — text error — `PaletteDesigner.tsx:232-234`
- [ ] "Upload an image to extract its palette" — image-tab label — `PaletteDesigner.tsx:838`
- [ ] "Analyzing image…" / "Click to upload or drag an image here" — dropzone states — `PaletteDesigner.tsx:866-868`
- [ ] "PNG, JPG, or WebP — a photo, a screenshot, anything" — dropzone sub — `PaletteDesigner.tsx:871`
- [ ] "The image never leaves your browser — pixels are sampled on-device and the file is discarded after extraction." — privacy note — `PaletteDesigner.tsx:892-895`
- [ ] "Could not read that image." — image error fallback — `PaletteDesigner.tsx:253`
- [ ] "Please name your palette." — name validation — `PaletteDesigner.tsx:263`
- [ ] "Palette name (e.g. Lab Green)" — name placeholder — `PaletteDesigner.tsx:503`

**Graphics**
- [ ] 🎨 — emoji — `PaletteDesigner.tsx:309,63` — header + Manual tab
- [ ] 🎲 — emoji — `PaletteDesigner.tsx:64,702` — Random tab + shuffle button
- [ ] 📝 — emoji — `PaletteDesigner.tsx:65` — From text tab
- [ ] 🖼️ — emoji — `PaletteDesigner.tsx:66,864` — From image tab + dropzone
- [ ] ⚠ — glyph — `PaletteDesigner.tsx:410` — CB warning
- [ ] 7-swatch strip — css swatches — `PaletteDesigner.tsx:713-725` — Random tab
- [ ] live preview card — css — `PaletteDesigner.tsx:434-484` — always-visible sample poster

#### `components/PasswordStrength.tsx` — inline password strength bar + rule checklist

**Elements** — none interactive

**Copy**
- [ ] "Weak" / "Fair" / "Good" / "Strong" / "Excellent" — strength labels — `PasswordStrength.tsx:38-42` (render `:51`)
- [ ] "At least 8 characters" — rule (constant `RULES :14`, render `:61`)
- [ ] "Uppercase letter (A-Z)" — rule — `:15`
- [ ] "Lowercase letter (a-z)" — rule — `:16`
- [ ] "Number (0-9)" — rule — `:17`
- [ ] "Symbol (!@#$...)" — rule — `:18`

**Graphics**
- [ ] color-coded strength bar — css-bar — `PasswordStrength.tsx:48-49` — above checklist
- [ ] ✓ / ○ — glyphs — `PasswordStrength.tsx:60` — per-rule pass/pending

#### `components/PosterCard.tsx` — dashboard poster tile (thumbnail/mini-render + hover actions)

**Elements**
- [ ] card link (`aria-label={title}`) — Link — `PosterCard.tsx:243` — navigates to `/p/{row.id}`
- [ ] `Duplicate` (`aria-label="Duplicate {title}"`) — hover button — `PosterCard.tsx:273` — `onDuplicate(row)`
- [ ] `Delete` (`aria-label="Delete {title}"`) — hover button — `PosterCard.tsx:284` — `onDelete(row)`

**Copy**
- [ ] "Untitled Poster" — title fallback — `PosterCard.tsx:238`
- [ ] "just now" / "{m}m ago" / "{h}h ago" / "{d}d ago" — last-edited templates — `PosterCard.tsx:29-35`
- [ ] "Untitled" — mini-preview title fallback — `PosterCard.tsx:142`
- [ ] "References" — mini-preview references block texture — `PosterCard.tsx:222`
- [ ] "P" — letter-initial fallback when no title — `PosterCard.tsx:75`
- [ ] "{row.title || 'Poster preview'}" — thumbnail img alt — `PosterCard.tsx:63`

**Graphics**
- [ ] stored thumbnail — img — `PosterCard.tsx:61` — card top (falls back on error)
- [ ] synthetic mini-preview — css block-render (title/authors/heading/text/image/table/references rects) — `PosterCard.tsx:88-230` — card top
- [ ] block image — img — `PosterCard.tsx:186` — inside mini-preview

- [ ] *Dead/removed UI: the per-card "Publish" hover action was deleted when the gallery froze — see comment `PosterCard.tsx:262-271` and `config/features.ts:15-19`.*

#### `components/PresetEditModal.tsx` — manage/edit saved style presets from Profile (localStorage `postr.style-presets`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**

**Elements**
- [ ] backdrop click — overlay — `PresetEditModal.tsx:225` — `onClose`
- [ ] `Escape` — keyboard shortcut — `PresetEditModal.tsx:118` — `cancelEdit()` (edit view) or `onClose()` (list)
- [ ] `Edit` (`title="Edit preset"`) — per-row button — `PresetEditModal.tsx:349` — `startEdit(i)`
- [ ] `Delete` (`title="Delete preset"`) — per-row button — `PresetEditModal.tsx:357` — `deleteAt(i)` → persists
- [ ] name input — text input — `PresetEditModal.tsx:374` — maxLength 80
- [ ] font-family select — select — `PresetEditModal.tsx:387` — options = `FONTS` keys (`poster/constants`)
- [ ] palette select — select — `PresetEditModal.tsx:402` — optgroups "Curated" (`PALETTES`) + "Your palettes" (custom)
- [ ] size (pt) number input — number input — `PresetEditModal.tsx:518` — min 8 / max 300, per level (levels constant `STYLE_LEVELS :67-72`)
- [ ] weight select — select — `PresetEditModal.tsx:535` — options = `FONT_WEIGHTS` (`poster/constants`) · **Hidden while `ADJUSTMENTS_ENABLED` is off (record 29).**
- [ ] `Slanted` — italic checkbox — `PresetEditModal.tsx:563`
- [ ] border select — select — `PresetEditModal.tsx:591` — options (constant `BORDER_OPTIONS :74-80`): `None`, `Underline`, `Left bar`, `Boxed`, `Thick underline`
- [ ] alignment select — select — `PresetEditModal.tsx:608` — options `Left`, `Center`
- [ ] `Filled background` — checkbox — `PresetEditModal.tsx:632`
- [ ] `Cancel` — edit-view button — `PresetEditModal.tsx:673` — `cancelEdit()`
- [ ] `Save changes` — edit-view button — `PresetEditModal.tsx:676` — validates + persists to localStorage
- [ ] `Close` — list-view button — `PresetEditModal.tsx:681` — `onClose`

**Copy**
- [ ] "🎨 Manage style presets" / "✏️ Editing "{name}"" — heading templates — `PresetEditModal.tsx:263-265`
- [ ] "Presets snapshot the font, palette, type styles, and heading look you saved from the editor. Edit them here or delete what you no longer need." — list sub — `PresetEditModal.tsx:269`
- [ ] "Changes apply the next time you load this preset in the editor." — edit sub — `PresetEditModal.tsx:270`
- [ ] "No saved presets yet. In the editor, adjust a poster's style, then click **Save as style preset** in the Style tab." — empty state — `PresetEditModal.tsx:297-300`
- [ ] "{p.fontFamily} · {p.paletteName}" — row meta template — `PresetEditModal.tsx:345`
- [ ] "Name" / "Font family" / "Palette" — field labels — `PresetEditModal.tsx:373,386,401`
- [ ] "To create a new custom palette, open a poster in the editor — the Style tab has a full palette designer (manual / random / from text / from image)." — palette help — `PresetEditModal.tsx:463-467`
- [ ] "Type styles" — section label — `PresetEditModal.tsx:472`
- [ ] "Title" / "Headings" / "Body" / "Authors" — level labels (constant `STYLE_LEVELS :67-72`, render `:503`)
- [ ] "{currentPt}pt" — size readout template — `PresetEditModal.tsx:506`
- [ ] "Size (pt)" / "Weight" / "Italic" / "Border" / "Alignment" — mini-field labels — `PresetEditModal.tsx:517,534,551,590,607`
- [ ] "Heading decoration" — section label — `PresetEditModal.tsx:582`
- [ ] "Name cannot be empty." — validation — `PresetEditModal.tsx:160`
- [ ] "Another preset already has that name." — validation — `PresetEditModal.tsx:168`
- [ ] "{hex}" — swatch tooltip — `PresetEditModal.tsx:443`

**Graphics**
- [ ] 🎨 / ✏️ — emoji — `PresetEditModal.tsx:264-265` — headings
- [ ] 5 palette swatches — css swatches — `PresetEditModal.tsx:439-453` — under palette select

#### `components/PublicFooter.tsx` — shared 4-column sitemap footer

**Elements**
- [ ] logo + "Postr" — Link — `PublicFooter.tsx:25` — `/`
- [ ] `Home` — Link — `PublicFooter.tsx:43` — `/`
- [ ] `Pricing` — Link — `PublicFooter.tsx:44` — `/pricing`
- [ ] ~~`Paper to poster` — Link — `PublicFooter.tsx:45` — `/paper-to-poster`~~ — removed 2026-09-10 (deactivated)
- [ ] ~~`Plot picker` — Link — `PublicFooter.tsx:46` — `/chart-chooser`~~ — removed 2026-09-10 (deactivated)
- [ ] `Plot checker` — Link — `PublicFooter.tsx` — `/tools/figure-readability` (added 2026-09-11)
- [ ] `About` — Link — `PublicFooter.tsx:50` — `/about`
- [ ] ~~`Why poster sessions` — Link — `PublicFooter.tsx:75-77` — `/why-posters`~~ — hidden 2026-10-29 (`WHY_POSTERS_NAV_ENABLED = false`)
- [ ] `Send feedback` — button — `PublicFooter.tsx:52` — `useFeedbackStore.open('other')`
- [ ] `Sign in` — Link — `PublicFooter.tsx:58` — `/auth`
- [ ] `Profile` — Link — `PublicFooter.tsx:59` — `/profile`
- [ ] `Privacy Policy` — Link — `PublicFooter.tsx:63` — `/privacy`
- [ ] `Cookies Policy` — Link — `PublicFooter.tsx:64` — `/cookies`
- [ ] `Terms of Service` — Link — `PublicFooter.tsx:65` — `/terms`

**Copy**
- [ ] "Built by researchers. Built for researchers." — brand tagline — `PublicFooter.tsx:34-36`
- [ ] "Product" / "Learn" / "Account" / "Legal" — column headings — `PublicFooter.tsx:42,49,57,62`
- [ ] "© {CURRENT_YEAR} Resila Technologies Inc." — copyright — `PublicFooter.tsx:70`

**Graphics**
- [ ] Postr logo (rounded purple square, crossing white curves, center dot) — inline-svg — `PublicFooter.tsx:26-31` — brand column

#### `components/PublicHeader.tsx` — shared public-page header (auth-aware) + mobile overflow nav

**Elements**
- [ ] logo + "Postr" — Link — `PublicHeader.tsx:114` — `/`
- [ ] ~~`Paper to poster` — nav Link — `PublicHeader.tsx:141` (constant `NAV_LINKS :65-70`) — `/paper-to-poster` (desktop flat row + mobile menu `:310`)~~ — removed 2026-09-10 (deactivated)
- [ ] ~~`Plot picker` — nav Link — same — `/chart-chooser` (both rows)~~ — removed 2026-09-10 (deactivated)
- [ ] `Plot checker` — nav Link — `TOOL_LINKS` — `/tools/figure-readability` (flat row + mobile menu row with blurb "Check figure text at poster print size") — added 2026-09-11
- [ ] `Pricing` — nav Link — same — `/pricing` (both rows)
- [ ] ~~`Why posters` — nav Link — same — `/why-posters` (both rows)~~ — hidden 2026-10-29 (`WHY_POSTERS_NAV_ENABLED = false`; also gone from the dashboard and admin headers, which take `NAV_LINKS`)
- [ ] `About` — nav Link — same — `/about` (both rows)
- [ ] `Menu` (`aria-label="Menu"`, hamburger/X) — button — `PublicHeader.tsx:245` — toggles mobile panel
- [ ] `Send feedback` — mobile menu button (signed-in only) — `PublicHeader.tsx:346` — closes menu + `openFeedback('feature')`
- [ ] `Feedback` (`title="Send feedback"`) — desktop button (signed-in only) — `PublicHeader.tsx:150` — `openFeedback('feature')`
- [ ] profile icon (`title="Profile & Settings"`) — Link (signed-in only) — `PublicHeader.tsx:161` — `/profile`
- [ ] `Sign in` — Link (signed-out only) — `PublicHeader.tsx:173` — `/auth`
- [ ] `Escape` — keyboard shortcut — `PublicHeader.tsx:228` — closes mobile menu, refocuses trigger

**Copy**
- [ ] "Postr" — wordmark — `PublicHeader.tsx:121-123`
- [ ] ~~"Turn a manuscript into a poster draft" — mobile blurb for Paper to poster (constant `TOOL_LINKS :44`) — `PublicHeader.tsx:319`~~ — removed 2026-09-10 (deactivated)
- [ ] ~~"Find the figure that fits your data" — mobile blurb for Plot picker (constant `:49`) — `:319`~~ — removed 2026-09-10 (deactivated)

**Graphics**
- [ ] Postr logo — inline-svg — `PublicHeader.tsx:115-120` — brand link
- [ ] speech-bubble icon — inline-svg — `PublicHeader.tsx:156-158` — Feedback button
- [ ] person icon — inline-svg — `PublicHeader.tsx:166-169` — profile link
- [ ] hamburger / X icon — inline-svg (state-swapped) — `PublicHeader.tsx:256-278` — mobile trigger

#### `components/PublishConsentModal.tsx` — checkbox-gated legal consent before publishing/sharing (DEAD — flag off; `share` mode has no caller)

**Elements**
- [ ] backdrop click — overlay — `PublishConsentModal.tsx:166` — `onCancel`
- [ ] `Escape` — keyboard shortcut — `PublishConsentModal.tsx:145` — `onCancel`
- [ ] clause checkbox ×4 (publish: owner/coauthors/confidential/retract) — checkboxes — `PublishConsentModal.tsx:245` (clauses `PUBLISH_CLAUSES :32-72`) — all required to enable confirm
- [ ] clause checkbox ×3 (share: owner/link/revoke) — checkboxes — same (clauses `SHARE_CLAUSES :74-104`) — **dead** (no share-mode caller)
- [ ] `Terms of Service` — Link — `PublishConsentModal.tsx:266` — `/terms` in new tab
- [ ] `Cancel` — button — `PublishConsentModal.tsx:278` — `onCancel`
- [ ] `Publish` / `Create link` — confirm button — `PublishConsentModal.tsx:293` (labels `COPY :111,117`) — `onConfirm`; disabled until all clauses ticked

**Copy**
- [ ] "Publish to the public gallery?" — title (publish) — `PublishConsentModal.tsx:108`
- [ ] "Create a shareable link?" — title (share) — `:113`
- [ ] "Anything you publish to the gallery is visible to everyone on the internet, including people who do not have a Postr account. It may be indexed by search engines. Read each statement below carefully." — publish intro — `:109-110`
- [ ] "Share links are read-only URLs that anyone with the link can open. Use them for advisors and co-authors, but treat the link itself like a password." — share intro — `:114-115`
- [ ] "“{posterTitle}”" — poster name line — `PublishConsentModal.tsx:206`
- [ ] "I am the **rightful owner** of every element of this poster — text, figures, photos, logos, data — or I have written permission from every rights-holder to display them publicly." — publish clause 1 — `:36-40`
- [ ] "All **co-authors** named on the poster have agreed to its public display." — publish clause 2 — `:46-49`
- [ ] "The poster contains **no confidential, embargoed, or export-controlled** material." — publish clause 3 — `:55-58`
- [ ] "I understand Postr is a sharing platform, not a publisher. Third parties may cache, download, or index the poster while it is public. I will **retract the poster promptly** if my ownership or permission changes." — publish clause 4 — `:64-69`
- [ ] "I am the **rightful owner** of everything on this poster, or I have permission to share it with the people I intend to show it to." — share clause 1 — `:78-82`
- [ ] "I understand that anyone with the share link can open the poster — Postr does **not password-protect** share links, and recipients may forward the URL or take screenshots." — share clause 2 — `:88-92`
- [ ] "I can revoke the share link at any time from my dashboard, but existing copies made while it was active cannot be recalled." — share clause 3 — `:98-101`
- [ ] "By continuing you confirm the above and acknowledge the Terms of Service, including your content warranties and indemnity in Section 5." — footer — `PublishConsentModal.tsx:264-275`

**Graphics** — none

#### `components/PublishFlow.tsx` — orchestrator mounting PublishConsentModal + PublishGalleryModal at app root

No UI of its own — wiring only (renders the two modals per `usePublishFlowStore.step`; success navigates to `/gallery/{entryId}`, `PublishFlow.tsx:42`). Mounted `App.tsx:15`; unreachable while `GALLERY_PUBLIC_ENABLED=false`.

#### `components/PublishGalleryModal.tsx` — gallery publish form (auto-capture/upload + metadata) (DEAD — flag off)

**Elements**
- [ ] backdrop click — overlay — `PublishGalleryModal.tsx:184` — `onCancel` (inert while submitting)
- [ ] `Escape` — keyboard shortcut — `PublishGalleryModal.tsx:109` — `onCancel` (blocked while submitting)
- [ ] `Choose file` — button — `PublishGalleryModal.tsx:462` — opens file picker
- [ ] `Retry auto-capture` — button — `PublishGalleryModal.tsx:478` — re-runs html-to-image capture of `#poster-canvas`
- [ ] `Upload image instead` — button — `PublishGalleryModal.tsx:481` — opens file picker
- [ ] `Replace` — link-style button — `PublishGalleryModal.tsx:516` — opens file picker
- [ ] hidden file input — file input — `PublishGalleryModal.tsx:247` — accept `image/png,image/jpeg,image/webp`
- [ ] title input — text input — `PublishGalleryModal.tsx:258` — maxLength 200
- [ ] field select — select — `PublishGalleryModal.tsx:270` — options from `FIELD_OPTIONS` (`data/gallery.ts:35-47`): `Neuroscience`, `Psychology`, `Medicine`, `Biology`, `Computer Science`, `Physics`, `Chemistry`, `Engineering`, `Social Sciences`, `Humanities`, `Other`
- [ ] year input — number input — `PublishGalleryModal.tsx:284` — min 1900 / max 2100
- [ ] conference input — text input — `PublishGalleryModal.tsx:297` — maxLength 200
- [ ] notes textarea — textarea — `PublishGalleryModal.tsx:308` — maxLength 2000
- [ ] `↻ Retry` / `Retrying…` — error-box button — `PublishGalleryModal.tsx:345` — re-submits
- [ ] `Copy error` — error-box button — `PublishGalleryModal.tsx:366` — `navigator.clipboard.writeText(submitError)`
- [ ] `Cancel` — button — `PublishGalleryModal.tsx:390` — `onCancel`
- [ ] `Publish to gallery` / `Publishing…` — submit button — `PublishGalleryModal.tsx:406` — `createGalleryEntry(...)` → `onSuccess(entryId)` → navigate `/gallery/{id}`

**Copy**
- [ ] "Publish to the gallery" — heading — `PublishGalleryModal.tsx:213`
- [ ] "Add the details that help other researchers find your poster, then hit publish." — sub — `PublishGalleryModal.tsx:215-218`
- [ ] "Upload an image of the poster you want to publish. PNG, JPG, or WebP, max 15 MB." — idle capture area — `PublishGalleryModal.tsx:457-460`
- [ ] "Capturing poster…" — capturing state — `PublishGalleryModal.tsx:469`
- [ ] "Please upload a PNG, JPG, or WebP image." — upload validation — `PublishGalleryModal.tsx:128`
- [ ] "Image is too large (max 15 MB)." — upload validation — `PublishGalleryModal.tsx:134`
- [ ] "No poster to capture. Upload a screenshot instead." — retry failure — `PublishGalleryModal.tsx:228`
- [ ] "Capture failed" / "Capture too large at ratio {r} ({x} MB)" / "Capture failed at every resolution." / "Capture returned no data." — capture errors — `PublishGalleryModal.tsx:90,619-621,628,655`
- [ ] "Auto-captured from editor · {x} MB" / "Uploaded image" — preview caption templates — `PublishGalleryModal.tsx:512-515`
- [ ] "Preview" — preview img alt — `PublishGalleryModal.tsx:491`
- [ ] "Title" / "Field" / "Year" / "Conference (optional)" / "Notes (optional)" — field labels — `PublishGalleryModal.tsx:257,269,283,296,307`
- [ ] "e.g. Neural correlates of decision-making in rodents" — title placeholder — `PublishGalleryModal.tsx:261`
- [ ] "e.g. Society for Neuroscience 2026" — conference placeholder — `PublishGalleryModal.tsx:300`
- [ ] "Context, takeaways, what worked. Plain text, 2000 characters max." — notes placeholder — `PublishGalleryModal.tsx:311`
- [ ] "Please capture or upload an image first." — submit validation — `PublishGalleryModal.tsx:145`
- [ ] "Year must be between 1900 and 2100." — submit validation — `PublishGalleryModal.tsx:150`
- [ ] "Publish failed." — submit error fallback — `PublishGalleryModal.tsx:170`
- [ ] "**Publish failed.** {error} Your poster is still safe — you can try again or copy the error above to share with support." — error box template — `PublishGalleryModal.tsx:339-342`

**Graphics**
- [ ] ⚠️ — emoji — `PublishGalleryModal.tsx:337` — error box
- [ ] captured/uploaded preview — img (blob URL) — `PublishGalleryModal.tsx:489-500` — preview area

#### `components/RotatingWord.tsx` — typewriter line cycling phrases (landing hero)

**Elements** — none interactive

**Copy** — phrases arrive via prop (caller `Landing.tsx:147`, §6.2); component renders `{typed}` (`:143`) + sr-only full phrase (`:151`)

**Graphics**
- [ ] blinking caret (`.postr-typed-line__caret`) — css — `RotatingWord.tsx:145` — after typed text

#### `components/StaplesPrintModal.tsx` — 4-step Staples Print & Go walkthrough · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**

**Elements**
- [ ] backdrop click — overlay — `StaplesPrintModal.tsx:90` — `onClose`
- [ ] `Escape` — keyboard shortcut — `StaplesPrintModal.tsx:41` — `onClose`
- [ ] `⎙ Open Save as PDF dialog` — button — `StaplesPrintModal.tsx:158` — `onSavePdf()` (prop)
- [ ] `📧 Gmail` — external link — `StaplesPrintModal.tsx:190` — `https://mail.google.com/mail/?view=cm&fs=1&to=staplesmobile@printme.com&su={subject}` (new tab)
- [ ] `📨 Outlook` — external link — `StaplesPrintModal.tsx:204` — `https://outlook.live.com/mail/0/deeplink/compose?to=…&subject=…` (new tab)
- [ ] `📬 Yahoo` — external link — `StaplesPrintModal.tsx:218` — `https://compose.mail.yahoo.com/?to=…&subject=…` (new tab)
- [ ] `📋 Copy email address` / `✓ Copied` — button — `StaplesPrintModal.tsx:233` — copies `staplesmobile@printme.com`; fallback `window.prompt('Copy this email address:', …)` (`:83`)
- [ ] `Close` — button — `StaplesPrintModal.tsx:327` — `onClose`

**Copy**
- [ ] "🏪 Print at Staples" — heading — `StaplesPrintModal.tsx:127`
- [ ] "Staples' Print & Go flow — email your PDF, get a release code, print at any kiosk. No USB drive, no Staples account, no upload portal." — intro — `StaplesPrintModal.tsx:129-133` · **Hidden while `EDITOR_EXTRAS_ENABLED` is off (record 29).**
- [ ] "Save your poster as PDF" — step 1 title — `StaplesPrintModal.tsx:147`
- [ ] "Use your browser's Save as PDF dialog. Set layout to **Landscape**, margins to **None**, and enable **Background graphics** so fills don't print white." — step 1 body — `:149-155`
- [ ] "Email the PDF to Staples" — step 2 title — `:169`
- [ ] "Attach the PDF you just saved and send it to `staplesmobile@printme.com`. Pick whichever mail client you actually use — subject and body are optional. Staples only needs the attachment." — step 2 body — `:171-186`
- [ ] "**⚠️ Don't forget to attach the PDF.** The email body can be left blank — Staples only reads the attachment." — warning callout — `:258-259`
- [ ] "Using ProtonMail, Fastmail, iCloud, or a university webmail? Tap "Copy email address" and paste it into a new message in your own mail client." — webmail note — `:269-271`
- [ ] "Wait for the 8-digit release code" — step 3 title — `:277`
- [ ] "Staples will reply within a few minutes with an email containing an 8-digit code. This code unlocks your print job at any Staples location." — step 3 body — `:279-283`
- [ ] "Print at any Staples kiosk" — step 4 title — `:289`
- [ ] "Walk up to a self-serve print kiosk → select **"Mobile Device"** (sometimes "Print from Mobile" or "Email") → enter the 8-digit code → pick paper size and pay. Your poster prints right away." — step 4 body — `:291-296`
- [ ] "💡 **Tip:** Some campus Staples stores require 24–48h lead time for large-format poster printing. Ask the associate about in-stock paper sizes (A0, A1, 36×48") before committing the print job." — tip callout — `:314-317`
- [ ] "Poster: {posterTitle}" / "Poster for printing" — composed email subject (visible in user's mail client, not in-app) — `StaplesPrintModal.tsx:65-67`

**Graphics**
- [ ] 🏪 — emoji — `StaplesPrintModal.tsx:127` — heading
- [ ] 📧 / 📨 / 📬 — emoji (with aria-labels "Gmail"/"Outlook"/"Yahoo") — `:202,216,230` — mail links
- [ ] 📋 — emoji — `:244` — copy button
- [ ] ⎙ — glyph — `:163` — save-PDF button
- [ ] ⚠️ — emoji — `:258` — attach warning
- [ ] 💡 — emoji — `:314` — tip
- [ ] numbered step circles (1–4) — css — `:358-374` — step list

#### `components/StyleMiniPreview.tsx` — schematic mini-render of user's poster under a candidate palette/font (CopyDesignModal before/after)

**Elements** — none interactive

**Copy**
- [ ] "{label}" — card label prop (callers pass "Now" / "With copied style") — `StyleMiniPreview.tsx:55`; block text content rendered as unreadable texture via `stripHtml` (`:162`)

**Graphics**
- [ ] image/logo placeholder rect — css — `StyleMiniPreview.tsx:108-119` — mini canvas
- [ ] table placeholder rect — css — `StyleMiniPreview.tsx:122-133` — mini canvas
- [ ] text/heading/title/authors blocks — css text — `StyleMiniPreview.tsx:147-163` — mini canvas

#### `components/UpdateAvailableToast.tsx` — version-poll hook + two sidebar banners (update available / just refreshed)

**Elements**
- [ ] `Refresh now` — button (UpdateAvailableBanner) — `UpdateAvailableToast.tsx:197` — sets sessionStorage flags + `window.location.reload()`
- [ ] `Later` — button — `UpdateAvailableToast.tsx:229` — `dismiss()` (session-scoped, remembers buildId)
- [ ] `Dismiss` — button (JustRefreshedBanner) — `UpdateAvailableToast.tsx:325` — clears `postr-just-refreshed` flag

**Copy**
- [ ] "✨ New version available" — banner heading — `UpdateAvailableToast.tsx:190`
- [ ] "Refresh to load the latest fixes. Your work is already saved — autosave has written it to your account." — banner body — `UpdateAvailableToast.tsx:192-195`
- [ ] "✓ You're on the latest version" — banner heading — `UpdateAvailableToast.tsx:318`
- [ ] "Thanks for refreshing — enjoy the fresh fixes. Your work picked up right where you left off." — banner body — `UpdateAvailableToast.tsx:320-323`

**Graphics**
- [ ] ✨ — emoji — `UpdateAvailableToast.tsx:190` — purple banner
- [ ] ✓ — glyph — `UpdateAvailableToast.tsx:318` — green banner

#### `motion/` — animation module (no UI anywhere in the module — logic only)

- [ ] `motion/canAnimate.ts` — rAF-safety gate (skip entrance animation in hidden tabs)
- [ ] `motion/eases.ts` — shared GSAP ease constants (HOUSE_OUT/IN_OUT/BACK mirror CSS tokens)
- [ ] `motion/index.ts` — motion module public surface + reduced-motion gsap defaults gate
- [ ] `motion/presets.ts` — duration/stagger constants (DURATION, CSS_DURATION, REVEAL_STAGGER)
- [ ] `motion/useGsapContext.ts` — Strict-Mode-safe `gsap.context()` React hook
- [ ] `motion/timelines/aboutRoadtrip.ts` — About-page milestone scroll reveals (desktop slide + mobile rise); animates `[data-postr-milestone]` rows owned by pages/About
- [ ] `motion/timelines/blockSelection.ts` — selection-ring pop tween on block select
- [ ] `motion/timelines/editorEntrance.ts` — editor mount tween (sidebar slide + canvas frame fade/scale)
- [ ] `motion/timelines/landingEntrance.ts` — landing hero entrance + scroll-batched card reveals; animates `[data-postr-hero-item]` / `[data-postr-reveal]` owned by pages/Landing

---

### 6.14 Stores, Hooks & Storage Keys

The zustand stores, React hooks, `lib/` infrastructure, and the feature-flag config. Almost entirely logic — zero interactive elements and zero graphics in these files; user-facing strings (error messages, duration text, storage keys) are enumerated per file. `hooks/usePlan.ts` is in §6.3 (billing). The full storage-key sweep list is §8.

```mermaid
flowchart LR
  PE["PosterEditor"] -->|"setBlocks / setBlocksSilent / undo / redo"| PS["stores/posterStore"]
  PS -->|"useAutosave debounced persist"| UA["hooks/useAutosave"] --> SUP["posters table"]
  UA --> ASP["AutosaveStatusPill labels"]
  FB["FeedbackModal"] <--> FS["stores/feedbackStore"]
  PFS["stores/publishFlowStore (dead — flag off)"] --> PF["PublishFlow"]
  TTG["hooks/useTwoTabGuard"] -->|"BroadcastChannel postr-editors + storage keys"| ED["pages/Editor.tsx collision banner"]
  SBX["lib/supabase.ts (singleton client)"] --> ALL["28 importer files"]
  CFG["config/features.ts GALLERY_PUBLIC_ENABLED=false"] --> G1["Home / Profile / HistoryRows / PosterEditor / Sidebar / OnboardingTour"]
  CFG2["config/features.ts SHARING_ENABLED=false (fix 23)"] --> G2["routes / Sidebar / FloatingFormatToolbar / PosterEditor"]
  CFG3["config/features.ts RULERS_ENABLED=true (rulers shown, fix 04)"] --> G3["PosterEditor / Sidebar"]
  CFG4["config/features.ts LATEX_EXPORT_ENABLED=false (fix 25)"] --> G4["EditableExportButtons"]
```

#### `stores/feedbackStore.ts` — global Feedback-modal state (open from anywhere, optional diagnostic context)

- [ ] State fields: `isOpen: boolean` (`:32`), `initialKind: FeedbackKind` (`:33`, default `'feature'` `:41`), `context: FeedbackContext | null` (`:34`; `title?`/`body?`/`attachment?`/`log?` `:17-29`).
- [ ] `open(kind = 'feature', context?)` — opens modal with kind + optional prefill context (`:43`). Callers: `components/PublicFooter.tsx:52` ('other'); `pages/About.tsx:192,198,204` ('bug'/'feature'/'other'); `components/PublicHeader.tsx:146,152` ('feature'); `pages/ChartChooser.tsx:185` ('bug'); `components/ImportPosterModal.tsx:145` ('bug' + captured log); `pages/Profile.tsx:639,642,645`; `pages/Home.tsx:179` ('feature'); `charts/ChartBlock.tsx:93` ('bug', title "Chart failed to render"); `components/CopyDesignModal.tsx:142` ('bug' + log)
- [ ] `close()` — closes modal, clears context (`:45`). Caller: `components/FeedbackModal.tsx:22`
- [ ] Readers: `components/FeedbackModal.tsx:19-21` (isOpen/initialKind/context); `isOpen` also read by `components/OnboardingTour.tsx:170` and `pages/Profile.tsx:63` (to suppress other UI)

**Elements** — none (store; modal UI in `components/FeedbackModal.tsx`). **Copy** — none. **Graphics** — none.

#### `stores/posterStore.ts` — central editor store: current PosterDoc + undo/redo (`UNDO_HISTORY_LIMIT` = 100-entry stacks, fix 12) + locked-block invariant

- [ ] Step rules (fix 12, `stores/historySteps.ts`, `textEdit` `:361`): a text field (a block's content, one table cell, the caption, the note, one string of a keyed sidebar edit such as an author's name) is grouped BY WORD: a non-space character typed where the character before the caret is a space (or at the start) starts a new step; consecutive single-character deletions are one step; a paste, a drop, a cut, a deleted selection, Enter, a format change are steps of their own, even of one character; a character typed over a selection starts one. A composition (an input method, a dead key, a phone keyboard composing a word) is typed as one unit: every update and its commit join one step, a new one when it starts after a space, at the start of the field, after a Han, Hiragana or Katakana character, or over a selection, otherwise continuing the word being typed (`inputHint.ts` `noteCompositionStart` `:111`, `compositionEditNow` `:121`, noted by `useEditorHistory.ts`'s `compositionstart` listener; fix 12 review R2-F1: each update had been a step, "にほんご" 10 ⌘Z). What the browser said in that task decides first (`stores/inputHint.ts`, noted by `useEditorHistory.ts`'s document listeners: `beforeinput`, `paste`, and `cut`, since record 39's correction 1, for the cut the text editor takes and deletes itself with no `beforeinput`), the text diff second. A keyed sidebar string is text only when the browser reported typing, deleting or a paste (`textEditOfDocPatch` `:342`): a colour input fires no `beforeinput`, so a colour drag, even one hex digit at a time, is not typing (fix 12 review R1-F1). No pause splits a word. Other keyed edits (number fields, sliders, colours) keep the 600 ms / 5 s windows. A held drag is ONE step from pointerdown to pointerup, whatever it edits and however long it is held still: `beginDragStep` / `endDragStep` (`:193`, `:198`) give every push meanwhile one key with no time window (`pushUndo` `:237`), and `breakUndoCoalescing` (`:175`) does not end it (Firefox moves the focus to a slider after its first value); called through `poster/dragStep.ts` `holdDragStep` (a primary press only; ended at the window's pointerup, pointercancel or blur, or when the browser's own context menu opens, not a menu the page shows itself) by the crop edges, a table column's width grip and the two Edit-block sliders (fix 12, the merge review's F1: a crop drag had been one step per move). Move, resize and rotate drags reach the same result their own way (`useBlockDrag`: silent updates, one commit on release); a group's drag is item 6. Nothing is stored in a task where the browser's own undo or redo changed a field (`withUndo` `:287`). `updateBlock` adds no step for a patch that changes nothing; `undo()` / `redo()` return whether a step was applied.

- [ ] A poster's look (Glow up, §6.18) is `doc.look`, changed with `patchDoc` like every other setting: one undo step a click, one for a whole color drag (`beginDragStep` / `endDragStep`). What is measured and drawn on the sheet lives in `glowup/glowUpStore.ts`, outside the document.
- [ ] State fields: `posterId: string | null` (`:47`), `posterOwnerId: string | null` (`:49`, fix 23), `posterTitle: string` (`:50`), `doc: PosterDoc | null` (`:51`), `canUndo: boolean` (`:54`), `canRedo: boolean` (`:55`). Module-level (non-reactive): `undoStack`/`redoStack` (`:101-102`), `lockedBaseline` (`:120`).
- [ ] `posterOwnerId` (fix 23) — the poster's owner as the editor checked it when it opened the poster; initial `null` (`:299`); set by `setPoster` from `options.ownerId`, kept when the same poster is loaded again without one (Import over the open poster, `ImportPosterModal.tsx:296`), else cleared (`:375`); a version restore does not go through `setPoster` since fix 12 (`restoreVersion`), so it leaves the owner as it is. Readers: `poster/PosterEditor.tsx:650` (the `userId` image blocks upload under), `components/ImportPosterModal.tsx:174-175` (Import over the open poster puts its images in the owner's folder).
- [ ] `setPoster(posterId, doc, title?, options?)` — loads a poster; resets undo history + locked baseline; opt-in ack seeding (`seedAcknowledgement`) for editing entries only (impl `:305`). Options (`SetPosterOptions`, `:22-44`): `seedAcknowledgement`, `sizeFallback`, and `ownerId` (`:43`, fix 23: the owner whose storage folder receives the poster's images). Callers: `pages/Editor.tsx:296` (editing; passes `ownerId: row.user_id`), `pages/Share.tsx:72` (read-only view; unrouted since fix 23), `components/ImportPosterModal.tsx:296` (post-import). A version restore no longer loads through it (fix 12): `restoreVersion(doc, { sizeFallback })` (`:413`) puts the version in place as one undoable step, keeping the history, the display name and the locked credit mark (as undo does, `restoreFromHistory`); caller `poster/PosterEditor.tsx:1209`
- [ ] `setPosterTitle(title)` — sets display title, no undo (`:174`). Caller: `poster/PosterEditor.tsx:611`
- [ ] `addBlock(block)` — append block with undo (`:176`). **No production callers** (tests only) — PosterEditor's local `addBlock` (`PosterEditor.tsx:1682`) routes through `setBlocks`
- [ ] `updateBlock(id, patch)` — patch one block with undo (`:431`); no step when the patch changes nothing; a single text field is keyed and grouped by word (fix 12). Caller: PosterEditor's `updateBlock` wrapper (every canvas and sidebar block edit)
- [ ] `removeBlock(id)` — delete with undo; locked blocks refused silently, no undo entry (`:199`). **No production callers** — UI delete path is `filterDeletable` + `setBlocks` (`PosterEditor.tsx:1561-1565`)
- [ ] `setStyle(level, patch)` — patch a TypeStyle level with undo (`:210`). Caller: `poster/PosterEditor.tsx:1241`
- [ ] `setPalette(palette)` — replace palette with undo (`:221`). **No production callers** (tests only)
- [ ] `setFont(fontFamily)` — replace font with undo (`:224`). **No production callers** (tests only)
- [ ] `applyExtractedStyle({palette?, fontFamily?})` — applies copied design as ONE undo step; empty patch = no-op (`:227`). Caller: `components/CopyDesignModal.tsx:54`
- [ ] `setBlocks(blocks)` — whole-list replace with undo; re-inserts missing locked blocks (`guardLocked`) — the chokepoint for all UI delete/move/layout paths (`:548`); a list that changes nothing (compared after `guardLocked`, `sameValue`) adds no step, as `updateBlock`, `patchDoc` and `removeBlock` (record 36's review, R36-1: a drag released where it started and an arrow at the sheet's edge added empty steps). Caller: `poster/PosterEditor.tsx:1449`
- [ ] `setBlocksSilent(blocks)` — same but no undo push; for drag intermediates (`:257`). Callers: `poster/PosterEditor.tsx:1240`, `pages/Editor.tsx:126`
- [ ] `undo()` — restores previous doc, re-applies locked guard, returns false when there was nothing to undo (`:546`). Caller: `poster/editorHistory.ts:178` `runHistory` (keys, the Undo button, the Edit menu)
- [ ] `redo()` — restores next doc, re-applies locked guard, returns false when there was nothing to redo (`:569`). Caller: the same
- [ ] Field readers: `doc` — `PosterEditor.tsx:591`, `sidebar/ImportSection.tsx:20`, `sidebar/PostrExportButton.tsx:13`, `sidebar/EditableExportButtons.tsx:88`, `components/CopyDesignModal.tsx:52`; `posterId` — `PosterEditor.tsx:593,1307`, `ImportSection.tsx:18`, `CopyDesignModal.tsx:53`; `posterTitle` — `PosterEditor.tsx:610,1308`, `ImportSection.tsx:19`, `PostrExportButton.tsx:14`, `EditableExportButtons.tsx:89`, `Share.tsx:33`, `Editor.tsx:140`

**Elements** — none. **Copy** — none. **Graphics** — none.

#### `stores/publishFlowStore.ts` — two-step publish modal state machine (consent → metadata)

- [ ] **Feature-flagged dead flow**: entry points are hidden while `GALLERY_PUBLIC_ENABLED = false` (`config/features.ts:21`), so `step` never leaves `'closed'` in production.
- [ ] State fields: `step: 'closed' | 'consent' | 'metadata'` (`:13`), `posterId: string | null` (`:14`), `posterTitle: string | null` (`:15`).
- [ ] `openForPoster(posterId, posterTitle)` — opens at consent step for an existing poster (`:35`). Caller: `poster/PosterEditor.tsx:1214` (flag-gated)
- [ ] `openForUpload()` — opens at consent step for external PDF/image (`:37`). Caller: `pages/Profile.tsx:65` (flag-gated)
- [ ] `advanceToMetadata()` — consent accepted → metadata step (`:39`). Caller: `components/PublishFlow.tsx:24`
- [ ] `close()` — resets to closed + clears ids (`:40`). Caller: `components/PublishFlow.tsx:25`
- [ ] Readers: `step` — `PublishFlow.tsx:21`, `pages/Profile.tsx:66`, `components/OnboardingTour.tsx:169`; `posterId`/`posterTitle` — `PublishFlow.tsx:22-23`

**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useAutosave.ts` — debounced (800 ms) poster persistence + thumbnail capture scheduling

No rendered UI itself; drives `components/AutosaveStatusPill.tsx` (pill labels "Saving…" / "Saved · {rel}" / "Saved" / "Not saved — retrying…" live there — §6.13) via the `AutosaveStatus` union `'idle' | 'saving' | 'saved' | 'error'`. Callers: `poster/PosterEditor.tsx` (⌘S, the sidebar's Duplicate and Layout › Poster name call `flushNow`), `components/AutosaveStatusPill.tsx`.

**Saving rules (fix 27, `docs/fixes/27-keep-work-safe.md`; OF-05, plan item 8):** a change is pending until a write of it succeeds (`pendingRef`; it used to be cleared as the request went out, so a failed save was never retried). A failure keeps it and retries after 2, 5, 10 and 30 s, then every 30 s (`RETRY_DELAYS_MS`), at once on the browser's `online` event, and 800 ms after a new edit; one write at a time (`inFlightRef`: an edit made during a write is written after it; two writes in flight had landed out of order and dropped the newer change, MEASURED S8); `flushNow` resolves true once every change made before the call is stored (an edit made while its write is out stays pending, for its own debounce; review round 2 corrected "only when nothing is left unsaved"). Every write is unconditional (the last one wins): a change retried after an outage is written over whatever another device or tab saved meanwhile, with no edit and no warning across devices (MEASURED, `keep-work-check.mjs` H2, review round 2, R2-A2; on main the outage's change was lost instead; writes conditional on the row's version are on PLAN's Later list, the owner's call). Nothing is retried after unmount when no session could store the change (one last try as the editor closes; since record 38's correction 1, with a session that can, the change is kept and retried until it is stored: below); opening another poster in the mounted editor drops the old poster's pending change and clears the failure (R1, as before), and a failure of the old poster's write that comes back after the switch is ignored (review round 1, R1-A3). Only a change is saved: an effect run that sees the poster, doc and title it last saw is skipped (`seenRef`: the poster as loaded, and React StrictMode's second run at mount on the dev server, which had armed the leave warning with no edit, review round 1, R1-A7). One write at a time has no time limit: a write the server holds keeps the next save and ⌘S's answer waiting (review round 1, R1-A2, PLAN's Later list). After a failure the status stays `'error'` through every later write until one succeeds, the retry's own included: the pill keeps "Not saved — retrying…" and the Poster name's button its "Save" (they read "Saving…" and "✓ Saved" while the retry was out, MEASURED, K9r). The diagnostics `attempt` is clamped to the API's 1000 (the API refuses an event over it; its siblings in the batch are kept). A name passed to `flushNow` that the server already holds is no change (`storedTitleRef`: the name as loaded, then the one each successful write of the open poster carried, reset when another poster is opened): with nothing pending nothing is written, so the sidebar's Duplicate and Enter in Layout › Poster name with the name unchanged no longer turn a failing write into "not saved" and a leave warning with nothing unsaved (MEASURED, `keep-work-check.mjs` K11 and K11n in three engines; round 2 of the restarted review, N2-F3). A write waits inside the Supabase client while it refreshes a token in its last 90 s (expired, or about to, e.g. after a laptop wakes): during an outage then no request goes out, the hook sees no failure, the pill says "Saving…" for the whole outage and ⌘S answers once the network is back; nothing is lost (the change pending, the leave warning armed; MEASURED, H6, three engines; N2-F2; PLAN's Later list).

**Leaving the page (record 38, `docs/fixes/38-save-on-leave.md`):** an edit made inside the 800 ms wait was lost when the page was left in Chromium and WebKit (19–20 and 20 of 24 edit × way cells; Firefox 8–10 of 24): the save fired at `beforeunload` went through the client's update, which reads the session asynchronously before it calls `fetch`, and the page went first (MEASURED, `keep-work-check.mjs` L1-*). Now `beforeunload` (before the dialog), `pagehide`, the tab hidden (`visibilitychange`) and the editor unmounting each write the change waiting at once with `fetch(…, { keepalive: true })` (`leaveWrite`, `useAutosave.ts:687`; `upsertPoster(id, update, { keepalive, accessToken })`, `data/posters.ts`), the session's token kept from `onAuthStateChange` (`useAutosave.ts:748`); 0 of 24 lost in the three engines. Keepalive is decided when the request is sent: a leave asks, the next write sent carries it (`keepaliveAskedRef`; review round 1, R1-3), and a leave's `flush` that writes nothing spends the ask (review round 2, R2-3: after Stay, or the tab shown again, the next save any time later went as the hand-built request). Over 60 KiB (`KEEPALIVE_BODY_MAX`) or with no token known, the client's own update as before (the dialog protects it). One write at a time still: a change made while a write is out is written once that write is stored (if the page is still there); an ordinary write out at `beforeunload` or `pagehide` that then fails with no answer was cut off as the page went (`markOutAtLeave` `:629`, `markCutOff` `:588`), and so was one that failed with no answer 200 ms or less before that event (`noteFailure` `:603`, `CUT_BEFORE_LEAVE_MS` `:149`; review round 2, R2-1: WebKit's Back fails the write out a few ms before `beforeunload`, and the newer poster sent at once was stored under the older one, MEASURED), and a save that waited on that write, or that its own timer starts in those 200 ms, waits them out (`flush` `:561`, `schedule` `:383`; its siblings: on main the waiting save went at the failure and was stored under the cut write, WebKit 1 of 4 runs; on correction 2 the newer edit's own wait did, WebKit build 1 of 21, and in the three engines when the instrument makes the order, `L4-cut-then-debounce-*`, review round 3, R3-2); a failure the server answered (an HTTP status, `:483`) is neither (review round 3, R3-1: a 500 counted as a cut lost the change after the dialog at a close within 200 ms, and held it 10 s after Stay, MEASURED `LW-*`, three engines); and nothing newer is sent for 10 s (`CUT_OFF_SETTLE_MS` `:126`) by any save (in Firefox the browser cut a held write off on the client and the write queued behind it, or the retry 2 s later, went first: an older poster then stored over the newer one, MEASURED L4 on main and on the first version, R1-2). **Since correction 1 (R1-1) nothing is lost by leaving the editor inside the app:** the unmount, with a change not stored yet and a session that can store it, keeps the change (`keep` `:790`, `hooks/keptChanges.ts`) and goes on saving it after the editor has gone: the retries, the leave dialog and the leave's write when the tab is then closed (`attach` `:720`, `stop` `:768`); the poster opened again opens from it (`keptChange`, `pages/Editor.tsx`) and its editor takes the saving over (`takeOver` `:820`: one writer); deleting the poster ends the keeping (`dropKept`, called by `data/posters.ts` `deletePoster` once the delete succeeded; review round 2, R2-4: the page went on writing a poster that was gone, answered 406, and the tab close asked to leave, MEASURED, L3-inapp-kept-then-delete). On the first version, and on main, a failing or slow save, then Back to the dashboard, lost the change silently (MEASURED, L3-inapp-*, three engines).

**Elements**
- [ ] Browser-native "leave site?" confirmation dialog — beforeunload handler — `useAutosave.ts:722` (in `attach`: on while the editor is open, and after it has gone while it keeps a change not stored yet, record 38's correction 1) — writes the change waiting with keepalive (`leaveWrite`, record 38) then `e.preventDefault()` + `e.returnValue = ''` while a change is pending: waiting for its debounce, for a retry after a failed save, or for the write that is out (it used to warn only during the 800 ms debounce, so a signed-in user closing the tab after a failed save had no warning, MEASURED S4); **custom text is ignored by all modern browsers** (they show their own localized string)

**Copy** — no app-owned strings (status enum only; pill text in `AutosaveStatusPill.tsx`, §6.13).
**Graphics** — none.
Behavior notes for refactor: auto-fills `posters.title` from the title block when no display title (`:399-414`); thumbnail capture throttled to 3 s cooldown + `requestIdleCallback` (`:330-363`), none once the editor has gone (a kept change's write, record 38's correction 1); the open and unmount effect (`:817-852`) turns the leave listeners on, takes a kept change over, and at unmount forces a final thumbnail and writes the change waiting with keepalive, keeping it if it is not stored (record 38). Thumbnail owner rule (fix 23, gap G3): the hook records the user it was opened for from the client's session (`:324-328`), and a capture uploads only while the signed-in user is still that user (`:330-341`), so a capture after a change of account puts nothing in the other account's folder.

#### `hooks/keptChanges.ts` — changes whose editor closed before they were stored (record 38's correction 1) — no UI, logic only

A map by poster id of the change an autosave hook keeps after its editor has gone (the dashboard reached with a save failing or out): `recordKept` (by `useAutosave`'s `keep`), `keptChange(posterId)` (read by `pages/Editor.tsx`'s loader: the poster opens from it), `keeperOf` and the entry's `handOver` (by `useAutosave`'s `takeOver`: the editor opened again stops the closed one's saving and writes it; one writer), `dropKept(posterId)` (by `data/posters.ts` `deletePoster`, once the delete succeeded: the keeper's `handOver`, so its saving and its leave dialog stop; record 38's correction 2, R2-4), `forgetKeptBy` (stored, given up at a change of signed-in user, handed over, or dropped). In memory only: gone with the tab (closing it asks first while a change is kept).
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useComments.ts` — comment-thread cache + mutators, 15 s polling; guest-name persistence

Consumers: `poster/CommentsPanel.tsx`, `poster/PosterEditor.tsx`. Storage: localStorage key `postr.comment-name` (`:153`; read `:157`, write `:165`).
**Elements** — none (hook).
**Copy**
- [ ] "No poster to comment on." — thrown error message (surfaces in comment UI) — `useComments.ts:84`
**Graphics** — none.

#### `hooks/useIsSmallScreen.ts` — `matchMedia('(max-width: 639px)')` breakpoint hook

No UI — logic only. Exported constant `SMALL_SCREEN_QUERY` (`:17`) and the guarded one-off reader `mediaQueryMatches(query)` (fix 03: PosterEditor reads `(max-width: 1599px)` with it for the guidelines panel's first state). Consumers: `poster/PosterEditor.tsx` (phone-only layout branches, and the panel default), `components/MobileNotice.tsx`. Returns `false` under SSR/jsdom.
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useModalTransition.ts` — keeps modals mounted 140 ms for exit animation (`data-state='closing'`)

No UI itself; drives `[data-postr-modal-backdrop]/[data-postr-modal-content]` CSS in `index.css`. Consumers (14): `components/ImportPosterModal.tsx`, `components/CopyDesignModal.tsx`, `components/PublishConsentModal.tsx`, `components/StaplesPrintModal.tsx`, `components/SessionExpiredModal.tsx`, `components/PublishGalleryModal.tsx`, `components/PresetEditModal.tsx`, `components/LogoPicker.tsx`, `components/InputModal.tsx`, `components/ImportConfirmReplaceModal.tsx`, `components/FeedbackModal.tsx`, `components/ConfirmModal.tsx` (+ `index.css`).
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useSignedInUser.ts` — the signed-in user's id and guest flag, kept current as the session changes (fix 23)

No UI — logic only. Returns `SignedInUser { id, isGuest } | null | undefined` (`:15-19`, `:23`): `undefined` until the client answers, `null` with no session. Follows `supabase.auth.getSession()` (`:36`) and `onAuthStateChange` (`:37`); returns the same object while the id and guest flag are unchanged, so a token refresh re-renders nothing (`:33`). Consumer: `pages/Editor.tsx:175` — the editor opens only this user's own posters and closes one when the user changes (§6.7).
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useSessionDraft.ts` — useState kept in memory for the session under a scoped key (plan item 7)

No UI — logic only. `useSessionDraft(key, initial)` returns `[value, set]` like `useState`, but with a key the value lives in a module map (`:24`) for as long as the page is open, so a panel that unmounts (every sidebar tab change) finds its draft again; writes are synchronous and notify every mounted reader (`useSyncExternalStore`), so a write made after the panel unmounted (a parse finishing) reaches the panel mounted since. `draftKey(scope, name)` (`:40`) builds `scope:name`, or null — with a null key it is plain `useState`. Nothing is written to browser storage. Consumers: `poster/Sidebar.tsx` (Authors, References, Layout name), `poster/VersionPanel.tsx`, `charts/ladder/{ChartChooser,DataStep,VariablesStep}.tsx`. Record `docs/fixes/07-figure-script-kept.md`.
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `poster/figureScriptDraft.ts` — the plot checker's draft, kept per poster (localStorage) or per tab (sessionStorage) (plan item 7)

No UI — logic only. `useScriptDraft(slot)` (`:281`), `readScriptDraft` / `writeScriptDraft` (`:225`, `:245`), `useHasPosterScript(posterId)` (`:305`, PosterEditor's Figure-mode default; a box of blank lines is not a script), `forgetPosterScript(posterId)` (`:313`, called by `data/posters.ts deletePoster` `:537` once the delete has succeeded), `clearStoredFigureScripts()` (`:325`, called by `profile/accountDeletion.ts` `:73`), `readPageSize` / `writePageSize` (`:343`, `:356`; a stored size outside 1–96 in is ignored). A stored entry is validated field by field (another version, an unknown language, text that is not JSON read as no entry; a bad check, including one whose figure is neither null nor a block id or whose `picked` is not a boolean, is dropped and the script kept; a check stored without `picked`, before the merge with fix 15, is read as Auto's). Storage is the record whenever it works; a draft it cannot take, and a box of blank lines (never stored), is kept in memory while the page is open (a reload loses it). Bounds: 50,000 characters per copy of a script as stored (`tooLongToStore`, `:178`; the script and the version last checked are capped separately, so an edit after a Check never unstores a script that fits, review round 2), 10 posters (`:81-82`): about a million characters in all.
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useStorageUrl.ts` — resolves `storage://` image srcs to Supabase signed URLs (50 min TTL cache)

No UI — logic only. Consumer: `poster/blocks.tsx` (image block rendering). The cache lives in `data/posterImages.ts` (URLs signed for 1 hour, `SIGNED_URL_TTL` `:11`; cached 50 minutes, `CACHE_TTL_MS` `:149`). Renewal (fix 23): `renewStorageUrls` (`posterImages.ts:190`) signs an open poster's images again every 40 minutes, called from `pages/Editor.tsx` (§6.7), so the closed page's copy still has URLs signed for the owner after an account change.
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `hooks/useTwoTabGuard.ts` — BroadcastChannel + storage-event detection of same poster open in two tabs

No UI itself; returns `{ collision, tabId, dismiss }` — the warning banner is rendered by consumer `pages/Editor.tsx` (§6.7). Channel name `postr-editors` (`:36`).
**Elements** — none (hook; the dismiss action `dismiss()` `:155` is wired to the banner's button in `pages/Editor.tsx`).
**Copy** — none in file (banner text lives in `pages/Editor.tsx`).
**Graphics** — none.
Storage: sessionStorage `postr.tab-id` (`:43-48`); localStorage `postr.active-editor.{posterId}` (`:37,96-116`, heartbeat `:121-126`; 2-min staleness `:106`).

#### `lib/apiClient.ts` — typed POST wrapper for the Render Express API + `ApiError` + `formatRetryAfter`

Consumers of `postJson`/`ApiError`: `data/billing.ts`, `manuscript/condenseClient.ts`, `import/styleImport.ts`, `import/imageImport.ts`, `import/pdfImport.ts`, `poster/Sidebar.tsx`, `poster/ReadabilityPanel.tsx`. `formatRetryAfter` outputs are composed into user-visible import error toasts via the template `` ` Try again in ${formatRetryAfter(err.retryAfterSec)}.` `` at `import/styleImport.ts:129`, `import/pdfImport.ts:87`, `import/imageImport.ts:269`.
**Elements** — none.
**Copy**
- [ ] "a moment" — duration text (fallback, <1 s) — `apiClient.ts:32`
- [ ] "{s} second{s}" — duration text template (`1 second` / `37 seconds`) — `apiClient.ts:34`
- [ ] "{m} minute{m}" — duration text template — `apiClient.ts:36`
- [ ] "{h} hour{h}" — duration text template — `apiClient.ts:38`
- [ ] "tomorrow" — duration text (≥24 h) — `apiClient.ts:39`
- [ ] "API base URL not configured (VITE_API_BASE_URL is empty)." — thrown `ApiError` message (misconfig) — `apiClient.ts:56`
- [ ] "Request failed ({status})" — `ApiError` fallback message when server sends no `error`/`message` — `apiClient.ts:101`
**Graphics** — none.

#### `lib/consoleCapture.ts` — 200-entry in-memory console ring buffer for the Send-Feedback payload

`installConsoleCapture()` called once at boot, `main.tsx:10`. `getCapturedLog()` callers: `components/ImportPosterModal.tsx:140`, `components/CopyDesignModal.tsx:148` (both attach to feedback context). **`getCapturedCount()` (`:89`) has NO callers — dead export** (doc claims "used by the modal preview" but nothing imports it — §10).
**Elements** — none.
**Copy**
- [ ] "[{ISO-ts}] [{LEVEL}] {message}" — captured-log line format (previewed in FeedbackModal before send) — `consoleCapture.ts:83`
**Graphics** — none.

#### `lib/inputModality.ts` — pointer or keyboard, on `<html data-postr-input-modality>` (plan item 20, record 20)

`installInputModality()` called once at boot, `main.tsx:14`, before React renders, so its two window listeners (capture phase) run before the page's own: a dialog (`ConfirmModal`) stops every key in the window's capture phase, and the block controls stop the pointer's propagation. A pointer press (mouse, pen, touch) sets `pointer`; Tab with any modifier (Safari reaches buttons with Option+Tab) sets `keyboard`; any other key changes nothing, even when the page then moves the focus (Esc giving it back to a dialog's opener, Enter opening one: the plan's rule; the first build counted those as keyboard, review round 1, R20-2). Absent before any input. `index.css` reads it: the house ring (`button` / `[role="button"]` `:focus-visible`) is drawn unless the page is in pointer mode, and in pointer mode the browser's own ring is off on buttons, `[role="button"]`, links (`a[href]`), checkboxes and `<summary>`. Text fields and menus keep their own focus styles. `INPUT_MODALITY_ATTR`, `installInputModality(win)` (returns an uninstall, for tests). Tests: `lib/__tests__/inputModality.test.ts`; browser: `scripts/fit-check.mjs` focus-* (`lib/focusRingScenarios.mjs`).
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `lib/supabase.ts` — singleton Supabase browser client (persistSession, autoRefreshToken, detectSessionInUrl)

Imported by 28 files (all `data/*`, auth components, import modules, pages, `hooks/usePlan.ts`, `hooks/useAutosave.ts`). `persistSession: true` (`:31`) means supabase-js owns `sb-*` localStorage keys. Exports `supabaseUrl` and `supabaseKey` (`:26-27`, record 38) for the one request the app builds itself: the poster's save sent with keepalive as the page is left (`data/posters.ts` `upsertPoster`).
**Elements** — none.
**Copy**
- [ ] "Missing Supabase env vars: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be set in apps/web/.env" — module-load throw — `supabase.ts:15-17`
**Graphics** — none.

#### `config/features.ts` — product feature switches (`RULERS_ENABLED` and `GLOW_UP_ENABLED` on, the others off)

No UI — logic only. 8 non-test files import it (grep, 2026-09-30).
- `GALLERY_PUBLIC_ENABLED = false` (`features.ts:21`) — **the public gallery is OFF**; flag hides all publish/browse entry points. Importers: `pages/Profile.tsx`, `pages/Home.tsx`, `profile/HistoryRows.tsx`, `poster/PosterEditor.tsx`, `poster/Sidebar.tsx`, `components/OnboardingTour.tsx`. `components/PosterCard.tsx` no longer imports it; only its comment at `PosterCard.tsx:281` names the file (this list was stale before fix 23). Reactivation checklist (routes.tsx redirects, vercel.json noindex, sitemap, deleted api/shell files, PosterCard "Publish" action deleted-not-gated) documented in the header comment `features.ts:4-19`.
- `SHARING_ENABLED = false` (`features.ts:53`, added 2026-09-30, fix 23) — **share links and comments are OFF**. Importers: `routes.tsx` (`/s/:slug` redirects to `/`, `:294`), `poster/Sidebar.tsx` (no comments tab `:643`; panel not rendered `:806`), `poster/FloatingFormatToolbar.tsx` (no "Comment on selection", `:377`), `poster/PosterEditor.tsx` (ignores `postr:comment-text` and `postr:comment-area`, `:782`, `:814`). The header comment `features.ts:23-52` lists what is switched off and summarises the database hardening needed before it returns; the full list is `docs/fixes/23-new-poster-owner-only.md` §10 ("Before sharing is turned back on").
- `RULERS_ENABLED = true` (`features.ts:76`; false from 2026-09-30, true again since 2026-10-16) — **the workspace rulers** (hidden by the owner on 2026-09-30 when they were off the sheet by up to 30 in, PLAN.md item 4; shown again with fix 04, `docs/fixes/04-rulers-match-sheet.md`). Importers: `poster/PosterEditor.tsx` (the rulers drawn when on, `showRulerEffective` `:809`), `poster/Sidebar.tsx` (the "Show ruler" toggle, `:1134`). Off, `poster/__tests__/rulersHidden.test.tsx` checks what it hides.
- `IMPORT_ENABLED = false`, `ADJUSTMENTS_ENABLED = false`, `EDITOR_EXTRAS_ENABLED = false` (added 2026-10-07, record 29; owner decisions D3, D4) — **the minimal editor**: import and the `.postr` backup; the per-element adjustments; the guidelines panel, the Staples help and the editor's Duplicate. Importers: `poster/Sidebar.tsx`, `poster/blocks.tsx`, `poster/PosterEditor.tsx`, `poster/FloatingFormatToolbar.tsx`, `poster/ReadabilityPanel.tsx`, `components/NewPosterButton.tsx`, `components/OnboardingTour.tsx`, `components/PosterClosedPage.tsx`, `pages/Home.tsx`, `pages/Profile.tsx`, `i18n/about.ts`. Each header comment lists what is off, what stays, the value each hidden control stays at and what turning it back on needs. `poster/__tests__/mvpHidden.test.tsx` (off) and `mvpShown.test.tsx` (on), `src/__tests__/mvpHiddenPages.test.tsx` and the copy inventory's record-29 rules lock it.
- `GLOW_UP_ENABLED = true` (added 2026-12-24) — **Glow up** (§6.18): the tab, the look on the sheet, the panel, the save window, the look in the PowerPoint file. Off, a poster that wears a look is shown, printed and exported plain and keeps the look in its document (`glowup/__tests__/glowUpHidden.test.tsx`, `glowup/save/__tests__/powerPointLoading.test.tsx`). The prices, help and legal pages name Glow up in their own texts, so switching it off for good means changing those too.
- `LATEX_EXPORT_ENABLED = false` (added 2026-10-06, fix 25) — **the LaTeX export is hidden** (owner: "unnecessary for now"). Importer: `poster/sidebar/EditableExportButtons.tsx` (no LaTeX button or hint, the half-size note's LaTeX sentence, the "LaTeX source saved" status and `handleLatex`'s writer import are all behind it). Every other LaTeX claim was taken out of the copy; `src/__tests__/copyInventory.test.ts` fails if one comes back while it is off. Before it returns: `docs/stress-test/PLAN.md`, "LaTeX export: before it is switched back on".
**Elements** — none. **Copy** — none. **Graphics** — none.

#### `globals.d.ts` — declares `__BUILD_ID__` (git SHA baked by vite `define`)

Type-only declaration, no runtime UI. Consumed by the update-banner flow (`components/UpdateAvailableToast.tsx` compares it against `/version.json`).
**Elements** — none. **Copy** — none. **Graphics** — none.

---

### 6.15 SEO & Analytics

Per-route metadata (`seo/routes.json` → `seo/siteMeta.ts` → `seo/useDocumentMeta.ts` → `document.head`) and the Vercel Web Analytics beacon with URL redaction. No DOM UI in any of these files — but all values are user-visible (tab titles, search snippets, prerendered crawler copy).

```mermaid
flowchart LR
  RJ["seo/routes.json"] --> SM["seo/siteMeta.ts (builders + canonical rules)"] --> UDM["seo/useDocumentMeta.ts"] --> HEAD["document.head (title/og/canonical/JSON-LD)"]
  GPC["analytics/globalPrivacyControl.ts"] -->|"GPC on: not mounted"| APP
  APP["App.tsx:39-41"] -->|"beforeSend redactUrl"| RU["analytics/redactUrl.ts"] --> VA["Vercel Web Analytics"]
  VJ["vercel.json Referrer-Policy: strict-origin"] -->|"beacon Referer = origin"| VA
```

#### `seo/routes.json` — per-route metadata data source (consumed by siteMeta.ts + prerender script)

No UI directly; all values below are user-visible (tab titles, search snippets, prerendered crawler copy).

**Copy**
- [ ] Globals: "https://www.postr.sh", "Postr", "en_US", "#0a0a12", "/og-card.png" — `routes.json:2-6`
- [ ] "/" — title "Academic Poster Maker for Researchers | Postr", description, h1 "Academic posters, without the hassle.", 4 crawler copy lines — `routes.json:8-19`
- [ ] "/about" — title "How Postr Works: Features for Academic Posters", description, h1 "About Postr", 4 copy lines — `:20-31` (note: h1 "About Postr" does NOT match the live About h1 "Everything you need to ship a great poster." — parity drift, §10)
- [ ] "/why-posters" — title "Why Poster Sessions Matter: Skills That Outlast Them", description, h1 "Why poster sessions matter", 5 copy lines — `:32-44` (h1 matches eyebrow, not live h1)
- [ ] "/pricing" — title: see `routes.json`, description: see `routes.json` (it names Glow up since 2026-12-24), h1 "Free to build. Pay only to take it further.", 5 copy lines (fix 25: no LaTeX; a tax note beside each price; "Prices are shown in Canadian dollars, before applicable taxes") — `routes.json`
- [ ] ~~"/chart-chooser" — title "Chart Chooser: Which Chart Fits Your Data? | Postr", description, h1 "Which chart fits your data?", 4 copy lines — `:57-68`~~ — **record DELETED 2026-09-10** (deactivated)
- [ ] "/tools/figure-readability" — title "Figure Font Size Checker for Posters — R & Python | Postr", description "Paste ggplot2 or matplotlib code. Get the printed point size of every label at your poster size, and the exact base_size to fix it. Free, no signup.", h1 "Will your figure labels be readable at poster size?", 4 copy lines (copy[0] = the page lede verbatim) — added 2026-09-11 (§6.10)
- [ ] "/privacy" — title "Privacy Policy | Postr", description, h1 "Privacy Policy", 1 copy line — `:69-77`
- [ ] "/cookies" — title "Cookie Policy | Postr", description, h1 "Cookies Policy", 1 copy line — `:78-86`
- [ ] "/terms" — title "Terms of Service | Postr", description, h1 "Terms of Service", 1 copy line — `:87-95`
- [ ] ~~"/paper-to-poster" — title "Paper to Poster: Turn a Manuscript into One | Postr", description, h1 "From paper to poster", 4 copy lines~~ — **record DELETED 2026-09-10** (deactivated; same for "/paper-to-slides") — the route no longer prerenders or appears in the sitemap
- [ ] app routes (all noindex,nofollow) — `"app"` block `:150-207`: "/auth" "Sign in or create an account | Postr" (prerendered, h1 + 2 copy lines, `:151-162`) · "/dashboard" "Conference Poster Dashboard | Postr" · "/profile" "Profile, Billing, and Settings | Postr" · ~~"/presentation-checker"~~ (record DELETED 2026-09-10 — deactivated; §6.17) · "/debug" "Postr Application Diagnostics | Postr" · "/admin/gallery" "Conference Poster Gallery Moderation | Postr" · "/p" "Conference Poster Editor | Postr" · "/billing/success" "Payment Confirmed and Access Updated | Postr" · "/billing/cancel" "Checkout Cancelled — Return to Postr" (titles and lines re-read 2026-09-30; the old `:173-235` and titles were stale before fix 23)
- [ ] "/404" — title "Page Not Found — Return to Postr", description "This Postr page does not exist. …", h1 "Page not found", 1 copy line — `:198-206`
- [ ] Note: no entries for `/gallery`, `/why-posters` app, `/s`, or any `/fr` legal route — FR pages reuse the EN route meta (`TermsFr.tsx:23`, `PrivacyFr.tsx:18`, `CookiesFr.tsx:19`), so FR pages carry EN titles/descriptions and the EN canonical — SEO-relevant drift to flag (§10).

#### `seo/siteMeta.ts` — metadata builders + canonical rules (types around routes.json)

No UI — logic only. User-visible head strings built here:
- [ ] ogImageAlt fallback "{SiteName}: free conference poster maker" — `siteMeta.ts:117`
- [ ] NOT_FOUND fallback "Page not found | {SiteName}" / "That page does not exist." — `siteMeta.ts:151-152`
- [ ] Gallery entry title template "{title…45} — {fieldLabel} Poster | {SiteName}" + description template "{title} ({venue}) a {field} conference poster in the {SiteName} gallery." + ogImageAlt "Conference poster: {title}" — `siteMeta.ts:213-219`
- [ ] Share title template "{title} · Shared on {SiteName}" + description "A research poster shared for review on {SiteName}. Comment on it, or make your own conference poster free." + ogImageAlt "Research poster: {title}" + fallback "Untitled poster" — `siteMeta.ts:240-248`
- [ ] Robots constants "index,follow", "noindex,nofollow", preview directives "max-image-preview:large,max-snippet:-1,max-video-preview:-1" — `siteMeta.ts:37-47`

#### `seo/useDocumentMeta.ts` — hook applying PageMeta to document.head

No UI — logic only (upserts title, description, robots, canonical, og:*, twitter:*, JSON-LD; removes tags when value is null).

#### `analytics/redactUrl.ts` — redacts identifier-bearing routes before Vercel Web Analytics beacons

No UI — logic only. Consumed by `App.tsx:40` (`<Analytics beforeSend={(event) => ({ ...event, url: redactUrl(event.url) })} />`); behavior described in policy text at `pages/Cookies.tsx` §4 and `pages/Privacy.tsx` §6 (§6.4). The vendor script (production v0.1.3, MEASURED on www.postr.sh for record 24) calls `beforeSend` with `{ type, url: location.href }` and sends `o` (the returned url), `sv`, `sdkn`, `sdkv`, `ts`, and `r` (the referrer) only on the first page view and only when the referrer's host is not the page's. `analytics/__tests__/redactUrl.test.ts` reads every `:param` route from `routes.tsx` and fails until a new one is redacted here. The match is made on the path as the router reads it (`routeKey`, `:71`: percent-escapes decoded, lower case), because the router serves `/P/<id>` and `/%70/<id>` as the editor, with repeated slashes also collapsed, so a not-found `//p/<id>` is redacted too (record 24, review round 1); the test spells each route four ways and checks the router's own matcher serves the first three.
**Elements** — none.
**Copy** (analytics payloads, not user-visible, listed for refactor sweep):
- [ ] `/s/[redacted]` — redaction shape for share-link slugs — `redactUrl.ts:54`
- [ ] `/p/[redacted]` — redaction shape for poster ids — `redactUrl.ts:55`
- [ ] `/gallery/[redacted]` — redaction shape for gallery entries (route redirects to `/`; record 24) — `redactUrl.ts:56`
- [ ] `/admin/[redacted]` — redaction shape for the whole `/admin` subtree — `redactUrl.ts:60,123`
- [ ] `https://www.postr.sh/[unparseable]` — fallback for unparseable URLs — `redactUrl.ts:63,109`
**Graphics** — none.

#### `analytics/globalPrivacyControl.ts` — reads Global Privacy Control (record 24)

No UI — logic only. `globalPrivacyControlOn()` is true only when `navigator.globalPrivacyControl === true` (Firefox, Brave, DuckDuckGo send it; Chromium has no setting). `App.tsx:39` renders `<Analytics>` only when it is false, so under GPC no script, no queue, no beacon (`src/__tests__/analyticsPrivacy.test.tsx`; `scripts/analytics-privacy-check.mjs` claim G1 with Firefox's own GPC setting). `apps/web/vercel.json` serves every page with `Referrer-Policy: strict-origin` so the beacon's Referer header carries only the origin, never `/p/<id>` (claim B1).

---

### 6.18 Glow up (one-click looks; added 2026-12-24)

One click dresses a poster: a banner, scenery and a drawing for the poster's topic, heading lines and icons, a bottom border and matching colors. Everything a person made stays in its place: the look is one SVG layer under the blocks, and a few colors change. Two buttons make other drawings and other colors as often as somebody likes. Every look is free to try. A PDF with the look takes the term or one pack credit for that poster, for good. A PowerPoint file has the look in it as shapes and takes the term or one credit, as the file of a plain poster does. Feature documents: `docs/features/2026-12-24-glow-up.md`, `docs/features/2026-12-24-glow-up-in-powerpoint.md`, `docs/features/2026-12-24-new-graphics-and-colors.md`. Switch: `GLOW_UP_ENABLED` (`config/features.ts`); off, the tab, the look and the save window are gone, a PowerPoint file is plain, and a saved look stays in the document. English only, as the rest of the editor.

```mermaid
flowchart LR
  TAB["Glow up tab (sidebar, right above Export)"] -->|opens| PANEL["GlowUpPanel: Look / Pieces"]
  PANEL --> NOW["Glow up my poster (a plain poster)"]
  NOW -->|"wears the first look, one undo step"| DOC["PosterDoc.look (posterStore)"]
  PANEL -->|"wear / recolor"| DOC
  PANEL --> FRESH["New graphics / New colors: freshGraphics, freshColors"]
  FRESH -->|"one undo step for each click"| DOC
  OVER["LookEditing on the sheet: click, drag, resize, remove a piece"] -->|"wear"| DOC
  DOC --> DRESS["dress(sheet): measure the blocks → draw → glowUpStore"]
  DRESS --> LAYER["LookLayer: the SVG under the blocks (editor, Preview, print)"]
  DRESS --> COLORS["blockColors: title, names, headings, references, charts"]
  TITLE["poster title"] -->|"topicFromTitle, after 700 ms of rest"| DRESS
  SAVE["Save PDF (sidebar, top bar, Preview, ⌘P)"] --> ASK{"wears a look?"}
  ASK -->|no| PRINT["print window, with Postr's marks"]
  ASK -->|"term, or this poster is unlocked"| PAID["print window, with the look and without Postr's marks"]
  ASK -->|"neither"| WIN["SaveWindow: With Glow up / Plain"]
  WIN -->|"Use 1 credit and save"| UNLOCK["POST /billing/glow-up/unlock → unlock_glow_up()"]
  UNLOCK --> PAID
  WIN -->|"Get the term / Get the pack"| CHECKOUT["createCheckout(sku, lang, posterId) → Stripe → back to this poster"]
  WIN -->|"Save the plain PDF"| PRINT
  PPT["PowerPoint button (Export tab, §6.8)"] -->|"wears a look: lookOnPaper"| SHAPES["export/pptx/look (§6.11): named groups of shapes, behind the words"]
  SHAPES -->|"the term, or 1 credit for each file"| FILE["{title}.pptx"]
```

#### `poster/Sidebar.tsx`, `glowup/glowing.ts` — the tab, right above Export

**Elements**
- [ ] `glow up` — tab of the sidebar (`data-postr-tab`, shown in capitals), the one name on the rail with a light around its letters (`GLOWING`, a `text-shadow` that stands still); the panel's title has the same light. Opening it leaves the poster as it is. Pointing at it loads the drawings

#### `glowup/GlowUpSection.tsx`, `glowup/panel/*` — the panel, the content of that tab

**Elements**
- [ ] `Glow up my poster` — button on a plain poster, dresses it with `firstLook()` in one undo step — `panel/GlowUpNow.tsx`
- [ ] `Reset my changes` (only while something was changed) — `panel/GlowUpPanel.tsx`
- [ ] `Look` / `Pieces` — two tabs (`data-postr-glow-tab`)
- [ ] TOPIC — button with the topic and "from your title" / "your choice"; opens the menu of 17 topics (arrows, Home, End, Escape) — `panel/TopicMenu.tsx`
- [ ] LOOK — tiles `Original`, `Day`, `Night`, `Close-up`, `Quiet`, then the person's own, each a small picture of this poster; `Save as mine` — `panel/LookTiles.tsx`, `panel/LookPicture.tsx`
- [ ] `New graphics` / `New colors` — two buttons under the pictures of the looks, on a dressed poster; each click is one undo step — `panel/FreshButtons.tsx`, `clicks.ts` (`makeGraphics`, `makeColors`). New graphics takes the topic's next subject that fits beside the title, and another scenery, icon, border and heading line; colors, places and switches stay (in Quiet the heading lines alone change). New colors makes a set that goes together, with a name such as "Peach and navy"; the drawings stay, and so do locked colors and pieces with a color of their own. A button with nothing to change is dimmed, and its hint and a click say why; `panel/colorsNow.ts` tells which colors stay, for the button, the locks and the mixing
- [ ] `Name of this look` — text field (`data-own-undo`) and `Delete`, for a saved look that is on — `panel/SavedLookFields.tsx`
- [ ] COLORS — the topic's set, Postr's palettes, and the last five sets that were made or mixed while this poster's editor is open (`panel/colorSetList.ts`); `Main`, `Dark`, `Charts` with seven swatches each and `Any color`; a lock beside each of the three (`Keep Main`, `Keep Dark`, `Keep Charts`): a color picked by hand is locked by itself, and a click on the lock is one undo step — `panel/ColorsSection.tsx`, `Swatches.tsx`, `AnyColor.tsx`
- [ ] Pieces — a row per piece with its name, its color dot (`Change color`) and a switch: Banner (Title line in Close-up), Scenery, Drawing, Heading lines, Heading icons, Bottom border, Chart colors; the open row shows swatches, a small picture of each drawing the piece has (`panel/VersionPictures.tsx`, `sampleSheet.ts`, `drawingNames.ts`: 5 subjects, 3 icons, 3 borders, 5 heading lines, or 3 sceneries with `Other hills`), for the drawing `Left`/`Right` (a side where the words leave no room is off: "No room on this side") and `S`/`M`/`L`, and the topics to take the piece from — `panel/PiecesTab.tsx`, `PieceChoices.tsx`
- [ ] `Undo` in the message after a delete — `panel/PanelMessage.tsx`
**Copy**
- [ ] "One click. Your words and figures stay put." — under `Glow up my poster` — `panel/GlowUpNow.tsx`
- [ ] "Click a piece on the poster to change it." / "Your poster is plain now. Switch on a single piece, or pick a look." / "needs the banner"
- [ ] "Try everything free. Saving with Glow up takes the term (CA$18.99 every 4 months + applicable taxes) or 1 of the 3 credits in a pack (CA$9.99 + applicable taxes)." / "Try everything free. Saving with Glow up uses your 1 credit." / "Try everything free. Your purchase is on its way." / "Included in your term." / "This poster’s PDF is unlocked. {n} credits left." — `panel/usePlanLine.ts`
- [ ] "Your poster shows no drawings now. Switch one on under Pieces." / "The colors on your poster all stay now. Unlock one of them under Colors." — the hints of the two buttons while they are dimmed; a click or Enter shows the same text as a message; "Nothing on your poster takes new colors now. Change that under Pieces." — the message after a click that would leave the poster as it is — `panel/FreshButtons.tsx`
- [ ] "Keep this color when you make new ones" / "Stays as it is when you make new colors" — the hint of an open and of a closed lock; "The banner has a color of its own. Change it under Pieces." (in Close-up "The title line has …") / "The charts have a color of their own. Change it under Pieces." — hint and message of a lock that a painted piece keeps closed — `panel/ColorsSection.tsx`; "Your own mix" — the name of the three colors a person picked — `panel/colorSetList.ts`
- [ ] "Saved as {name}. The drawing follows each poster’s topic." / "Saved as {name}, with the pieces you picked." / "You have 24 saved looks. Delete one to save another." / "{name} deleted. The poster keeps its colors." / "This look could not be saved in this browser." / "This look could not be deleted in this browser."
- [ ] "Loading Glow up…" / "Glow up did not load. Check your connection." + `Try again` — `GlowUpSection.tsx`

#### `glowup/LookEditingSlot.tsx`, `glowup/editing/*` — the pieces on the sheet, while the Glow up tab is in front

**Elements**
- [ ] Every piece takes a click (its name shows beside a resting pointer); words, figures, tables and logos keep their own clicks (`editing/wordHoles.ts`)
- [ ] A picked piece has a frame, its name and `Remove this piece` (title "Remove (Delete key)"); Delete and Backspace take it off, Escape lets it go — `editing/PickedPiece.tsx`, `usePickedPiece.ts`
- [ ] The drawing can be dragged to the other side and resized at `Drag to change the size`; one drag is one undo step — `editing/useDrawingDrag.ts`

#### `glowup/save/*` — what Save PDF does with a dressed poster

**Elements**
- [ ] `Save this poster` — dialog with a picture of each way to save; Escape, ✕ and a click beside it close it — `save/SaveWindow.tsx`, `SaveWindowFrame.tsx`
- [ ] `Save with Glow up` (term, or unlocked) · `Use 1 credit and save` ("{n} credits left after this") · `Get the term` / `Get the pack`, both off until the box is ticked, and both read the plan once more: a purchase that has arrived in the meantime is shown, and no second one starts — `save/GlowUpSide.tsx`, `CreditOffer.tsx`, `BuyOffer.tsx`, `useCheckout.ts`
- [ ] The box (`ACCESS_NOW_LINE`), unticked at every opening, and `Refund terms` → `/terms#refunds`
- [ ] `Save the plain PDF` ("Free") — `save/PlainSide.tsx`
- [ ] A guest gets the account window first (`SecureWorkModal`, reason `glowup`) — `save/AccountFirst.tsx`
- [ ] `Try again`, `Send Feedback` after a failure — `save/ErrorNote.tsx`
- [ ] `Glow up preview` — label beside the save status while a save with the look would cost something (`glowup/PreviewLabel.tsx`; switched by `usePreviewLabel` in `save/SaveStep.tsx`); the red banner about blocks outside the sheet takes its place
**Copy**
- [ ] "CA$18.99 + applicable taxes. Renews every 4 months, cancel anytime. Glow up on every poster while your term runs." / "CA$9.99 + applicable taxes. 3 credits that never expire; this poster uses 1."
- [ ] "You have {n} credits. This poster’s PDF uses 1 and stays unlocked for good." / "Your Glow up stays on the poster in the editor either way."
- [ ] "Checking what you have…" / "Preparing your poster…" / "Opening checkout…" / "Loading Glow up…" / "You have no credits left." / "You already have an active term." / "Something went wrong."

#### Logic without a screen of its own

- [ ] `glowup/loadParts.ts` + `parts.ts` — the drawings, the panel and the overlay are one chunk, loaded when a poster wears a look or somebody points at the Glow up tab; the save window is a chunk of its own (`save/useSaveWindow.ts`)
- [ ] `glowup/dress.ts`, `measure.ts`, `drawing/*`, `topics/*`, `lostWords.ts`, `LookLayer.tsx`, `blockColors.ts`, `useDressedSheet.ts` — measure, draw, color; `entrance.ts` and `morph.ts` move a new look in
- [ ] `glowup/drawing/versions.ts`, `drawing/headingRules.ts`, `topics/more/*` — the drawings to choose from: 5 subjects, 3 sceneries, 3 kinds of icons and 3 borders for each of the 17 topics, and 5 heading lines for all. The look saves a place in each list (`versions`); without one, a piece has its first drawing
- [ ] `glowup/fresh/graphics.ts`, `fresh/colors.ts`, `fresh/tones.ts`, `drawing/oklch.ts` — what `New graphics` and `New colors` make: drawings that show nothing twice, and six colors that keep the contrasts of the looks, around the ones that stay (`keptColors` in the look). `drawing/chartPair.ts` — beside a color that somebody picks for the charts, a second one that nobody takes for the first
- [ ] `glowup/glowUpStore.ts` — what is on screen now (open tab, picked piece, last measurement and drawing, `madeSets`, the last sets of colors that were made, and `replaced`, the colors that the last click on `New colors` took off); what the poster wears is `PosterDoc.look`
- [ ] `glowup/look.ts`, `lookChanges.ts`, `lookDetails.ts`, `wear.ts` — reading a saved look (anything broken falls back to a default), changing it, one undo step per click
- [ ] `glowup/topicFromTitle.ts`, `topicWords.ts` — the topic from the title, and titles about grave illness, death or violence, which open on Quiet
- [ ] `glowup/savedLooks.ts` — the person's own looks, `postr.glow-up-looks` in this browser (§8)
- [ ] `glowup/save/copySheet.ts`, `printWindow.ts`, `printWithGlowUp.ts`, `export/stripPostrMarks.ts` — the copy that is printed: plain with Postr's marks, or dressed without them
- [ ] `glowup/dress.ts` `lookOnPaper`, `export/pptx/look/*` (§6.11) — the look for a PowerPoint file, drawn as a paid print shows it while the poster on screen stays as it is
- [ ] `export/pptx/chartPicture.ts` — the PowerPoint file shows each chart as the sheet does, in the look's colors; `glowup/save/plainChart.ts` draws the charts of the free PDF in the poster's own colors
- [ ] `data/glowUp.ts` — `unlockGlowUp(posterId)`, `isGlowUpUnlocked(posterId)` (§9)
- Tests of the drawings and colors: `glowup/__tests__/drawings.test.ts`, `freshGraphics.test.ts`, `freshColors.test.ts`, `glowup/panel/__tests__/newLooks.test.tsx`, `pieces.test.tsx`. Harnesses: `scripts/glow-up-drawings.mjs` (a picture of every drawing), `scripts/glow-up-colors.mjs` (pictures of made sets, and their lowest contrasts)

---

## 7. Cross-reference index

### Feature → files → shared imports

| Feature | Files (relative to `apps/web/src/`) | Shared imports it depends on |
|---|---|---|
| App Shell & Routing & Consent | `App.tsx`, `main.tsx`, `routes.tsx`, `components/ConsentNotice.tsx`, `pages/Debug.tsx`, `pages/NotFound.tsx` | `lib/consoleCapture`, `analytics/redactUrl`, all global modals |
| Landing & Marketing | `pages/Landing.tsx`, `pages/About.tsx`, `pages/WhyPosters.tsx` | `components/PublicHeader/PublicFooter/RotatingWord`, `motion/timelines/landingEntrance.ts`, `motion/timelines/aboutRoadtrip.ts`, `stores/feedbackStore` |
| Pricing & Billing | `pages/Pricing.tsx`, `pages/BillingResult.tsx`, `components/PricingSection.tsx`, `hooks/usePlan.ts`, `hooks/purchaseFollower.ts`, `data/billing.ts`, `data/purchase.ts`, `data/checkoutIntent.ts`, `data/talkWaitlist.ts`, `profile/SubscriptionPanel.tsx`; account end-of-life: `data/account.ts`, `profile/accountDeletion.ts`, `profile/DangerZone.tsx` | `lib/apiClient`, `lib/supabase`, `components/PublicHeader/PublicFooter`; server: `apps/api/src/billing.ts` + `billing/*` (guards, refund ledger/reconcile, Basil invoice readers), `account.ts`, `storageCleanup.ts`, `stripeClient.ts`, `supabaseAdmin.ts` |
| Legal EN/FR | `pages/Privacy.tsx`, `PrivacyFr.tsx`, `Cookies.tsx`, `CookiesFr.tsx`, `Terms.tsx`, `TermsFr.tsx` | `seo/siteMeta.ts` (FR reuses EN meta) |
| Auth & Session | `pages/Auth.tsx`, `components/AuthGuard.tsx`, `components/AuthBootstrap.tsx` (dead), `components/SessionExpiredModal.tsx`, `lib/auth.ts` | `lib/supabase`, `components/PasswordStrength`, `data/consent`, `data/checkoutIntent` |
| Dashboard & Profile | `pages/Home.tsx`, `pages/Profile.tsx`, `pages/Gallery.tsx` (dead), `pages/GalleryEntry.tsx` (dead), `pages/AdminGallery.tsx` | `components/NewPosterButton/PosterCard/ConfirmModal/PresetEditModal/PasswordStrength`, `data/posters/gallery/feedback`, `stores/feedbackStore`, `stores/publishFlowStore` (dead), `config/features` |
| Poster Editor Core | `pages/Editor.tsx`, `pages/Share.tsx`, `poster/blocks.tsx`, `boundsCheck.ts`, `CropOverlay.tsx`, `FloatingFormatToolbar.tsx`, `GroupFrame.tsx`, `GuidelinesPanel.tsx`, `PosterEditor.tsx`, `resizeHandles.tsx`, `RichTextEditor.tsx`, `SelectionRect.tsx`, `symbols.ts`, `templates.ts`, `constants.ts`, `UndoToast.tsx` | `stores/posterStore`, `hooks/*` (all), `components/{Sidebar→§6.8, PaletteDesigner, StaplesPrintModal, ConfirmModal, AutosaveStatusPill, OnboardingTour, InputModal, LogoPicker}`, `charts/ChartBlock`, `export/*` (print, attribution, blockLock), `data/posters/posterVersions/posterImages`, `motion/timelines/{editorEntrance,blockSelection}` |
| Poster Sidebar (11 tabs, plus comments behind `SHARING_ENABLED`) | `poster/Sidebar.tsx`, `poster/{CommentsPanel,VersionPanel,ReadabilityPanel}.tsx`, `poster/sidebar/{EditableExportButtons,FigureTab,ImportSection,ImportTile,PostrExportButton}.tsx` | `poster/constants/templates`, `components/{CopyDesignModal, ImportPosterModal, ImportConfirmReplaceModal, BusyIndicator, UpdateAvailableToast}`, `charts/ladder/ChartChooser`, `hooks/usePlan`, `data/billing`, `lib/apiClient`, `config/features` |
| Import & Data | `import/*` (14 files), `data/*` (13 files) | `lib/apiClient`, `lib/supabase`, `hooks/useComments` (comments consumers), rendered by `components/ImportPosterModal` + `poster/Sidebar` |
| Charts | `pages/ChartChooser.tsx`, `charts/*` (21 files) | `poster/constants` (PALETTES), `components/BusyIndicator`, `stores/feedbackStore`, `poster/PosterEditor` (poster tables) |
| Export & Attribution | `export/*` (41 files), `export/pptx/look/*` (8 files, §6.18) | `export/attribution.ts` (single ack source), `import/postrFile.ts` (.postr), `hooks/usePlan` (paidPlan seam), `glowup/{look,blockColors,lostWords}.ts` (a look's names and colors) |
| Manuscript → Poster | `pages/PaperToPoster.tsx`, `manuscript/*` (20 files) | `charts/ladder/ChartChooser`, `components/BusyIndicator`, `lib/apiClient`, `lib/auth`, `manuscript/figureCheck.ts` |
| Shared Components & Motion | `components/*` (30 files), `motion/*` (9 files) | `hooks/useModalTransition`, `stores/feedbackStore`, `stores/publishFlowStore`, `data/*`, `import/*`, `poster/logoPresets`, `poster/paletteTools` |
| Glow up (§6.18) | `glowup/*` (tab, panel, pieces on the sheet, save window), `glowup/drawing/*` and `glowup/topics/*` (the engine), `glowup/fresh/*` (new graphics and colors), `export/pptx/look/*` (the look in a PowerPoint file), `data/glowUp.ts` | `stores/posterStore`, `hooks/usePlan`, `hooks/useModalTransition`, `data/billing`, `stores/feedbackStore`, `export/printDocument`, `poster/PosterEditor` (host); server: `apps/api/src/billing/glowUpUnlock.ts` |
| Stores, Hooks & Storage Keys | `stores/*` (3), `hooks/*` (9, incl. `useSignedInUser`, fix 23), `lib/*` (4), `config/features.ts`, `globals.d.ts` | — (base layer) |
| SEO & Analytics | `seo/routes.json`, `seo/siteMeta.ts`, `seo/useDocumentMeta.ts`, `analytics/redactUrl.ts` | consumed by every page via `useDocumentMeta`; `App.tsx:38` |

### Shared-component reverse lookup (component → every feature that renders/imports it)

| Component / module | Rendered or imported by |
|---|---|
| `PublicHeader` | About (:110), Pricing (:26); `NAV_LINKS` labels reused by Home (:164-168) and AdminGallery (:151-155) |
| `PublicFooter` | About (:203), Pricing (:46) |
| `PricingSection` | Pricing (:44) |
| `FeedbackModal` | App.tsx:14 (global); opened via `feedbackStore.open` from PublicFooter, About ×3, PublicHeader ×2, ChartChooser page, ImportPosterModal, Profile ×3, Home, ChartBlock, CopyDesignModal, `glowup/save` ErrorNote |
| `PublishFlow` (+ Consent/Gallery modals) | App.tsx:15 — DEAD (`GALLERY_PUBLIC_ENABLED=false`) |
| `SessionExpiredModal` | App.tsx:16 |
| `ConsentNotice` | App.tsx:24 |
| `ConfirmModal` | Home (Delete poster :277-285, Duplicated :287-299), Profile (:729-738), PosterEditor (Duplicated :2459-2471) |
| `NewPosterButton` | Home (:212, :258) |
| `PosterCard` | Home (:266-271) |
| `PasswordStrength` | Auth (:483, signup), Profile (:1252, guest email signup) |
| `PresetEditModal` | Profile (:723-727) |
| `BusyIndicator` | `glowup/save` SaveWindow, EditableExportButtons, PaperToPoster (:410-414), ChartPreview (:81), DataStep (:149,:168) |
| `ChartChooser` (`charts/ladder`) | pages/ChartChooser, sidebar/FigureTab (:151-176), manuscript/ChartPanel (:140-146) |
| `ChatPane` | PaperToPoster (:293-301) |
| `ChartPanel` | PaperToPoster (:309-314) |
| `OutlineCard` | PaperToPoster (:334-338) |
| `PosterStatic` | PaperToPoster (:398) |
| `PosterEditor` | pages/Editor (:305), pages/Share (:108, readOnly) |
| `RotatingWord` | Landing (:147) |
| `AuthGuard` | routes.tsx (:152-167) ×4 routes |
| `EditorErrorBoundary` | routes.tsx (/p/:posterId) |
| `LogoPicker` | blocks.tsx (:215-219 filled, :253-257 empty) |
| `ImportPosterModal` | NewPosterButton (mode new), sidebar/ImportSection (mode replace) |
| `ImportConfirmReplaceModal` | sidebar/ImportSection (:38-47) |
| `CopyDesignModal` | Sidebar Style tab (:2393-2396) |
| `StaplesPrintModal` | PosterEditor (:2446-2454) |
| `PaletteDesigner` | PosterEditor (:2424-2443) |
| `OnboardingTour` | PosterEditor (:3515, edit mode) |
| `AutosaveStatusPill` | PosterEditor (:3271-3275) |
| `InputModal` | GuidelinesPanel (:779-787, save template) |
| `UpdateAvailableBanner` / `JustRefreshedBanner` | Sidebar (:581-582) |
| `StyleMiniPreview` | CopyDesignModal (:257,:263) |
| `Sidebar` | PosterEditor (:2458-2540) |
| `GuidelinesPanel` | PosterEditor (:3305) |
| `FloatingFormatToolbar` | blocks.tsx (:2537); docked variant in Sidebar Edit tab (:3865,:3890) |
| `RichTextEditor` | Sidebar Edit tab TextBlockEditor (:3881-3888); block text editors in blocks.tsx |
| `UndoToast` | PosterEditor (:3224-3228) |
| `ChartBlock` | poster canvas (chart blocks render site) |
| `hooks/useModalTransition` | 13 modals: ImportPosterModal, CopyDesignModal, PublishConsentModal, StaplesPrintModal, SessionExpiredModal, PublishGalleryModal, PresetEditModal, LogoPicker, InputModal, ImportConfirmReplaceModal, FeedbackModal, ConfirmModal, `glowup/save` SaveWindow (+ index.css) |
| `hooks/usePlan` | EditableExportButtons, Profile, BillingResult, `glowup/save` (§6.18), `glowup/panel/usePlanLine.ts` |
| `hooks/useAutosave` | PosterEditor, AutosaveStatusPill; `flushNow` from ⌘S, the sidebar's Duplicate and Layout › Poster name |
| `hooks/useComments` | CommentsPanel, PosterEditor |
| `hooks/useTwoTabGuard` | pages/Editor |
| `hooks/useSignedInUser` | pages/Editor (fix 23) |
| `hooks/useStorageUrl` | blocks.tsx |
| `hooks/useIsSmallScreen` | PosterEditor |
| `lib/apiClient` (`postJson`) | data/billing, manuscript/condenseClient, import/styleImport, import/imageImport, import/pdfImport, Sidebar (parse-authors/references), ReadabilityPanel |
| `lib/auth` (`ensureSession`) | AuthBootstrap (dead), data/posters, manuscript/condenseClient, pages/Share |
| `lib/supabase` | 28 files (all data/*, auth components, import modules, pages, usePlan, useAutosave) |
| `lib/consoleCapture` | main.tsx (install); `getCapturedLog` from ImportPosterModal, CopyDesignModal |
| `lib/inputModality` | main.tsx (install); read by `index.css` through `html[data-postr-input-modality]` (record 20) |
| `config/features` (`GALLERY_PUBLIC_ENABLED`) | Profile, Home, HistoryRows, PosterEditor, Sidebar, OnboardingTour |
| `config/features` (`SHARING_ENABLED`, fix 23) | routes, Sidebar, FloatingFormatToolbar, PosterEditor |
| `config/features` (`RULERS_ENABLED`) | PosterEditor, Sidebar |
| `stores/feedbackStore` | 11 open-callers (see §6.14; the 11th is `glowup/save/ErrorNote.tsx`) + FeedbackModal + OnboardingTour/Profile readers |
| `stores/posterStore` | Editor, Share, ImportPosterModal, PosterEditor (all field readers listed §6.14), CopyDesignModal, sidebar/{ImportSection, PostrExportButton, EditableExportButtons} |
| `stores/publishFlowStore` | PosterEditor (:1307, flag-gated), Profile (:65-66, flag-gated), PublishFlow, OnboardingTour — all dead while flag off |

---

## 8. Storage-key sweep list

Every localStorage / sessionStorage key the app reads or writes, with file:line (from the stores/hooks slice sweep, 2026-07-28). The "delete my data" sweep point is `profile/accountDeletion.ts` (`clearLocalData`; it moved there from `pages/Profile.tsx` on 2026-09-11): since record 24's review round 1 it removes every key named `postr.…` or `postr-…` from both storage areas (another account's welcome marker aside), so a NEW key must keep that naming; it must also be added to the Cookies Policy table (EN and FR) and to `pages/__tests__/storageWriters.ts`, which `cookiesStorageInventory.test.ts` pins to the code and `Profile.dangerZone.test.tsx` seeds to check deletion clears it. Keys below with no "removed by account deletion" note are removed by it too.

**localStorage**
- [ ] `postr.custom-palettes` — const `poster/customPalettes.ts:9`; read `:13`, write `:30`; removed by account deletion (`profile/accountDeletion.ts`, every `postr.…` key, record 24)
- [ ] `postr.purchase` — const `data/purchase.ts`; what the account held when a checkout opened, and when it was paid; removed once the purchase is there, on `/billing/cancel`, and by account deletion
- [ ] `postr.glow-up-looks` — const `glowup/savedLooks.ts`; the person's own looks (§6.18), at most 24, read again when the panel opens; removed by account deletion (every `postr.…` key, `profile/accountDeletion.ts`)
- [ ] `postr.checklist-templates` — const `poster/GuidelinesPanel.tsx:390`; read `:457`, write `:465`
- [ ] `postr.scratch-pad` — const `poster/GuidelinesPanel.tsx:389`; read `:478`, write `:486`; removed `pages/Profile.tsx:291`
- [ ] `postr.scratch-note` — inline `poster/GuidelinesPanel.tsx:502` (read), `:526` (write); removed `pages/Profile.tsx:292`
- [ ] `postr.style-presets` — inline `poster/PosterEditor.tsx:719` (read), `:726` (write); const `components/PresetEditModal.tsx:40` (read `:44`, write `:53`); read `pages/Profile.tsx:73`; removed `pages/Profile.tsx:162,290`
- [ ] `postr.profile` — const `pages/Profile.tsx:1266`; read `:1278`, write `:1299`; removed `:294`
- [ ] `postr.onboarding-done` — const `components/OnboardingTour.tsx:111`; read `:174`, write `:184,281`, remove `:410` (`resetOnboarding()`, called from `pages/Profile.tsx:414`)
- [ ] `postr.cb-random-pref` — const `components/PaletteDesigner.tsx:34`; read `:38`, write `:46`; removed by account deletion (every `postr.…` key, record 24)
- [ ] `postr.welcome-seeded:{userId}` — prefix const `data/seedWelcomePoster.ts:36`; read `:40`, write `:50`; the deleted account's own key removed by account deletion, another account's kept (`profile/accountDeletion.ts:48-50`, record 24)
- [ ] `postr.comment-name` — const `hooks/useComments.ts:153`; read `:157`, write `:165`
- [ ] `postr.active-editor.{posterId}` — prefix const `hooks/useTwoTabGuard.ts:37`; read `:97`, write `:113,122` (30 s heartbeat); all removed by account deletion (every `postr.…` key, `profile/accountDeletion.ts`, record 24)
- [ ] `postr.figure-script.{posterId}` — prefix const `poster/figureScriptDraft.ts:76`; read `readScriptDraft` `:225`, write `writeScriptDraft` `:245` (every change), removed when the code box is emptied, by `deletePoster` once the delete has succeeded (`forgetPosterScript` `:313`), by account deletion (`clearStoredFigureScripts` `:325`) and by the 10-poster cap (`pruneStoredScripts` `:195`) (plan item 7)
- [ ] `sb-*` (Supabase auth token keys, owned by supabase-js) — enabled by `lib/supabase.ts:31` (`persistSession: true`); wiped via `signOut({scope:'local'})` `lib/auth.ts:67`; enumerated `pages/Debug.tsx:61`; bulk-cleared `pages/Debug.tsx:136`

**sessionStorage**
- [ ] `postr.tab-id` — inline `hooks/useTwoTabGuard.ts:43`; read `:44`, write `:47`
- [ ] `postr.autoArrangeOnLoad` — inline write `components/ImportPosterModal.tsx:303-306`; read `poster/PosterEditor.tsx:1888`, remove `:1989`
- [ ] `postr-just-refreshed` — const `components/UpdateAvailableToast.tsx:18`; read `:143,259`, write `:201`, remove `:268`
- [ ] `postr-acknowledged-build` — const `components/UpdateAvailableToast.tsx:27`; read `:91`, write `:126,208`
- [ ] `postr.checkoutIntent` — const `data/checkoutIntent.ts:23`; write `:40`, read `:49`, remove `:58`
- [ ] `postr.signupConsent` — const `data/consent.ts:34`; write `:44`, read `:54`, remove `:69`
- [ ] `postr.figure-script-page` — `poster/figureScriptDraft.ts:77` (`PAGE_SCRIPT_SLOT`); the public checker's script, language and last check (plan item 7)
- [ ] `postr.figure-size-page` — `poster/figureScriptDraft.ts` `readPageSize` `:343` (a stored size outside 1–96 in is ignored), `writePageSize` `:356`; the public checker's typed size (plan item 7)

**BroadcastChannel** (not storage, same sweep family)
- [ ] `postr-editors` — `hooks/useTwoTabGuard.ts:36,73`

---

## 9. External services map

### Supabase (Postgres + Auth + Storage + Edge Functions)

**Tables** (migrations under `supabase/migrations/`)

| Table | Used by (web) | Notes |
|---|---|---|
| `public.users` | auth/session everywhere; `hooks/usePlan` reads plan/credits; Profile consent switches (`writeConsent`) | plan/credits columns are SERVER-OWNED — DB trigger rejects non-service_role writes (`20260728120000_billing_plan.sql`); research/marketing consent columns (`20260728000000_research_consent.sql`, `20260728180000_marketing_consent.sql`) |
| `public.posters` | `data/posters.ts` (CRUD, duplicate, share-link mint), `hooks/useAutosave` | share links: `/s/:slug` read path — **frozen — UI flag-gated** (`SHARING_ENABLED = false` since 2026-09-30, fix 23; §10). The read policy still returns shared posters, so the editor filters by `user_id` (fix 23) |
| `public.gallery_entries` | `data/gallery.ts` (list, entry, submissions, publish, retract, admin list/retract/unretract) | gallery frozen — UI flag-gated (§10) |
| `public.feedback` | `data/feedback.ts` (`submitFeedback`) | daily rate limit enforced client-side |
| `public.poster_comments` | `data/comments.ts`, `hooks/useComments` | 15 s polling — **frozen — UI flag-gated** (`SHARING_ENABLED = false` since 2026-09-30, fix 23; §10): nothing in the app opens the comments panel |
| `public.poster_versions` | `data/posterVersions.ts` (⌘S saveVersionNow; Versions tab) | MAX_VERSIONS_PER_POSTER = 20 |
| `public.user_logos` | `data/userLogos.ts`, LogoPicker "My Logos" | max 25/account, 10 MB each |
| `public.talk_waitlist` | `data/talkWaitlist.ts` ← PricingSection `TalkWaitlistCallout` (**unmounted 2026-09-10 — no live UI writer**) | shipped 2026-07-28 (`20260728160000_talk_waitlist.sql`); existing rows kept for the eventual launch notify |
| `public.poster_reviews` | `review/reviewApi.ts` (`listMyReviews` — past-reviews list, §6.17) | owner-SELECT-only RLS (D3) — ALL writes are API service_role after a successful critique (success-only, D16); stage machine initial → followup → closed; `20260729120000_poster_reviews.sql` |
| `public.users` review columns (`review_credits`, `review_addon`, `review_addon_subscription_id`) | `hooks/usePlan` (`reviewCredits` / `canReview`, §6.17) | SERVER-OWNED like plan/credits — folded into `guard_billing_columns()` (10 guarded columns); `20260729120000_poster_reviews.sql` |
| billing fulfillment rows | written ONLY by the Stripe webhook (service_role) | `20260728130000_billing_fulfilled_sessions.sql`, `20260728140000_consume_export_credit.sql`, `20260728150000_grant_export_credits.sql`, `20260728170000_billing_subscription.sql`, `20260728190000_billing_refunds.sql`, `20261224200000_fulfill_pack.sql`, `20261224210000_refunds_and_paid_exports.sql`; `users.stripe_customer_id` partial UNIQUE index `20260911000100_users_stripe_customer_id_unique.sql` (one Stripe customer per account — checkout reuses it) |
| `public.glow_up_unlocks` | `data/glowUp.ts` `isGlowUpUnlocked` (own rows, read only); written by `public.unlock_glow_up`, by `public.record_refund` when a used pack is refunded, and by `public.record_dispute` when its payment is disputed | one row per person and poster that a credit unlocked (§6.18); the row goes with the person, and stays with `poster_id` null once the poster is deleted or its credit is taken back (`taken_back_at` says when; a won dispute fills both in again); `20261224120000_glow_up_unlocks.sql`, `20261224220000_disputed_payments.sql` |
| `public.billing_disputes` | read by `apps/api/src/billing/disputes.ts` (the purchase an earlier event was matched with) and `billing/packRefund.ts` (paused packs); written by `public.record_dispute` and `public.record_refund` | one row per dispute: the payment, the purchase, the furthest status, what was paused (credits, unlocks with their posters, the end of the term) and when it was given back; a payment is paused once at a time; RLS on, zero policies, no browser privilege; the rows go with the person; `20261224220000_disputed_payments.sql`; pgTAP `disputed_payments_test.sql` |
| `public.account_deletions` | `apps/api/src/account.ts` (`POST /account/delete`, service_role) writes one row right before `auth.admin.deleteUser`; `apps/api/src/billing/termRow.ts` reads it so a webhook for a deleted account is acknowledged, not 500-retried | RLS on, zero policies, no browser privilege; `20260911000000_account_delete_hardening.sql`; pgTAP `account_deletions_test.sql` |
| `public.presets` | — | **UNUSED** (`20260408000200_presets.sql`; app presets live in localStorage `postr.style-presets`) — §10 |
| `public.authors_lib` / `public.institutions_lib` / `public.references_lib` | — | **UNUSED** (`20260408000300_library.sql` — PRD §21 library never wired to UI) — §10 |

**RPCs / DB functions called from the web app**
- [ ] ~~`delete_own_account` — Profile Delete account~~ — **dropped** by `20260911000000_account_delete_hardening.sql` (not merely revoked: on supabase/postgres 17.6.1.106 a browser role calling a function it lacks EXECUTE on segfaults the backend — reproduced 2026-09-11; a stale client now gets a plain 42883). Deletion is `POST /account/delete` (`apps/api/src/account.ts`), which cancels Stripe billing and removes Storage objects before `auth.admin.deleteUser`.
- [ ] `export_my_data` — Profile Download my data (`Profile.tsx:682-689`) → `postr-export-{ts}.json`
- [ ] `is_gallery_admin` — Home Admin link gate, AdminGallery gate
- [ ] admin retract/unretract — `data/gallery.ts` (`adminRetractEntry`, `adminUnretractEntry`) ← AdminGallery
- [ ] `consume_export_credit` / `grant_export_credits` — server-side only (`/billing/consume-credit`; `fulfill_pack`)
- [ ] `mark_paid_export(p_user_id)` — server-side only (`/billing/mark-export`, `unlock_glow_up`): writes a term holder's paid export down (`first_paid_export_at` once, `last_paid_export_at` every time); false while a refund is being asked for. `mark_first_paid_export` is its former name
- [ ] `record_refund(p_refund_id, p_user_id, p_kind, p_amount_cents, p_credits, p_session_id)` — server-side only (`billing/refundLedger.ts`): one transaction for the ledger row and what the refund takes back (the term, or the credits and the posters they unlocked); the same refund again changes nothing, and what a dispute has paused already goes out of that pause
- [ ] `record_dispute(p_dispute_id, p_status, p_user_id, p_payment_intent_id, p_kind, p_subscription_id, p_session_id)` — server-side only (billing webhook, `billing/disputes.ts`): writes one event of a dispute down and pauses or gives back what the payment bought, in one transaction; answers true while the purchase is paused, and the API then cancels a term's subscription
- [ ] `end_subscription(p_user_id, p_subscription_id, p_status)` — server-side only (billing webhook, `handleSubscriptionChange`): the term of the subscription on record ends now, and time that a won dispute gave back runs on, in one step
- [ ] `fulfill_pack(p_session_id, p_user_id, p_sku, p_credits, p_customer_id)` — server-side only (billing webhook, `billing/packFulfillment.ts`): writes a paid pack's session down, grants its credits and stores the customer id in one transaction; the same session again changes nothing (`docs/bugs/2026-12-24-one-pack-gives-six-credits.md`)
- [ ] `unlock_glow_up(p_user_id, p_poster_id)` — server-side only (`/billing/glow-up/unlock`): takes one credit and writes the unlock in one step; a second call for the same poster takes nothing
- [ ] `consume_review_credit(uuid)` / `grant_review_credits(uuid, integer)` — server-side only (§6.17: critique consume AFTER success + `review_pack` webhook grant, through `fulfill_pack`; mirror the export-credit RPCs — security definer, pinned search_path, atomic conditional UPDATE, service_role only; `20260729120000_poster_reviews.sql`)

**Storage buckets**
- [ ] `poster-assets` — PRIVATE, signed URLs (`storage://` refs resolved by `hooks/useStorageUrl`); poster images (`data/posterImages.ts`), thumbnails (`data/thumbnails.ts`), import/vision upload staging
- [ ] `user-logos` — user logo library (`data/userLogos.ts`)
- [ ] `gallery` — gallery entry images/PDFs (`data/gallery.ts`)

**Edge functions** (`supabase/functions/`)
- [ ] (none — `delete-account` was unreferenced and was DELETED 2026-09-11; account deletion is `POST /account/delete` on the API. No storage GC function exists, §10 — per-user Storage cleanup now happens inside the delete route, `apps/api/src/storageCleanup.ts`)

### apps/api (Express on Render) — endpoints called from the web app

| Endpoint | Called from | Purpose |
|---|---|---|
| `POST /api/import/extract` | `import/pdfImport.ts` (vision fallback), `import/imageImport.ts`, `import/styleImport.ts` | Vision-model poster extraction + copy-a-design style extraction (Claude, below); 429 daily/burst limits |
| `POST /api/import/parse-authors` | `poster/Sidebar.tsx:1369` (Authors tab "Parse with AI") | LLM byline parser (regex fallback offline) |
| `POST /api/import/parse-references` | `poster/Sidebar.tsx:1420` (Refs tab "Parse with AI") | LLM reference parser (line-splitter fallback) |
| `POST /api/narrative/condense` | `manuscript/condenseClient.ts:40` ← PaperToPoster (**no UI caller while deactivated**) | The one manuscript LLM call (OpenAI, below); 429 daily drafting limit. **Router mounted only when `FEATURE_MANUSCRIPT=1` (`apps/api/src/features.ts`) — 404 otherwise** |
| `POST /api/narrative/extract-findings` | `manuscript/deck/extractFindings.ts:63` ← PaperToSlides (§6.16, **no UI caller while deactivated**) | Phase-1 LLM star-finding extraction for the slide deck (OpenAI); same middleware as `/condense`; same `FEATURE_MANUSCRIPT` gate |
| `POST /api/narrative/style-deck` | `manuscript/deck/styleClient.ts:59` ← PaperToSlides (§6.16, **no UI caller while deactivated**) | Phase-2 Arm P — styles each slide into structured editable layout (OpenAI); same middleware as `/condense`; same `FEATURE_MANUSCRIPT` gate |
| `POST /api/narrative/theme` | `manuscript/deck/themeClient.ts:79` ← PaperToSlides (§6.16, **no UI caller while deactivated**) | Phase-2 Arm T — field theme + 4 palette variations (OpenAI); same middleware as `/condense`; re-run alone on a vibe change; same `FEATURE_MANUSCRIPT` gate |
| `POST /billing/create-checkout` | `data/billing.ts:17` ← EditableExportButtons (term/pack), Auth (`startCheckoutForPlan`) | Creates Stripe Checkout Session → redirect URL No `custom_text` / `consent_collection` on the session — Stripe refuses `custom_text` with Managed Payments (sandbox 2026-09-11); the refund rule is shown client-side BEFORE checkout (§6.3) |
| `POST /billing/consume-credit` | `data/billing.ts` ← `poster/sidebar/payForExport.ts` ← EditableExportButtons, between building the file and handing it over | Consumes 1 export credit for one PowerPoint file, with or without a look in it; `409 no_credit` or `409 refund_running` keep the file here, any other failure hands it over |
| `POST /billing/mark-export` | `data/billing.ts` ← `poster/sidebar/payForExport.ts` and `glowup/save/printWithGlowUp.ts` (term users) | Marks a paid export taken (refund-right forfeiture); `409 refund_running` while a refund is being asked for |
| `POST /billing/glow-up/unlock` | `data/glowUp.ts` ← `glowup/save/useCreditSave.ts` | Unlocks one poster's PDF with Glow up with one pack credit (`apps/api/src/billing/glowUpUnlock.ts`, §6.18); `409 no_credit`, `409 refund_running`, `404` for a poster of somebody else |
| `POST /billing/refund` | `data/billing.ts` ← Profile `SubscriptionPanel` (`requestRefund('term'|'pack')`) | Term (within 14 days, no paid export since the charge) / pack (the most recent unrefunded pack in FULL, only while no credit has been used — `billing/packRefund.ts`; one export → `409 already_used`) refunds; a term refund cancels the Stripe subscription immediately and answers `subscription_cancelled: true` (P0-1, 2026-09-11) |
| `POST /account/delete` | `data/account.ts` ← `profile/accountDeletion.ts` ← Profile Danger Zone | Account deletion with billing wind-down: cancel live subs → delete Stripe customer → remove Storage objects → `account_deletions` audit row → `auth.admin.deleteUser`. Codes `cancel_failed` / `customer_delete_failed` (502), `storage_cleanup_failed` / `delete_failed` (500); 3/hour. `apps/api/src/account.ts` (P0-3, 2026-09-11) |
| `POST /billing/portal` | `data/billing.ts` ← Profile "Manage subscription ↗" | Stripe customer portal URL |
| `POST /billing/webhook` | **Stripe → server only** (`apps/api/src/billing.ts`, raw body, signature-verified) | Fulfills checkouts: `checkout.session.completed` + `checkout.session.async_payment_succeeded`; lifecycle: `invoice.paid`, `customer.subscription.updated/deleted` (sub-id-scoped, §6.3 guards); refunds: `charge.refunded`, `refund.created`, `refund.updated` (`billing/refundReconcile.ts` — **enable the two `refund.*` events on the endpoint**); disputes: `charge.dispute.*` (`billing/disputes.ts` — **enable `created`, `updated`, `closed` and `funds_reinstated` on the endpoint**); the ONLY writer of plan/credits. A resolved user with no row → 200 if `account_deletions` records the deletion, else 500 (orphan, operator-visible) |
| `POST /api/review/critique` | `review/reviewApi.ts` (`requestCritique`) ← PresentationChecker + ReviewTab (§6.17) | Presentation Checker critique — initial + included follow-up (Claude, below); 24-page hard cap (typed `too_many_pages`); 402 `no_credit` / `weekly_quota_exceeded`; credit consume AFTER success (D6, compensated on persistence failure); burst 2×quota + 20/day |
| `POST /api/review/render-pptx` | `review/ingest/fromPptx.ts` ← PresentationChecker (§6.17) | PPTX → page JPEGs via LibreOffice + poppler (`review/pptx.ts`); SSRF-guarded re-fetch, 413 `pptx_too_large` (50 MB), 2 burst / 10 day; ingest utility — NO credit consumed (the critique charges) |
| `POST /cron/cleanup-anonymous-users` | scheduled caller (auth-gated cron) | Guest-account GC |

- [ ] **PPTX toolchain (D10)** — `apps/api/src/review/pptx.ts` shells `soffice --convert-to pdf` + `pdftoppm -jpeg -r 150` in a per-request temp dir (always removed in `finally`). Render's native Node image has neither binary — deploy the API as a Docker-based service with `libreoffice-impress` + `poppler-utils` (or swap a hosted-convert `PptxRenderer` behind the same interface). PPTX ships last — it must never block the other three input kinds.

### Stripe (billing provider)

- [ ] Managed Payments (Stripe = merchant of record, files/remits tax); API version `2026-02-25.preview` (`apps/api/src/billing.ts:36`)
- [ ] Products: **Term** CA$18.99 recurring every 4 months (Stripe recurring price, `interval_count=4 months`); **Export pack** CA$9.99 one-time for 3 credits (`PACK_EXPORT_CREDITS = 3`, `PACK_PRICE_CENTS = 999`, `TERM_REFUND_WINDOW_DAYS = 14` — `apps/api/src/billing.ts:42-46`)
- [ ] Checkout success/cancel URLs → `/billing/success`, `/billing/cancel` (`pages/BillingResult.tsx`)
- [ ] Currently wired to the Stripe SANDBOX; production flip is env-vars only (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, price ids) — `apps/api/src/billing.ts:20-22`
- [ ] Client fallback: `LINK_MANAGE_URL = "https://link.com"` (`data/billing.ts:67`)
- [ ] Review SKUs (§6.17, pre-launch): `review_pack` — one-time `payment` mode → webhook `fulfill_pack` (+`REVIEW_PACK_CREDITS = 3`, `apps/api/src/billing/packFulfillment.ts`); `review_addon` — `subscription` mode riding the term → `users.review_addon = true` + `review_addon_subscription_id` (`billing.ts:550-588`). Price ids from `STRIPE_PRICE_REVIEW_PACK` / `STRIPE_PRICE_REVIEW_ADDON` (`billing.ts:1284-1285`); sku union `'term' | 'pack' | 'review_pack' | 'review_addon'` (`billing.ts:48`). Review-SKU refunds stay manual via the Stripe dashboard (D8 — deferred, no code).

### Vercel Web Analytics

- [ ] Beacon mounted `App.tsx:39-41` — `<Analytics beforeSend={…redactUrl}>`; cookieless page-view counting; **not mounted when the browser sends Global Privacy Control** (`analytics/globalPrivacyControl.ts`, record 24)
- [ ] URL redaction `analytics/redactUrl.ts` (`/s/[redacted]`, `/p/[redacted]`, `/gallery/[redacted]`, `/admin/[redacted]`, matched however the router would read the path — `/P/<id>`, `/%70/<id>`, `//p/<id>` too; query dropped, unparseable fallback); every page served with `Referrer-Policy: strict-origin` (`apps/web/vercel.json`), so the beacon's Referer carries only the origin
- [ ] Production script v0.1.3 (MEASURED on www.postr.sh, 2026-10-06): beacon fields `o`, `sv`, `sdkn`, `sdkv`, `ts`, plus `r` only on the first page view when the referrer is another host; 0 localStorage / 0 sessionStorage keys and no cookie after three page views
- [ ] Disclosed in Privacy §2/§4/§6/§8 and Cookies §3/§4/§6 (§6.4); internal file `docs/legal/quebec-law-25.md`

### Anthropic (Claude)

- [ ] Model `claude-sonnet-4-5-20250929` — `apps/api/src/import.ts:914,975,1016,1058,1099,1152,1208` (vision extraction, small-region verification, logo splitting, author/reference parsing) and `apps/api/src/extractStyle.ts:220` (copy-a-design). Reached only via `/api/import/*` endpoints above; web copy: "Calling Claude Vision…" (`import/imageImport.ts:257`)
- [ ] Same model `claude-sonnet-4-5-20250929` as `REVIEW_MODEL` (`apps/api/src/review/config.ts:13`) — the Presentation Checker two-stage rubric critique via `POST /api/review/critique` (§6.17); `REVIEW_MAX_TOKENS = 8192`, `REVIEW_TIMEOUT_MS = 60_000` with `maxRetries: 0`; every completed critique logs token usage with the `[review.critique]` tag so the pack price and weekly quota are set from real numbers (`apps/api/src/review.ts:31-33`).

### OpenAI

- [ ] Model `gpt-5.6-terra` — pricing comment at `apps/api/src/narrative/config.ts:20-22`. Four model constants, all `gpt-5.6-terra`, one per narrative endpoint:
  - `CONDENSER_MODEL` (`config.ts:29`) — manuscript condensation for `/paper-to-poster`, via `POST /api/narrative/condense`
  - `EXTRACTION_MODEL` (`config.ts:55`) — Phase-1 star-finding extraction for `/paper-to-slides`, via `POST /api/narrative/extract-findings` (§6.16)
  - `STYLE_MODEL` (`config.ts:78`) — Phase-2 Arm P deck styling, via `POST /api/narrative/style-deck` (§6.16)
  - `THEME_MODEL` (`config.ts:103`) — Phase-2 Arm T theming, via `POST /api/narrative/theme` (§6.16)
- [ ] All four use forced tool-use and **require `reasoning_effort: 'none'`** on the `/chat/completions` call — omitting it returns HTTP 400 for `gpt-5.6-terra` with a forced tool (a real prod bug fixed in `/condense`). Each endpoint zod-validates the tool output and maps upstream failures to generic client errors (mirrors `/condense`).

---

## 10. Orphan / dead-UI watchlist

Things that exist in code but are unreachable, unused, stale, or drifted — check here before and after any feature removal.

### Deactivated features — manuscript pipelines, Presentation Checker, talk waitlist, standalone plot picker (2026-09-10)

Switched off to keep the product to its core — the poster editor. After the second pass the same day (plot picker) there are **no standalone tools in the nav at all**; the standalone plot checker is a later follow-up and was never mounted. Pattern = the public-gallery precedent below: **files kept, routes redirect, records removed, flags off.** Canonical restore recipe: the `apps/web/src/routes.tsx` header (8 numbered steps for the manuscript/checker pass, 5 for the picker).

- [ ] **Standalone plot picker (§6.10 `pages/ChartChooser.tsx`)** — `/chart-chooser` + alias `/plot-picker` → `<Navigate to="/" replace>`; lazy import removed; `vercel.json` alias 308 retargeted `/chart-chooser` → `/` (it was deployed, so it is kept rather than dropped), rewrite `/chart-chooser` → `/` + `X-Robots-Tag: noindex`; `routes.json` static record deleted (out of prerender + sitemap; the page now reads `metaFor()` → `null`); removed entries: `PublicHeader.tsx` `TOOL_LINKS` (now EMPTY, typed `readonly ToolLink[]`; `NAV_LINKS` = Pricing · Why posters · About; flat row + mobile menu render with no tool rows and no empty group), `PublicFooter.tsx` Product column (Home · Pricing), `Landing.tsx` "Tools you can use on their own" section + `ToolCard` component (both deleted from the file — git history), the Landing small-screen note's "The plot picker and figure checker work fine on a phone." sentence, `About.tsx` `figures` milestone rewritten to name the editor's Figure tab. Kept: `pages/ChartChooser.tsx` + `pages/__tests__/ChartChooser.test.tsx` (renders the component directly; h1 pinned to the deleted record's text), and **all of `charts/*` — LIVE in the editor Figure tab (§6.8)**. Scripts: `apps/web/scripts/verify-prerender.sh` (out of the prerendered loop, into the noindex + 200 loops, `check_alias /plot-picker /`), `apps/web/scripts/mobile-audit.mjs` ROUTES, `scripts/text-audit/scrape.mts` ROUTES. Tests flipped: `routes.test.tsx`, `toolDiscoverability.test.tsx` (`TOOL_PATHS` empty, `DEACTIVATED_PATHS` + `/chart-chooser` + `/plot-picker`), `siteMeta.test.ts`, `vercelRouting.test.ts` (`CLIENT_ROUTES` / `ALIAS_REDIRECTS` / `DEACTIVATED_ROUTES`). Reason: the picker is being revamped in another worktree.

- [ ] **Paper-to-poster (§6.12)** — `/paper-to-poster` + alias `/manuscript-to-poster` → `<Navigate to="/" replace>`; lazy import removed; `vercel.json` alias 308 → `/`, rewrite `/paper-to-poster` → `/` + `X-Robots-Tag: noindex`; `routes.json` static record deleted (out of prerender + sitemap; `pages/PaperToPoster.tsx` now reads `metaFor()` → `null`); removed entries: `PublicHeader.tsx` `TOOL_LINKS`, `PublicFooter.tsx` Product column, `Landing.tsx` ToolCard (intro copy made count-free; lone card centres via `sm:only:*`), `About.tsx` `start-from-work` milestone rewritten to the PDF/PPTX/image-import sentence only, `NewPosterButton.tsx` "Import manuscript" link + fine print. Kept: `pages/PaperToPoster.tsx`, `manuscript/*`, `manuscript/__tests__/PaperToPoster.test.tsx` (renders the component directly).
- [ ] **Paper-to-slides (§6.16)** — `/paper-to-slides` + aliases `/paper-to-present`, `/paper-to-presentation` → `<Navigate to="/" replace>`; lazy import removed; `vercel.json` alias 308s → `/`, rewrite + noindex for `/paper-to-slides`; static record deleted. Kept: `pages/PaperToSlides.tsx`, `manuscript/slides/*`, `manuscript/deck/*`, `export/deck/*`, `export/pdf/deckPdf.ts`, `export/pptx/deckWriter.ts` + their tests.
- [ ] **Presentation Checker (§6.17)** — `/presentation-checker` → `<Navigate to="/" replace>` (rewrite + noindex kept; app SEO record deleted; lazy import removed); editor `review` rail tuple + mount branch commented out in `poster/Sidebar.tsx` (import / `SidebarTab` member / selection guard kept); `data/checkoutIntent.ts` `VALID = ['term', 'pack']` so `/auth?plan=review_pack|review_addon` renders the plain auth page (`Auth.tsx` labels kept for the exhaustive Record). Kept: `pages/PresentationChecker.tsx`, `review/*`, `poster/sidebar/ReviewTab.tsx`, `hooks/usePlan.ts` review fields, `data/billing.ts` `BillingSku` union, all component-level tests.
- [ ] **Review SKUs (`review_pack`, `review_addon`)** — `apps/api/src/features.ts` `FEATURE_REVIEW` (default off): `createReviewRouter` not mounted (`/api/review/*` → 404) and `POST /billing/create-checkout` refuses both SKUs with `400 invalid_sku` regardless of `STRIPE_PRICE_REVIEW_*`; webhook fulfilment (`fulfillCheckout`, `handleSubscriptionChange`, `handleInvoicePaid` review branches) NOT gated; `poster_reviews` migration + `users.review_*` columns + pgTAP tests untouched. Tests: `apps/api/src/__tests__/app.test.ts` (mount gating) + `billing.test.ts` "hidden review SKUs". **Pre-deploy (dashboards, cannot be checked here):** prod users with `review_credits > 0` or `review_addon = true` lose the UI to spend what they bought — refund/communicate first; archive the review products in Stripe; leave `STRIPE_PRICE_REVIEW_*`, `FEATURE_MANUSCRIPT`, `FEATURE_REVIEW` unset in Render.
- [ ] **Narrative API (`/api/narrative/*`)** — `FEATURE_MANUSCRIPT` (default off): `createNarrativeRouter` not mounted → 404. Router + `narrative*.test.ts` unchanged (they build the router directly). `OPENAI_API_KEY` only needed with the flag on.
- [ ] **Talk waitlist (§6.3)** — `<TalkWaitlistCallout />` no longer rendered in `PricingSection.tsx` (function exported, not mounted); `data/talkWaitlist.ts` + `public.talk_waitlist` kept. **Pre-deploy:** existing `talk_waitlist` rows are people expecting a launch email — communicate.
- [ ] **Copy sweep done** — `PublicHeader`/`PublicFooter` comments, Landing tools intro ("Figure tools that work without an account…"), `PricingSection` docblock, `NewPosterButton` comment, `About` milestone, `routes.tsx` header, `apps/api/.env.example`. `OnboardingTour` step-5 `tabName` fixed from `'plot code check'` to `'figure'` in passing (the tour was silently skipping the Figure tab). Scripts: `apps/web/scripts/verify-prerender.sh`, `apps/web/scripts/mobile-audit.mjs`, `scripts/text-audit/scrape.mts` route lists.
- [ ] **Contract tests that lock the deactivation** — `src/__tests__/routes.test.tsx`, `components/__tests__/toolDiscoverability.test.tsx` (`DEACTIVATED_PATHS`), `seo/__tests__/siteMeta.test.ts`, `seo/__tests__/vercelRouting.test.ts` (`ALIAS_REDIRECTS` → `/`, `DEACTIVATED_ROUTES` noindex), `apps/api/src/__tests__/app.test.ts`. Flip these when restoring.

### Deactivated / dead features

- [ ] **Why posters links (`WHY_POSTERS_NAV_ENABLED = false`, `config/features.ts`) — hidden 2026-10-29** (owner: "hide the 'why poster' menu for now"). No link in the public header's flat row or phone menu, the dashboard and admin headers (`NAV_LINKS`), the footer's Learn column, or the prerendered pages' fallback links (`scripts/prerender.mjs` reads the switch from `features.ts`), in English or French. Kept live: `/why-posters` and `/why-posters/fr`, their `seo/routes.json` records (prerender and sitemap), the page's copy (`i18n/whyPosters.ts`) and the chrome labels. Turning it back on: flip the switch; `whyPostersShown.test.tsx` checks the links come back between Pricing and About and after About in the footer.

- [ ] **Public gallery (`GALLERY_PUBLIC_ENABLED = false`, `config/features.ts:21`)** — full surface: routes `/gallery`, `/gallery/:entryId` redirect to `/` (`routes.tsx:116-117`); `pages/Gallery.tsx` + `pages/GalleryEntry.tsx` unreachable but kept for reactivation; flag gates Home Gallery link (`Home.tsx:148`), Profile upload button + entry links (`Profile.tsx:571-595,814`), Sidebar "Share to gallery" (`Sidebar.tsx:1187-1206`), `?publish=1` auto-open (`PosterEditor.tsx:1221-1236`), OnboardingTour step-7 flag-ON body (`OnboardingTour.tsx:85`); dead flow: `PublishFlow` (mounted `App.tsx:15`), `PublishConsentModal`, `PublishGalleryModal`, `stores/publishFlowStore.ts`, `data/gallery.ts` publish path; `PublishConsentModal` `mode="share"` has NO caller anywhere; PosterCard "Publish" hover action was DELETED not gated (comment `PosterCard.tsx:262-271`); gallery siteMeta templates (`siteMeta.ts:213-219`) unused; reactivation checklist in `features.ts:4-19` header comment. `/admin/gallery` + `data/gallery.ts` read paths remain live.
- [ ] **Sharing and comments (`SHARING_ENABLED = false`, `config/features.ts:53`) — switched off 2026-09-30, fix 23** (owner decision: editor only). Same pattern as the gallery: files kept, route redirects, flag off. Switched off: `/s/:slug` redirects to `/` (`routes.tsx:294`); `vercel.json:20` rewrites `/s/:slug` to `/` (the app shell), not `api/shell/share.ts`; the Sidebar has no comments tab (`Sidebar.tsx:644`) and renders `CommentsPanel` only with the flag on (`Sidebar.tsx:807`); `FloatingFormatToolbar` has no "Comment on selection" (`FloatingFormatToolbar.tsx:377`); `PosterEditor` ignores `postr:comment-text` (`:782`) and `postr:comment-area` (`:814`); the About `ship` card no longer offers share links (`About.tsx:84-85`). Share-only surfaces, kept but unreachable: `pages/Share.tsx` (and the Sidebar's `readOnly` rail, `Sidebar.tsx:631-632`), `poster/CommentsPanel.tsx` (its "Copy share link" was the only control that made a poster public), `hooks/useComments.ts`, `data/comments.ts`, `data/posters.ts` `ensureShareLink`, `api/shell/share.ts`. The database is unchanged: `public.posters` share read path and `public.poster_comments` are frozen — UI flag-gated (§9); an owner can still set `is_public` through the API (`features.ts:39-40`). Before turning it back on: the database hardening summarised in `features.ts:42-51`, full list in `docs/fixes/23-new-poster-owner-only.md` §10. Tests that lock it: `poster/__tests__/sharingHidden.test.tsx`, `src/__tests__/routes.test.tsx`, `seo/__tests__/vercelRouting.test.ts`. Flip these when restoring.
- [ ] **Workspace rulers (`RULERS_ENABLED`, `config/features.ts:76`) — hidden 2026-09-30, shown again 2026-10-16** (the owner: "start them now"; fix 04). The rulers are `WorkspaceRulers.tsx` (§6.7), drawn when "Show ruler" is on (`Sidebar.tsx:1134-1144`). `fit-check.mjs` claim Hr guards both 0" marks after Fit (on a tree with the switch off it measures nothing and says so). Tests: `poster/__tests__/rulers.test.tsx` (as shipped), `poster/__tests__/rulersHidden.test.tsx` (the switch off).
- [ ] **LaTeX export (`LATEX_EXPORT_ENABLED = false`, `config/features.ts`) — hidden 2026-10-06, fix 25** (owner: "unnecessary for now"). The Export tab has no "⌨ LaTeX source (.zip)" button or hint, and the writer is imported only inside the switch (`EditableExportButtons.tsx` `handleLatex`). Kept: `export/latex/*` and its tests (`latexWriter`, `latexEscape`, `latexBib`, `exportLatex`, `ackExports`). Copy taken out (landing, About, /pricing, pricing cards, paywall, credit line, size notes, already-subscribed notices, /billing/success, the guest's export modal, the profile, `PptxSizeLimitError`, `seo/routes.json`, `index.html`); the full list with the old wording is record 25 §7. Tests that lock it: `poster/__tests__/latexHidden.test.tsx`, `src/__tests__/copyInventory.test.ts`. Before turning it back on: `docs/stress-test/PLAN.md`, "LaTeX export: before it is switched back on" (it must be shown to compile first).
- [ ] **Dead `AuthBootstrap`** — `components/AuthBootstrap.tsx` defined but never mounted in `src/`; referenced only by a comment in `pages/Share.tsx:4` and the consumer list in `lib/auth.ts`.
- [ ] **Unused `SORT_MODE_LABELS`** — `poster/citations.ts` ("Manual order" / "Alphabetical (APA 7)" / "Year (newest first)" / "Year (oldest first)"); `sortMode` is hardcoded `'alpha'` with "no user-facing toggle" (`PosterEditor.tsx:652-654`) — labels have no live render site.
- [ ] **Unused DB tables** — `public.presets` (`20260408000200_presets.sql`), `public.authors_lib` / `public.institutions_lib` / `public.references_lib` (`20260408000300_library.sql`, PRD §21) — nothing in `apps/web/src` reads or writes them (style presets live in localStorage `postr.style-presets`).
- [ ] **Missing GC edge function** — `supabase/functions/` is empty (`delete-account` deleted 2026-09-11); no storage garbage-collection function exists (account deletion cleans the user's own objects via `apps/api/src/storageCleanup.ts`, but orphaned per-poster assets from `deletePoster` still are not swept) (AdminGallery copy even says image files "stay in storage until the owner hard-deletes", `AdminGallery.tsx:168-172`); the only GC is `POST /cron/cleanup-anonymous-users` for guest accounts.
- [ ] **Unpublish promised but missing** — `pages/Share.tsx:100-102` (unrouted since 2026-09-30, fix 23) tells visitors "the owner may have unpublished it", and `PublishConsentModal` share clause 3 (`PublishConsentModal.tsx:98-101`) promises "I can revoke the share link at any time from my dashboard" — no unpublish/revoke UI exists anywhere (no dashboard share-link manager).
- [x] **`.enw` accept-listed but no parser** — closed 2026-12-25: the picker takes `.bib,.bibtex,.ris`, and a file without a readable reference gets a message (`docs/features/2026-12-25-references-in-apa-7.md`).
- [ ] **Dead export/UI remnants** — `HIGHLIGHT_PRESETS` imported but unused (`Sidebar.tsx:29`; block highlight UI removed, comment `Sidebar.tsx:4044-4052`); `getCapturedCount()` dead export (`lib/consoleCapture.ts:89`); posterStore actions `addBlock`/`updateBlock`/`removeBlock`/`setPalette`/`setFont` have zero production callers (tests only); `ATTRIBUTION_TEXT` + 7 back-compat aliases (`attribution.ts:49,345-351`); PricingSection "Coming soon" badge + clock-icon variant unreachable (`PricingSection.tsx:182,223-227`); `SampleDataset.label` ×10 dead copy (`charts/sampleData.ts`); `UndoToast` misnamed (renders ALL editor toasts).

### Stale comments / docs

- [ ] **`apps/api/src/billing.ts:4`** — header says "Two paid products, both ONE-TIME (never subscriptions)" but the Term is a Stripe recurring price (see the correction comment at `billing.ts:50-52`).
- [ ] **Stale comment cluster** — `pages/Share.tsx:4` (references dead AuthBootstrap); `lib/auth.ts` consumer list includes AuthBootstrap; `lib/apiClient.ts:5` docblock mentions "future `/api/scan`"; ~~`poster/Sidebar.tsx:1-4` header says "5-tab control panel"~~ (fixed 2026-09-10 — header then listed 11 live tabs + the deactivated review tab; since 2026-09-30, fix 23, it lists 10 tabs, plus comments behind `SHARING_ENABLED`); `export/attribution.ts` "no paid tier today" comment stale vs live paywall; `GuidelinesPanel.tsx:949` cheatsheet promises table context-menu "border preset, clear range" items that don't exist; `lib/consoleCapture.ts` doc claims `getCapturedCount` has a modal-preview consumer.
- [ ] **Dangling doc reference** — `apps/api/src/narrative/prompt.ts:113` points to `docs/plans/experiments/founding-cohort-cost-model.mjs` (business-model experiments were archived to `docs/archive/` — link is dead).

### Content drift (EN/FR + SEO + policy)

- [ ] **FR legal pages reuse EN meta** — `TermsFr.tsx:23`, `PrivacyFr.tsx:18`, `CookiesFr.tsx:19` → FR pages carry EN titles/descriptions and the EN canonical; no `/fr` entries in `seo/routes.json` (also no entries for `/s`, `/gallery`).
- [ ] **FR Cookies lags EN** — no "Aggregate usage measurement" table row (`CookiesFr.tsx:92-120`), stale §6 "ni analytique" claim (`CookiesFr.tsx:199-208`), missing both July-27/28 changelog entries (`CookiesFr.tsx:221-229`); `LAST_UPDATED` '27 juillet 2026' vs EN 'July 28, 2026'.
- [ ] **Privacy §8 stale vs Vercel Analytics** — "We currently do not run third-party analytics" (`Privacy.tsx:297-301`, FR mirror `PrivacyFr.tsx:311-316`) contradicts Cookies §4/§8 and the ConsentNotice.
- [ ] **routes.json h1 parity** — `/about` h1 "About Postr" and `/why-posters` h1 "Why poster sessions matter" don't match their live h1s (the parity rule ChartChooser/PaperToPoster explicitly honor).
- [ ] **Cookies policy table key names are approximations** — the EN/FR cookies tables list "postr-onboarding-*" and "postr-templates", but the real keys are `postr.onboarding-done` and `postr.checklist-templates` (§8).

---

## 11. Maintenance note

- This doc reflects the code as of **2026-07-28 ~16:00 local** (post-billing, post-`/pricing`, post-FR-legal, post-ConsentNotice); §6.16 reflects main as of 2026-07-29 and §6.17 (Presentation Checker) reflects the `feat/presentation-checker` branch as of 2026-07-29. **2026-09-10:** §6.12 / §6.16 / §6.17, the §6.3 talk waitlist and — second pass — the §6.10 standalone plot picker page are DEACTIVATED (banners on each section, route table + §5 edges + §9 rows updated, full summary in §10 "Deactivated features"); their inventories are frozen as the reactivation reference. `charts/*` stays live in the editor. **2026-09-11:** the standalone figure-readability check (`/tools/figure-readability`, §6.10 `pages/FigureReadability.tsx`; `ReadabilityPanel` `layout` prop, §6.8) went LIVE — route table, §6.2, §6.13 and §6.15 updated. **2026-09-30 (fix 23):** sharing and comments are switched off (`SHARING_ENABLED = false`, `config/features.ts`): `/s/:slug` redirects to `/`, the sidebar has 10 tabs, and nothing in the app opens the comments panel. Updated: route table + §5 edge (`R_share` now redirects, like the gallery), §6.7 (Editor and Share entries), §6.8 (tab count, comments tab, CommentsPanel banner), §6.14 (`config/features.ts`, `useSignedInUser`, `posterStore` owner field), §7, §9 rows (frozen — UI flag-gated) and §10. The same fix makes the editor open only the signed-in user's own posters and close one when that user changes. In the same pass the §5 editor-route edge was corrected from `AuthGuard` to `EnsureSession`; that error predates fix 23. **2026-10-06 (fix 25):** the LaTeX export is hidden (`LATEX_EXPORT_ENABLED = false`) and every displayed price says tax is extra; the rows listed in the header's fix 25 note were updated (only those: the Landing and PricingSection inventories were stale before and are re-extracted only where fix 25 changed them).
- **Regenerate or update this doc whenever**: a route is added/removed/redirected in `routes.tsx` (+ `seo/routes.json` + `vercel.json` aliases), a store gains/losses a field or action, a feature folder under `poster/`, `components/`, `import/`, `export/`, `manuscript/`, `charts/`, `data/` changes shape, a feature flag flips (`config/features.ts`), or a storage key is added (update §8 AND the `pages/Profile.tsx:290-295` sweep).
- When you check off a feature's boxes during a removal, also strike its rows in §7, its keys in §8, and its externals in §9 — then add any newly-orphaned leftovers to §10.

---

## 12. Brand mark, watermarks & plot code export (added 2026-08-06, branch `feat/plot-branding-audit-flow`)

### 12.1 Canonical logo geometry (single source)

- [ ] `apps/web/src/brand/markGeometry.ts` is the ONE source for the mark's geometry (two crossing curves + centre dot, true 40×40 square in a 64 viewBox, dot `r=6` so it caps the crossing). Exports path strings, colours, `markInnerSvg(tone)`, `markSvg(size, opts)`. Golden-guard tests in `brand/__tests__/markGeometry.test.ts`.
- [ ] Every prior copy of the rectangular `M14 14…` geometry was replaced with the square `M12 52…` paths: `public/favicon.svg`, `brand/icon-rounded.svg`, `brand/icon-square.svg`, `components/PublicHeader.tsx`, `components/PublicFooter.tsx`, `pages/{Auth,Home,AdminGallery,Profile}.tsx`, `poster/Sidebar.tsx`, `export/ackMark.ts`, `scripts/rasterize-brand.mjs`. **If the geometry changes, change `markGeometry.ts` AND the duplicated constants in `rasterize-brand.mjs` (a .mjs can't import the .ts).**
- [ ] `export/ackMark.ts` uses the new geometry but stays MONOCHROME muted grey (`#6b7280`) — the anti-"vendor sticker" acknowledgement rendition. Do NOT colour it.

### 12.2 Logo library

- [ ] `apps/web/brand/library/` — generated by `scripts/rasterize-brand.mjs` (manual dev script, NOT in `npm run build`). Variants: transparent / white-bg / purple-bg / mono-dark / mono-light / muted, each SVG + PNG at 32–1024; plus mark+wordmark lockups. `index.json` + `README.md` manifest. Use SVG where it renders; PNG where SVG breaks a PDF pipeline.

### 12.3 Poster/slide PDF colophon watermark (settled 2026-08-06 — HARD RULE; since 2026-12-24 for plain PDFs)

- [ ] The print/PDF colophon and the PPTX colophon now carry a SMALL MUTED PNG logo beside "Poster made with postr.sh". PNG not inline SVG (some PDF engines mis-render inline SVG in the print window). Small, muted, in the bottom-margin overlay — never overlaps content. Settled partial change to the 2026-07-27 "no logo" rule; a coloured band is still forbidden. **A PDF saved with Glow up is a paid export and carries no mark of Postr's** (owner, 2026-12-24; §6.18): no colophon, no small logo, no credit in the references, as a paid PowerPoint file.
- [ ] `export/colophonMarkPng.ts` — the muted mark as a frozen PNG data URI (from `brand/library/postr-mark--muted@128.png`). Consumed by `export/attribution.ts` (`acknowledgementPrintHtml/Css`) and `export/pptx/writer.ts`. Still gated by `shouldAttribute()`. The plain PDF always attributes, for a paying person too (manual-test-flows §22, settled 2026-12-24).

### 12.4 Plot-picker credit on chart exports

- [ ] `charts/plotCredit.ts` — "made by postr.sh" + the square logo, 11px flush-right purple, added ONLY at the download seam in `charts/download.ts` `chartToSvgString` (NOT in `renderChart`, so charts inserted into a poster aren't double-marked; on-screen previews stay clean). Lives in added canvas below the plot — plot geometry untouched. Covers SVG/PNG/ZIP. Gated by `shouldAttribute()`.

### 12.5 Plot-picker R / Python code export

- [ ] `charts/codegen/` — pure `ChartSpec → string` generators: `toR.ts` (ggplot2), `toPython.ts` (matplotlib), shared `data.ts` (real vs same-shape sample data + typed literals), `downloadCode.ts` (copy / download / multi-select zip). FREE, NO watermark. Padding/spacing/label knobs are named vars at the top; commented CSV loader. All 11 `ChartForm`s mapped (approximations flagged in comments). `codegen/__tests__/codegen.test.ts` (11 forms × 2 langs); generated code verified to parse AND run under real Rscript + python3.
- [ ] `pages/ChartChooser.tsx` — "Code data" toggle (sample/mine) + Copy R / Copy Python / Download .R / Download .py actions. Helper text uses `text-[#a3a7b3]` (NOT the audited-banned `#6b7280`, guarded by `PublicPageOutline.test.tsx`).

---

## 13. UI diagnostics & backend logging (added 2026-09-11, branch `claude/poster-editor-stress-test-browser`)

Added so behavioural and UI failures in the editor become visible server-side.
Postr is ~80% direct-to-Supabase, so the API cannot otherwise observe them.

**Nodes**

| Node | File | Kind |
| --- | --- | --- |
| `logger` | `apps/api/src/logger.ts` | lib — the only stdout writer; JSON lines, `LOG_LEVEL`, bounded fields |
| `requestLog` | `apps/api/src/requestLog.ts` | middleware — one line per request on finish; skips `/health` |
| `diagnosticsRouter` | `apps/api/src/diagnostics.ts` | route — `POST /v1/diagnostics/ui`; validate → dedup → budget → log |
| `DiagnosticSignal` | `packages/shared/src/types/diagnostics.ts` | type — 10-kind taxonomy shared client/server |
| `reportUiSignal` | `apps/web/src/lib/diagnostics.ts` | lib — queue, coalesce, 5s flush, never throws; its `pagehide` flush reads the session asynchronously before it sends, so a batch queued when the page goes is not sent (MEASURED, `keep-work-check.mjs` LD-diagnostics-at-leave, record 38's sibling; PLAN's Later list) |

**Edges**

- `app.ts` → `requestLog` (mounted before every router, after `cors`)
- `app.ts` → `diagnosticsRouter` (mounted last)
- `diagnosticsRouter` → `requireAuth` (anonymous sessions accepted deliberately)
- `diagnosticsRouter` → `logger`; `requestLog` → `logger`
- `useAutosave` → `reportUiSignal` (`autosave_failed`)
- `EditorErrorBoundary` → `reportUiSignal` (`client_error`, `deadEnd:false`)
- `Editor` (load-error branch) → `reportUiSignal` (`session_invalid` / `client_error`, `deadEnd:true`)

**Not yet wired** (taxonomy exists, call sites pending): `undo_noop`,
`undo_exhausted`, `redo_unavailable`, `fit_overflow`, `layout_defect`,
`paste_normalized`, `duplicate_tab`.

**Storage keys / env**: `LOG_LEVEL` (api), `VITE_APP_VERSION` (web, optional —
stamps signals with a build id).

**Invariant**: signals carry only scalars — counts, pixels, ms, enums. Never
poster content. Enforced by the zod `discriminatedUnion` and pinned by a test.

See `docs/stress-test/LOGGING.md` for rationale and `docs/stress-test/FINDINGS.md`
for the browser findings that motivated each signal.
