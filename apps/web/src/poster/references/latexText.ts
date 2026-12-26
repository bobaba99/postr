/** Turns the LaTeX in a BibTeX file into text: {\"u} → ü, \emph{cats} → cats, $\beta$ → β. */

/** LaTeX writes an accent before its letter, and Unicode after it; `normalize` makes one letter of the two. */
const ACCENTS: Record<string, string> = {
  '`': '\u0300', "'": '\u0301', '^': '\u0302', '~': '\u0303', '=': '\u0304', u: '\u0306', '.': '\u0307', '"': '\u0308',
  r: '\u030A', H: '\u030B', v: '\u030C', d: '\u0323', c: '\u0327', k: '\u0328', b: '\u0331', cb: '\u0326',
  // over the letters of a formula
  bar: '\u0304', hat: '\u0302', tilde: '\u0303', vec: '\u20D7',
};
/** \"u, \"{u}, \'\i, \c{c}, \c c, \bar{p} */
const ACCENTED = /\\(?:([`'^~=."])\s*|(cb|bar|hat|tilde|vec|[uvHckrdb])(?:\s+|(?=[{\\])))(?:\{\s*\\?(\p{L})\s*\}|\\([ij])(?![a-z])|(\p{L}))/gu;

const GREEK = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho varsigma sigma tau upsilon phi chi psi omega'.split(' ');
const upperFirst = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** The letters and signs that have a name in LaTeX, most of them also in HTML. */
export const SIGNS = new Map<string, string>([
  ...Object.entries({
    ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', dh: 'ð', DH: 'Ð', th: 'þ', TH: 'Þ', i: 'ı', j: 'j',
    textendash: '–', textemdash: '—', textquoteright: '’', textquoteleft: '‘', textquotedblleft: '“', textquotedblright: '”', ldots: '…', dots: '…',
    textless: '<', textgreater: '>', textunderscore: '_', textbackslash: '\\', textdegree: '°', textregistered: '®', texttrademark: '™',
    textbar: '|', textquotesingle: "'", textminus: '−', DJ: 'Đ', dj: 'đ', OHORN: 'Ơ', ohorn: 'ơ', UHORN: 'Ư', uhorn: 'ư',
    // in formulas
    times: '×', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', ll: '≪', gg: '≫', sim: '∼', simeq: '≃', approx: '≈', equiv: '≡', propto: '∝',
    lesssim: '≲', gtrsim: '≳', to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', uparrow: '↑', downarrow: '↓', in: '∈', infty: '∞', sqrt: '√',
    circ: '°', degree: '°', cdot: '·', ast: '∗', star: '⋆', prime: '′', odot: '⊙', oplus: '⊕', otimes: '⊗', partial: '∂', nabla: '∇', sum: '∑', int: '∫',
    cup: '∪', cap: '∩', ell: 'ℓ', hbar: 'ℏ', dagger: '†',
    // CrossRef's words until about 2022: $\less$i$\greater$
    less: '<', greater: '>', mathsemicolon: ';',
  }),
  ...GREEK.flatMap((name, i): Array<[string, string]> => [
    [name, String.fromCharCode(0x3b1 + i)],
    [upperFirst(name), String.fromCharCode(0x391 + i)],
  ]),
]);

/** A mark with a backslash is part of the text. It waits as a character that no file has until the braces are gone. */
const MARKS = '&%_$#{}~';
const hidden = (tex: string): string =>
  tex.replace(/\\(?:([&%_$#{}])|textasciitilde(?![a-zA-Z])(?:\{\}|\s+)?)/g, (_all, mark = '~') => String.fromCharCode(0xe000 + MARKS.indexOf(mark)));
const shown = (text: string): string => text.replace(/[\ue000-\ue007]/g, (mark) => MARKS.charAt(mark.charCodeAt(0) - 0xe000));

/** \TeX and its relatives stand for their own names. */
const OWN_NAME = /TeX$/;

const COMMAND = /(\s?)\\([a-zA-Z]+)\*?(?:\{\}|(\s+))?/g;

/** A command that names a letter or a sign becomes it. LaTeX swallows the space behind it, and puts one around "≤" and "→". */
const withSigns = (tex: string): string =>
  tex.replace(COMMAND, (all, before: string, name: string, after = '') => {
    // \textbeta is \beta in a text
    const sign = SIGNS.get(name) ?? SIGNS.get(name.replace(/^text(?=\w{2})/, '')) ?? (OWN_NAME.test(name) ? name : null);
    return sign === null ? all : `${before}${sign}${before && /^\p{Sm}/u.test(sign) ? after : ''}`;
  });
/** Any other command goes, and its words stay. */
const withoutCommands = (tex: string): string => tex.replace(COMMAND, '$1');

const tidied = (text: string): string => shown(text.replace(/[{}]/g, '')).replace(/\s+/g, ' ').trim().normalize('NFC');

const withAccents = (tex: string): string =>
  tex.replace(ACCENTED, (_all, sign?: string, name?: string, ...letters: Array<string | undefined>) =>
    `${letters.slice(0, 3).find(Boolean)}${ACCENTS[(sign ?? name)!]}`).normalize('NFC');

/** SpringerLink writes a formula as {\$}{\$}{\backslash}beta {\$}{\$}. */
const withFormulas = (tex: string): string => (tex.includes('{\\$}{\\$}') ? tex.replaceAll('{\\$}{\\$}', '$').replaceAll('{\\backslash}', '\\') : tex);

/** A title, a name, a journal. */
export const textOfLatex = (tex: string): string =>
  tidied(
    // a letter can have two accents, \~{\^e}, and a sign can have one, \bar{\nu}
    withoutCommands(withAccents(withSigns(withAccents(hidden(withFormulas(tex)).replace(/\\(?:href|raisebox)\s*\{[^{}]*\}/g, '')))))
      .replace(/\$([^$]*)\$/g, (_all, formula: string) => formula.replace(/[_^]/g, ''))
      .replace(/\\[-/!()[\]]/g, '')
      .replace(/\\.|~/g, ' ')
      .replace(/---/g, '—')
      .replace(/--/g, '–')
      .replace(/``/g, '“')
      .replace(/''/g, '”')
      .replace(/`/g, '‘'),
  );

/** An address or a DOI, where "~" and "--" are what they are; also page numbers, whose dash the formatter makes. */
export const asWritten = (tex: string): string =>
  tidied(withoutCommands(withSigns(hidden(tex.replace(/\$\\sim\$|\\~(?:\{\})?/g, '~').replace(/\$([<>])\$/g, '$1')))));
