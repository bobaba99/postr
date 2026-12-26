/** Turns the LaTeX in a BibTeX file into text: {\"u} → ü, \emph{cats} → cats, $\beta$ → β. */

/** LaTeX writes an accent before its letter, and Unicode after it; `normalize` makes one letter of the two. */
const ACCENTS: Record<string, string> = {
  '`': '\u0300', "'": '\u0301', '^': '\u0302', '~': '\u0303', '=': '\u0304', u: '\u0306', '.': '\u0307', '"': '\u0308',
  r: '\u030A', H: '\u030B', v: '\u030C', d: '\u0323', c: '\u0327', k: '\u0328', b: '\u0331',
};
/** \"u, \"{u}, \'\i, \c{c}, \c c */
const ACCENTED = /\\(?:([`'^~=."])\s*|([uvHckrdb])(?:\s+|(?=[{\\])))(?:\{\s*\\?(\p{L})\s*\}|\\([ij])(?![a-z])|(\p{L}))/gu;

const GREEK = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho varsigma sigma tau upsilon phi chi psi omega'.split(' ');
const upperFirst = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** The letters and signs that have a name in LaTeX, most of them also in HTML. */
export const SIGNS = new Map<string, string>([
  ...Object.entries({
    ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', dh: 'ð', DH: 'Ð', th: 'þ', TH: 'Þ', i: 'ı', j: 'j',
    textendash: '–', textemdash: '—', textquoteright: '’', textquoteleft: '‘', textquotedblleft: '“', textquotedblright: '”', ldots: '…', dots: '…',
    textless: '<', textgreater: '>', textunderscore: '_', textasciitilde: '~', textbackslash: '\\', textdegree: '°', textregistered: '®', texttrademark: '™',
    textbar: '|', textquotesingle: "'", textminus: '−', times: '×', pm: '±', leq: '≤', geq: '≥',
    // CrossRef's words until about 2022: $\less$i$\greater$
    less: '<', greater: '>', mathsemicolon: ';',
  }),
  ...GREEK.flatMap((name, i): Array<[string, string]> => [
    [name, String.fromCharCode(0x3b1 + i)],
    [upperFirst(name), String.fromCharCode(0x391 + i)],
  ]),
]);

/** A mark with a backslash is part of the text. It waits as a character that no file has until the braces are gone. */
const MARKS = '&%_$#{}';
const hidden = (tex: string): string => tex.replace(/\\([&%_$#{}])/g, (_all, mark: string) => String.fromCharCode(0xe000 + MARKS.indexOf(mark)));
const shown = (text: string): string => text.replace(/[\ue000-\ue006]/g, (mark) => MARKS.charAt(mark.charCodeAt(0) - 0xe000));

/** \TeX and its relatives stand for their own names. */
const OWN_NAME = /TeX$/;

/** A command that names a letter or a sign becomes it. Any other goes, and its words stay. */
const withoutCommands = (tex: string): string =>
  tex.replace(/\\([a-zA-Z]+)\*?(?:\{\}|\s+)?/g, (_all, name: string) =>
    // \textbeta is \beta in a text
    SIGNS.get(name) ?? SIGNS.get(name.replace(/^text(?=\w{2})/, '')) ?? (OWN_NAME.test(name) ? name : ''));

const tidied = (text: string): string => shown(text.replace(/[{}]/g, '')).replace(/\s+/g, ' ').trim().normalize('NFC');

const withAccents = (tex: string): string =>
  tex.replace(ACCENTED, (_all, sign?: string, name?: string, ...letters: Array<string | undefined>) =>
    `${letters.slice(0, 3).find(Boolean)}${ACCENTS[(sign ?? name)!]}`).normalize('NFC');

/** SpringerLink writes a formula as {\$}{\$}{\backslash}beta {\$}{\$}. */
const withFormulas = (tex: string): string => (tex.includes('{\\$}{\\$}') ? tex.replaceAll('{\\$}{\\$}', '$').replaceAll('{\\backslash}', '\\') : tex);

/** A title, a name, a journal. */
export const textOfLatex = (tex: string): string =>
  tidied(
    // a letter can have two accents: \~{\^e}
    withoutCommands(withAccents(withAccents(hidden(withFormulas(tex)))).replace(/\\href\s*\{[^{}]*\}/g, ''))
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
export const asWritten = (tex: string): string => tidied(withoutCommands(hidden(tex.replace(/\$\\sim\$|\\~(?:\{\})?/g, '~'))));
