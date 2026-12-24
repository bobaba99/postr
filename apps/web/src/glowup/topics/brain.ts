/** Brain and mind: a friendly pink brain, awake on two small feet, in front of a lab that measures brains. */
import { WHITE } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { round2 } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, SceneryTones, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';
import { BRAIN_PINK, brainTones, cheek, largeBrain, roundEnded, wholeBrain } from './brainShape';

const COLORS: LookColors = {
  main: '#8FE0D8', dark: '#0F3440', night: '#0F3440', bright: '#FF8FB5', chart: '#0E6E86', chart2: '#A83468',
};

// ── The brain, standing and in Close-up ──

const FEET =
  'M-12.4 0C-16.4 0-16.8-4.6-12.4-6.4C-8.4-7.8-1.6-7.4-1.2-3C-1-1-1.6 0-3.2 0Z' +
  'M5.6 0C2.6 0 1.6-1 1.8-3C2.2-7.4 9-7.8 13-6.4C17.4-4.6 17 0 13 0Z';

/** Chin up, on two small feet. */
function standingBrain(context: DrawContext): string {
  const tones = brainTones(context);
  const cheeks = cheek(-20.4, -28.6, 2.4, tones.cheek) + cheek(6.4, -28.4, 2.8, tones.cheek);
  const gaze = eyes(-7.4, -36, 12.6, 17.8, { pupil: tones.pupil, shade: tones.eyeShade });
  return `<path d="${FEET}" fill="${tones.foot}"/>${wholeBrain(tones)}
  ${cheeks}${gaze}${smile(-9.2, -26.8, 8, tones.line)}`;
}

/** The same brain rises from behind the line. */
function risingBrain(context: DrawContext): string {
  const tones = brainTones(context);
  const cheeks = cheek(-39.4, -11.4, 4.2, tones.cheek) + cheek(20.6, -11.2, 4.6, tones.cheek);
  const gaze = eyes(-10, -20.6, 21.4, 31.4, { pupil: tones.pupil, shade: tones.eyeShade });
  return `${largeBrain(tones)}${cheeks}${gaze}${smile(-11.4, -9, 9.4, tones.line)}`;
}

// ── Heading icon and bottom border ──

const HALF_BRAIN = 'M-.6-4.7C-1.3-5.7-3.1-5.5-3.4-4.1C-5-4.1-5.8-2.5-5.1-1.2C-6.4-.2-6.2 1.8-4.8 2.4C-4.8 4-3.3 5.1-2 4.6C-1.5 5.3-.9 5.2-.6 4.6Z';
const HALF_BRAIN_FOLDS = 'M-3.5-1.9C-2.4-1.9-1.9-1.1-2.2-.1M-4.3 1.3C-3.2 .9-2.3 1.6-2.4 2.8';

/** A brain from the front: two halves with a clear gap and two thick folds each, so it still reads at 5 mm. */
function brainIcon(color: string, hole: string): string {
  const half = `<path d="${HALF_BRAIN}" fill="${color}" stroke="${color}" stroke-width=".5" stroke-linejoin="round"/>${roundEnded(HALF_BRAIN_FOLDS, hole, 1.05)}`;
  return [1, -1].map((side) => `<g transform="scale(${side} 1)">${half}</g>`).join('');
}

/** The six short branches of a nerve cell. The four steep ones are `steep` long, the two on the left `sideways`. */
function branches(steep: number, sideways: number): string {
  const arms: [degrees: number, length: number][] = [
    [62, steep], [118, steep], [152, sideways], [208, sideways], [242, steep], [298, steep],
  ];
  const arm = ([degrees, length]: [number, number]) => {
    const angle = (degrees * Math.PI) / 180;
    return `M0 0L${round2(length * Math.cos(angle))} ${round2(length * Math.sin(angle))}`;
  };
  return arms.map(arm).join('');
}

/** One nerve cell around (0, 0): body with nucleus, branches, and one soft fiber that reaches for the next cell, `step` away. */
function nerveCell(halfHeight: number, steep: number, sideways: number, step: number, color: string): string {
  const fiberEnd = round2(step - sideways - 2.6); // just short of the next cell's branches
  const wave = round2(halfHeight * 1.1);
  const fiber = `M0 0C${round2(step * 0.26)}-${wave} ${round2(step * 0.48)} ${wave} ${fiberEnd} 0`;
  return (
    `${roundEnded(branches(steep, sideways) + fiber, color, 1.2)}<circle cx="${fiberEnd}" cy="0" r="1.2" fill="${color}"/>` +
    `<circle r="${round2(halfHeight * 0.72)}" fill="${color}"/><circle r="${round2(halfHeight * 0.27)}" fill="${WHITE}"/>`
  );
}

/** A row of nerve cells. Where there is room, the row ends in a small brain. */
function nerveCells(context: BorderContext): string {
  const { colors, zone } = context;
  const halfHeight = Math.min(6, zone.thin) / 2;
  const brainRadius = Math.min(8.4, zone.tall / 2);
  const steepSlope = 1.1; // radians, about the 62 degrees of the steep branches: their tips fill the strip's height
  const steep = (halfHeight - 0.6) / Math.sin(steepSlope);
  const sideways = round2(steep * 1.4);

  const rowEnd = zone.right - (brainRadius ? brainRadius * 2 + 3 : 0);
  const count = Math.max(1, Math.round((rowEnd - zone.left) / 40));
  const step = (rowEnd - zone.left) / count;
  const cell = nerveCell(halfHeight, steep, sideways, step, colors.main);
  const middle = round2(zone.bottom - halfHeight);
  const row = Array.from({ length: count }, (_, i) => {
    const x = round2(zone.left + sideways + step * i);
    return `<g transform="translate(${x} ${middle})">${cell}</g>`;
  }).join('');
  if (!brainRadius) return row;

  const tones = brainTones(context);
  const middleOfBrain = `${round2(zone.right - brainRadius)} ${round2(zone.bottom - brainRadius * 0.9)}`;
  const place = `translate(${middleOfBrain}) scale(${round2(brainRadius / 5.9)})`;
  return `${row}<g transform="${place}">${brainIcon(tones.body, tones.fold)}</g>`;
}

// ── The lab behind the title ──

/** One brain wave across the screen, with `count` crests. */
function brainWave(y: number, count: number, color: string): string {
  const height = 1.2;
  const crest = round2(18 / count);
  const path = `M-9 ${y}q${round2(9 / count)} ${-2 * height} ${crest} 0${`t${crest} 0`.repeat(count - 1)}`;
  return roundEnded(path, color, 1.6);
}

/** Brain waves on a rolling stand. */
const waveScreen: SceneryObject = {
  width: 28,
  height: 32,
  draw: ({ rim, deep, lit, warm }) => `<path d="M-1.8-13H1.8V-4H-1.8ZM-9.6-2.2C-9.6-4.4-8.2-5.4-6.2-5.4H6.2C8.2-5.4 9.6-4.4 9.6-2.2Z" fill="${rim}"/><circle cx="-6.8" cy="-1.8" r="1.8" fill="${lit}"/><circle cx="6.8" cy="-1.8" r="1.8" fill="${lit}"/>
    <rect x="-14" y="-32" width="28" height="20.4" rx="3" fill="${rim}"/><rect x="-11.5" y="-29.5" width="23" height="15.4" rx="1.4" fill="${deep}"/>${brainWave(-26.3, 4, lit)}${brainWave(-21.8, 6, warm)}${brainWave(-17.3, 3, lit)}`,
};

/** A brain scanner seen from its left: the ring with its depth behind it, and the bed that takes a patient into it head first. */
const scanner: SceneryObject = {
  width: 24,
  height: 21,
  draw: ({ rim, deep, lit, warm, glint }) => `<path d="M1.4-20.8H6.2A5.6 9.4 0 0 1 6.2-2H1.4A5.6 9.4 0 0 1 1.4-20.8ZM-2.8 0V-1.6Q-2.8-2.8-1.6-2.8H10Q11.2-2.8 11.2-1.6V0Z" fill="${rim}"/><path d="M5.3-18.2H10.1A5.6 9.4 0 0 1 9.4-3.6L10-2.8Q11.2-2.8 11.2-1.6V0H5L3.6-2.8A5.6 9.4 0 0 0 5.3-18.2Z" fill="${deep}"/><ellipse cx="1.2" cy="-11.6" rx="3.3" ry="6.1" fill="${deep}"/>
    <path d="M-10.2-7.4H-6.8V0H-10.2Z" fill="${lit}"/><circle cx="1" cy="-11.8" r="2.1" fill="${warm}"/><path d="M-11.2-9.2C-11.2-11.8-9.8-13-7.8-13H-3.4C-1.9-13-1.2-11.8-1.2-9.2Z" fill="${warm}"/><rect x="-12" y="-9.6" width="16" height="2.6" rx="1.2" fill="${glint}"/>${roundEnded('M1.2-17.7A3.3 6.1 0 0 1 1.2-5.5', lit, 1.3)}`,
};

const DISC = 'M-2.1-5.4a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0Z';
const TRIANGLE = 'M-.5-7.6Q0-8.4 .5-7.6L2.3-4.2Q2.7-3.4 1.8-3.4H-1.8Q-2.7-3.4-2.3-4.2Z';

const card = (x: number, tilt: number, sign: string, signColor: string, { lit }: SceneryTones): string =>
  `<g transform="translate(${x} -.2) rotate(${tilt})"><rect x="-3" y="-10.6" width="6" height="10.6" rx="1.1" fill="${lit}"/><path d="${sign}" fill="${signColor}"/></g>`;

/** A memory game: a disc, a triangle, and the disc again. */
const memoryCards: SceneryObject = {
  width: 20,
  height: 11.2,
  draw: (tones) =>
    card(-6.4, -3, DISC, tones.deep, tones) + card(-0.1, 1, TRIANGLE, tones.warm, tones) + card(6.1, 5, DISC, tones.deep, tones),
};

export const brain: Topic = {
  id: 'brain',
  seed: 'brain',
  colors: COLORS,
  coat: { onLight: BRAIN_PINK, onDark: BRAIN_PINK, closeup: BRAIN_PINK },
  standing: {
    outline: [
      [-32.2, -41.5, 33.7, 0], [-30, -45, 31.2, -41], [-28.1, -54, 30.6, -45],
      [-24, -62, 23.3, -54], [-13.6, -65.8, 11.2, -62],
    ],
    draw: standingBrain,
  },
  closeup: {
    outline: [
      [-60, -21, 58, 0], [-55, -33, 53, -21], [-47.4, -42, 44.4, -33],
      [-33, -47, 28.8, -42], [-20, -50.8, 15, -47],
    ],
    largest: 1.15,
    draw: risingBrain,
  },
  scenery: { far: 'hills', near: 'hills', specks: 'dots', objects: [waveScreen, scanner, memoryCards] },
  headingIcon: brainIcon,
  bottomBorder: nerveCells,
};
