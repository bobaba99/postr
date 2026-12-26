/** The blocks of a poster as small shapes, in the colors they have under a look: words are bars, charts and pictures are simple figures. */
import type { Palette, Styles } from '@postr/shared';
import type { BlockColors } from '../drawing/lookLayer';
import type { BlockBox } from '../drawing/placement';
import { round2 } from '../drawing/svg';
import type { Box } from '../drawing/types';

interface BlockShapesProps {
  blocks: readonly BlockBox[];
  colors: BlockColors;
  palette: Palette;
  styles: Styles;
}

export function BlockShapes({ blocks, ...look }: BlockShapesProps) {
  return blocks.map((block) => <BlockShape key={block.id} block={block} {...look} />);
}

function BlockShape({ block, colors, palette, styles }: Omit<BlockShapesProps, 'blocks'> & { block: BlockBox }) {
  const { type, lines } = block;
  const chart = colors.chart ?? palette.accent;
  if (type === 'chart') return <ChartShape block={block} color={chart} secondColor={colors.chart2 ?? palette.accent2} />;
  if (type === 'image' || type === 'logo') return <PictureShape block={block} color={chart} />;
  if (type === 'title') return <Bars lines={lines} color={colors.title ?? (styles.title.color || palette.primary)} />;
  if (type === 'heading') return <Bars lines={lines} color={colors.headingWords ?? (styles.heading.color || palette.accent)} />;
  if (type !== 'authors') return <Bars lines={lines} color={palette.primary} opacity={0.55} />;
  const [names, affiliations] = splitAuthors(lines);
  return (
    <>
      <Bars lines={names} color={colors.names ?? palette.primary} />
      <Bars lines={affiliations} color={colors.affiliations ?? palette.muted} />
    </>
  );
}

/** Affiliations are set smaller than the names above them. */
function splitAuthors(lines: readonly Box[]): [names: Box[], affiliations: Box[]] {
  const heightOf = ([, top, , bottom]: Box) => bottom - top;
  const nameHeight = Math.max(0, ...lines.map(heightOf));
  const isName = (box: Box) => heightOf(box) > nameHeight * 0.9;
  return [lines.filter(isName), lines.filter((box) => !isName(box))];
}

interface BarsProps {
  lines: readonly Box[];
  color: string;
  opacity?: number;
}

function Bars({ lines, color, opacity }: BarsProps) {
  return [...barPaths(lines)].map(([thickness, path]) => (
    <path key={thickness} d={path} stroke={color} strokeWidth={thickness} strokeLinecap="round" opacity={opacity} />
  ));
}

/** One path for all lines of one height: a poster has hundreds of lines, and every tile draws them. */
function barPaths(lines: readonly Box[]): Map<number, string> {
  const paths = new Map<number, string>();
  for (const [left, top, right, bottom] of lines) {
    const thickness = round2((bottom - top) / 2);
    const start = left + thickness / 2; // the round ends reach out by half the bar's thickness
    const end = Math.max(start, right - thickness / 2);
    paths.set(thickness, `${paths.get(thickness) ?? ''}M${round2(start)} ${round2((top + bottom) / 2)}H${round2(end)}`);
  }
  return paths;
}

/** Three columns, each as a share of the block's height, with the second color in the middle. */
const CHART_COLUMNS = [0.45, 0.9, 0.65];

function ChartShape({ block: { x, y, w, h }, color, secondColor }: { block: BlockBox; color: string; secondColor: string }) {
  const step = w / CHART_COLUMNS.length;
  return CHART_COLUMNS.map((share, index) => (
    <rect
      key={share}
      x={round2(x + step * (index + 0.15))}
      y={round2(y + h * (1 - share))}
      width={round2(step * 0.7)}
      height={round2(h * share)}
      fill={index === 1 ? secondColor : color}
    />
  ));
}

/** A pale box; a figure has two hills in it, so that it reads as a photograph. */
function PictureShape({ block: { type, x, y, w, h }, color }: { block: BlockBox; color: string }) {
  const at = (across: number, down: number) => `${round2(x + w * across)} ${round2(y + h * down)}`;
  return (
    <g fill={color}>
      <rect x={x} y={y} width={w} height={h} opacity={0.25} />
      {type === 'image' && <path d={`M${at(0, 1)}L${at(0.35, 0.4)}L${at(0.6, 0.8)}L${at(0.75, 0.6)}L${at(1, 1)}Z`} opacity={0.6} />}
    </g>
  );
}
