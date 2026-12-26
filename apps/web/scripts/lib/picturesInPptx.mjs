/**
 * The uploaded pictures and the list marks of a sheet beside those of its
 * PowerPoint file, as pixels, for scripts/glow-up-pptx-words.mjs. The sheet is a
 * screenshot, and LibreOffice draws the file, as large as that.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { decodePNG } from './png.mjs';
import { readPptx } from './pptxRead.mjs';

const run = promisify(execFile);

/**
 * Every uploaded picture with its place in poster units and its dots across, or
 * null for a drawing (SVG), which has none of its own. Postr's own mark is no
 * upload, and a paid file leaves it out. Runs in the page.
 */
export function picturesOnSheet() {
  const sheet = document.querySelector('#poster-canvas');
  const shown = sheet.getBoundingClientRect();
  const units = parseFloat(getComputedStyle(sheet).width) / shown.width;
  return [...sheet.querySelectorAll(':scope > :is([data-block-type="image"], [data-block-type="logo"]):not([data-block-id="__postr_ack_mark__"]) img')].map((img) => {
    const { left, top, width, height } = img.getBoundingClientRect();
    const [x, y, w, h] = [left - shown.left, top - shown.top, width, height].map((side) => side * units);
    const { blockType, blockId } = img.closest('[data-block-id]').dataset;
    return { name: `${blockType} ${blockId}`, x, y, w, h, dots: img.src.startsWith('data:image/svg') ? null : img.naturalWidth };
  });
}

/** Both sides as pixels: `sheet` is a screenshot of a poster that is `width` units wide, and the page of `pdf` is drawn as large as that. */
export async function bothSides(sheet, pdf, width) {
  const own = decodePNG(sheet);
  const drawing = pdf.replace(/\.pdf$/, '-drawn');
  await run('pdftoppm', ['-png', '-singlefile', '-scale-to-x', `${own.w}`, '-scale-to-y', `${own.h}`, pdf, drawing]);
  return { sheet: own, file: decodePNG(fs.readFileSync(`${drawing}.png`)), perUnit: own.w / width };
}

const SAME_COLOR = 48; // of 255
const REACH = 2; // pixels: two programs put an edge a pixel apart
const GRID = 40;
const INK = 16; // of 255: the thin ring of an inner list is pale
const isLike = (a, b, within = SAME_COLOR) => a.every((channel, i) => Math.abs(channel - b[i]) <= within);
const upTo = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Which share of a grid of points in this box has a color on the sheet that the file has nowhere near. `isUpsideDown`: beside the same box of the file, turned by half. */
export function shareApart({ sheet, file, perUnit }, { x, y, w, h }, isUpsideDown = false) {
  const middles = upTo(0, GRID - 1).map((i) => (i + 0.5) / GRID);
  const pixel = (right, down) => [(x + w * right) * perUnit, (y + h * down) * perUnit].map(Math.round);
  const isOnPaper = ([px, py]) => px >= REACH && py >= REACH && px < sheet.w - REACH && py < sheet.h - REACH;
  const points = middles.flatMap((down) => middles.map((right) => [right, down])).filter(([right, down]) => isOnPaper(pixel(right, down)) && isOnPaper(pixel(1 - right, 1 - down)));
  const apart = points.filter(([right, down]) => {
    const color = sheet.rgb(...pixel(right, down));
    const [px, py] = isUpsideDown ? pixel(1 - right, 1 - down) : pixel(right, down);
    return !upTo(px - REACH, px + REACH).some((nearX) => upTo(py - REACH, py + REACH).some((nearY) => isLike(color, file.rgb(nearX, nearY))));
  });
  return points.length ? apart.length / points.length : 0;
}

/** Where, in poster units, the ink inside a box begins, or null without any. The ground is the color that most of the box has. */
export function inkBegins(picture, { x, y, w, h }, perUnit) {
  const [left, top] = [x, y].map((from) => Math.max(0, Math.round(from * perUnit)));
  const [right, bottom] = [Math.min(picture.w - 1, Math.round((x + w) * perUnit)), Math.min(picture.h - 1, Math.round((y + h) * perUnit))];
  const columns = upTo(left, right).map((px) => upTo(top, bottom).map((py) => picture.rgb(px, py)));
  const [ground] = [...Map.groupBy(columns.flat(), String).values()].sort((a, b) => b.length - a.length)[0] ?? [];
  const first = columns.findIndex((column) => column.some((color) => !isLike(color, ground, INK)));
  return first < 0 ? null : (left + first) / perUnit;
}

/** For each inch of the poster, as for charts. */
const DOTS = 300;
/** A picture is never larger than this in the file (picturePixels in export/pptx/chartPicture.ts). */
const MOST_DOTS = 4096 ** 2;

/**
 * What is wrong with the dots of a picture in the file, in words, or null. It is the one with the same middle. A JPEG or a
 * GIF is in the file as it came, and a stretched drawing has fewer dots along its longer side.
 */
export function lostDots(pptx, { x, y, w, h, dots }, isHalf) {
  const units = 10 * (isHalf ? 2 : 1); // in an inch of the slide
  const awayFrom = ({ box: [left, top, width, height] }) => Math.hypot((left + width / 2) * units - (x + w / 2), (top + height / 2) * units - (y + h / 2));
  const own = readPptx(fs.readFileSync(pptx)).pics.filter(({ box }) => box).sort((a, b) => awayFrom(a) - awayFrom(b))[0];
  if (!own || awayFrom(own) > 1) return 'is not in the file at its place';
  if (!own.png) return null;
  const [across, down] = [own.box[2], own.box[3]].map((side) => (side * units) / 10); // inches of the poster
  const least = dots ? dots / across : Math.min(DOTS, Math.sqrt(MOST_DOTS / (across * down)));
  const most = Math.max(own.png.w / across, own.png.h / down);
  return most < 0.98 * least ? `has ${Math.round(most)} dots an inch instead of ${Math.round(least)}` : null;
}
