/** References › Manual Entry: types one reference, with the parts that APA 7 prints for its kind. */
import type { CSSProperties } from 'react';
import { nanoid } from 'nanoid';
import type { Reference, ReferenceKind } from '@postr/shared';
import { draftKey, useSessionDraft } from '@/hooks/useSessionDraft';
import { isDoi } from './apa';
import { areEditors, namesIn } from './names';

const EMPTY = { authors: '', year: '', title: '', journal: '', volume: '', issue: '', pages: '', editors: '', publisher: '', link: '' };
type Part = keyof typeof EMPTY;

const KINDS: Record<ReferenceKind, string> = {
  article: 'Journal article',
  chapter: 'Book chapter',
  whole: 'Book, report or web page',
};

/** The rows of each kind: what a field is called, in the order of the finished entry. */
const ROWS: Record<ReferenceKind, Array<Partial<Record<Part, string>>>> = {
  article: [{ year: 'Year', title: 'Title' }, { journal: 'Journal' }, { volume: 'Volume', issue: 'Issue', pages: 'Pages' }],
  chapter: [{ year: 'Year', title: 'Title' }, { editors: 'Editors of the book' }, { journal: 'Book title' }, { pages: 'Pages', publisher: 'Publisher' }],
  whole: [{ year: 'Year', title: 'Title' }, { publisher: 'Publisher or website' }],
};
const AUTHORS = { authors: 'Authors, comma-separated (e.g. Smith J, Doe A)' };
const LINK = { link: 'DOI or link' };

export function ManualEntry(props: {
  /** Keeps an unfinished entry for the session (plan item 7). */
  draftScope?: string | null;
  onAdd: (reference: Reference) => void;
  inputStyle: CSSProperties;
  selectStyle: CSSProperties;
}) {
  const [entry, setEntry] = useSessionDraft(draftKey(props.draftScope, 'refs-manual'), { ...EMPTY, kind: 'article' as ReferenceKind });
  const rows = [AUTHORS, ...ROWS[entry.kind], LINK];

  const add = () => {
    if (!entry.title.trim()) return;
    // what stands in a field that another kind has stays out
    const shown = (part: Part) => (rows.some((row) => part in row) ? entry[part].trim() : '');
    const link = shown('link');
    const people = namesIn(shown('authors'));
    // "Doe, J. (Ed.)" in front of an edited book
    const isEdited = entry.kind !== 'chapter' && areEditors(shown('authors'));
    props.onAdd({
      id: nanoid(8),
      kind: entry.kind,
      authors: isEdited ? [] : people,
      year: shown('year'),
      title: shown('title'),
      journal: shown('journal'),
      volume: shown('volume'),
      issue: shown('issue'),
      pages: shown('pages'),
      editors: isEdited ? people : namesIn(shown('editors')),
      publisher: shown('publisher'),
      ...(isDoi(link) ? { doi: link } : { doi: '', url: link }),
    });
    setEntry({ ...EMPTY, kind: entry.kind });
  };

  return (
    // A draft until added: keeps the browser's own undo (fix 12).
    <div data-own-undo style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <select
        aria-label="Kind of reference"
        value={entry.kind}
        onChange={(e) => setEntry({ ...entry, kind: e.target.value as ReferenceKind })}
        style={props.selectStyle}
      >
        {Object.entries(KINDS).map(([kind, name]) => (
          <option key={kind} value={kind}>
            {name}
          </option>
        ))}
      </select>
      {rows.map((row) => (
        <div key={Object.keys(row).join()} style={{ display: 'flex', gap: 10 }}>
          {(Object.entries(row) as Array<[Part, string]>).map(([part, name]) => (
            <input
              key={part}
              value={entry[part]}
              onChange={(e) => setEntry({ ...entry, [part]: e.target.value })}
              placeholder={name}
              aria-label={name}
              title={name}
              style={{ ...props.inputStyle, minWidth: 0, flex: part === 'year' ? '0 0 32%' : 1 }}
            />
          ))}
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        style={{
          all: 'unset',
          cursor: 'pointer',
          padding: '12px 0',
          background: '#1a1a26',
          color: '#c8b6ff',
          border: '1px dashed #7c6aed55',
          borderRadius: 8,
          fontSize: 14,
          fontWeight: 600,
          textAlign: 'center',
          display: 'block',
        }}
      >
        + Add Reference
      </button>
    </div>
  );
}
