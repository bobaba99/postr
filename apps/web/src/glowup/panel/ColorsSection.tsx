/** COLORS: whole sets to click, and the three colors a person mixes their own set from, each with a lock for "New colors". */
import { useMemo } from 'react';
import type { MixedColor, PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { MIXED_COLORS } from '../colorSets';
import { useGlowUpStore } from '../glowUpStore';
import { MIXED_COLOR_IDS, pieceName } from '../look';
import { detailsOf } from '../lookDetails';
import { TOPICS } from '../topics';
import { PanelButton } from './PanelButton';
import type { Say } from './PanelMessage';
import { Section } from './Section';
import { Swatches } from './Swatches';
import { chooseColorSet, chooseKept, chooseMixedColor } from './clicks';
import { colorSetName, colorSetsFor, madeSetsFor } from './colorSetList';
import type { ColorSet } from './colorSetList';
import { colorsNow } from './colorsNow';
import { Locked, Unlocked } from './icons';
import { isSameColor } from './isSameColor';
import { TEXT, dot, frame, grid, line, type } from './styles';

interface ColorsSectionProps {
  look: PosterLook;
  /** The color of the mix whose swatches are open. */
  openColor: MixedColor | null;
  onOpenColor: (which: MixedColor | null) => void;
  say: Say;
}

export function ColorsSection({ look, openColor, onOpenColor, say }: ColorsSectionProps) {
  const palette = usePosterStore((state) => state.doc?.palette);
  const madeSets = useGlowUpStore((state) => state.madeSets);
  const sets = useMemo(() => [...colorSetsFor(look.topic, palette), ...madeSetsFor(look, madeSets)], [look, palette, madeSets]);
  const { colors } = detailsOf(look, TOPICS);
  const pickSet = (set: ColorSet) => {
    chooseColorSet(set.id, set.colors);
    onOpenColor(null);
  };
  return (
    <Section label="COLORS" note={colorSetName(look)} gap={9}>
      <div style={grid(5, 8)}>
        {sets.map((set) => (
          <SetButton key={set.id} set={set} isOn={look.colorSet === set.id} onPick={() => pickSet(set)} />
        ))}
      </div>
      <div style={grid(3, 6)}>
        {MIXED_COLOR_IDS.map((which) => (
          <div key={which} className="postr-glow-ink" data-open={openColor === which || undefined} style={{ display: 'flex', height: 32, borderRadius: 7 }}>
            <PanelButton
              aria-expanded={openColor === which}
              onClick={() => onOpenColor(openColor === which ? null : which)}
              style={{ ...line(7), ...type(13, 500, TEXT), flex: 1, minWidth: 0, paddingLeft: 9 }}
            >
              <span style={dot(15, colors[which])} />
              {MIXED_COLORS[which].name}
            </PanelButton>
            <Lock which={which} look={look} say={say} />
          </div>
        ))}
      </div>
      {openColor && <MixedColorSwatches key={openColor} which={openColor} color={colors[openColor]} />}
    </Section>
  );
}

/** Closed for a color that "New colors" leaves as it is. */
function Lock({ which, look, say }: { which: MixedColor; look: PosterLook; say: Say }) {
  const isLocked = look.keptColors.includes(which);
  // Somebody painted the banner or the charts, so this color stays, locked or not.
  const isPainted = colorsNow({ ...look, keptColors: [] }).kept.includes(which);
  const isOn = isLocked || isPainted;
  const stays = which === 'chart'
    ? 'The charts have a color of their own. Change it under Pieces.'
    : `The ${pieceName('banner', look).toLowerCase()} has a color of its own. Change it under Pieces.`;
  return (
    <PanelButton
      title={isPainted ? stays : isLocked ? 'Stays as it is when you make new colors' : 'Keep this color when you make new ones'}
      aria-label={`Keep ${MIXED_COLORS[which].name}`}
      aria-pressed={isOn}
      onClick={() => {
        if (isPainted) say(stays);
        if (isLocked || !isPainted) chooseKept(which);
      }}
      style={{ display: 'grid', placeItems: 'center', width: 27, color: isOn ? '#cfc7ff' : '#85859a' }}
    >
      {isOn ? <Locked /> : <Unlocked />}
    </PanelButton>
  );
}

/** Three stripes, as wide as the colors are important: banner, words, charts. */
function SetButton({ set, isOn, onPick }: { set: ColorSet; isOn: boolean; onPick: () => void }) {
  const { main, dark, chart } = set.onPaper;
  const stripes = [{ share: 5, color: main }, { share: 4, color: dark }, { share: 3, color: chart }];
  return (
    <PanelButton
      title={set.name}
      aria-label={set.name}
      aria-pressed={isOn}
      onClick={onPick}
      style={{ display: 'flex', height: 28, borderRadius: 6, overflow: 'hidden', boxShadow: frame(isOn) }}
    >
      {stripes.map(({ share, color }) => (
        <span key={share} style={{ flex: share, background: color }} />
      ))}
    </PanelButton>
  );
}

function MixedColorSwatches({ which, color }: { which: MixedColor; color: string }) {
  const { name, swatches } = MIXED_COLORS[which];
  const choices = swatches.map((swatch) => ({
    ...swatch,
    isOn: isSameColor(swatch.color, color),
    pick: () => chooseMixedColor(which, swatch.color),
  }));
  return (
    <div className="postr-glow-fade">
      <Swatches label={`${name} color`} choices={choices} color={color} onAnyColor={(any) => chooseMixedColor(which, any, `glow-up-${which}`)} />
    </div>
  );
}
