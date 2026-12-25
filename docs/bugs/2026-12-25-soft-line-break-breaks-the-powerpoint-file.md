---
summary: A text pasted with the soft line break of PowerPoint, a character that XML forbids, broke the PowerPoint file of a plain poster; a paste turns it into a line break now, and every file leaves such characters out
status: fixed
---

# A soft line break pasted from PowerPoint breaks the PowerPoint file

## What happens

In PowerPoint, Shift and Enter begin a new line inside a paragraph. In plain text, PowerPoint writes this break as a
vertical tab, an invisible character. Somebody copies such a text, pastes it into a poster, and pays a credit for
the poster's PowerPoint file. The character goes into the file as it is. The file format is XML, which forbids it, so a
strict program reads the slide up to that place and stops. The person expects a file that opens.

**To see it:** paste `First line`, a vertical tab (character 11) and `Second line` into a text, press PowerPoint in the
Export tab, and read `ppt/slides/slide1.xml` of the file with an XML parser.

MEASURED 2026-12-25 in Chromium, with a paste as plain text and one as web text on the practice poster `study-cats`:
both files hold the character, and the parser (lxml) stops with "PCDATA invalid Char value 11". UNVERIFIED: what
PowerPoint itself says about the file, and which programs put a vertical tab on the clipboard.

## Attempts

### Attempt 1

- **Hypothesis:** the paste and the export both pass on characters that XML forbids.
- **Method:** a test that puts a vertical tab and character U+FFFE into a text, a heading, the title and the names, and
  reads every part of the file with a strict parser.
- **Result:** two parts are broken: `ppt/slides/slide1.xml` and `docProps/core.xml`, which has the title and the names.
- **Fixed:** in files with Glow up: these characters are left out of every part.

### Attempt 2 (2026-12-25, plain files and the paste)

- **Hypothesis:** leaving the character out of every file makes each file readable, and the paste should keep what the
  person meant: a new line.
- **Method:** the same test on a plain poster, red before; three pastes with a vertical tab, as plain text, as web text
  and into a table, red before.
- **Result:** 0 of the parts are refused, in plain files and in dressed ones, and the paste gives two lines (TESTED). The
  strict reader accepts the slides of all 34 plain practice files, but for the size of a list mark, a habit of the
  library in every file (MEASURED).
- **Fixed:** yes.

## Cause

`encodeXmlEntities` in pptxgenjs replaces `&`, `<`, `>` and quotes, and writes all other characters as they come.
`pastedHtml` in `poster/pasteClean.ts` keeps the character too.

**Same cause elsewhere:** the PowerPoint file of paper-to-slides is written by the same library (`deckWriter.ts`; that
page is hidden). The LaTeX export leaves such characters out already (`export/latex/escape.ts`).

## Fix

Two small steps, after the owner's "fix" on December 25, 2026. A paste turns the character into a line break
(`SOFT_LINE_BREAK` in `poster/pasteClean.ts`). The export leaves out what is in posters that are saved already
(`NOT_IN_XML` in `export/pptx/finishFile.ts`).

**Guarded by:** `can be read when the title, a heading, a text and a name hold a character that no XML may have, such as the soft line break of a text copied from PowerPoint`
and `the soft line break of PowerPoint is a line end`.

## Still open

- The slides of paper-to-slides (hidden) are written by `deckWriter.ts`, which still needs this step.
- What PowerPoint puts on the clipboard, and what it says about such a file: UNVERIFIED.

## Lesson

Escaping `&` and `<` makes text safe for XML only if the characters below 32 are left out as well.
