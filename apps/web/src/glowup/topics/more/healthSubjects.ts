/** Two more subjects for health: a molar with its toothbrush, and a stomach. */
import { WHITE, mix, turn } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, stroked } from '../../drawing/svg';
import type { DrawContext, Drawing, Subject } from '../../drawing/types';
import { gaze } from '../health';

// ── Subject: a molar and its toothbrush ──

const TEAL = '#12A594';

/** A lower molar: a wide crown on two roots. */
const MOLAR =
  'M0-65.4C4.4-65.4 8-70 14-70C22.4-70 27.4-62.6 27-52C26.6-41.4 22-34.8 20.6-24C19.4-15 19.2 0 13.2 0C7.4 0 8-9.6 5.6-17C4.4-21 2.4-23 0-23' +
  'C-2.4-23-4.4-21-5.6-17C-8-9.6-7.4 0-13.2 0C-19.2 0-19.4-15-20.6-24C-22-34.8-26.6-41.4-27-52C-27.4-62.6-22.4-70-14-70C-8-70-4.4-65.4 0-65.4Z';
const HANDLE =
  'M-1.2-76H.2Q1.8-76 1.8-74.2C1.8-62 1-52 1.6-43C2.2-35 4.4-30 4.4-22V-4.4Q4.4 0 0 0Q-4.4 0-4.4-4.4V-22C-4.4-31-1.8-36-1.8-44C-1.8-50-2.6-52-2.6-57V-74.6Q-2.6-76-1.2-76Z';
/** Gel along the bristles of the brush that lies down. */
const TOOTHPASTE = 'M-55-19.4C-58.4-22.4-56.4-28.6-51-28C-48.4-27.6-47.4-25.8-45.6-25.6C-43-25.4-41.6-29-37.6-29C-34.4-29-33.2-26.8-30.8-27.4C-29-27.8-28.4-29.6-26-30.4C-25-26-25-19.4-30.6-19.4Z';

/** The brush stands on the end of its handle at (0, 0), bristles to the left. */
function toothbrush(): string {
  const tufts = [-74.6, -70, -65.4, -60.8].map((y, i) => `<rect x="-12.4" y="${y}" width="11" height="4" rx="1.3" fill="${mix(TEAL, WHITE, i % 2 ? 0.5 : 0.78)}"/>`);
  return `<g data-flat="1">${tufts.join('')}</g>${filled(HANDLE, TEAL)}<g data-flat="1">${stroked('M0-24V-7.6', mix(TEAL, WHITE, 0.5), 2.8)}</g>`;
}

const molar = ({ body, line, colors }: DrawContext): string =>
  `${filled(MOLAR, body)}${eyes(0, -46.4, 13, 18.6, gaze(colors))}${smile(-0.4, -34.6, 8, line)}`;

/** Foam where the bristles meet the crown. */
const FOAM = `<g data-flat="1" fill="${WHITE}"><circle cx="14.6" cy="-72.4" r="3"/><circle cx="12.6" cy="-67.6" r="3.6"/><circle cx="14.8" cy="-62" r="3.2"/><circle cx="16.6" cy="-57.2" r="2.4"/></g>`;

const toothStanding: Drawing = {
  outline: [[9.8, -75.6, 30.8, -69.8], [-34.2, -69.8, 34.4, -40.4], [-32, -40.4, 39, -24.4], [-27.8, -24.4, 41.4, 0]],
  draw: (context) => `<g transform="translate(-7 0)">${molar(context)}</g>${FOAM}<g transform="translate(37.4 0) rotate(-7)">${toothbrush()}</g>`,
};

/** The brush lies on the line in front of the molar, ready for use. */
const toothCloseup: Drawing = {
  outline: [[-29, -77.6, 37, -71.2], [-34.6, -71.2, 42.6, -30.8], [-57.6, -30.8, 58, 0]],
  draw: (context) => `<g transform="translate(4 22) scale(1.42)">${molar(context)}</g>`,
  drawFront: () => `<g transform="translate(58 -1) scale(-1.52 1.52) rotate(90)">${toothbrush()}</g>${filled(TOOTHPASTE, '#4FBDE6')}`,
};

// ── Subject: a stomach ──

/** Gullet, stomach and its outlet in one outline, as seen from the front: the large curve lies on the person's left, which is our right. */
const STOMACH =
  'M-7-77C-6.6-66-2.6-60-2.2-51C-1.8-42-1.4-34-8-31C-12-29.2-16-30-21-32V-17.4C-18.6-6-9 0 5 0C25 0 37.4-19 37.4-42C37.4-56.4 31.4-66.4 21.4-66.4C13.6-66.4 8.8-62.6 6.8-57.4C4.6-62 2.8-68 2.6-77Z';
const DUODENUM = 'M-20-32.2C-29-34-37-29-37-18.4V0H-26V-16Q-26-19.6-20-18.2Z';
/** The folds inside, which run along the large curve. */
const FOLDS = 'M27.4-27C24.4-17.4 17.4-11 7.6-9.8M20.8-24.4C18.6-19.8 15-16.6 9.4-15.4M-12.2-19.4C-10.2-14.2-6.6-11.2-2-9.8';

function stomach({ body, line, colors, mirrored }: DrawContext, folds?: string): string {
  const deep = turn(body, 12, -0.1);
  const side = mirrored ? -1 : 1; // the sheet mirrors a subject on its left side: turned beforehand, the organ lies as it does in a person
  const organ = `${filled(DUODENUM, mix(body, WHITE, 0.36))}${filled(STOMACH, body)}
  <g data-flat="1">${folds ? stroked(folds, deep, 2.2) : ''}${stroked('M-20.6-32.6V-17', deep, 4)}${stroked('M-5.4-71q3.8 1.6 7.4 0M-4.2-65.4q3.8 1.6 7.2 0', deep, 1.5)}<ellipse cx="-2.2" cy="-77" rx="4.8" ry="1.7" fill="${deep}"/></g>`;
  return `<g${mirrored ? ' transform="scale(-1 1)"' : ''}>${organ}</g>${eyes(side * 16.6, -45.4, 12.6, 17, gaze(colors))}${smile(side * 16.6 - 0.6, -33.2, 7.6, line)}`;
}

const stomachStanding: Drawing = {
  outline: [[-7.2, -78.8, 7.2, -66.6], [-32.8, -66.6, 32.8, -60], [-37.6, -60, 37.6, 0]],
  draw: (context) => stomach(context, FOLDS),
};

const stomachCloseup: Drawing = {
  outline: [[-10, -80.4, 10, -63], [-46.2, -63, 46.2, -53.6], [-52.6, -53.6, 52.6, 0]],
  draw: (context) => `<g transform="translate(0 30) scale(1.4)">${stomach(context)}</g>`,
};

export const healthSubjects: readonly Subject[] = [
  { name: 'Tooth', coat: { onLight: '#D9EDFA', onDark: '#D9EDFA', closeup: '#B4DAF2' }, standing: toothStanding, closeup: toothCloseup },
  { name: 'Stomach', coat: { onLight: '#B23C74', onDark: '#D8638F', closeup: '#B23C74' }, standing: stomachStanding, closeup: stomachCloseup },
];
