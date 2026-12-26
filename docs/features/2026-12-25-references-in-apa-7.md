---
summary: The reference list on the poster, in the PDF and in the PowerPoint file follows APA 7, with real italics, volume, issue, pages and DOI
status: done
---

# References in APA 7

## What it does

Somebody types a reference, imports a file from Zotero, EndNote or Google Scholar, or pastes the list of a paper. The
References block shows them as APA 7 writes them: `Clawsworth, M. (2021). Keyboard proximity in sibling cats. *Feline
Behavioral Research Letters*, *14*(3), 88–91. https://doi.org/…`, with the journal and the volume in italics, a hanging
indent, and in APA's order. The PDF and the PowerPoint file have the same list. A pasted entry keeps every word as it
was pasted; when it is written in APA style, its journal and its volume become italic.

The owner asked for it on December 25, 2026: "fix reference according to APA7 style". The underscores that people saw around
journal names went with it: `docs/bugs/2026-12-25-underscores-around-journal-names.md`.

## How it works

1. A reference says what it is (`kind`: an article, a chapter, or a work that stands alone) and has room for volume, issue,
   pages, editors, publisher and link (`packages/shared/src/types/poster.ts`). All of it is optional: posters from before
   this change stay readable, and nothing in the database changes.
2. `apps/web/src/poster/references/apa.ts` writes an entry as pieces of text, each upright or italic, with `numbers.ts` for
   pages, dates and editions. `names.ts` writes the authors and reads names as people type them, and `groups.ts` tells a
   group from a person. `order.ts` sorts the list, `yearLetters.ts` tells works by the same authors from one year apart
   ("2023a", "2023b"), and `pasted.ts` finds what is italic in a pasted entry.
3. `poster/citations.ts` keeps the four styles, and its `entriesOf` hands out the pieces of a whole list. The poster and the
   References tab draw them (`references/Citation.tsx`), the PowerPoint and LaTeX writers write them as runs.
4. `references/bibtex.ts` and `references/ris.ts` read files. `fileText.ts` finds the letters of the file, `latexText.ts` and
   `htmlText.ts` clean a title, `astronomy.ts` knows the journals that NASA's library writes as commands, `preprints.ts` the
   sites of preprints, and `imported.ts` makes a reference of what either file says.
5. `references/ManualEntry.tsx` is the form. It asks what the reference is, and shows the fields of that kind.

## Edge cases

Each situation has its own unit test, in `apps/web/src/poster/references/__tests__/` unless the row names another file.

| Situation | Expected result | Test |
| --- | --- | --- |
| **Authors** | | `names.test.ts`, `apa.test.ts` |
| Two authors | `Smith, J., & Doe, A.`, with a comma before the ampersand | "two, with a comma before the ampersand" |
| 3 to 20 authors, and 21 | All of them; from 21 on the first 19, `. . .` and the last one | "are all named up to 20"; "are the first 19 and the last one from 21 on" |
| `Smith, John A.`, `Smith, J.M.`, `Smith, JM`, `Pawson, Jean-Paul`, `paws, mia` | `Smith, J. A.`, `Smith, J. M.`, `Smith, J. M.`, `Pawson, J.-P.`, `paws, m.` | "a middle name"; "initials without a space"; "initials without periods"; "a hyphen in the first name"; "a name in small letters" |
| `Smith, John, Jr.`, `Smith Jr., John`, `John Smith, Jr.` | `Smith, J., Jr.` | "a "Jr." at the end"; "a "Jr." after the surname"; "a "Jr." after a comma" |
| A group, such as World Health Organization, or one known by its letters, such as WHO | Its full name and a period | "a group, in full, with a period"; "a group known by its letters" |
| Groups whose name has "and", "&" or commas, a company with "Inc.", a place at the end, a French name | One name, in full | `names.test.ts`: "a group with commas"; "a group that is a company"; "a group with a place at its end"; "a group in French" |
| Two groups, or a person and a group | Two names | `names.test.ts`: "two groups known by their letters"; "a person and a group with "and"" |
| Groups known by their letters, with commas between them: `WHO, UNICEF` | Each is a name; `Doe, EPA` is a person | `names.test.ts`: "groups known by their letters, with commas"; "a person whose initials are the letters of a group" |
| Two or three groups in full, joined by "and"; one group with "and" in its name, also behind commas or in the middle of a list | Two or three names; one name | `names.test.ts`: "two groups in full"; "three groups with "and" twice"; "a group of that country"; "a group with commas, but none before its "and"" |
| People called Bank, Service or Co | People | `names.test.ts`: "people whose names groups have, too"; "a person called Co" |
| Such people with initials in front, such as `J. Bank` and `Jane R. School`; surnames such as `Di Sante` and `van der Bank` | People | `names.test.ts`: "people whose names groups have, with initials in front"; "a surname that is a word in French"; "a surname with a word that groups have" |
| Surnames that begin with "and": `Andújar`, `Andò` | One name each | `names.test.ts`: "a surname that begins with "and" and goes on" |
| Short surnames in capital letters: `KIM J`, `J. A. KIM`, `XU LI` | `KIM, J.`; the longest word is the surname, or the first of two as long | `names.test.ts`: "short surnames in capital letters"; "such surnames with initials in front"; "two words as long in capital letters" |
| `Smith, J., & Roe, B. (Eds.)` typed into the authors' field | Both are the editors | `poster/__tests__/referencesTab.test.tsx`: "makes editors of the people before "(Eds.)"" |
| Names in Chinese, Japanese or Korean letters | As they were written | "letters that have no initials" |
| Names typed as `Smith J, Doe A`, `Jane Smith and John Doe`, `Smith, John; Doe, Alice`, `Smith, J., & Doe, A.` | The same two authors each time | "the same two people, however they are typed" |
| Surnames that begin with a small word in capitals: `Maria Da Silva`, `Eva Van Damme`, `Eoin Ó Briain` | `Da Silva, M.`, `Van Damme, E.`, `Ó Briain, E.`; the middle names `Van` in Vietnam and `Das` in India stay with the first name | `names.test.ts`: "surnames that begin with "De", "Da" or "Van""; "such surnames of Ireland"; "a middle name of Vietnam"; "a middle name of India" |
| Lists as MLA and Chicago write them: `Doe, Jane A., and John Smith`; `Doe, Jane, et al.` | `Doe, J. A., & Smith, J.`; `Doe, J., et al.` | `names.test.ts`: "two people as MLA writes them, only the first turned around"; "three people as Chicago writes them"; "one person and others, as MLA writes them" |
| Every surname first, with full first names: `Doe, Jane, Smith, John A., & Roe, Bob`; four surnames alone | Three people; four people | `names.test.ts`: "three people, all turned around, with full first names"; "four surnames alone" |
| Names that the form saved in pieces before this change: `Smith`, `J.`, `& Doe`, `A.` | `Smith, J., & Doe, A.` | "names that were saved in pieces before" |
| `et al.` or BibTeX's `and others` | `et al.` at the end, since the other names are unknown | "others who are unknown"; "Google Scholar" |
| **Missing or odd parts** | | `apa.test.ts` |
| An entry without an author, a year, or a title | The title comes first; `(n.d.)`; the empty place is left out, without a stray period | "without an author"; "without a year"; "without a title" |
| A title that ends with a question mark, an exclamation point or a period | One mark at the end | "with a question as its title"; "with a quotation at the end of its title"; "with a period after its title" |
| A description in place of a title, such as `[Photograph of a cat]` | Upright, in its brackets | "a description in place of a title" |
| An issue without a volume, a volume without an issue, one page, an article number | `*Journal*, (249), 30–33.`, `*Journal*, *72*, 67–78.`, `45`, `Article e87445` | "with an issue and no volume"; "without an issue"; "on one page"; "with the pages %s" |
| Pages written as `45-67` or `45--67` | `45–67` | "with everything"; "without an issue" |
| `783-92`, `30-33, 38`, `12:1--12:25`, `S12`, `CD001234`, `ENEURO.0123-21.2021` | `783–792`, `30–33, 38`, `12:1–12:25`, `S12`; numbers of articles become `Article CD001234` and keep their hyphens | "with the pages %s" |
| An article that is online before its issue | `*Journal*. Advance online publication.` | "online before its issue" |
| A date of several days or years | `(2021, August 8–11)`, `(2019–2021)` | "on days that a hyphen joins"; "in two years" |
| `Vol. 14`, `No. 3`, `(3)` or `(2020)` typed into the fields | APA's own marks: `*14*(3)`, `(2020)` | "with words before its numbers"; "with whole words before its numbers"; "with its issue in parentheses"; "with its year in parentheses" |
| A supplement: `Suppl 1`, `Supplement_1`, `3_suppl` | `*4*(Suppl. 1)`, `*9*(3 Suppl.)` | "in a supplement"; "in the supplement of an issue" |
| `14(3)` or `31 Suppl 1` typed as the volume | Read as volume and issue | "with its issue in the field of the volume"; "with a supplement in the field of the volume" |
| `June 9, 2021`, `9 Jun. 2021`, `June 2021`, `In press`, `N.D.` typed as the year | `(2021, June 9)`, `(2021, June)`, `(in press)`, `(n.d.)` | "on a day, with its year last"; "on a day, with the day first"; "in a month, with its year last"; "in press, with a capital letter"; "with "N.D." as its year" |
| Pages written as `436--436`, as Google Scholar has a work of one page | `436` | "with the pages %s" |
| A title that ends with a quoted word | The period inside the quotation marks | "with a quoted word at the end of its title" |
| A journal that ends with a period, such as `J. Sample Res.` | One period | "in a journal that ends with a period" |
| Volume and pages typed into the journal's field, the only place for them before this change | Read as volume, issue and pages | "volume and pages in the field of the journal" |
| **Links** | | `apa.test.ts` |
| `10.1037/x`, `doi:10.1037/x`, `https://dx.doi.org/10.1037/x` | `https://doi.org/10.1037/x`, without a period after it | "a DOI alone"; "a DOI with its name"; "an old DOI address" |
| A DOI and a web address | The DOI | "a DOI and a web address" |
| A DOI with underscores, such as `10.1162/jocn_a_01234` | As it is, on the poster and in the PowerPoint file | "with an underscore in its DOI"; `export/__tests__/pptxAsOnSheet.test.ts`: "have the italics of the poster, and a DOI with its underscores" |
| A link that is longer than a narrow column | It breaks inside the block | `poster/__tests__/referencesTab.test.tsx`: "hangs its lines on the poster, and breaks a long link" |
| **Works other than articles** | | `apa.test.ts` |
| A book, with an edition; a book by its editors | `*Title* (2nd ed.). Publisher.`, the edition upright; the editors in the place of the authors, with `(Eds.)` | "a book with an edition"; "a book by its editors" |
| `Second Edition`, `3rd ed`, `2. Aufl.` | `2nd ed.`, `3rd ed.`, `2nd ed.` | "a book with an edition in words"; "a book with an edition without a period"; `bibtex.test.ts`: "a work of the type" |
| A chapter in a book with one, two or no editors | `Title. In A. Doe & B. Roe (Eds.), *Book* (pp. 101–120). Publisher.` | "with two editors"; "with one editor, on one page, in a later edition"; "without editors, in a volume" |
| A thesis, a report, a web page, a preprint | Title in italics, then what it is, then university, publisher or site | "a thesis"; "a report"; "a web page"; "a preprint" |
| A publisher that is the author, too | Named once | "a web page of its publisher" |
| **Order** | | `order.test.ts` |
| Entries by the same author, alone and with others, in several years | Alone first; then by year, `n.d.` first and `in press` last; by month and day; then by title | "the same author alone, then with others, by the second author"; "the same authors by year: undated first, in press last"; "the same author and year by month and day" |
| `2020b` before `2020a` in the file | By the letter that somebody added | "the same author and year by the letter that somebody added" |
| Two works by the same authors from one year, or both undated or in press | `(2023a)`, `(2023b)`; `(n.d.-a)`; `(in press-a)`; the letters follow the order of the list | `yearLetters.test.ts`: "get letters in the order of their titles"; "get them without a year"; "get them in press"; "get them before the month" |
| The same with letters that somebody added, with a pasted entry among them, or twice the same work; a numbered style | The years stay as they are | `yearLetters.test.ts`: "keep their years with %s"; "keep their years in a numbered style: %s" |
| `Brown`, `Browning`, `De Vries`, `Dean`, `Zoë` | Letter by letter, spaces and accents aside | "surnames letter by letter, nothing before something" |
| An entry without an author; a pasted entry whose authors nobody read | By its title; by the names at its beginning | "an entry without an author by its title"; "pasted entries by their own first words, among the others" |
| **Pasted entries** | | `pasted.test.ts` |
| An article in APA style, with several authors, a question mark in the title, or a wrapped line | Same words; journal and volume in italics | "an article with a DOI"; "a question as the title"; "keeps its words when they stand on two lines" |
| A short journal name, such as `Front. Nap.` or `N. Acme J. Nap Med.` | All of it in italics; upright where the title could be a part of it | "a journal in two short words"; "a journal in many short words"; "a title that could be a part of the journal" |
| A preprint, a thesis, a data set, a poster, a report with a number, a later edition | The title in italics | "a preprint"; "a thesis"; "a poster"; "a report with its number"; "a book in a later edition" |
| A publisher that the reader of the paste took for a journal | It stays upright | "a publisher in the place of a journal" |
| An article in press, or one that came out online first | The journal in italics, when the reader of the paste found it | "has the journal in italics without a volume when the reader of the paste found it: %s" |
| A chapter in APA style | Same words; the book's title in italics | "a chapter"; "a chapter without editors" |
| A title with two sentences, or with a sentence that begins with "In" | The italics begin behind the title | "a second sentence in capital letters"; "a chapter whose title has a sentence with "In""; "a book whose title has a sentence with "In"" |
| A title with parentheses, such as `(Danio rerio)`, in a preprint, a thesis or a data set | The whole title in italics | "a preprint about a species"; "a thesis with a short name in its title"; "a data set about a species" |
| Letters that are longer in small, such as `İ` | The italics stay on the journal | "has the whole journal in italics after letters that are longer in small: %s" |
| An entry in Vancouver, IEEE or another style, or one that Postr is unsure of | As it was pasted, upright | "any other entry stays as it was pasted" |
| Underscores typed or pasted into an entry | They stay | "with underscores in its title"; "underscores and asterisks" |
| **Files** | | `bibtex.test.ts`, `ris.test.ts` |
| BibTeX with braces inside braces, LaTeX accents, a bare year, quotes in a title, BibLaTeX's `journaltitle` and `date` | Every field whole | "with braces inside braces"; "that begins with quotation marks"; "Zotero, in BibLaTeX"; "LaTeX"; "misc with the date %s" |
| A group in braces, with commas and "and" in its name | Its name in full | "a group in braces"; "a group that only its braces give away" |
| A group with "and" and without braces, also with EndNote's comma behind it or `and others` | Its name in full; two groups stay two | `bibtex.test.ts`: "the names in" |
| Groups that Google Scholar turned around: `Canada, Nap Statistics` | `Nap Statistics Canada`; `Canada, Jane` stays a person | `bibtex.test.ts`: "groups that Google Scholar turned around"; "a person with the name of a country" |
| ScienceDirect's braces around a surname of two words: `Alejandro {Muestra Arrieta}` | `Muestra Arrieta, A.` | `bibtex.test.ts`: "a surname of two words in braces, behind the first name" |
| Mendeley's own types, such as `@web_page` | A web page; the work before it keeps its own fields | `bibtex.test.ts`: "web_page behind an article, as Mendeley writes it, stands alone and leaves the article its own fields" |
| Signs of formulas: `$\sim$`, `$\odot$`, `$\bar{p}$`, `$p \leq .05$` | `∼`, `⊙`, `p̄`, `p ≤ .05` | `bibtex.test.ts`: "LaTeX" |
| A poster or a talk at a meeting | Title in italics, `[Poster presentation]`, the meeting and its place, with the day | `ris.test.ts` and `bibtex.test.ts`: "a work of the type" |
| A data set of a repository; a preprint whose file names only its publisher | Its year alone; its site, which the DOI tells | `bibtex.test.ts`: "a work of the type" |
| A book by its editors from Zotero, beside the editor of its series | The editors of the book | `ris.test.ts`: "BOOK by its editors, as Zotero writes them, beside the editor of its series" |
| EndNote's `June 9` beside the year; `in press` as a note | `(2020, June 9)` for a web page or a newspaper; `(in press)` | `ris.test.ts`: "a web page of EndNote with the day %s"; `bibtex.test.ts`: "article without a year, with %s" |
| Google Scholar's entry for an arXiv or bioRxiv preprint | A preprint: title in italics, `arXiv` or `bioRxiv` as its source | "Google Scholar, for a preprint on arXiv"; "Google Scholar, for a preprint on bioRxiv" |
| A book, a chapter, a thesis, a report, a data set, a package of R | What APA has for each | "a work of the type"; "R, for a package" |
| Files of NASA's library, J-STAGE, EndNote, Better BibTeX, Scopus, Cambridge, Frontiers, SAGE, ACM, dblp, Web of Science, Zenodo, Semantic Scholar, SSRN, MDPI, ScienceDirect | Each has its own habits, and one row | `bibtex.test.ts` and `ris.test.ts`: "a file from" |
| HTML in a title: `<i>Felis catus</i>`, `Cats &amp; boxes` | The words alone; `p < .05` and `R&D` stay | "HTML in a title" |
| HTML signs in a DOI, a link, pages or a name | They are read, so that the link works | `ris.test.ts`: "HTML signs in its links, numbers and names" |
| Signs that the database refuses: an empty sign, half of a letter | They are left out, and the poster can be saved | `poster/__tests__/referencesTab.test.tsx`: "reads the letters of %s"; `bibtex.test.ts`: "HTML in a title" |
| Words that JavaScript itself has, such as `constructor`, as a type, a journal or an HTML sign | Words like any others | `bibtex.test.ts`: "names that programs have, too: %s" |
| Works of two programs in one file | Each work's names are read after its own habit | `ris.test.ts`: "people in their usual order keep their surnames beside another program’s works in one file" |
| The letters of an old Windows program, or UTF-16 | They are read | `poster/__tests__/referencesTab.test.tsx`: "reads the letters of %s" |
| RIS with the full journal name and its abbreviation | The full name | "a publisher, with the short name of the journal first" |
| An entry without its end, in the middle of a file | The others are read | "an entry that never ends keeps the others"; "works that never end" |
| A file of 5,000 references | It is read at once | "5,000 entries, or 200,000 empty lines, is read at once"; "5,000 works is read at once" |
| A number of 100,000 letters | It is written at once | `apa.test.ts`: "numbers of 100,000 letters are written at once" |
| A file that holds nothing readable, or an EndNote `.enw` file | A message that says so | `poster/__tests__/referencesTab.test.tsx`: "says so when nothing could be read: %s" |
| The same file chosen twice | It is read twice | `poster/__tests__/referencesTab.test.tsx`: "empties the chooser, so that the same file can be chosen again" |
| **The form and the tab** | | `poster/__tests__/referencesTab.test.tsx` |
| Fields filled in for one kind, then another kind chosen | Only the fields of the new kind count | "leaves out what stands in a field that only another kind has: %s" |
| The × beside an entry, in a list that stands in APA's order | That entry goes | "stands in the order of the poster, and the × takes away the entry beside it" |
| A book by its editors in the Issues tab | It counts as complete | "is content with a book by its editors" |
| **Saved posters** | | |
| A reference from before this change, with a journal or without | An article; a work that stands alone | `apa.test.ts`: "with its journal only"; "an entry saved before kinds, without a journal" |
| The list of a poster that was finished before this change | It follows APA 7 once the poster is opened again: DOIs that were stored show, lines hang, and the list can be a line or more longer | measured, see "Results" |
| The six references of a new account's first poster | In APA style, with italics | `pasted.test.ts`: "shows the six references of a new account’s first poster in APA style" |
| A poster file that somebody edited by hand, with an entry without authors or with a number as its year | The poster opens and shows the entry, which can be taken out | `apa.test.ts`: "a damaged entry with %s is shown in the list" |
| A paid file | Postr's own line stays out, as before | `export/__tests__/ackReference.test.ts`: "honours the paid seam" |

## Decisions

| Choice | Reason | Decided by |
| --- | --- | --- |
| References follow APA 7 | "fix reference according to APA7 style" | the owner |
| A pasted entry keeps its words, and gets APA's italics when it is written in APA style | Decision D9 (`docs/launch/mvp-editor/bounded-designs.md`) keeps what people paste. The style menu is hidden, so pasting is their only way to have another style | the owner in October, Claude for the italics |
| Titles keep their capital letters | APA 7 writes them like a sentence; to do so, code would have to know every name, such as Alzheimer | Claude |
| "References" stays at the left in the accent color, and the lines as close as they are | APA's rules for these are about papers; on a poster the heading matches the others | Claude |
| The hanging indent is 1.5 letters | APA's half inch belongs to letters of 12 points; it grows with the letters here, and is what the LaTeX file has | Claude |
| The form asks what the reference is: a journal article, a book chapter, or a book, report or web page | APA has a pattern for each, and the fields follow from it | Claude |
| The file chooser offers `.bib` and `.ris` | It offered `.enw`, too, and every such file came back as unreadable | Claude |
| The page of a publisher is printed as it was typed, a DOI as its link | The DOI inside such an address may have more behind it, as in `…/10.3389/fcat.2020.01234/full` | Claude |
| A group is told by the words of its name | Files mark groups with braces or a comma, people who type do not | Claude |
| Works by the same authors from one year get letters by themselves; mentions inside the poster's text are the author's to match | APA asks for the letters, and they follow from the order of the list. A pasted entry keeps its words, so the works beside it wait for the author | Claude |
| The hidden Harvard style shares APA's authors, their order and the year letters | One code for both; the style returns with its menu | Claude |
| Postr's own line stays last | An earlier decision, kept | the owner |

Rules: American Psychological Association, [elements of reference list entries](https://apastyle.apa.org/style-grammar-guidelines/references/elements-list-entry),
[missing information](https://apastyle.apa.org/style-grammar-guidelines/references/missing-information),
[DOIs and URLs](https://apastyle.apa.org/style-grammar-guidelines/references/dois-urls),
[works with the same author and date](https://apastyle.apa.org/style-grammar-guidelines/citations/basic-principles/same-year-author)
and [reference list setup](https://apastyle.apa.org/style-grammar-guidelines/paper-format/reference-list), read as archived copies
on December 25, 2026; for the order, the [guide of the University of Queensland](https://guides.library.uq.edu.au/referencing/apa7/reference-list).

## Results

December 25, 2026:

- TESTED: the tests of this record, 790 in 9 files. 118 of the first 562 fail on the code from before the first independent
  review, and each test since then failed once. Mistakes planted in the code on purpose: 258 before that review, 143 after it,
  83 after the second and 112 after the last. 102 of them slipped through at first; each has a test now, or the type check
  notices it (1), and ten rules that turned out to do nothing are gone.
- MEASURED: three independent reviewers went over the change, one in the app, one with APA's rules, one with files. Their
  samples before and after the 24 repairs that followed from the last two (`R` = right, `U` = left upright, the careful way out, `P` = one of two
  places, `W` = italics on wrong words):

  | Sample | Before | After |
  | --- | --- | --- |
  | 89 works typed into the form | 79 as APA has them | 88 |
  | 91 pasted entries whose words nobody read | R 33, U 57, P 1 | R 56, U 34, P 1 |
  | The same, with the journal of each article read | R 80, U 8, P 2, W 1 | R 80, U 9, P 2 |
  | The same, with publishers and sites read as journals, which can happen | R 36, U 14, P 1, W 40 | R 59, U 31, P 1 |
  | 40 short journal names whose words nobody read | 21 with half a name in italics | 0 |
  | The same, read with their last period cut | 17 with half a name in italics | 0 |
  | 50 names of groups, typed | 25 whole | 50 |
  | 107 entries in files after the habits of about 30 programs and sites | 59 as APA has them | 104 |
  | 20 groups in braces | 17 whole | 20 |

  The entries that differ are choices: a dash between two issues, `Article 88` where a file calls 88 the number of the
  article, `1234` where a file calls it a page, and since the last review the year alone for data on OSF. The files were
  written after the formats of these programs.
- MEASURED on a second list, which the rules were written with: 154 of 161 names of groups stay whole, and 51 of 54 people whose
  names look like groups are read as people.
- MEASURED: a second reviewer compared the code before and after the first review on made-up entries of every form, against an
  answer of their own, and found names, journals and pasted entries that the first repairs had made worse. After the last
  repairs, on 278,628 entries in 16 samples, beside the first version of this change: 27,129 are right that were wrong or
  left upright, 1,332 are worse, all of the kinds under "Still open". Ten of the samples were new to the rules.
- MEASURED: a last reviewer put 80 made-up works of ten fields through 11 forms of files, 788 entries, and found 52 with a
  fault. Two kinds were a step back from the app of today: Mendeley's `@web_page` went missing, and Zotero's posters and talks
  lost their meeting. After the repairs 57 of the 788 read otherwise: 21 are as APA has them, 9 more are but for capitals, 5
  that were lost are there, and 22 are closer and still miss what their file leaves out.
- MEASURED: the last repairs beside the code before them, on the same 278,628 entries: 5,303 are right that were not. 1,645
  that matched the answer differ from it now: 983 write `Suppl. 2` with its period and 647 have the day of a web page or a
  newspaper, both as APA has them, and 15 are three people whose middle name is Al.
- MEASURED: the words of 200 PowerPoint files (40 posters, plain and in four looks, 41,780 words) stand where they stand on
  the sheet: 0 lost, 0 out of place, 0 on each other, 0 in another style (`apps/web/scripts/glow-up-pptx-words.mjs`).
- INSPECTED: in Microsoft PowerPoint for Mac 16.115.3, lists in three widths of block have their italics and hanging
  indents.
- MEASURED: lists grow by a line where a stored DOI appears now or a line hangs. On the first poster of a new account the list
  ends at 356.6 of 360 units, so it fits.

## Still open

- Titles keep the capital letters they came with. APA writes them like a sentence.
- Groups whose words look like the name of a person are read as people when somebody types them: "Acme DeepNap", "Naps UK". From a file they stay whole where the file marks them.
- "Jane Bank" and "Quilla Canada", typed with the first name first, are read as groups. "Bank, J.", "Bank J", "J. Bank" and
  "Jane R. Bank" are people.
- "Jane KIM", with the surname alone in capital letters, is read as Jane, K. I. M.
- "Smith, John A., Doe, Alice", with full first names and commas alone, is read as four names. With ";" or "and" between
  the people it is read as two. "Doe, Jane, Sutopo, & Roe, Bob", with a single name among them, is read as five.
- "Omar Al Masri" is read as Al Masri, O., and so is a person whose middle name is Al. Surnames of two words, such as
  "Ana Muestra Lopez" typed with the first name first, are read by their last word. With a comma both stand as typed.
- "U. S. Roe and Acme Nap Institute", without braces in a BibTeX file, is read as one group of that country.
- A BibTeX file from Google Scholar calls every thesis a doctoral one, and leaves out DOIs. The list shows what the file has.
- An author's initials can stand on the next line.
- A pasted article whose volume is missing stays upright, and so does a newspaper or a site. In press or online first an
  article has its italics.
- A pasted title of one word, such as "Attention.", can stand for a part of the journal's name; the entry stays upright.
- A pasted title that ends like the short name of a journal, such as "Memory in C. Elegans.", can lend its last words to the
  italics.
- EndNote's own `.enw` files. EndNote exports RIS as well, which Postr reads.
- The LaTeX export is hidden. Its `references.bib` (`export/latex/bib.ts`) knows the old fields only and calls every work an
  article; to do before that export returns.
