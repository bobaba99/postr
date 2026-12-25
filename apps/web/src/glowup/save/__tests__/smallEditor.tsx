/** What the tests of saving use of the editor: Save PDF, the sheet with its look, and the window over them. */
import { expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { PosterDoc, PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { CLIP_ID, useGlowUpStore } from '../../glowUpStore';
import { newLook } from '../../look';
import { LookLayer } from '../../LookLayer';
import type { Print } from '../printWithGlowUp';
import { useGlowUpSave } from '../useGlowUpSave';
import type { FakeServers } from './fakeServers';
import { SAMPLE_POSTER, SHEET } from './samplePoster';

export const POSTER = '33333333-cccc-4ccc-8ccc-333333333333';

const DRAWN = [
  `<defs><clipPath id="${CLIP_ID}"><rect width="480" height="90"/></clipPath></defs>`,
  `<g data-piece="scenery" clip-path="url(#${CLIP_ID})"><path d="M0 0h480v90H0z"/></g>`,
].join('');

function SmallEditor({ print }: { print: Print }) {
  const doc = usePosterStore((state) => state.doc);
  const { save, dialog } = useGlowUpSave({ posterId: POSTER, wearsLook: Boolean(doc?.look), print });
  return (
    <>
      <button type="button" onClick={save}>
        Save PDF
      </button>
      <div id="poster-canvas" style={{ ...SHEET, transform: 'scale(1.7)' }}>
        <LookLayer {...SHEET} />
        {doc?.blocks.map(({ id, type, content }) => (
          <div key={id} data-block-id={id} data-block-type={type} data-postr-selected={id === 't1'}>
            {content}
            {id === 't1' && <span data-postr-resize-handle="">handle</span>}
            {type === 'chart' && <svg viewBox="0 0 200 100" data-colors="look" />}
          </div>
        ))}
      </div>
      {dialog}
    </>
  );
}

interface Opened {
  look?: PosterLook | null;
  /** Changes the poster before it opens. */
  change?: (doc: PosterDoc) => PosterDoc;
  /** What the browser does with a new window; by default it opens. */
  print?: Print;
}

/** Opens a poster that wears Day with cats, unless a test says otherwise. Returns the editor's print function. */
export function openEditor({ look = newLook('day', 'cats'), change = (doc) => doc, print = () => true }: Opened = {}) {
  usePosterStore.getState().setPoster(POSTER, change({ ...SAMPLE_POSTER, ...(look ? { look } : {}) }), 'Cats and keyboards');
  useGlowUpStore.setState({ drawn: look ? ({ markup: DRAWN } as never) : null });
  const printed = vi.fn(print);
  render(<SmallEditor print={printed} />);
  return printed;
}

export const savePdf = () => screen.getByRole('button', { name: 'Save PDF' });

export const saveWindow = () => screen.queryByRole('dialog', { name: 'Save this poster' });

/** The window is gone from the page, after its short fade. */
export const windowCloses = () => waitFor(() => expect(saveWindow()).toBeNull());

/** Clicks Save PDF and waits until the window offers something, or until `offer` can be read there. */
export async function openSaveWindow(offer?: string | RegExp): Promise<HTMLElement> {
  fireEvent.click(savePdf());
  const opened = await screen.findByRole('dialog', { name: 'Save this poster' });
  if (offer) await within(opened).findByText(offer);
  return opened;
}

/** A button of the window by its words, or by its bold first line when it has more. */
export function button(title: string): HTMLButtonElement {
  const titleOf = (each: HTMLElement) => each.querySelector('span')?.textContent ?? each.textContent;
  const found = within(saveWindow()!).getAllByRole<HTMLButtonElement>('button').find((each) => titleOf(each) === title);
  if (!found) throw new Error(`the save window has no button "${title}"`);
  return found;
}

export const side = (name: 'With Glow up' | 'Plain') => within(saveWindow()!).getByRole('region', { name });

/** Every request that left has its answer, or all but the ones a test holds back, and the page shows it. */
export async function answersArrive(servers: FakeServers, heldBack = 0) {
  await waitFor(() => expect(servers.waiting()).toBe(heldBack));
  await act(async () => {
    for (let round = 0; round < 5; round += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
