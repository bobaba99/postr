/** The drawings and the panel of Glow up, which come later than the editor: who hears of them, and when. */
import { beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

beforeEach(() => {
  vi.resetModules();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('after a lost connection, everybody who waits gets the drawings that one of them asked for again', async () => {
  vi.doMock('../parts', () => Promise.reject(new Error('made-up lost connection')));
  const { useParts } = await import('../loadParts');
  const [sheet, saveWindow] = [renderHook(() => useParts(true)), renderHook(() => useParts(true))];
  await waitFor(() => expect([sheet, saveWindow].map(({ result }) => result.current.failed)).toEqual([true, true]));

  const drawings = { dress: () => {} };
  vi.doMock('../parts', () => drawings);
  act(() => saveWindow.result.current.retry());
  await waitFor(() => expect(sheet.result.current.parts?.dress).toBe(drawings.dress));
  expect([sheet, saveWindow].map(({ result }) => result.current.failed)).toEqual([false, false]);
});
