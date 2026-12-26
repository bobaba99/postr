/** What a BibTeX file becomes in the reference list; italics stand between asterisks. */
import { describe, expect, it } from 'vitest';
import { parseBibtex } from '../bibtex';
import { shown } from './marked';

const entries = (file: string): string[] => parseBibtex(file).map(shown);

describe('a file from', () => {
  it.each([
    ['Zotero', String.raw`
@article{clawsworth_keyboard_2021,
	title = {Keyboard proximity in {Siberian} cats: {A} {DNA} study},
	volume = {14},
	issn = {1234-5678},
	shorttitle = {Keyboard proximity in {Siberian} cats},
	url = {https://www.acme.example/articles/s41598-021},
	doi = {10.1037/abc0000123},
	abstract = {Cats sit on keyboards, p {\textless} .05. A title = \{none\}, and year = 1999.},
	number = {3},
	urldate = {2024-05-01},
	journal = {Feline Behavioral Research Letters},
	author = {Clawsworth, Mittens and Muñoz-Paw, José María and {Acme Nap Consortium}},
	month = may,
	year = {2021},
	note = {Publisher: Acme Press},
	pages = {88--91},
}`, 'Clawsworth, M., Muñoz-Paw, J. M., & Acme Nap Consortium. (2021). Keyboard proximity in Siberian cats: A DNA study. *Feline Behavioral Research Letters*, *14*(3), 88–91. https://doi.org/10.1037/abc0000123'],
    ['Zotero, in BibLaTeX', String.raw`
@article{clawsworthKeyboard2021,
  title = {Keyboard Proximity},
  subtitle = {A Study of Cats},
  author = {Clawsworth, Mittens and Roe, Bob},
  date = {2021-05-01},
  journaltitle = {Feline Letters},
  shortjournal = {Fel. Lett.},
  volume = {14},
  number = {3},
  pages = {88--91},
}`, 'Clawsworth, M., & Roe, B. (2021). Keyboard Proximity: A Study of Cats. *Feline Letters*, *14*(3), 88–91.'],
    ['Google Scholar', `
@article{clawsworth2021keyboard,
  title={Keyboard proximity in sibling cats},
  author={Clawsworth, Mittens and Roe, B and others},
  journal={Feline Letters},
  volume={14},
  number={3},
  pages={88--91},
  year={2021},
  publisher={Acme Press}
}`, 'Clawsworth, M., Roe, B., et al. (2021). Keyboard proximity in sibling cats. *Feline Letters*, *14*(3), 88–91.'],
    ['Google Scholar, for a preprint on arXiv', `@article{doe2023naps, title={Naps are all you need}, author={Doe, Jane and Roe, Bob}, journal={arXiv preprint arXiv:2301.12345}, year={2023}}`,
      'Doe, J., & Roe, B. (2023). *Naps are all you need*. arXiv. https://doi.org/10.48550/arXiv.2301.12345'],
    ['Google Scholar, for a preprint on bioRxiv', `@article{doe2020naps, title={Naps in boxes}, author={Doe, Jane}, journal={bioRxiv}, pages={2020--01}, year={2020}, publisher={Cold Spring Harbor Laboratory}}`,
      'Doe, J. (2020). *Naps in boxes*. bioRxiv.'],
    ['Google Scholar, for a preprint on PsyArXiv', `@article{doe2020naps, title={Naps in boxes}, author={Doe, Jane}, year={2020}, journal={PsyArXiv}, doi={10.31234/osf.io/abcde}}`,
      'Doe, J. (2020). *Naps in boxes*. PsyArXiv. https://doi.org/10.31234/osf.io/abcde'],
    ['arXiv', `
@misc{doe2023naps,
      title={Naps Are All You Need},
      author={Jane Doe and Bob A. Roe},
      year={2023},
      month={jan},
      eprint={2301.12345v2},
      archivePrefix={arXiv},
      primaryClass={cs.CL},
      url={https://arxiv.org/abs/2301.12345},
}`, 'Doe, J., & Roe, B. A. (2023). *Naps Are All You Need*. arXiv. https://doi.org/10.48550/arXiv.2301.12345'],
    ['dblp', `@article{DBLP:journals/corr/abs-2301-12345,
  author       = {Jane Doe and
                  Bob Roe},
  title        = {Naps Are All You Need},
  journal      = {CoRR},
  volume       = {abs/2301.12345},
  year         = {2023},
  eprinttype    = {arXiv},
  eprint       = {2301.12345},
}`, 'Doe, J., & Roe, B. (2023). *Naps Are All You Need*. arXiv. https://doi.org/10.48550/arXiv.2301.12345'],
    ['R', `
@Manual{,
  title = {Cat: A Language and Environment for Nap Statistics},
  author = {{Cat Core Team}},
  organization = {Cat Foundation for Nap Statistics},
  address = {Acme City},
  year = {2024},
  url = {https://www.acme.example/},
}`, 'Cat Core Team. (2024). *Cat: A Language and Environment for Nap Statistics*. Cat Foundation for Nap Statistics. https://www.acme.example/'],
    ['R, for a package', `
@Manual{,
  title = {napr: Linear Models of Naps},
  author = {Jane Doe and Bob Roe},
  year = {2024},
  note = {R package version 1.1-35, https://acme.example/napr},
  url = {https://acme.example/package=napr},
}`, 'Doe, J., & Roe, B. (2024). *napr: Linear Models of Naps* (R package version 1.1-35) [Computer software]. https://acme.example/package=napr'],
    ['a program', '@software{a, author = {Doe, Jane}, title = {Napper}, version = {2.1}, year = 2024}', 'Doe, J. (2024). *Napper* (Version 2.1) [Computer software].'],
    ['Mendeley', String.raw`@article{Clawsworth2021,
author = {Clawsworth, Mittens and Roe, Bob},
doi = {10.1162/jocn{\_}a{\_}01234},
journal = {Feline Letters},
title = {{Keyboard proximity in sibling cats}},
year = {2021}
}`, 'Clawsworth, M., & Roe, B. (2021). Keyboard proximity in sibling cats. *Feline Letters*. https://doi.org/10.1162/jocn_a_01234'],
    ['the library of NASA', String.raw`
@ARTICLE{2021ApJ...914...88C,
       author = {{Clawsworth}, Mittens and {Mu{\~n}oz-Paw}, Jos{\'e} Mar{\'\i}a},
        title = "{Keyboard proximity in sibling cats}",
      journal = {\apj},
         year = 2021,
        month = jun,
       volume = {914},
       number = {2},
          eid = {88},
        pages = {88},
          doi = {10.1037/abc0000123},
archivePrefix = {arXiv},
       eprint = {2101.12345},
}`, 'Clawsworth, M., & Muñoz-Paw, J. M. (2021). Keyboard proximity in sibling cats. *The Astrophysical Journal*, *914*(2), Article 88. https://doi.org/10.1037/abc0000123'],
    ['J-STAGE', '@article{key, author = {Mittens CLAWSWORTH and Bob ROE}, title = {Cat naps}, journal = {Feline Letters}, volume = {14}, year = {2021}}',
      'CLAWSWORTH, M., & ROE, B. (2021). Cat naps. *Feline Letters*, *14*.'],
    ['EndNote', '@article{key, author = {Clawsworth, M. and Acme Catlab,}, title = {Cat naps}, journal = {Feline Letters}, year = {2021}}',
      'Clawsworth, M., & Acme Catlab. (2021). Cat naps. *Feline Letters*.'],
    ['Better BibTeX', '@article{key, author = {family=Dyke, given=Jan, prefix=van, useprefix=true and family=Roe, given=Bob, suffix=Jr.}, title = {Cat naps}, journaltitle = {Feline Letters}, date = {2021}}',
      'van Dyke, J., & Roe, B., Jr. (2021). Cat naps. *Feline Letters*.'],
    ['Scopus, for a chapter', '@BOOK{Doe2020101, author = {Doe, J.}, title = {Napping in boxes}, journal = {Handbook of rest}, year = {2020}, pages = {101 - 120}, publisher = {Acme Press}}',
      'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (pp. 101–120). Acme Press.'],
    ['Cambridge, which glues a word to the last editor', '@inbook{key, author = {Doe, Jane}, editor = {Smith, John and Roe, BobEditors}, title = {Napping in boxes}, booktitle = {Handbook of rest}, publisher = {Acme Press}, year = {2020}}',
      'Doe, J. (2020). Napping in boxes. In J. Smith & B. Roe (Eds.), *Handbook of rest*. Acme Press.'],
    ['Frontiers', '@ARTICLE{10.3389/fcat.2021.702315, AUTHOR={Doe, Jane}, TITLE={Cat naps}, JOURNAL={Feline Letters}, VOLUME={Volume 12 - 2021}, YEAR={2021}, DOI={10.3389/fcat.2021.702315}, ARTICLE-NUMBER={702315}}',
      'Doe, J. (2021). Cat naps. *Feline Letters*, *12*, Article 702315. https://doi.org/10.3389/fcat.2021.702315'],
    ['SAGE, before its issue', '@article{key, author = {Jane Doe}, title = {Cat naps}, journal = {Feline Letters}, volume = {0}, number = {0}, pages = {01234567211234567}, year = {2021}}',
      'Doe, J. (2021). Cat naps. *Feline Letters*. Advance online publication.'],
    ['ACM', '@article{key, author = {Doe, Jane}, title = {Cat naps}, journal = {Feline Letters}, volume = {5}, number = {CAT}, articleno = {12}, numpages = {25}, year = {2021}}',
      'Doe, J. (2021). Cat naps. *Feline Letters*, *5*(CAT), Article 12.'],
    ['dblp, for an article with a number', '@article{key, author = {Jane Doe}, title = {Cat naps}, journal = {Feline Letters}, volume = {5}, pages = {12:1--12:25}, articleno = {12}, year = {2021}}',
      'Doe, J. (2021). Cat naps. *Feline Letters*, *5*, Article 12.'],
    ['Google Scholar, for a book', '@article{smith2012handbook, title={Handbook of naps}, author={Smith, John A}, journal={(No Title)}, year={2012}}',
      'Smith, J. A. (2012). *Handbook of naps*.'],
    ['Google Scholar, for a group', '@book{world2020naps, title={World nap report}, author={Organization, World Nap and others}, year={2020}, publisher={World Nap Organization}}',
      'World Nap Organization. (2020). *World nap report*.'],
    ['Web of Science', '@article{WOS:1, Author = {Doe, Jane}, Title = {Cat naps}, Journal = {FELINE LETTERS}, Year = {2021}, Volume = {14}, Number = {3, SI}, Pages = {88+}}',
      'Doe, J. (2021). Cat naps. *FELINE LETTERS*, *14*(3), 88.'],
    ['Zenodo', '@dataset{key, author = {Doe, Jane}, title = {Cat naps}, month = may, year = 2021, publisher = {Zenodo}, version = {v1.2.0}, doi = {10.5281/zenodo.1234567}}',
      'Doe, J. (2021). *Cat naps* (Version 1.2.0) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.1234567'],
    ['Semantic Scholar', '@article{key, author = {Jane Doe}, title = {Cat naps}, journal = {Feline Letters}, year = {2021}, url = {https://api.semanticscholar.org/CorpusID:1234567}}',
      'Doe, J. (2021). Cat naps. *Feline Letters*.'],
    ['SSRN', '@article{key, author = {Doe, Jane}, title = {Cat naps}, journal = {Available at SSRN 3556998}, year = {2020}}',
      'Doe, J. (2020). *Cat naps*. SSRN. https://doi.org/10.2139/ssrn.3556998'],
    ['bioRxiv', '@article {Doe2020.01.01.123456, author = {Doe, Jane}, title = {Cat naps}, elocation-id = {2020.01.01.123456}, year = {2020}, doi = {10.1101/2020.01.01.123456}, publisher = {Cold Spring Harbor Laboratory}, journal = {bioRxiv}}',
      'Doe, J. (2020). *Cat naps*. bioRxiv. https://doi.org/10.1101/2020.01.01.123456'],
  ])('%s', (_program, file, entry) => {
    expect(entries(file)).toEqual([entry]);
  });
});

describe('a journal that stands as a command', () => {
  it.each([
    [String.raw`{\mnras}`, 'Monthly Notices of the Royal Astronomical Society'], [String.raw`\prd`, 'Physical Review D'], [String.raw`{\nat}`, 'Nature'],
    // of a style that nobody knows
    [String.raw`{\felett}`, 'felett'],
  ])('%s', (journal, name) => {
    expect(entries(`@article{key, title = {Naps}, journal = ${journal.startsWith('{') ? journal : `{${journal}}`}, volume = 9, eprint = {2101.12345}, archivePrefix = {arXiv}}`)).toEqual([`Naps. (n.d.). *${name}*, *9*.`]);
  });
});

describe('HTML in a title', () => {
  it.each([
    ['Naps of <i>Felis catus</i> in CO<sub>2</sub>', 'Naps of Felis catus in CO2'], ['Cats &amp; boxes', 'Cats & boxes'], ['Cats &nap; boxes', 'Cats &nap; boxes'], ['Cats &amp;amp; boxes', 'Cats & boxes'],
    ['Cats &#0;and&#xD800; boxes&#7;', 'Cats and boxes'], ['Cats &constructor; boxes', 'Cats &constructor; boxes'],
    ['<jats:italic>Felis</jats:italic> at&nbsp;rest', 'Felis at rest'], ['The cat&#8217;s nap, &#x3b2; and &beta;', 'The cat’s nap, β and β'],
    [String.raw`Naps of $\less$i$\greater$Felis catus$\less$/i$\greater$`, 'Naps of Felis catus'],
    ['Naps with p < .05 and n > 12', 'Naps with p < .05 and n > 12'], ['R&D of cat boxes; a study', 'R&D of cat boxes; a study'],
  ])('%s', (html, title) => {
    expect(parseBibtex(`@book{key, title = {${html}}}`)[0]?.title).toBe(title);
  });
});

describe('a value', () => {
  const titleOf = (fields: string, before = '') => parseBibtex(`${before}@misc{key, ${fields}}`)[0]?.title;
  it.each([
    ['with braces inside braces', 'title = {Sleep in {Alzheimer} disease and {{DNA}} repair}', 'Sleep in Alzheimer disease and DNA repair'],
    ['in quotation marks', 'title = "Sleep in {Siberian} cats"', 'Sleep in Siberian cats'],
    ['in quotation marks, with braces around others', 'title = "On {"}cat naps{"}"', 'On "cat naps"'],
    ['that begins with quotation marks', 'title = {"Cat naps" and memory}', '"Cat naps" and memory'],
    ['on several lines', 'title = {Sleep in\n      Siberian cats}', 'Sleep in Siberian cats'],
    ['after another field that has its name in it', 'booktitle = {A book}, shorttitle = {Short}, title = {The title}', 'The title'],
    ['in capital letters', 'TITLE = {The title}', 'The title'],
    ['without spaces', 'title={The title}', 'The title'],
    ['with a single brace that belongs to the text', 'title = {Cats \\{ dogs}, year = 2020', 'Cats { dogs'],
    ['with a comma and an equals sign', 'title = {Naps, n = 12}', 'Naps, n = 12'],
    ['joined from parts', 'title = "Naps " # {in } # "boxes"', 'Naps in boxes'],
    ['behind a value without its comma', 'year = {2020} title = {The title}', 'The title'],
  ])('%s', (_how, fields, title) => {
    expect(titleOf(fields)).toBe(title);
  });

  it('can be a short name that the file explains', () => {
    const file = '@string{fl = "Feline Letters"}\n@string(ap = {Acme Press})\n@article{a, title = {Naps}, author = {Doe, J.}, year = 2021, journal = fl}\n@book{b, title = {Boxes}, author = {Doe, J.}, year = 2022, publisher = ap # ", Inc."}';
    expect(entries(file)).toEqual(['Doe, J. (2021). Naps. *Feline Letters*.', 'Doe, J. (2022). *Boxes*. Acme Press, Inc.']);
  });
});

describe('LaTeX', () => {
  it.each([
    [String.raw`M{\"u}ller, \"{U}nal, \"Ozg\"ur`, 'Müller, Ünal, Özgür'],
    [String.raw`Garc{\'\i}a, Garc\'{\i}a, Garc\'{i}a, P\'erez`, 'García, García, García, Pérez'],
    ['{\\`a} {\\^e} {\\~n} \\=o \\.z', 'à ê ñ ō ż'],
    [String.raw`\c{c} \c c \v{s} {\v c} \k{a} \H{o} \u{g} {\r a} \d{h}`, 'ç ç š č ą ő ğ å ḥ'],
    [String.raw`Stra{\ss}e, {\o}re, S{\O}ren, {\l}\'od\'z, {\aa}, {\AA}, {\ae}, \oe uvre`, 'Straße, øre, SØren, łódź, å, Å, æ, œuvre'],
    [String.raw`Cats \& dogs: 50\% of \$5 \#1 \_x \{y\}`, 'Cats & dogs: 50% of $5 #1 _x {y}'],
    [String.raw`\textit{Felis} \emph{catus} {\bf bold} \textsc{Small}`, 'Felis catus bold Small'],
    [String.raw`$\beta$-amyloid, $\Delta$FosB, CO$_2$, 10$^{3}$, $p \leq .05$`, 'β-amyloid, ΔFosB, CO2, 103, p ≤ .05'],
    [String.raw`Naps---or not--by~J.\ Doe\,`, 'Naps—or not–by J. Doe'],
    [String.raw`Photo\-synthesis in \(n\) cats`, 'Photosynthesis in n cats'],
    ["``Naps'' and `boxes'", '“Naps” and ‘boxes\''],
    [String.raw`\href{https://acme.example}{A page} with \url{words}`, 'A page with words'],
    ['Müller 王 — “naps”', 'Müller 王 — “naps”'],
    [String.raw`Naps, set in \LaTeX{} by \TeX`, 'Naps, set in LaTeX by TeX'],
    [String.raw`\textbeta-blockers, 5 \textmu m, \textless{} 3 \textdegree`, 'β-blockers, 5 μm, < 3 °'],
    [String.raw`{\$}{\$}{\backslash}beta {\$}{\$}-amyloid`, 'β-amyloid'],
    [String.raw`\v{S}\'{\i}p, D\~{u}ng, \d{\^e}m`, 'Šíp, Dũng, ệm'],
    [String.raw`Naps at z {\ensuremath{\sim}} 2, M {\ensuremath{\gtrsim}} 9 M$_{{\ensuremath{\odot}}}$`, 'Naps at z ∼ 2, M ≳ 9 M⊙'],
    [String.raw`Naps at $\sqrt{s}=13$ TeV and 37\,{$^\circ$}{{C}}`, 'Naps at √s=13 TeV and 37 °C'],
    [String.raw`$z \approx 2$, $B\rightarrow K$, $a \to \infty$, the $\ell_1$ norm`, 'z ≈ 2, B→K, a → ∞, the ℓ1 norm'],
    [String.raw`$p\bar{p}$, $\bar{\nu}_e$, $\hat{x}$, $\vec r$`, 'pp̄, ν̄e, x̂, r⃗'],
    [String.raw`{\DJ}ur{\dj}a, D{\uhorn}{\ohorn}ng, Po{\cb{s}}ta`, 'Đurđa, Dương, Poșta'],
    [String.raw`z \raisebox{-0.5ex}\textasciitilde 6-10`, 'z ~6-10'],
    [String.raw`Jens \O rsted, ''\textquoteright s \mathcal{N}`, 'Jens Ørsted, ”’s N'],
  ])('%s', (tex, text) => {
    expect(parseBibtex(`@misc{key, title = {${tex}}}`)[0]?.title).toBe(text);
  });

  it.each([
    ['an address', String.raw`url = {https://acme.example/~jane/a--b\_c?d=1\%20\&e}`, 'https://acme.example/~jane/a--b_c?d=1%20&e'],
    ['an address with commands', String.raw`url = {\url{https://acme.example/$\sim$jane/{\~{}}b}}`, 'https://acme.example/~jane/~b'],
    ['an address in another field', String.raw`howpublished = {Available at \url{https://acme.example/naps}.}`, 'https://acme.example/naps'],
    ['an address in parentheses', 'note = {Available online (https://acme.example/naps).}', 'https://acme.example/naps'],
    ['an address in a note', 'note = {See https://acme.example/naps_(cats).}', 'https://acme.example/naps_(cats)'],
  ])('leaves %s as it is', (_what, field, url) => {
    expect(parseBibtex(`@misc{key, title = {Naps}, ${field}}`)[0]?.url).toBe(url);
  });
});

describe('the names in', () => {
  it.each([
    ['both orders', 'Smith, John and Alice B. Doe', ['Smith, John', 'Doe, Alice B.']],
    ['small words', 'Ludwig van Dyke and de la Cruz, Ana', ['van Dyke, Ludwig', 'de la Cruz, Ana']],
    ['a "Jr." in both places', 'Smith, Jr., John and Doe, Alice, Jr.', ['Smith, Jr., John', 'Doe, Alice, Jr.']],
    ['a group in braces', '{Centers for Naps, Boxes, and Yarn} and {Friends and Cats}', ['Centers for Naps, Boxes, and Yarn', 'Friends and Cats']],
    ['a group that only its braces give away', '{Acme Catlab}', ['Acme Catlab']],
    ['a surname in braces', '{van der Roe}, Bob and {Mc}Doe, Jane', ['van der Roe, Bob', 'McDoe, Jane']],
    ['LaTeX', String.raw`M{\"u}ller, J{\"o}rg and {\'E}mile Roe`, ['Müller, Jörg', 'Roe, Émile']],
    ['two lines', 'Smith, John and\n   Doe, Alice', ['Smith, John', 'Doe, Alice']],
    ['a surname with "and" in it', 'Sandberg, Jane and Anderson, Bob', ['Sandberg, Jane', 'Anderson, Bob']],
    ['surnames first, with three initials', 'Smith JRA and Roe AB', ['Smith, JRA', 'Roe, AB']],
    ['short surnames in capital letters', 'KIM J and LEE S', ['KIM, J', 'LEE, S']],
    ['a surname of two words in braces, behind the first name', 'Alejandro {Muestra Arrieta} and John Smith', ['Muestra Arrieta, Alejandro', 'Smith, John']],
    ['a group with some of its words in braces', 'The {Acme Nap} Consortium and Acme {Nap Institute}', ['The Acme Nap Consortium', 'Acme Nap Institute']],
    ['a small word with a hyphen, in BibLaTeX', 'family=Masri, given=Omar, prefix=al-', ['al-Masri, Omar']],
    ['a group with "and", without braces', 'National Institute for Naps and Rest Excellence', ['National Institute for Naps and Rest Excellence']],
    ['such a group between people', 'Doe, Jane and Centers for Nap Control and Prevention and Roe, Bob', ['Doe, Jane', 'Centers for Nap Control and Prevention', 'Roe, Bob']],
    ['such a group with two of them', 'National Institute of Naps and Boxes and Yarn Diseases', ['National Institute of Naps and Boxes and Yarn Diseases']],
    ['such a group whose last half alone tells it', 'Food and Nap Administration', ['Food and Nap Administration']],
    ['such a group with the comma of EndNote', 'Centers for Nap Control and Prevention,', ['Centers for Nap Control and Prevention']],
    ['such a group whose last half alone tells it, with the comma of EndNote', 'Food and Nap Administration,', ['Food and Nap Administration']],
    ['such a group with commas, and the comma of EndNote', 'National Academies of Naps, Boxes, and Yarn,', ['National Academies of Naps, Boxes, and Yarn']],
    ['such a group with commas, and others, as Google Scholar writes it', 'National Academies of Naps, Boxes, and Yarn and others', ['National Academies of Naps, Boxes, and Yarn', 'et al.']],
    ['two groups without braces', 'World Nap Organization and Acme Nap Institute', ['World Nap Organization', 'Acme Nap Institute']],
    ['two such groups, the first with "of"', 'Institute of Naps and National Yarn Council', ['Institute of Naps', 'National Yarn Council']],
    ['two groups in braces', '{Institute of Naps} and {Boxes}', ['Institute of Naps', 'Boxes']],
    ['a group and others', 'Institute of Naps and others', ['Institute of Naps', 'et al.']],
    ['a person and a group', 'Jane Doe and Acme Nap Institute', ['Doe, Jane', 'Acme Nap Institute']],
    ['a person whose initials look like a country, and a group', 'U. S. Roe and Board of Naps of the Acme System', ['Roe, U. S.', 'Board of Naps of the Acme System']],
    ['groups that Google Scholar turned around', 'Programme, United Nations Nap and Canada, Nap Statistics and Zealand, Health New', ['United Nations Nap Programme', 'Nap Statistics Canada', 'Health New Zealand']],
    ['a person with the name of a country', 'Canada, Jane and America, J. R.', ['Canada, Jane', 'America, J. R.']],
    ['surnames alone', 'Smith and Doe', ['Smith', 'Doe']],
  ])('%s', (_how, author, names) => {
    expect(parseBibtex(`@book{key, title = {Naps}, author = {${author}}}`)[0]?.authors).toEqual(names);
  });
});

describe('a work of the type', () => {
  const BASE = 'author = {Doe, Jane}, title = {Napping in boxes}, year = {2020}, month = 5, day = 2';
  it.each([
    ['incollection', 'booktitle = {Handbook of rest}, editor = {John A. Smith and Roe, Bob}, edition = {Second}, volume = 3, pages = {101--120}, publisher = {Acme Press}, address = {Acme City}',
      'Doe, J. (2020). Napping in boxes. In J. A. Smith & B. Roe (Eds.), *Handbook of rest* (2nd ed., Vol. 3, pp. 101–120). Acme Press.'],
    ['inproceedings', 'booktitle = {Proceedings of the Acme Nap Conference}, pages = {1--10}, organization = {Acme}',
      'Doe, J. (2020). Napping in boxes. In *Proceedings of the Acme Nap Conference* (pp. 1–10). Acme.'],
    ['conference', 'howpublished = {Acme Nap Conference}', 'Doe, J. (2020, May 2). *Napping in boxes*. Acme Nap Conference.'],
    ['unpublished', 'type = {Poster presentation}, eventtitle = {Acme Nap Meeting}, venue = {Acme City}', 'Doe, J. (2020, May 2). *Napping in boxes* [Poster presentation]. Acme Nap Meeting, Acme City.'],
    ['thesis', 'institution = {Acme State University}', 'Doe, J. (2020). *Napping in boxes* [Thesis, Acme State University].'],
    ['misc', 'publisher = {Zenodo}, doi = {10.5281/zenodo.1234567}', 'Doe, J. (2020). *Napping in boxes*. Zenodo. https://doi.org/10.5281/zenodo.1234567'],
    ['online', 'eprint = {2020.01.01.123456}, eprinttype = {bioRxiv}, doi = {10.1101/2020.01.01.123456}', 'Doe, J. (2020). *Napping in boxes*. bioRxiv. https://doi.org/10.1101/2020.01.01.123456'],
    ['online', 'eprint = {12345}, eprinttype = {bioRxiv}, url = {https://acme.example/naps}', 'Doe, J. (2020). *Napping in boxes*. bioRxiv. https://acme.example/naps'],
    ['inproceedings', 'archiveprefix = {arXiv}, eprint = {2001.01234}', 'Doe, J. (2020). *Napping in boxes*. arXiv. https://doi.org/10.48550/arXiv.2001.01234'],
    ['misc', 'publisher = {Center for Open Science}, doi = {10.31234/osf.io/abcde}', 'Doe, J. (2020). *Napping in boxes*. PsyArXiv. https://doi.org/10.31234/osf.io/abcde'],
    ['misc', 'publisher = {Cold Spring Harbor Laboratory}, doi = {10.1101/2020.01.01.123456}', 'Doe, J. (2020). *Napping in boxes*. bioRxiv. https://doi.org/10.1101/2020.01.01.123456'],
    ['misc', 'publisher = {Cold Spring Harbor Laboratory}, doi = {10.1101/2020.01.01.20123456}', 'Doe, J. (2020). *Napping in boxes*. medRxiv. https://doi.org/10.1101/2020.01.01.20123456'],
    ['article', 'journal = {Feline Letters}, volume = 9, doi = {10.1101/gr.123456.119}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*. https://doi.org/10.1101/gr.123456.119'],
    ['article', 'journal = {Feline Letters}, volume = 9, doi = {10.1002/(SICI)1097-4679(199901)55:1$<$1::AID-FRL1$>$3.0.CO;2-U}',
      'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*. https://doi.org/10.1002/(SICI)1097-4679(199901)55:1<1::AID-FRL1>3.0.CO;2-U'],
    ['article', 'journal = {Feline Letters}, volume = 9, pages = {1--1}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, 1.'],
    ['article', 'journal = {Feline Letters}, volume = 9, pages = {436--436}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, 436.'],
    ['incollection', 'booktitle = {Handbook of rest}, pages = {45--45}', 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (p. 45).'],
    ['article', 'journal = {Acme Transactions}, volume = {}, number = {}, pages = {1-1}', 'Doe, J. (2020). Napping in boxes. *Acme Transactions*. Advance online publication.'],
    ['article', 'journal = {Acme Transactions}, volume = {PP}, number = {99}, pages = {1-1}', 'Doe, J. (2020). Napping in boxes. *Acme Transactions*. Advance online publication.'],
    ['web_page', 'url = {https://acme.example/naps}', 'Doe, J. (2020, May 2). *Napping in boxes*. https://acme.example/naps'],
    ['magazine_article', 'journal = {Acme Weekly}, volume = 9', 'Doe, J. (2020). Napping in boxes. *Acme Weekly*, *9*.'],
    ['book', 'edition = {3rd}, volume = {2}, publisher = {Acme Press}, isbn = {123}', 'Doe, J. (2020). *Napping in boxes* (3rd ed., Vol. 2). Acme Press.'],
    ['book', 'edition = {1}, editor = {Roe, Bob}', 'Doe, J. (2020). *Napping in boxes*.'],
    ['phdthesis', 'school = {Acme State University}', 'Doe, J. (2020). *Napping in boxes* [Doctoral dissertation, Acme State University].'],
    ['mastersthesis', 'school = {Acme State University}', "Doe, J. (2020). *Napping in boxes* [Master's thesis, Acme State University]."],
    ['thesis', 'type = {mathesis}, institution = {Acme State University}', "Doe, J. (2020). *Napping in boxes* [Master's thesis, Acme State University]."],
    ['phdthesis', 'university = {Acme State University}', 'Doe, J. (2020). *Napping in boxes* [Doctoral dissertation, Acme State University].'],
    ['techreport', 'number = {12}, institution = {Acme Institute}', 'Doe, J. (2020). *Napping in boxes* (Report No. 12). Acme Institute.'],
    ['book', 'edition = {2}, title = {Other}, publisher = {Acme Press}', 'Doe, J. (2020). *Napping in boxes* (2nd ed.). Acme Press.'],
    ['misc', 'type = {Poster presentation}, howpublished = {Acme Nap Meeting}', 'Doe, J. (2020, May 2). *Napping in boxes* [Poster presentation]. Acme Nap Meeting.'],
    ['misc', 'howpublished = {osf.io/abcde}, url = {osf.io/abcde}', 'Doe, J. (2020, May 2). *Napping in boxes*. osf.io/abcde. https://osf.io/abcde'],
    ['misc', 'publisher = {PsyArXiv}, doi = {10.31234/osf.io/abcde}', 'Doe, J. (2020). *Napping in boxes*. PsyArXiv. https://doi.org/10.31234/osf.io/abcde'],
    ['misc', 'volume = {2024}, number = {7}, publisher = {Acme News}', 'Doe, J. (2020, May 2). *Napping in boxes*. Acme News.'],
    ['online', 'titleaddon = {Acme News}, url = {https://acme.example/naps}', 'Doe, J. (2020, May 2). *Napping in boxes*. Acme News. https://acme.example/naps'],
    ['article', 'entrysubtype = {newspaper}, journaltitle = {Acme Times}', 'Doe, J. (2020, May 2). Napping in boxes. *Acme Times*.'],
    ['article', 'journal = {Feline Letters}, pages = {1--13}, art_number = {45}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, Article 45.'],
    ['article', 'journal = {Feline Letters}, volume = {9}, elocation-id = {71}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, Article 71.'],
    ['incollection', 'booktitle = {Handbook of rest (Second Edition)}, edition = {Second Edition}, volume = {0}, pages = {1--9}', 'Doe, J. (2020). Napping in boxes. In *Handbook of rest* (2nd ed., pp. 1–9).'],
    ['book', 'edition = {12}', 'Doe, J. (2020). *Napping in boxes* (12th ed.).'],
    ['book', 'edition = {2. Aufl.}', 'Doe, J. (2020). *Napping in boxes* (2nd ed.).'],
    ['article', 'journal = {Feline Letters}, pages = {88--91}, eid = {45}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, 88–91.'],
    ['techreport', 'type = {Working Paper}, number = {12}, institution = {Acme Institute}', 'Doe, J. (2020). *Napping in boxes* (Working Paper No. 12). Acme Institute.'],
    ['online', 'organization = {Acme News}, url = {https://acme.example/naps}', 'Doe, J. (2020, May 2). *Napping in boxes*. Acme News. https://acme.example/naps'],
    ['online', 'howpublished = {\\url{https://acme.example/naps}}', 'Doe, J. (2020, May 2). *Napping in boxes*. https://acme.example/naps'],
    ['misc', 'eprint = {arXiv:2301.12345}', 'Doe, J. (2020). *Napping in boxes*. arXiv. https://doi.org/10.48550/arXiv.2301.12345'],
    ['book', 'publisher = {Acme Press}, url = {https://www.ncbi.nlm.nih.gov/books/NBK1234/}', 'Doe, J. (2020). *Napping in boxes*. Acme Press. https://www.ncbi.nlm.nih.gov/books/NBK1234/'],
    ['dataset', 'publisher = {Acme Data}, version = {2.1}', 'Doe, J. (2020). *Napping in boxes* (Version 2.1) [Data set]. Acme Data.'],
    ['article', '', 'Doe, J. (2020). *Napping in boxes*.'],
    ['article', 'journal = {Feline Letters}, volume = 9, eid = {e87445}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*, Article e87445.'],
    ['article', 'journal = {Feline Letters}, url = {https://www.jstor.org/stable/1234}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*.'],
    ['article', 'journal = {Feline Letters}, url = {https://feline.example/1234}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*. https://feline.example/1234'],
    ['article', 'journal = {Feline Letters}, volume = 9, eprint = {2301.12345}, archivePrefix = {arXiv}', 'Doe, J. (2020). Napping in boxes. *Feline Letters*, *9*.'],
    ['inbook', 'chapter = {4}, publisher = {Acme Press}', 'Doe, J. (2020). *Napping in boxes*. Acme Press.'],
  ])('%s with %s', (type, fields, entry) => {
    expect(entries(`@${type}{key, ${BASE}, ${fields}}`)).toEqual([entry]);
  });

  it('web_page behind an article, as Mendeley writes it, stands alone and leaves the article its own fields', () => {
    expect(entries('@article{a, title = {Naps}, author = {Jane Doe}, journal = {Feline Letters}, year = {2020}}\n@web_page{b, title = {Boxes}, author = {Acme Institute}, year = {2021}, url = {https://acme.example/boxes}}'))
      .toEqual(['Doe, J. (2020). Naps. *Feline Letters*.', 'Acme Institute. (2021). *Boxes*. https://acme.example/boxes']);
  });
  it.each(['note = {in press}', 'note = {In press}', 'pubstate = {inpress}', 'pubstate = {in press}'])('article without a year, with %s', (field) => {
    expect(entries(`@article{a, title = {Naps}, author = {Doe, Jane}, journal = {Feline Letters}, ${field}}`)).toEqual(['Doe, J. (in press). Naps. *Feline Letters*.']);
  });
  it('article with a subtitle, after a question mark', () => {
    expect(parseBibtex('@article{key, title = {Do cats nap?}, subtitle = {A study}}')[0]?.title).toBe('Do cats nap? A study');
  });
  it('book whose title names its edition, too', () => {
    expect(entries('@book{key, title = {Handbook of rest (Second Edition)}, edition = {Second Edition}, year = 2020}')).toEqual(['*Handbook of rest* (2nd ed.). (2020).']);
  });
  it('book by its editors, who stand in the place of its authors', () => {
    expect(entries('@book{key, title = {Handbook of rest}, editor = {Smith, John and Roe, Bob}, year = 2020, publisher = {Acme Press}}')).toEqual([
      'Smith, J., & Roe, B. (Eds.). (2020). *Handbook of rest*. Acme Press.',
    ]);
  });
  it.each([['year = {in press}', 'in press'], ['year = 2021', '2021'], ['date = {2021-05}', '2021, May'], ['date = {2021/2022}', '2021'], ['date = {2021-05-01/2021-05-03}', '2021, May 1'], ['year = {2021}, month = {sept.}', '2021, September'], ['', '']])(
    'misc with the date %s', (fields, year) => {
      expect(parseBibtex(`@misc{key, title = {Naps}, ${fields}}`)[0]?.year).toBe(year);
    });
});

describe('a file with', () => {
  it('an entry that never ends keeps the others', () => {
    expect(entries('@article{a, title = {Boxes}, author = {Doe, J.}, year = {2020}\n\n@article{b, title = {Naps}, author = {Roe, B.}, year = {2021}}')).toHaveLength(2);
    expect(parseBibtex('@article{a, title = {Boxes, year = {2020}\n\n@article{b, title = {Naps}, year = {2021}}').at(-1)).toMatchObject({ title: 'Naps', year: '2021' });
  });
  it.each(['constructor', 'toString', '__proto__'])('names that programs have, too: %s', (name) => {
    const file = `@article{a, author = {Doe, J.}, title = {Boxes}, journal = {${name}}, year = 2020}\n@${name.replace(/_/g, '')}{b, author = {Roe, B.}, title = {Naps}, year = 2020}`;
    expect(entries(file)).toEqual([`Doe, J. (2020). Boxes. *${name}*.`, 'Roe, B. (2020). *Naps*.']);
  });
  it('comments, a preamble and entries in parentheses', () => {
    const file = 'From my library.\n@comment{jabref-meta: title = {None};}\n@comment{@article{x, title = {None}}}\n@preamble{"\\newcommand{x}"}\n@article(a, title = {Boxes}, year = 2020)\n@book{b, title = {Naps}, year = 2021}';
    expect(parseBibtex(file).map(({ title }) => title)).toEqual(['Boxes', 'Naps']);
  });
  it.each(['', '   \n ', 'Smith, J. (2020). Naps. Feline Letters.', 'jane@acme.example {none}', '%PDF-1.7 @a{', '@article{', '@article{a, title', '@article{a, title = '])('nothing to read gives no entry: %j', (file) => {
    expect(parseBibtex(file)).toEqual([]);
  });
  it('5,000 entries, or 200,000 empty lines, is read at once', () => {
    const many = Array.from({ length: 5000 }, (_, i) => `@article{key${i}, title = {Naps {No.} ${i}}, author = {Doe, Jane and Roe, Bob}, abstract = {${'Cats sleep a lot. '.repeat(40)}}, year = {2020}}`).join('\n');
    const from = performance.now();
    expect(parseBibtex(many)).toHaveLength(5000);
    expect(parseBibtex('\n'.repeat(200_000) + '{'.repeat(50_000))).toEqual([]);
    expect(performance.now() - from).toBeLessThan(5000);
  });
});
