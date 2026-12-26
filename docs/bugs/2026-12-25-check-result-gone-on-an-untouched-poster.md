---
summary: On a new poster that nobody has changed yet, the result of a plot check on the image block is gone after a reload; its blocks get new ids each time it opens
status: open
---

# A plot check's result is gone after a reload of an untouched poster

## What happens

Somebody makes a new poster, clicks its picture, pastes their plotting script in the Figure tab and presses Check. The
table shows how large the letters come out. They reload the page and click the picture again. The table is gone, and a line
says that the last result is for an image block of just this size. One click on Check brings it back. Once anything on the
poster has been changed and saved, the table stays.

**To see it:** from `apps/web`, `node scripts/figure-script-check.mjs --only image-check` (claim K4, "image again").

## Attempts

### Attempt 1

- **Hypothesis:** Glow up or the new reference lists brought it.
- **Method:** the same command on the code of `main` at `7c015c09`, before both.
- **Result:** MEASURED: 4 rows of the table before the reload, 0 after it, on `main` and on this branch alike.
- **Fixed:** still open; it is older than both.

### Attempt 2

- **Hypothesis:** the result is kept for the id of the picture's block, and the block has another id after the reload.
- **Method:** the ids of all blocks printed before and after the reload.
- **Result:** MEASURED: all 12 ids are new, from `BYTo5K_K` to `wko4wMJp` for the first one.
- **Fixed:** still open; this is the cause.

## Cause

`pages/Editor.tsx` fills a poster that has no blocks yet with the first layout's blocks, and `makeBlocks` gives them new ids.
The poster is saved with its first change; until then, each opening makes the blocks anew.

**Same cause elsewhere:** anything that is kept beside a poster under a block's id, for a poster that was never changed.

## Fix

It waits for the owner's yes. Two ways: ids that follow from the place in the layout, or saving the first blocks at once.

## Still open

Everything.
