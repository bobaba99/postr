/**
 * Draws the look the open poster wears on the editor's sheet, and draws it
 * again when a word wraps, a block moves, a font arrives or the title settles
 * on another topic. It only reads the sheet.
 */
import type { PosterDoc, TopicId } from '@postr/shared';
import { ACK_BLOCK_ID } from '@/export/ackBlock';
import { plainText } from '@/poster/startingText';
import { usePosterStore } from '@/stores/posterStore';
import { drawLook } from './drawing/lookLayer';
import { CLIP_ID, useGlowUpStore } from './glowUpStore';
import { readColor, readLook } from './look';
import { followTitle } from './lookChanges';
import { lostWords } from './lostWords';
import { measureSheet } from './measure';
import { topicFromTitle } from './topicFromTitle';
import { TOPICS } from './topics';

const titleHtml = (doc: PosterDoc | null): string => doc?.blocks.find((block) => block.type === 'title')?.content ?? '';

/** Where a title goes on in a new line. */
const NEW_LINE = /<\/?(br|div|p)\b[^>]*>/gi;

/** The words of the title block, with one space between two of them: the title keeps a second space and a new line, which would split "heart failure". */
export const titleOf = (doc: PosterDoc | null): string =>
  plainText(titleHtml(doc).replace(NEW_LINE, ' ')).replace(/\s+/g, ' ');

const topicOf = (doc: PosterDoc | null): TopicId => topicFromTitle(titleOf(doc));

/** For a sheet color that is saved in another notation, such as "white". */
const WHITE = '#ffffff';

interface DressOptions {
  /**
   * Postr's own small logo is taken off a paid print, so the bottom border may cross its place. And a print shows the
   * topic of the title as it is now, also while the person has not rested from typing it.
   */
  forPaidPrint?: boolean;
}

/** Draws now, from what is on the sheet now. Behind Preview the sheet is hidden, and the last measurement stands. */
export function dress(sheet: HTMLElement, { forPaidPrint = false }: DressOptions = {}): void {
  const before = useGlowUpStore.getState();
  const { doc } = usePosterStore.getState();
  const measured = sameOr(before.measured, measureSheet(sheet) ?? before.measured);
  const saved = readLook(doc?.look);
  if (!doc || !saved || !measured) {
    useGlowUpStore.setState({ measured, drawn: null, colors: undefined });
    return;
  }
  const blocks = forPaidPrint ? measured.blocks.filter((block) => block.id !== ACK_BLOCK_ID) : measured.blocks;
  const look = followTitle(saved, forPaidPrint ? topicOf(doc) : before.titleTopic);
  const drawn = drawLook({ look, topics: TOPICS, blocks, sheet: measured.sheet, paper: readColor(doc.palette.bg) ?? WHITE, logoId: ACK_BLOCK_ID, clipId: CLIP_ID });
  const readable = { ...drawn, markup: lostWords(doc, drawn.colors) + drawn.markup };
  useGlowUpStore.setState({ measured, drawn: sameOr(before.drawn, readable), colors: sameOr(before.colors, drawn.colors) });
}

/** The old value while nothing changed, so that nothing on the sheet draws again. */
const sameOr = <Value>(before: Value, now: Value): Value => (JSON.stringify(before) === JSON.stringify(now) ? before : now);

/**
 * Long enough to finish a word, so that the drawing never changes in the middle of one. Shorter than the 800 ms the
 * autosave waits: right after its save, the small picture for the dashboard is taken from the sheet.
 */
const TITLE_RESTS_MS = 700;

/** Dresses the sheet until the returned function is called. */
export function keepDressed(sheet: HTMLElement): () => void {
  const draw = () => dress(sheet);
  const readTitle = () => {
    useGlowUpStore.setState({ titleTopic: topicOf(usePosterStore.getState().doc) });
    draw();
  };

  let titleTimer: ReturnType<typeof setTimeout> | undefined;
  const stopWatchingPoster = usePosterStore.subscribe(({ doc }, { doc: before }) => {
    if (doc?.look !== before?.look || doc?.palette !== before?.palette) draw();
    if (titleHtml(doc) === titleHtml(before)) return;
    clearTimeout(titleTimer);
    titleTimer = setTimeout(readTitle, TITLE_RESTS_MS);
  });
  // Whatever the editor does to a block shows up in the page: typing, dragging, a new style, a taller title.
  const page = new MutationObserver((changes) => {
    if (changes.some(({ target }) => !isInLayer(target))) draw();
  });
  page.observe(sheet, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });
  document.fonts?.addEventListener?.('loadingdone', draw);

  readTitle();
  return () => {
    clearTimeout(titleTimer);
    stopWatchingPoster();
    page.disconnect();
    document.fonts?.removeEventListener?.('loadingdone', draw);
  };
}

const isInLayer = (node: Node): boolean =>
  (node instanceof Element ? node : node.parentElement)?.closest('[data-postr-look], [data-postr-look-editing]') != null;
