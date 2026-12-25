/**
 * Where each line of a rich text stands in its lists. The reader of the text (richText.ts) tells the tags as they come,
 * and asks for the place of a line when the line ends.
 */
type ListKind = 'ordered' | 'unordered';

export interface ListPlace {
  /** Set for a line of a list item. */
  list: ListKind | null;
  /** The number of the item in its ordered list, null otherwise. */
  listIndex: number | null;
}

export interface ShownListPlace extends ListPlace {
  /** The first number of its ordered list, null otherwise. */
  startsAt: number | null;
  /** How many lists deep: 1 in a list, 2 in a list inside one of its items, 0 outside of lists. */
  level: number;
  /** The line goes on with the item of a line before it, after a line break or an inner list. It has no mark of its own. */
  goesOn: boolean;
  /** A list begins or ends between the line before it and this one. */
  atListEdge: boolean;
}

/** The text while it is read. */
export interface OpenText {
  /** Whether there are words since the last line ended. */
  hasWords(): boolean;
  endLine(): void;
}

export interface ListWalker<Place> {
  /** Where the line stands that ends now. */
  placeOfLine(): Place;
  openList(kind: ListKind, start: number): void;
  closeList(): void;
  openItem(): void;
  closeItem(): void;
  endText(): void;
}

/**
 * The way of plain PowerPoint files and of LaTeX files. It knows one list at a time: the items after an inner list lose
 * their marks, and every line of an item has one (docs/bugs/2026-12-25-lists-lose-their-marks-in-files.md).
 */
export function oneListAtATime(text: OpenText): ListWalker<ListPlace> {
  let kind: ListKind | null = null;
  let index: number | null = null;
  let next = 1;
  let isInItem = false;
  return {
    placeOfLine: () => ({ list: isInItem ? kind : null, listIndex: isInItem && kind === 'ordered' ? index : null }),
    openList(of, start) {
      if (text.hasWords()) text.endLine();
      kind = of;
      next = start;
    },
    closeList() {
      if (isInItem) {
        text.endLine();
        isInItem = false;
      }
      kind = null;
      index = null;
    },
    openItem() {
      if (isInItem || text.hasWords()) text.endLine();
      isInItem = true;
      index = next;
      next += 1;
    },
    closeItem() {
      text.endLine();
      isInItem = false;
    },
    endText() {
      if (isInItem || text.hasWords()) text.endLine();
    },
  };
}

interface OpenList {
  kind: ListKind;
  start: number;
  /** The item that is open now, and the number of the next one. */
  item: { index: number; hasLine: boolean } | null;
  next: number;
}

/** As a browser shows them. A line break at the end of an item, which Safari saves, makes no line. */
export function listsAsShown(text: OpenText): ListWalker<ShownListPlace> {
  let outer: readonly OpenList[] = [];
  let list: OpenList | null = null;
  let atListEdge = false;

  const itemHasLine = () => {
    if (list?.item) list = { ...list, item: { ...list.item, hasLine: true } };
  };
  const closeItem = () => {
    if (text.hasWords() || (list?.item && !list.item.hasLine)) text.endLine();
    if (list) list = { ...list, item: null };
  };
  const closeList = () => {
    closeItem();
    atListEdge = true;
    list = outer.at(-1) ?? null;
    outer = outer.slice(0, -1);
  };

  return {
    placeOfLine() {
      const place = { list: null, listIndex: null, startsAt: null, level: 0, goesOn: false, atListEdge };
      atListEdge = false;
      if (!list?.item) return place;
      const { kind, start, item } = list;
      itemHasLine();
      const numbers = kind === 'ordered' && { listIndex: item.index, startsAt: start };
      return { ...place, ...numbers, list: kind, level: outer.length + 1, goesOn: item.hasLine };
    },
    openList(kind, start) {
      if (text.hasWords()) text.endLine();
      itemHasLine();
      atListEdge = true;
      if (list) outer = [...outer, list];
      list = { kind, start, next: start, item: null };
    },
    closeList,
    openItem() {
      closeItem();
      if (list) list = { ...list, next: list.next + 1, item: { index: list.next, hasLine: false } };
    },
    closeItem,
    endText() {
      if (text.hasWords()) text.endLine();
    },
  };
}
