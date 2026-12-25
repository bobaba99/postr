/** The whole editor with a click on PowerPoint, for the tests of that file. Every test file brings its own vi.mock calls. */
import { fireEvent, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import type { PosterDoc } from '@postr/shared';
import { objectsOf, piecesOf } from '@/export/__tests__/slideObjects';
import type { SlideObject } from '@/export/__tests__/slideObjects';
import { load, makeDoc, nextTask, openTab, renderEditor } from '@/poster/__tests__/editorKit';
import { newLook } from '../../look';
import { startServers } from './fakeServers';
import type { Account } from './fakeServers';

export const sheet = () => document.querySelector<HTMLElement>('#poster-canvas')!;
export const powerPoint = () => document.querySelector<HTMLButtonElement>('[data-postr-export-pptx]')!;
export const isDressed = () => sheet().querySelector('[data-postr-look] [data-piece]') !== null;

/** What the browser would save, in order. jsdom knows no file addresses, and a click on a link to one is a page change it cannot make. */
function catchFiles(): Blob[] {
  const files: Blob[] = [];
  const keep = (file: Blob) => {
    files.push(file);
    return 'blob:made-up';
  };
  vi.stubGlobal('URL', class extends URL { static override createObjectURL = keep as typeof URL.createObjectURL; static override revokeObjectURL = () => {}; });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  return files;
}

/** The editor of somebody who has this, with the Export tab open on a poster in the look Day, or changed as told. */
export async function openExportTab(has: Partial<Account>, changes: Partial<PosterDoc> = {}, isDrawn = true) {
  const servers = startServers(has);
  const files = catchFiles();
  const poster = { ...makeDoc(), look: newLook('day', 'cats'), ...changes };
  load(poster);
  const editor = renderEditor();
  if (poster.look && isDrawn) await waitFor(() => expect(isDressed()).toBe(true));
  await waitFor(() => expect(servers.waiting()).toBe(0));
  await nextTask();
  openTab(/^export$/i);
  return { servers, files, editor };
}

export async function pressPowerPoint(): Promise<void> {
  await waitFor(() => expect(powerPoint().disabled).toBe(false));
  fireEvent.click(powerPoint());
}

/** The slide in the last file, once there are this many. */
export async function slideIn(files: readonly Blob[], count = 1): Promise<SlideObject[]> {
  await waitFor(() => expect(files).toHaveLength(count));
  return objectsOf(await bytesOf(files.at(-1)!));
}

const bytesOf = (file: Blob) =>
  new Promise<Uint8Array>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.readAsArrayBuffer(file);
  });

export const PIECES = ['Banner', 'Scenery', 'Drawing', 'Heading lines', 'Heading icons', 'Bottom border'];

/** The names of the look's pieces on a slide, from the bottom one up. */
export const pieceNames = (slide: readonly SlideObject[]) => piecesOf(slide).map(({ name }) => name.replace('Glow up: ', ''));
