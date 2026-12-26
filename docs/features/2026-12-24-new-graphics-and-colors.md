---
summary: Two buttons in the Glow up panel make new graphics and new colors for a poster, as often as somebody likes
status: done
---

# New graphics and new colors

## What it does

Under the pictures of the looks, the Glow up panel has two buttons.

- **New graphics** gives the poster other drawings of its topic: another cat, other hills behind the title, other icons
  beside the headings, another line under them and along the foot. The colors stay.
- **New colors** gives the poster another set of colors that go together, with a name such as "Peach and navy". The
  drawings stay.

Each click is one step of Undo. Words, figures and layout stay where they are. Somebody who wants to choose opens a
piece in the Pieces tab: it shows a small picture of every drawing it has.

The owner asked for it on December 24, 2026: "I also feel like it's not enough customization, mostly on regen the
graphics and colors, the layout is good".

## How it works

1. Every topic has a list of drawings for each piece (`Topic.more` in `glowup/drawing/types.ts`): five subjects, three
   sceneries, three kinds of icons and three borders. Five styles of heading lines belong to all topics
   (`glowup/drawing/headingRules.ts`). The look saves a place in each list, `versions`, and a missing one is the first
   drawing. The lists only grow at their end.
2. `freshGraphics` (`glowup/fresh/graphics.ts`) picks new places: the next subject in the list, so that each one comes by
   before the first returns, and another scenery, icon, border and heading line at random. For scenery it also throws the
   dice for the hills and stars again. A topic names the pairs that would show one thing twice, such as a sleeping moon
   under a sky with a moon (`doubles`), and the button keeps them apart. Somebody who picks by hand can have them.
3. `freshColors` (`glowup/fresh/colors.ts`) mixes six colors from named tones (`glowup/fresh/tones.ts`), in a color space
   that measures lightness as people see it (OKLCH, `glowup/drawing/oklch.ts`). It mixes a hundred sets and takes the one
   whose banner color was away for longest, counting the topic's own colors, the last five sets and the colors before the
   last click. It keeps the contrasts that the looks were designed with, and tells the two chart colors apart by lightness,
   so that color-blind visitors can too.
4. A color that somebody picked by hand under Main, Dark or Charts stays (`keptColors` in the look), and so does a piece
   with a color of its own. A banner painted by hand counts as the dark color where its words are white, and as the main
   color where they are dark (`baseOf` in `glowup/fresh/colors.ts`). A lock beside the color shows it, and a click on the
   lock lets the color go or keeps it. A lock stays closed in every set that has the same color, and opens when another
   set or another topic brings a different one. A piece that was painted changes with the sets again after a click on the
   look's own color under Pieces. The button, the locks and the mixing ask the same function what stays
   (`panel/colorsNow.ts`). A color that somebody picks for charts keeps its distance from the second one: where the two
   would look alike, the second one makes room (`glowup/drawing/chartPair.ts`).
5. The last five sets that were made stay as buttons while the editor is open, and so does a person's own mix. Each
   comes back as the poster wore it last, with what was painted and locked by hand (`byHand`). One place follows the
   poster for that, through clicks, Undo and Redo (`panel/useFollowHistory.ts`). Around a kept color there are few names,
   and the second set of a name gets a number: "Pine with your color (2)".
6. A click that would leave the poster as it is says so, and Undo stays as it was. For that, the button draws the sheet
   once in each set and compares the two drawings (`looksTheSame` in `panel/colorsNow.ts`, about 10 milliseconds).

## Edge cases

| Situation | Expected result | Test |
| --- | --- | --- |
| A poster from before there were more drawings | It looks as it did: first drawings, first hills | "from before there were more drawings and kept colors wears the first drawings, and keeps none" |
| A saved place that only a newer app knows | The first drawing | "places in the lists that are none"; "and one that this app does not know is the first"; "start at the first drawing after a place that the list does not have" |
| Many clicks in a row | Every subject comes by before one returns, and each click changes every piece that has more than one drawing | "shows every subject before the first comes back"; "changes every piece with each click, and leaves colors, places and switches alone" |
| Quiet, which shows the banner and the heading lines | Only the heading lines change | "changes the heading lines alone in Quiet, which shows nothing else that has drawings" |
| Only the banner is on, or only the chart colors | The button is there and does nothing; its hint says why | "does nothing and says why with %s on" |
| A piece that was taken from another topic | It gets another drawing of that topic. A subject and a scenery that would show one thing twice in one topic may meet when one of them comes from another | "of a piece from another topic are that topic’s"; "may meet when only one of them is on the poster, or comes from another topic" |
| The next subject is too wide for the room beside the title | The one after it that fits | "leaves out a subject that is too wide for the room beside the title" |
| The title leaves no room for any drawing, and nothing else on the poster has a second one | The click says so and names the way on, and Undo stays as it was | "says so when the title leaves no room for a drawing and nothing else can change" |
| The title changes and names another topic | The same places in the lists of the new topic | "keeps its places in the lists when the topic is another one"; "the drawings of the new topic come from the places in the lists that somebody chose" |
| A saved look on a poster about another topic | The same places in the lists of that topic | "keeps its places in the lists of drawings, on a poster with another topic too" |
| "Reset my changes" | First drawings and the topic's colors | "goes away with "Reset my changes"" |
| Many clicks on "New colors" | Each click puts another color on the banner, away from the two that the poster had before the last clicks, and brings another name | "put another color on the banner than the two before had: %s"; "come in many kinds, and no name comes back while its button is there"; "%s: the second click does not lead back to the topic’s own color" |
| Undo, "Reset my changes", an earlier set or a palette, then two clicks on "New colors" | The second click stays away from the color before the first one too | "leads to a color that is new to the poster twice in a row, also after %s" |
| Dark or Main is kept, and the banner shows the other one | The banner changes with every click all the same | "with %s kept, the banner that shows the other color still changes with every click" |
| Undo and Redo | One step per click, also for the lock | "is one step of Undo for each click"; "is one step of Undo for each click, and the lock is one too" |
| A click on "New colors" in Night, where the banner is dark | The banner changes too | "gives %s other colors with each click, and leaves the drawings alone" |
| Colors picked by hand, for example a university's | They stay, and the others are chosen to go with them | "keeps a color that was picked by hand, whichever look the poster wears"; "%j: those stay exactly, and every click changes another one" |
| Main, Dark and Charts are all picked by hand | The button is there and does nothing; its hint and a click say why | "does nothing and says why while all three are kept" |
| Main and Dark are kept, and the poster has pictures of charts or tables only, or wears Quiet | The same: the free color would show as a hint of 4 % behind a table's first row, and in tiny bright details, 0.34 % of the picture at most | "with Main and Dark kept, on a poster with %s: does something only where it shows" |
| A dark banner painted by hand, for example in a university's navy | It stays, and lines, icons and hills beside it get other colors with every click | "leaves a dark banner by %s as it is (%s), while lines and hills beside it still change"; "keeps a locked Main beside a banner that was painted in another light color" |
| A lock beside a color that a painted banner or painted charts keep | It is closed, and a click says where to change the color | "shows by its locks what a painted piece keeps, and says so"; "names the piece as the Pieces tab does: in Close-up, the banner is a title line" |
| A painted piece that is switched off | Its color waits with it, and the lock is open | "lets a painted piece keep its color only while it is switched on" |
| A piece with a color of its own | It keeps that color | "leaves a piece with a color of its own as it is, and goes with it" |
| Every piece that shows is painted by hand, or takes its colors from elsewhere, such as the drawing alone in Close-up | A click says so, and Undo stays as it was | "says so and adds no step of Undo: %s"; "goes on where a single line would" |
| A color picked by hand, then another set, then back to the own mix or to a set that was made around the color | Its lock is closed again, also after Undo | "is still locked when the poster comes back to %s"; "is closed again in a set that was made around the color, also after Undo" |
| A locked color that the next set has too | The lock stays closed | "stays closed in every set that has the same color, the topic’s own among them" |
| A closed lock on a poster in its topic's own colors, then another topic, picked in the menu or named by a new title | The new topic brings its colors, and the lock opens. A color that was picked by hand stays, with its lock | "open: the topic is %s"; "stay closed beside colors that do not go with the topic" |
| Charts that take another color of the look, such as "Main color", beside a closed lock at Charts | They keep that color | "at Charts holds the color that the charts wear, also one that they take from the look" |
| A painted banner or painted charts, once a set was made around their color | A click on the look's color under Pieces lets them change with the sets again, and the lock opens | "goes with the sets again after a click on the look’s color, also when a set was made around it: %s" |
| Main or Dark picked by hand, in a look whose painted banner wears the other one | The banner keeps its color | "stays when somebody picks %s: %s in a look whose banner wears another color: %s" |
| Five sets around a kept color, where there are few names | Five buttons with five names | "has a name of its own for each of the last five, also around a kept color, where there are few" |
| A person's own mix, then many sets, or Undo | Its button stays beside the last five | "stays for a person’s own mix beside the last five sets"; "is there for a person’s own mix after Undo" |
| A piece painted after a set was made, then Undo | The set comes back with its own colors alone | "brings the set back as the poster wore it last, without a color that was undone" |
| A made set after the poster is opened again | Its button is there, marked, with its name | "shows a made set on a poster that is opened again"; "keeps the button of the set that a poster was opened with, after %s" |
| A made set after Undo or "Reset my changes" | It keeps its button | "keeps a button for the set made last after %s" |
| Back to a set that was made around painted pieces | The pieces have their colors again | "brings the colors of painted pieces back with the set that was made around them" |
| A saved look that wears a made set | The set keeps its name and has one button, also after Undo | "keeps the name of a made set in a saved look, so that its button is there once"; "is there for the set of a saved look after Undo" |
| Two groups in a chart, in a topic's own colors | The two colors are at least 0.15 apart (OKLab) in every topic | "on a poster about %s: in its own colors, and with every color that the panel offers for charts" |
| A color for charts that is nearly the second group's, such as Green on a poster about learning | The second color makes room, so the two groups stay at least 0.14 apart; "New colors" keeps both | "a color for Charts leaves two groups two colors, also on a poster about %s with %s"; "where somebody picks the very color of the second group, or black, white or a gray" |
| One of Postr's palettes | Its own two chart colors | "in Postr’s palettes too, which keep their own two colors" |
| A poster on dark paper | Words and chart lines stay readable, as with every other set | "on dark paper, words and charts take a made color only where it can be read" |
| A subject that the hills show too, such as a rover beside a small rover | The button keeps the two apart, and every subject and scenery still comes by | "stay apart, while every subject and every scenery still comes by"; "are pairs that exist, and leave each subject a scenery" |
| A person's own mix, then a click on "New colors" | The mix has a button and comes back with a click | "brings a person’s own mix back with a click, too" |
| A heading on its side, where the look leaves the line out | It keeps its own line, in the look's color | "%s: a turned heading, where the look leaves the line out, keeps its own" |
| The PowerPoint file and the paid PDF | They show the drawings and colors of the screen | "after "New graphics" and "New colors", the file shows the drawings and colors that the sheet shows"; the paid PDF is a copy of the sheet |

## Decisions

| Choice | Reason | Decided by |
| --- | --- | --- |
| The layout stays, and only drawings and colors are made new | "the layout is good, it's not distracting and it's very manageable for presenting scientific work" | the owner |
| Drawings come from lists that people drew and checked | Every subject has to be right for experts: six legs, right-turning helices | Claude |
| Colors are mixed on the spot | Any number of clicks, also around a university's own color | Claude |
| Colors picked by hand stay | Nobody should lose a color they chose; Undo and the lock take care of the rest | Claude |
| A poster that was unlocked stays unlocked | The credit paid for the poster, and new graphics are part of trying things out | Claude |

## Results

December 24, 2026, in `apps/web`.

| What | Result | Command |
| --- | --- | --- |
| Tests of Glow up and the exports (December 25) | TESTED: 2,258 passed in 72 files; the poster's own tests: 1,905 passed in 89 files | `npx vitest run src/export src/glowup`, `npx vitest run src/poster` |
| Breaks planted in the new code | TESTED: 53 of 53 noticed, after five more tests; three idle guards were taken out | one change at a time in a copy of the code |
| Drawings | MEASURED: 85 subjects, 51 sceneries, 51 kinds of icons, 51 borders and 5 heading lines; each is plain shapes inside its outline | `npx vitest run src/glowup/__tests__/drawings.test.ts` |
| Every subject on every scenery, by day and by night | INSPECTED: 510 pictures; 20 pairs show one thing twice and are in `doubles` | `node scripts/glow-up-drawings.mjs all --only mixes --out <folder>` |
| 4,012 mixed sets of colors, 65 names (December 25) | MEASURED: words on the banner at least 7.01 : 1, on white paper 13.71, white on Night's banner 12.21, chart colors on white 6.42 and 3.23; the two chart colors at least 0.16 apart in lightness and 69.78° in hue | `node scripts/glow-up-colors.mjs --sets 32 --seed 21 --measure 4000` |
| 425 runs of seven clicks on "New colors", 25 for each topic (December 25) | MEASURED: a color like the one two clicks before comes back 0.00 times a run by day and by night (before the rule of the longest absence: 1.12 and 1.76), like the one three clicks before 0.04 and 0.15 times (0.63 and 0.80); a run shows 5.3 and 4.9 color families of 8 (4.8 and 4.2); a click takes about 5 ms | a script around `freshColors`; the limits are in `freshColors.test.ts` |
| Breaks planted in that rule | TESTED: 13 of 13 noticed | one change at a time in a copy of the code |
| The fourth color in a row beside the first (December 25) | MEASURED: like it in 17 of 1,020 rounds; with the rule for the sets that still have a button switched off, in 479 | a script around the panel's clicks |
| Random orders of clicks on the sets, the locks, the swatches, the pieces, the topics, Undo and Redo (December 25) | MEASURED on the finished code: 116 orders with 1,624 clicks, and after each one: locked and painted colors stay, every set has one button with its colors, two groups of a chart have two colors, each click is one step of Undo; 0 broken. Earlier versions went through 840 more orders with 13,074 clicks | a script around the panel, 14 to 29 clicks an order |
| Colors picked for charts, over all colors and topics (December 25) | MEASURED: 102,400 picks; the second group's color is at least 0.140 away (OKLab) and at least 3.0 : 1 on the paper | a script around `drawing/chartPair.ts` |
| Breaks planted in the locks, the buttons and the pairs of chart colors (December 25) | TESTED: 43 of 43 noticed, two of them after two more tests | one change at a time in a copy of the code |
| Sets around a color that is given | MEASURED: the same limits hold for every color that is mixed; a color that is given stays as it is | the same with `--keep main:#8c1515,chart:#175e54` |

## Still open

- A lock for single drawings, so that the cat stays while the rest changes.
- A saved look that wears a topic's own colors takes over the button "Your own mix". Undo brings a person's mix back.
- Undo holds the last 100 steps of the editor, so after a hundred clicks the first look is out of its reach. "Reset my
  changes" and the buttons of the sets still work.
- A grave title starts in Quiet. Somebody who picks Day for a title about overdoses can get the smiling pill bottle.
- A screen reader finds the name of a new set beside COLORS; saying it aloud after the click is an idea.
