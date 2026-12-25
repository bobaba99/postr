/** The name of a saved look while the poster wears it, and Delete. */
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { deleteLook, putLookBack, renameLook, useSavedLooks } from '../savedLooks';
import type { SavedLook } from '../savedLooks';
import { PanelButton } from './PanelButton';
import type { Say } from './PanelMessage';
import { OPEN_TAB, SAVE_TILE, focusInPanel, savedTile } from './focusInPanel';
import { NOT_DELETED, NOT_SAVED } from './messages';
import { CHIP, EDGE, TEXT, line, type } from './styles';

export function SavedLookFields({ saved, say }: { saved: SavedLook; say: Say }) {
  // What is typed stays in the field even when it is empty for a moment; the look keeps its last real name.
  const [typed, setTyped] = useState<string | null>(null);
  const rename = (text: string) => {
    setTyped(text);
    const name = text.trim();
    if (name && !renameLook(saved.id, name)) say(NOT_SAVED);
  };
  return (
    // ⌘Z in this field is about its letters and never about the poster.
    <div data-own-undo="" className="postr-glow-fade" style={line(8)}>
      <input
        type="text"
        aria-label="Name of this look"
        maxLength={60}
        value={typed ?? saved.name}
        placeholder={saved.name}
        onChange={(event) => rename(event.target.value)}
        onBlur={() => setTyped(null)}
        style={{
          ...type(13, 500, TEXT),
          boxSizing: 'border-box',
          flex: 1,
          minWidth: 0,
          height: 32,
          padding: '0 10px',
          border: EDGE,
          borderRadius: 6,
          background: CHIP,
          fontFamily: 'inherit',
        }}
      />
      <PanelButton
        className="postr-glow-words"
        onClick={() => remove(saved, say)}
        style={{ ...line(0), ...type(13, 600, '#ff9d9d'), height: 32, padding: '0 8px' }}
      >
        Delete
      </PanelButton>
    </div>
  );
}

function remove(saved: SavedLook, say: Say): void {
  const place = useSavedLooks.getState().looks.findIndex(({ id }) => id === saved.id);
  if (!deleteLook(saved.id)) return say(NOT_DELETED);
  focusInPanel(SAVE_TILE);
  return say(`${saved.name} deleted. The poster keeps its colors.`, () => {
    let isBack = false;
    flushSync(() => {
      isBack = putLookBack(saved, place);
    });
    if (!isBack) say(NOT_SAVED);
    focusInPanel(savedTile(saved.id), OPEN_TAB);
  });
}
