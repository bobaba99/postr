/** COLORS: whole sets to click, and the three colors a person mixes their own set from. */
import { useMemo } from 'react';
import type { PosterLook } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { MIXED_COLORS } from '../colorSets';
import type { MixedColor } from '../colorSets';
import { detailsOf } from '../lookDetails';
import { TOPICS } from '../topics';
import { PanelButton } from './PanelButton';
import { Section } from './Section';
import { Swatches } from './Swatches';
import { chooseColorSet, chooseMixedColor } from './clicks';
import { colorSetName, colorSetsFor } from './colorSetList';
import type { ColorSet } from './colorSetList';
import { isSameColor } from './isSameColor';
import { TEXT, dot, frame, grid, line, type } from './styles';

const MIXED = Object.keys(MIXED_COLORS) as MixedColor[];

interface ColorsSectionProps {
  look: PosterLook;
  /** The color of the mix whose swatches are open. */
  openColor: MixedColor | null;
  onOpenColor: (which: MixedColor | null) => void;
}

export function ColorsSection({ look, openColor, onOpenColor }: ColorsSectionProps) {
  const palette = usePosterStore((state) => state.doc?.palette);
  const sets = useMemo(() => colorSetsFor(look.topic, palette), [look.topic, palette]);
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
        {MIXED.map((which) => (
          <PanelButton
            key={which}
            className="postr-glow-ink"
            aria-expanded={openColor === which}
            onClick={() => onOpenColor(openColor === which ? null : which)}
            style={{ ...line(8), ...type(13, 500, TEXT), height: 32, padding: '0 9px', borderRadius: 7 }}
          >
            <span style={dot(15, colors[which])} />
            {MIXED_COLORS[which].name}
          </PanelButton>
        ))}
      </div>
      {openColor && <MixedColorSwatches key={openColor} which={openColor} color={colors[openColor]} />}
    </Section>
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
