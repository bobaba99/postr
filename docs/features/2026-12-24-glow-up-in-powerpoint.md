---
summary: A PowerPoint file has the poster's Glow up in it, as shapes that people can move, recolor and delete
status: done
---

# Glow up in PowerPoint files

## What it does

Somebody whose poster wears a look saves it as a PowerPoint file. The slide looks like the poster in the editor: the
banner with its scenery, the drawing, the heading lines and icons, the bottom border, and the words and charts in the
look's colors. Every piece is made of PowerPoint's own shapes and grouped under its name, for example "Glow up:
Drawing", behind the words. A person can move it, give any part another color, or delete it, and the words on top of it
stay text. The file of a plain poster is written the same way and has no such groups.

One export credit saves one PowerPoint file, Glow up included. A term saves as many as wanted.

The owner asked for it on December 24, 2026: "yes it needs to work with the export too".

## How it works

1. The Export tab asks for the look as a paid print shows it (`lookOnPaper` in `glowup/dress.ts`), while the poster on
   screen stays as it is, and hands it to the PowerPoint writer (`export/pptx/writer.ts`). While the drawings are still on
   their way, it waits for them; the sheet wears them first, so the pictures of charts have their colors
   (`glowup/loadParts.ts`, `charts/ChartBlock.tsx`).
2. `export/pptx/look/readLayer.ts` reads the look's SVG layer into plain shapes: outline, fill, line, and the outlines
   that cut it off.
3. `export/pptx/look/shapeXml.ts` writes each shape as a PowerPoint freeform. A whole shape keeps its curves. PowerPoint
   draws whole shapes only and fills overlaps differently, so a shape that the banner, the sheet or its own light cuts off is worked
   out as a polygon first (`area.ts`, and `lines.ts` for lines).
4. `export/pptx/look/lookObjects.ts` puts the shapes of a piece into one group. The line and the icon of each heading
   are objects of their own, so that a section can be moved together with them.
5. The groups go into the finished file as the first things on the slide, so all words lie on top
   (`export/pptx/finishFile.ts`).
6. The writer takes the colors of the title, the names, the headings and "References" from the look, by the same rules as
   the sheet (`glowup/blockColors.ts`, `glowup/lostWords.ts`). The pictures of charts are copied from the sheet, which
   shows them in the look's colors.
7. The app's own PowerPoint reader leaves out objects whose name starts with "Glow up: ".
8. The words stand where the sheet shows them. The look lies where the sheet drew it, so the writer takes the places from
   there too: how far a long title pushes everything else down, how tall a heading is and how much room its words have,
   where a figure or a table, its caption and its note are, and how tall a table's rows are (`glowup/measure.ts`,
   `placesOn` in `export/pptx/placesOnSheet.ts`).
   `export/pptx/headingShape.ts` draws the poster's own line, bar, box or tint of a heading as thick and as pale as the
   sheet does, and leaves the sheet's room of 0.4 inches between a heading's number and its words.
9. PowerPoint counts the distance between lines from its own single spacing, about 1.2 times the size of the letters. The
   writer divides by that, so that lines are as far apart as on the poster (`lineSpacing` in `export/pptx/shapeKit.ts`).
10. Since December 25, 2026, the file of a plain poster takes the same way: 8 and 9 hold for every file, and a look adds
    its pieces and its colors to it. The records of what plain files did before:
    [places and lines](../bugs/2026-12-24-powerpoint-text-looser-than-the-poster.md),
    [lists](../bugs/2026-12-25-lists-lose-their-marks-in-files.md),
    [line breaks](../bugs/2026-12-25-soft-line-break-breaks-the-powerpoint-file.md),
    [colors behind words](../bugs/2026-12-25-colors-behind-words-differ-in-files.md),
    [pictures](../bugs/2026-12-25-pictures-differ-in-powerpoint-files.md) and
    [empty layouts](../bugs/2026-12-25-empty-layouts-with-a-height-below-zero.md).

## Edge cases

Each situation gets its own unit test.

| Situation | Expected result | Test |
| --- | --- | --- |
| A plain poster | No group and no color of a look; everything else is written the same way | "has no piece of one in its file (look: %s)"; "gives $what its own color"; "is the same for both but for the look’s pieces and its colors" |
| Every topic in every look, with every version of its drawings | Shapes that cover the same places in the same colors as the drawing on the sheet | "in %s, version %s of its drawings, is plain shapes on the sheet"; "style %s of the heading lines is plain shapes, one object for each heading"; the pictures: `scripts/glow-up-pptx-check.mjs` |
| A shape that reaches past the banner or the sheet | It ends where the poster shows it ending | "that comes to a sharp point past the edge ends at the edge"; "outside of the sheet, or outside of the banner, is not there" |
| A line that something cuts off, a dotted line, a drawing with a hole | Drawn as on the sheet | "along a wavy line covers what the line covers, also where the banner cuts it off"; "a broken line"; "both ways of filling an outline" |
| The drawing stands on the left side | Mirrored, also in the file | "have each shape where the poster has it, in a group and alone"; "in a mirror stays mirrored"; "in a mirror that the banner cuts off stays mirrored"; every second version in the pictures |
| A poster larger than 56 inches, which PowerPoint takes at half size only | The look is half as large too | "on a poster larger than 56 inches, which PowerPoint takes at half size, is at half size too, so that each piece stays at its words"; "has a look with every place and size half as large"; "has the words and marks of a list half as far in, with half as much room above it" |
| A new slide in the file of a low or narrow poster, such as 36 by 24 inches, A1 on its side or 72 by 48 | Each empty layout that PowerPoint offers fits the slide with all its boxes, and is made smaller only along the side that is short of room (docs/bugs/2026-12-25-empty-layouts-with-a-height-below-zero.md) | "lie on the slide with all their boxes, each with a width and a height: %s"; "are made smaller only along the side that is short of room: %s" |
| A heading in a box as narrow as a letter, from a PowerPoint file that somebody brought along | Its frame keeps a width of one unit; the format forbids a width below zero | "keeps a width above zero in each of its parts where its block is narrower than the frame: %s, %s wide" |
| A picture dragged so small that the sheet shows nothing of it | The file shows nothing of it either | "a picture that %s on the sheet is so in the file too" |
| A look with some of its pieces switched off | The file has the groups of the others, and the rest is the same | "a look without some of its pieces" |
| A word in the title colored by hand that would vanish on the banner | It takes the title's color, as on the sheet | "a word in the title that somebody colored by hand" |
| The Glow up drawings are still loading, or got lost on the way | The export waits for them; if they are lost, it says that something went wrong and the credit stays | "are still on their way: the export waits for them, and the file has the look"; "do not arrive: the person reads that something went wrong, gets no file and keeps the credit" |
| Somebody looks at another tab of the sidebar while the file is made | The button stays busy: one file, one credit (docs/bugs/2026-12-25-second-powerpoint-file-for-a-second-credit.md) | "a look at another tab changes nothing: one file, one credit, and its notes are there on the way back" |
| Somebody moves a block or types while the export waits | Words and look both as they are when the file is written | "a heading that moves and gets other words is in the file as it is on the sheet then, with its line" |
| Somebody opens another poster while the export waits | A dressed poster, or one with charts, has to be copied from its sheet: no file, no credit, and its own Export tab says so. A plain poster comes as it was clicked. The Export tab of the other poster stays as it is, and it can be saved meanwhile | "can be saved itself meanwhile: a file and a credit for each"; "has nothing to do with it: %s has to be copied from its sheet, so there is no file, and the credit stays"; "does not get into the file of a plain poster, which comes as it was clicked, and the notes about it wait on its own Export tab"; "hears nothing of a failure either" |
| Two edges of a drawing cross a hair's breadth from a corner | The area is worked out all the same, and the export ends | "squares whose corners lie within a hair of each other are worked out in the end"; "outlines thrown at random share exactly the places that lie inside all of them" |
| Preview is open, so the sheet is hidden | The look as it was last drawn. If it was never drawn, there is no file, the credit stays, and a note asks to try again | "with Preview opened right after the click, the sheet is hidden, and the file has the look as it was last drawn"; "when the sheet was never on screen, and the person reads that nothing was exported" |
| The slide has another form than expected, for example after an update of the library | The person reads that something went wrong, and the credit stays: a paid file has its look | "when a slide has another form than expected, for example after an update" |
| Somebody opens the file in Postr again | Words and figures come back, readable; the look's groups stay out quietly | "gives the words, the figure and the table back, and nothing of the look (headings: %s)" |
| A chart whose drawings arrive after the click | Its picture has the look's color | "when the drawings arrive after the click"; "when the drawings were lost at first and the click gets them, for the sheet too" |
| Text of several lines: title, names, headings, body, captions, references | Lines as far apart as on the poster | "stand in lines as far apart as on the sheet: title, names, headings and body text"; "stand in lines as far apart as on the sheet: %s" |
| A title with more lines than its block, as on the poster every new account starts with | Everything below it stands as far down as on the poster | "below a title with more lines than its block, every word stands where the sheet pushed it, and so does a look"; every word of 23 posters: `scripts/glow-up-pptx-words.mjs` |
| A figure or a table with a caption and a note | Each where the sheet has it; the rows of a table as tall and its letters as large as there | "stands with its caption and its note where the sheet has them, at %s"; "as a table has rows as tall, letters as large and room around the words as wide as there"; "the note of a table is where the sheet has it, however tall the block of the table was saved" |
| The lines of a table | As pale as on the sheet, and as thick as its styles say | "as a table has lines as thick as its styles say, and as pale as there (%s)" |
| The heading lines of the look are switched off | The poster's own line under a heading, as thick and as pale as on the sheet | "gives a heading %s and its color back when the heading lines are off" |
| A heading with a number, of one line or more | Every line of its words begins where the sheet has it, so the icon after the words stands clear of them. The number stays a word that people can type over: a tab leads from it to the words, and the lines below hang at the same place | "with a number begins every line where the sheet has its words, at %s"; "the words of a numbered heading begin as far in as its number is wide, and the gap after it (%s)" |
| A heading in the middle of its block | Number and words stand side by side, and every line stands in the middle of the block, with as much room for its words as on the sheet | "%s has its number right in front of its words"; "in the middle has as much room for its words as on the sheet (%s)" |
| A title or a heading that was pasted with a line end | The line end is a space, as on the sheet. One that somebody set with Shift and Enter stays, and the next line begins under the words | "is a space"; "that somebody set is kept, and the second line of a numbered heading stands under the words, not under the number" |
| A word in a heading that is wider than its column | It stays whole and beside its number: the words get a frame as wide as the room the sheet gives them, and a box or a tint behind them stays as wide as the column | "has a frame that the word fits in, beside its number (%s)"; "has its %s as wide as the block"; "a heading with a word that is wider than its column has a frame that the word fits in" |
| Lowered and raised letters, as in H₂O | As low as on the sheet, so the next line keeps its place | "have the 2 of H₂O a fifth of a letter lower: further down it would push the next line away" |
| A character that XML forbids, such as the soft line break in a text copied from PowerPoint | The file opens, and the character is left out | "can be read when the title, a heading, a text and a name hold a character that no XML may have, such as the soft line break of a text copied from PowerPoint" |
| A list, in a text, a caption, a note or a cell | Its words stand as far in as on the sheet, its dots and numbers as far beside them, with the sheet's room above and below, and it counts 1, 2, 3 in every program | "has its words 1.2 letters in and its marks as far beside them as a browser, and leaves the counting to PowerPoint"; "in a cell begins at the edge of the cell, and its words stand where they stand there"; "has a quarter of a letter free above and below"; "in a caption, a note or a cell has its words 1.2 of the letters there in, and "Table 1." on a line of its own" |
| A list inside an item, words after it, a second line in an item, an empty item, a list that begins at 5 | Marks, numbers and places as on the sheet, made of PowerPoint's own list levels | "%s, is as on the sheet"; "has line breaks inside an item as tall as the letters beside them"; "says for each line how deep it stands, because PowerPoint counts the items of each depth by themselves"; "has no line for an item that holds nothing but another list" |
| A list of ten or more | Its numbers end below each other and stick out at the left from the tenth on, as on the sheet, and its words begin at one place | "of ten or more has room for two digits from the tenth on: it sticks out at the left, below numbers that end where it ends, and all words stay in place"; "of ten or more in a caption leaves "Table 1." where its words begin, too" |
| A list at the start of a text | The sheet's room above it, which programs leave out above a first line, is a margin of the box | "at the start of a text has its room above in the box, because programs leave out the room above a first line" |
| A photo from a phone held upright, a figure as SVG, a format that PowerPoint shows empty | Upright, sharp and there, as the browser shows it | "stands as on the sheet: note %d, %s"; "draws it %s"; "has any other picture as the browser draws it: %s" |
| A picture with its caption at its side | As wide as people see it, in its own proportions | "a picture is measured as people see it. This one is %s" |
| A logo in a block that somebody dragged wider | In its own proportions, in the middle of the block | "a logo in a block that was dragged wider %s" |
| A heading in a box, or with a bar at its left | As tall, as thick and as far from the words as on the poster | "has a bar 0.3 inches wide with the words 1 inch in, as tall as %s"; "has a box with round corners and a line of 0.1 inches, as tall as the sheet drew the heading"; "a bar beside a heading is as tall as the sheet drew the words, however tall their block is" |
| The poster's font is missing on the other computer, so words run wider | The icon after a heading stands a tenth of the words' length after them, or half a letter where that is more | "stands a tenth of the words’ length after them in the file, for a computer without the poster’s font"; "ends with the line of the heading, where that is nearer" |
| A heading or a text on its side, from an older poster | It turns around the same point as on the sheet, and the heading's own line, bar or box turns with it | "that somebody turned has its %s (%s) turned with the words, at %s degrees"; "a heading and a text that were turned upright are as tall as their words, as on the sheet, and turn around the same point"; "turn around the middle of what the sheet shows, in a block that somebody turned" |
| Glow up is switched off in `config/features.ts` | The plain file | "are never asked for while Glow up is switched off, and the file is the one of the plain poster" |

## Decisions

| Choice | Reason | Decided by |
| --- | --- | --- |
| Glow up belongs into the PowerPoint file | The owner's words: "yes it needs to work with the export too" | the owner |
| Shapes in named groups | People can move them, delete them, and change the color of every part. A picture could only be moved and deleted. The owner asked about editing | Claude |
| One credit saves one PowerPoint file including its Glow up; unlocking Glow up for a poster's PDF stays separate | The smallest change to the price rules that people have read | Claude |
| Words stay where the poster has them, and a file with a look also keeps the poster's line distance | "everything including layout stays the same" | the owner |
| The file of a plain poster takes the sheet's places, lines and lists too | "fix", on December 25, 2026, about the older faults of plain files. Until then it stayed as it was, to the byte | the owner |
| The background stays a plain fill | People change it with PowerPoint's own background menu | an earlier decision, kept |

## Results

December 25, 2026, in `apps/web`, with LibreOffice 26.2.

| What | Result | Command |
| --- | --- | --- |
| Tests of the file, its shapes and its places | TESTED: 2,579 passed in 76 files | `npx vitest run src/export src/glowup` |
| Every topic in every look with every version of its drawings, beside the sheet | MEASURED: 340 files, 0 differ; the worst one on 0.0001 % of the slide. The largest look adds 64 KB. A shape taken out and a color changed are both noticed, 2 of 2 each | `node scripts/glow-up-pptx-check.mjs --versions all` |
| Every word of 34 posters in four looks, beside the sheet | MEASURED: 136 files with 1,740 parts and 30,040 words. 0 words, numbers or list marks missing or besides; 0 parts begin more than 0.2 inches from their place; 0 lie on each other; 0 have another color, weight, slant, line, highlight, font or size. In 8 files (2 lines, in each look) a line that is full to within half a percent breaks one word apart. Before the last repairs, in 12 files with 130 parts: 45 out of place, 79 words or marks missing or besides | `node scripts/glow-up-pptx-words.mjs --looks Day,Night,Close-up,Quiet` |
| Does that check notice a mistake? | MEASURED: 20 of 20 faults planted in finished files, such as another number, a word gone, a text 0.3 inches off, letters a twentieth larger | one fault at a time in the file, then `--again` |
| Every part of the files against the published schema of the format, ISO/IEC 29500 | MEASURED on the finished code: 205 files, plain and in four looks, 6,355 parts (and 143 files with 4,433 parts before the repairs of December 25). Two deviations are left, Microsoft PowerPoint opens the files with them, and the library writes both into every file from Postr: the size of a list mark as 100000, where the schema wants 100%, and the notes named after the slides. 4 of 4 mistakes planted in a file are noticed | lxml with the schema files, part by part; seven of the files are posters from 24 × 18 to 60 × 40 inches |
| How far to the side the 37,085 words of these files stand | MEASURED: 95 % within 0.014 inches in headings, text, tables, captions and notes, 0.026 in the references, 0.033 in the title, 0.036 in the names | a script around the same files |
| The same with the look's heading lines switched off | MEASURED: 34 files with 435 parts and 7,510 words: 0, 0, 0 and 0, and the same two lines | the same with `--off "Heading lines"` |
| Every word of the same 34 posters without a look, since plain files take the same way (December 25) | MEASURED: 435 parts, 7,510 words: 0 missing, 0 out of place, 0 on each other, 0 in another style, and the same two full lines. Before: 361 parts out of place, words on each other in 9 files, 83 parts in another style | the same with `--plain` |
| Every word, every uploaded picture and every list mark of 41 posters, plain and in four looks, on the finished code (December 25) | MEASURED: 205 files with 42,155 words: 0 missing, 0 out of place, 0 on each other, 0 in another style or on another color, and the same two full lines. 145 pictures compared as pictures, 0 differ. 94 dots and numbers of lists, compared as pictures on the plain posters, 0 differ | `node scripts/glow-up-pptx-words.mjs`, with `--plain` and with each look |
| The files in Microsoft PowerPoint for Mac 16.115.3 | INSPECTED: ten files, plain and in all four looks, 36 × 48, 48 × 36 and 72 × 48 inches, open without a message about repairs and look like the poster: drawings, hills, borders, lists inside lists, a list from 5 on, tables, highlights, turned names, references with their italics. New Slide gives an empty slide of the poster’s size. This was before the last repairs of December 25, for photos, SVG figures and the dots of lists, which are checked in LibreOffice | the files of the check above, opened one by one |
| Lines of body text at 36 pt | MEASURED: 55.70 pt apart in the file, 55.8 pt on the poster (66.95 pt in the older plain files) | the PDF that LibreOffice makes of the file |
| Outlines thrown at random and cut off by each other | MEASURED: 17,001 rounds, 0 wrong places, 0 endless | a loop around `look/area.ts` |
| Breaks planted in the new code | TESTED: 126 of 127 noticed. The last one takes out a second lock on the button, which is switched off by then. In the repairs of December 25 for lists, line ends, table lines, captions and the export of each poster: 60 of 60, 18 of them after more tests; one idle guard was taken out. In the repairs of empty layouts, narrow headings and flat pictures: 20 of 20. In the repairs of pictures and of the dots of lists: 45 of 45, five of them after more tests; one needless condition was taken out | one change at a time in a copy of the code |
| Weight of the site's files | MEASURED: the file with the drawings, 532,080 bytes (202,460 zipped), comes when somebody opens Glow up or exports a poster that wears one; the PowerPoint writer has 44,020 bytes (18,120 zipped) and comes with the first PowerPoint export | `npx vite build` |

## Still open

- Picking, moving and recoloring a drawing by hand in Microsoft PowerPoint: UNVERIFIED. In LibreOffice and by the file format's
  schema each piece is a named group of shapes.
- The poster's font is named in the file and comes from the reader's computer, as in every file from Postr.
- Quick Look, the preview in macOS Finder, leaves the drawings out (MEASURED); LibreOffice shows them. Keynote and
  Google Slides: UNVERIFIED.
- A centered heading with a number: the sheet writes the number at the left edge and the words in the middle, the file
  writes both in the middle, side by side. In one of three lines or more, a word can stand on the line above.
- Two programs measure letters a little differently (a line in the file is 0.01 inches narrower at the median), so a line
  that is full to within half a percent of its room can break one word apart: 2 of 674 lines on the practice posters.
- Two numbered lists directly one after the other: the second one goes on counting in the file.
- A list inside a title or a heading has its marks, and it lies a quarter of a letter higher than on the sheet. With ten
  items or more, its words stand 0.6 letters further right (INSPECTED).
- LibreOffice writes the first number of a list that begins at 5 beside each of its items; PowerPoint's documentation
  counts on from there.
- A word in a text, a caption or a cell that is wider than its column sticks out of it on the sheet and goes on in the
  next line in the file.
- Later: a name such as "Glow up: Line under Methods" for each heading's objects; the look's colors as the file's theme
  colors; a hint that white words need another color once somebody deletes a dark banner.
