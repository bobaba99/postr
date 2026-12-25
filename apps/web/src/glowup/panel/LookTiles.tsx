/** LOOK: small pictures of this poster in every look, the person's own among them. A click wears one. */
import { useMemo } from 'react';
import type { ComponentProps } from 'react';
import type { PosterLook } from '@postr/shared';
import { LOOK_IDS, LOOK_NAMES } from '../look';
import { pickLook, toKeep, wearKept } from '../lookChanges';
import { detailsOf, samePicture, showsPiece } from '../lookDetails';
import { MOST_LOOKS, saveLook, useSavedLooks } from '../savedLooks';
import type { SavedLook } from '../savedLooks';
import { TOPICS } from '../topics';
import { FreshButtons } from './FreshButtons';
import { LookPicture, PICTURE } from './LookPicture';
import { PanelButton } from './PanelButton';
import type { Say } from './PanelMessage';
import { SavedLookFields } from './SavedLookFields';
import { Section } from './Section';
import { chooseLook, chooseSavedLook } from './clicks';
import { Plus } from './icons';
import { NOT_SAVED } from './messages';
import { CHIP, TEXT, column, frame, hint, type } from './styles';

interface LookTilesProps {
  /** Null on a plain poster. */
  look: PosterLook | null;
  /** The look the pictures start from: the poster's, or the one a plain poster would wear first. */
  basis: PosterLook;
  say: Say;
  /** The swatches of a color belong to the look before, once a saved one is worn. */
  onWearSaved: () => void;
}

const isSaved = (saved: SavedLook, look: PosterLook) => samePicture(wearKept(saved.look, look), look, TOPICS);

export function LookTiles({ look, basis, say, onWearSaved }: LookTilesProps) {
  const savedLooks = useSavedLooks((state) => state.looks);
  const worn = useMemo(() => look && savedLooks.find((saved) => isSaved(saved, look)), [look, savedLooks]);
  const isWorn = (tile: PosterLook) => look?.id === tile.id && !worn && samePicture(tile, look, TOPICS);
  const wearSaved = (saved: SavedLook) => {
    if (saved === worn) return;
    chooseSavedLook(saved.look);
    onWearSaved();
  };
  return (
    <Section label="LOOK" gap={8}>
      <div style={tiles}>
        <LookTile label="Original" pictureName="original" look={null} isOn={!look} onClick={() => chooseLook(null)} />
        {LOOK_IDS.map((id) => {
          const tile = pickLook(basis, id);
          return <LookTile key={id} label={LOOK_NAMES[id]} pictureName={id} look={tile} isOn={isWorn(tile)} onClick={() => chooseLook(id)} />;
        })}
        {savedLooks.map((saved) => (
          <LookTile
            key={saved.id}
            label={saved.name}
            pictureName={saved.id}
            look={wearKept(saved.look, basis)}
            isOn={saved === worn}
            data-postr-glow-saved={saved.id}
            onClick={() => wearSaved(saved)}
          />
        ))}
        {look && <SaveTile isDone={Boolean(worn)} onClick={() => !worn && keep(look, say)} />}
      </div>
      {look && <FreshButtons look={look} say={say} />}
      {look && <div style={hint}>Click a piece on the poster to change it.</div>}
      {worn && <SavedLookFields key={worn.id} saved={worn} say={say} />}
    </Section>
  );
}

function keep(look: PosterLook, say: Say): void {
  const saved = saveLook(toKeep(look, detailsOf(look, TOPICS).colors));
  if (saved) {
    say(`Saved as ${saved.name}${onOtherPosters(look)}`);
    return;
  }
  const isFull = useSavedLooks.getState().looks.length >= MOST_LOOKS;
  say(isFull ? `You have ${MOST_LOOKS} saved looks. Delete one to save another.` : NOT_SAVED);
}

/** The end of the message: what the look brings to a poster with another topic. */
function onOtherPosters(look: PosterLook): string {
  if (Object.keys(look.swaps).length > 0) return ', with the pieces you picked.';
  return showsPiece(look, 'drawing') ? '. The drawing follows each poster’s topic.' : '.';
}

/** Three across; where a scroll bar takes room, the pictures get a little smaller. */
const tiles = { display: 'grid', gridTemplateColumns: `repeat(3, minmax(0, ${PICTURE.width}px))`, gap: '10px 12px' };
const tileText = { height: 17, lineHeight: '17px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } as const;
const picture = { position: 'relative', display: 'block', aspectRatio: `${PICTURE.width} / ${PICTURE.height}`, borderRadius: 5 } as const;

interface LookTileProps extends ComponentProps<'button'> {
  label: string;
  /** Tells its picture from the others on the page. */
  pictureName: string;
  look: PosterLook | null;
  isOn: boolean;
}

function LookTile({ label, pictureName, look, isOn, ...button }: LookTileProps) {
  return (
    <PanelButton {...button} aria-pressed={isOn} style={{ ...column(6), ...type(12.5, 600, TEXT) }}>
      <span style={{ ...picture, overflow: 'hidden', background: CHIP, boxShadow: frame(isOn) }}>
        <LookPicture look={look} name={pictureName} />
      </span>
      <span style={tileText}>{label}</span>
    </PanelButton>
  );
}

function SaveTile({ isDone, onClick }: { isDone: boolean; onClick: () => void }) {
  return (
    <PanelButton data-postr-glow-save="" aria-disabled={isDone} onClick={onClick} style={{ ...column(6), ...type(12.5, 600, '#cfc7ff') }}>
      <span style={{ ...picture, display: 'grid', placeItems: 'center', boxSizing: 'border-box', border: '1.5px dashed #5c5491' }}>
        <Plus />
      </span>
      <span style={tileText}>Save as mine</span>
    </PanelButton>
  );
}
