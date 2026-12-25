/**
 * Opens the Glow up panel for a test and acts in it the way a person does: by
 * clicks, keys and drags. jsdom has no layout, so the boxes of the poster's
 * words come from posterBoxes.ts.
 */
import { act, configure, fireEvent, render, screen } from '@testing-library/react';
import type { Block, BlockType, Palette, PosterDoc, PosterLook } from '@postr/shared';
import { afterEach, beforeEach, vi } from 'vitest';

const NOTHING_PAID = { loading: false, hasFailed: false, hasActiveTerm: false, credits: 0, refresh: async () => {} };

/** What the server says about the person's plan and this poster. A test changes it before it opens the panel. */
export const plan = { value: NOTHING_PAID, isUnlocked: async (_posterId: string): Promise<boolean> => false };
vi.mock('@/hooks/usePlan', () => ({ usePlan: () => plan.value }));
vi.mock('@/data/glowUp', () => ({ isGlowUpUnlocked: (posterId: string) => plan.isUnlocked(posterId) }));

import { DEFAULT_FONT_FAMILY, DEFAULT_HEADING_STYLE, DEFAULT_PALETTE, DEFAULT_STYLES } from '@/poster/constants';
import { usePosterStore } from '@/stores/posterStore';
import { LANDSCAPE, posterBoxes } from '../../__tests__/posterBoxes';
import { forgetPoster, useGlowUpStore } from '../../glowUpStore';
import { newLook } from '../../look';
import { refreshSavedLooks } from '../../savedLooks';
import { GlowUpPanel } from '../GlowUpPanel';

vi.setConfig({ testTimeout: 60_000 }); // for a busy computer
configure({ defaultHidden: true }); // the panel hides nothing it draws, and looking for that takes most of the time

/** The look that a cat poster comes with. */
export const DAY = newLook('day', 'cats');
export const MEASURED = { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE) };

/** Call it once in a test file: every test starts without saved looks, without a term and without a credit. */
export function freshEachTime(): void {
  beforeEach(() => {
    localStorage.clear();
    refreshSavedLooks();
    plan.value = NOTHING_PAID;
    plan.isUnlocked = async () => false;
  });
  afterEach(() => {
    act(forgetPoster);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
}

/** Call it once in a test file with new graphics or colors: the dice fall the same way in every run. */
export function sameDiceEachTime(): void {
  beforeEach(() => {
    let seed = 5;
    vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  });
}

const block = (id: string, type: BlockType, content = ''): Block =>
  ({ id, type, x: 11, y: 12, w: 458, h: 22, content, imageSrc: null, imageFit: 'contain', tableData: null });

interface Opened {
  title?: string;
  palette?: Palette;
  /** The poster has a chart that was made in Postr. */
  hasChart?: boolean;
  hasTable?: boolean;
  look?: PosterLook;
  /** Without it the tiles stay empty, as before the first measurement: jsdom needs long to draw the pictures. */
  measured?: ReturnType<typeof useGlowUpStore.getState>['measured'];
}

/** Opens a poster about cats with the panel beside it. */
export async function openPanel({ title = 'Cats sit closer to the keyboard', palette = DEFAULT_PALETTE, hasChart = false, hasTable = false, look, measured = null }: Opened = {}) {
  const doc: PosterDoc = {
    version: 1, widthIn: 48, heightIn: 36, palette, fontFamily: DEFAULT_FONT_FAMILY, styles: DEFAULT_STYLES, headingStyle: DEFAULT_HEADING_STYLE,
    blocks: [block('title', 'title', title), ...(hasChart ? [block('chart', 'chart')] : []), ...(hasTable ? [block('table', 'table')] : [])],
    institutions: [], authors: [], references: [],
    ...(look ? { look } : {}),
  };
  usePosterStore.getState().setPoster('poster-1', doc, 'My poster');
  useGlowUpStore.setState({ open: true, shown: true, measured, titleTopic: title ? 'cats' : 'any' });
  render(<GlowUpPanel />);
  await nextTask();
}

/** Between two clicks of a person the browser comes to rest; clicks in one task would be one step of Undo. */
export const nextTask = () => act(() => new Promise<void>((done) => void setTimeout(done, 0)));

export const button = (name: string | RegExp) => screen.getByRole('button', { name });
export const findButton = (name: string | RegExp) => screen.queryByRole('button', { name });
export const isPressed = (name: string | RegExp) => button(name).getAttribute('aria-pressed') === 'true';

export async function press(element: Element) {
  fireEvent.click(element);
  await nextTask();
}
export const click = (name: string | RegExp) => press(button(name));

const pieceSwitch = (name: string) => screen.getByRole('switch', { name });
export const flip = (name: string) => press(pieceSwitch(name));
export const isOn = (name: string) => pieceSwitch(name).getAttribute('aria-checked') === 'true';

export async function pressKey(name: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name });
  await nextTask();
}

export const anyColor = () => screen.getByLabelText<HTMLInputElement>('Any color');
/** One value of the browser's color field while somebody drags in it. */
export const dragTo = (color: string) => fireEvent.input(anyColor(), { target: { value: color } });
/** The browser says that the color field is closed. */
export const closeColorField = () => fireEvent(anyColor(), new Event('change', { bubbles: true }));

/** The look the open poster wears; undefined on a plain one. */
export const posterLook = () => usePosterStore.getState().doc?.look;

export async function undo() {
  act(() => void usePosterStore.getState().undo());
  await nextTask();
}
export async function redo() {
  act(() => void usePosterStore.getState().redo());
  await nextTask();
}
