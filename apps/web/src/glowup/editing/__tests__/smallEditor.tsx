/** A small editor for the tests of the pieces on the poster: a sheet with a look, a panel, and what a person sees and does. */
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { PieceId, PosterDoc, PosterLook } from '@postr/shared';
import { HistoryButtons } from '@/poster/HistoryButtons';
import { TextSizeControl } from '@/poster/TextSizeControl';
import { breakUndoCoalescing, usePosterStore } from '@/stores/posterStore';
import { LookLayer } from '../../LookLayer';
import { LANDSCAPE, box } from '../../__tests__/posterBoxes';
import { keepDressed } from '../../dress';
import type { BlockBox } from '../../drawing/placement';
import type { Box } from '../../drawing/types';
import { forgetPoster, useGlowUpStore } from '../../glowUpStore';
import { newLook } from '../../look';
import { PANEL_ID } from '../../panel/focusInPanel';
import { TOPICS } from '../../topics';
import { LookEditing } from '../LookEditing';

/** jsdom lays nothing out, so this says where the browser drew every line. Both lines of the title overlap, as real ones do. */
const BLOCKS = [
  box('title', 'title', [20, 12, 460, 40], [[110, 14, 370, 26], [140, 25, 340, 37]]),
  box('names', 'authors', [20, 44, 460, 54], [[160, 45, 320, 53]]),
  box('methods', 'heading', [20, 80, 230, 94], [[20, 81, 90, 91]], [20, 92.5, 230, 94]),
  box('results', 'heading', [250, 80, 460, 94], [[250, 81, 330, 91]], [250, 92.5, 460, 94]),
  box('empty', 'text', [20, 100, 230, 160]),
  box('chart', 'chart', [250, 100, 460, 160], [[260, 110, 280, 114]]),
  box('logo', 'logo', [400, 320, 430, 340]),
];

/** A title whose words run from one point to another, and a university's logo in the corner if there is one. */
export const underTitle = (from: number, to: number, logo?: Box): readonly BlockBox[] => [
  box('title', 'title', [10, 10, 470, 50], [[from, 12, to, 30], [from + 10, 30, to - 10, 48]]),
  box('text', 'text', [10, 110, 470, 300], [[10, 110, 460, 118]]),
  ...(logo ? [box('university', 'logo', logo)] : []),
];

/** One word has the banner's own color, so the look brings a style for it. */
const TITLE = `Do <span style="color: ${TOPICS.cats.colors.main}">cats</span> like boxes?`;

export const editorMovesOrSelects = vi.fn();
/** The editor's own function ends the undo step in progress too. */
export const letBlockGo = vi.fn(breakUndoCoalescing);

function Editor({ zoom, panel }: { zoom: number; panel: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => keepDressed(sheet.current!), []);
  return (
    <>
      <HistoryButtons left={0} onRun={(way) => void usePosterStore.getState()[way]()} />
      <TextSizeControl left={0} />
      <div data-postr-canvas-outer="" data-testid="workspace" onPointerDown={editorMovesOrSelects}>
        <div id="poster-canvas" ref={sheet} style={{ transform: `scale(${zoom})` }}>
          <LookLayer {...LANDSCAPE} />
          <div data-block-id="title" contentEditable suppressContentEditableWarning>Do cats like boxes?</div>
          <LookEditing {...LANDSCAPE} zoom={zoom} onPick={letBlockGo} />
        </div>
      </div>
      {panel}
    </>
  );
}

const oneRow = (
  <div id={PANEL_ID}>
    <button type="button" data-postr-glow-piece="banner">Banner</button>
    <input aria-label="Name of this look" />
  </div>
);

interface Poster {
  zoom?: number;
  /** What stands on the sheet, and where. */
  boxes?: readonly BlockBox[];
  panel?: ReactNode;
}

export function openPoster(changes: Partial<PosterLook> = {}, { zoom = 1, boxes = BLOCKS, panel = oneRow }: Poster = {}): void {
  const blocks = boxes.map(({ id, type, x, y, w, h }) => ({ id, type, x, y, w, h, content: id === 'title' ? TITLE : '' }));
  const doc = { version: 1, widthIn: 48, heightIn: 36, blocks, palette: { bg: '#ffffff' }, look: { ...newLook('day', 'cats', false), ...changes } };
  usePosterStore.getState().setPoster('poster', doc as unknown as PosterDoc);
  useGlowUpStore.setState({ measured: { sheet: LANDSCAPE, blocks: [...boxes] } });
  render(<Editor zoom={zoom} panel={panel} />);
}

export const look = () => usePosterStore.getState().doc!.look;
export const canUndo = () => usePosterStore.getState().canUndo;
export const canRedo = () => usePosterStore.getState().canRedo;
export const undo = () => act(() => void usePosterStore.getState().undo());
export const redo = () => act(() => void usePosterStore.getState().redo());
export const glow = () => useGlowUpStore.getState();
export const pickInPanel = (selected: PieceId) => act(() => useGlowUpStore.setState({ selected }));

/** Where the look has drawn a piece, in units. */
export const placesOf = (piece: PieceId): readonly Box[] => glow().drawn!.pieces[piece]!;
export const middleOf = ([left, , right]: Box) => (left + right) / 2;

export const group = (piece: PieceId) => document.querySelector(`[data-postr-look-editing] [data-piece="${piece}"]`)!;
export const shape = (piece: PieceId) => group(piece).querySelector('path, rect, circle')!;
export const block = () => document.querySelector<HTMLElement>('[data-block-id]')!;
export const paper = () => screen.getByTestId('workspace');
export const textField = () => screen.getByRole('textbox', { name: 'Name of this look' });
export const frames = () => [...document.querySelectorAll<HTMLElement>('[data-frame]')];
export const removeButton = () => screen.queryByRole('button', { name: 'Remove this piece' });
export const handle = () => screen.queryByRole('button', { name: 'Drag to change the size' });
export const nameRow = () => removeButton()!.parentElement!;

/** Pixels on screen from the sheet's corner, added up from the styles. */
export function onScreen(element: HTMLElement) {
  const px = (value: string) => parseFloat(value) || 0;
  let [left, top, scale] = [0, 0, 1];
  for (let node = element; node.dataset.testid !== 'workspace'; node = node.parentElement!) {
    const own = Number(/scale\((.*)\)/.exec(node.style.transform)?.[1] ?? 1);
    left = left * own + px(node.style.left) + px(node.style.marginLeft) + px(node.style.translate);
    top = top * own + px(node.style.top) + px(node.style.marginTop);
    scale *= own;
  }
  return { left, top, width: px(element.style.width) * scale, height: px(element.style.height) * scale };
}

export const middleOnScreen = (element: HTMLElement) => onScreen(element).left + onScreen(element).width / 2;

/** The elements that asked for a finger: a browser sends them the rest of its press, and otherwise what lies under it then. */
const holders = new Map<number, Element>();
const holderOf = (finger: number): Element => {
  const holder = holders.get(finger);
  return holder?.isConnected ? holder : paper();
};

export const press = (element: Element, clientX = 0, finger = 1) =>
  fireEvent.pointerDown(element, { clientX, button: 0, buttons: 1, pointerId: finger });
export const moveTo = (clientX: number, finger = 1) => fireEvent.pointerMove(holderOf(finger), { clientX, buttons: 1, pointerId: finger });
/** Its release went to another window or to a menu. */
export const moveWithoutButton = (clientX: number) => fireEvent.pointerMove(holderOf(1), { clientX, buttons: 0, pointerId: 1 });
export const cancelPress = () => fireEvent.pointerCancel(holderOf(1), { pointerId: 1 });
export const release = (finger = 1) => {
  const holder = holderOf(finger);
  fireEvent.pointerUp(holder, { pointerId: finger });
  fireEvent.click(holder);
  holders.delete(finger);
};

/** False when the key was answered, so that the browser does nothing more with it. */
export const key = (name: string, target: Element = document.body) => fireEvent.keyDown(target, { key: name });

/** jsdom has no pointer events. */
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  readonly pointerType = 'mouse';
  constructor(type: string, { pointerId = 1, ...init }: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = pointerId;
  }
}

export function givePointerEvents(): void {
  vi.stubGlobal('PointerEvent', TestPointerEvent);
  Element.prototype.setPointerCapture = function capture(this: Element, finger: number) {
    holders.set(finger, this);
  };
}

export function closeEditor(): void {
  fireEvent.pointerUp(window);
  holders.clear();
  document.body.replaceChildren();
  forgetPoster();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
}
