#!/usr/bin/env node
/**
 * glow-up-pptx-check.mjs — a look (Glow up) in a PowerPoint file is made of
 * PowerPoint's own shapes (docs/features/2026-12-24-glow-up-in-powerpoint.md).
 * This draws every look twice, as the poster shows it and as LibreOffice draws
 * the file, and compares the two pictures.
 *
 * CLAIM
 *   ART      a pixel of one picture whose color is nowhere near it in the
 *            other one: in a channel more than 40 of 255 outside of what the
 *            pixels within 2 pixels (1/30 inch on paper) span there, in spots
 *            at least 2 pixels thick, together more than 0.002 % of the slide
 *            (124 pixels: a spot of 1/5 inch)
 *
 * CONTROLS (exit 2 if one fails)
 *   K-size   LibreOffice's page has the slide's size
 *   K-ink    a look paints at least 2 % of the poster: two empty pictures are alike
 *   K-other  two looks of different topics differ by more than 1 % of the slide
 *
 * BLIND SPOTS: PowerPoint and Keynote draw the file in their own way; open one by hand.
 *
 * RUN (from apps/web): node scripts/glow-up-pptx-check.mjs [topic ...]
 *   [--looks day,night,closeup,quiet] [--versions all|0|1|2|3|4] [--out folder] [--keep]
 *   Needs soffice (LibreOffice) and pdftoppm (Poppler). About a second for each look.
 * EXIT 0 no claim observed · 1 a claim observed · 2 a control failed or an error.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const run = promisify(execFile);
const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valueOf = (name, usual) => (args.includes(name) ? args[args.indexOf(name) + 1] : usual);
const named = args.filter((arg, i) => !arg.startsWith('--') && !(args[i - 1]?.startsWith('--') && args[i - 1] !== '--keep'));
const looks = valueOf('--looks', 'day,night,closeup,quiet').split(',');
const OUT = path.resolve(valueOf('--out', fs.mkdtempSync(path.join(tmpdir(), 'glow-up-pptx-'))));
const WIDTH = 2880; // 60 pixels an inch
const HEIGHT = 2160;
const FAR = 40;
const NEAR = 2;
const MOST = 0.00002;

async function loadCode() {
  const file = path.join(OUT, 'code.mjs');
  const parts = ['glowup/topics', 'glowup/drawing/lookLayer', 'glowup/drawing/versions', 'glowup/look', 'glowup/__tests__/posterBoxes', 'export/pptx/writer'];
  await build({
    stdin: { contents: parts.map((part) => `export * from './src/${part}';`).join('\n'), resolveDir: WEB, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile: file, alias: { '@': path.join(WEB, 'src') }, logLevel: 'error',
    // made up: nothing here talks to the database
    define: { 'import.meta.env': JSON.stringify({ VITE_SUPABASE_URL: 'https://placeholder.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder' }) },
  });
  return import(pathToFileURL(file).href);
}

fs.mkdirSync(path.join(OUT, 'pptx'), { recursive: true });
const code = await loadCode();
const { TOPICS, TOPIC_IDS, LANDSCAPE, drawLook, newLook, posterBoxes, versionsOf, exportPosterPptx } = code;
const topics = named.length ? named : TOPIC_IDS;
const PIECES = ['drawing', 'scenery', 'headingLines', 'headingIcons', 'bottomBorder'];

/** An empty poster: LibreOffice breaks words its own way, and here only the look counts. */
const doc = {
  version: 1, widthIn: 48, heightIn: 36, blocks: [], authors: [], institutions: [], references: [], fontFamily: 'Source Sans 3',
  palette: { bg: '#ffffff', primary: '#1a1a26', accent: '#0f4c75', accent2: '#bbe1fa', muted: '#6b7280', headerBg: '#0f4c75', headerFg: '#ffffff' },
  styles: Object.fromEntries(['title', 'authors', 'heading', 'body'].map((name) => [name, { size: 10, weight: 400, italic: false, lineHeight: 1.2, color: null, highlight: null }])),
  headingStyle: { border: 'bottom', fill: false, align: 'left' },
};

const cases = [];
for (const topic of topics) {
  if (!TOPICS[topic]) {
    console.error(`No topic "${topic}"`);
    process.exit(2);
  }
  const last = Math.max(...PIECES.map((piece) => versionsOf(TOPICS[topic], piece)));
  const wanted = valueOf('--versions', 'all');
  for (let version = 0; version < last; version += 1) {
    if (wanted !== 'all' && Number(wanted) !== version) continue;
    for (const id of looks) {
      const versions = Object.fromEntries(PIECES.map((piece) => [piece, Math.min(version, versionsOf(TOPICS[topic], piece) - 1)]));
      const look = { ...newLook(id, topic), versions, drawingSide: version % 2 ? 'left' : 'right' };
      const { markup, colors } = drawLook({ look, topics: TOPICS, blocks: posterBoxes(LANDSCAPE, { titleWidth: 210 }), sheet: LANDSCAPE, paper: '#ffffff', logoId: 'logo', clipId: 'clip' });
      cases.push({ name: `${topic}-${id}-${version}`, markup, look, colors });
    }
  }
}
const started = Date.now();
let bytes = 0;
let slowest = 0;
for (const { name, markup, look, colors } of cases) {
  const before = performance.now();
  const file = await exportPosterPptx(doc, { attribution: { paidPlan: true }, look: { look, markup, colors } });
  slowest = Math.max(slowest, performance.now() - before);
  bytes = Math.max(bytes, file.bytes.length);
  fs.writeFileSync(path.join(OUT, 'pptx', `${name}.pptx`), file.bytes);
}
console.log(`${cases.length} files in ${((Date.now() - started) / 1000).toFixed(1)} s, the slowest ${Math.round(slowest)} ms, the largest ${Math.round(bytes / 1024)} KB`);

// LibreOffice takes many files at once; three of it side by side, each with a profile of its own
const PARTS = Math.min(3, cases.length);
await Promise.all(Array.from({ length: PARTS }, async (_, part) => {
  const mine = cases.filter((_case, i) => i % PARTS === part).map(({ name }) => path.join(OUT, 'pptx', `${name}.pptx`));
  await run('soffice', [`-env:UserInstallation=${pathToFileURL(path.join(OUT, `profile-${part}`)).href}`, '--headless', '--convert-to', 'pdf', '--outdir', path.join(OUT, 'pdf'), ...mine], { timeout: 600000, maxBuffer: 1e8 });
  for (const file of mine) {
    const name = path.basename(file, '.pptx');
    await run('pdftoppm', ['-png', '-singlefile', '-scale-to-x', String(WIDTH), '-scale-to-y', String(HEIGHT), path.join(OUT, 'pdf', `${name}.pdf`), path.join(OUT, 'pdf', name)]);
  }
}));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
/** Shares of pixels: painted, and with no like color near them in the other picture. */
const compare = (a, b) => page.evaluate(async ([first, second, far, near]) => {
  const pixels = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return { width: canvas.width, height: canvas.height, data: context.getImageData(0, 0, canvas.width, canvas.height).data };
  };
  const [p, q] = [await pixels(first), await pixels(second)];
  if (p.width !== q.width || p.height !== q.height) return { size: `${p.width} × ${p.height} and ${q.width} × ${q.height}` };
  const { width, height } = p;
  const isLonely = (one, other, x, y) => {
    const at = 4 * (y * width + x);
    const channels = [0, 1, 2];
    if (channels.every((c) => Math.abs(one[at + c] - other[at + c]) <= far)) return false; // nearly every pixel
    const [least, most] = [[255, 255, 255], [0, 0, 0]];
    for (let ny = Math.max(0, y - near); ny <= Math.min(height - 1, y + near); ny += 1) {
      for (let nx = Math.max(0, x - near); nx <= Math.min(width - 1, x + near); nx += 1) {
        for (const c of channels) {
          const value = other[4 * (ny * width + nx) + c];
          least[c] = Math.min(least[c], value);
          most[c] = Math.max(most[c], value);
        }
      }
    }
    return channels.some((c) => one[at + c] < least[c] - far || one[at + c] > most[c] + far);
  };
  let ink = 0;
  const isAlone = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const at = 4 * (y * width + x);
    if (p.data[at] + p.data[at + 1] + p.data[at + 2] < 740) ink += 1;
    if (isLonely(p.data, q.data, x, y) || isLonely(q.data, p.data, x, y)) isAlone[y * width + x] = 1;
  }
  // A spot is at least two pixels thick. Where many shapes end on one edge, LibreOffice blends them all in one row of pixels.
  const isSpot = (x, y) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([dx, dy]) =>
    [[0, 0], [1, 0], [0, 1], [1, 1]].every(([ex, ey]) => isAlone[(y + dy + ey) * width + x + dx + ex]));
  let lonely = 0;
  let where = '';
  isAlone.forEach((alone, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    if (!alone || !isSpot(x, y)) return;
    lonely += 1;
    where ||= `${((x / width) * 480).toFixed(1)}, ${((y / height) * 360).toFixed(1)}`;
  });
  return { ink: ink / (width * height), lonely: lonely / (width * height), where };
}, [a, b, FAR, NEAR]);
const dataUri = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;

const seen = [];
const failed = [];
let worst = 0;
const shots = new Map();
for (const { name, markup } of cases) {
  await page.setContent(`<style>body{margin:0;background:#fff}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="${WIDTH}" height="${HEIGHT}">${markup}</svg>`);
  const poster = path.join(OUT, 'pdf', `${name}-poster.png`);
  await page.screenshot({ path: poster });
  shots.set(name, dataUri(poster));
  const slide = path.join(OUT, 'pdf', `${name}.png`);
  if (!fs.existsSync(slide)) {
    failed.push(`${name}: LibreOffice made no page`);
    continue;
  }
  const result = await compare(shots.get(name), dataUri(slide));
  if (result.size) failed.push(`K-size ${name}: ${result.size}`);
  else {
    if (result.ink < 0.02) failed.push(`K-ink ${name}: ${(result.ink * 100).toFixed(2)} % painted`);
    worst = Math.max(worst, result.lonely);
    if (result.lonely > MOST) seen.push(`${name}: ${(result.lonely * 100).toFixed(3)} % of the slide, first at ${result.where}`);
  }
}
const [firstCase, otherCase] = [cases[0], cases.find(({ look }) => look.topic !== cases[0].look.topic)];
if (otherCase) {
  const { lonely } = await compare(shots.get(firstCase.name), shots.get(otherCase.name));
  if (!(lonely > 0.01)) failed.push(`K-other: ${firstCase.name} and ${otherCase.name} differ by ${lonely}`);
}
await browser.close();

console.log(`[${seen.length ? 'OBSERVED' : 'not observed'} ART] ${seen.length} of ${cases.length}; the worst differs on ${(worst * 100).toFixed(4)} % of the slide`);
for (const line of seen.slice(0, 40)) console.log(`  ${line}`);
for (const line of failed.slice(0, 20)) console.log(`CONTROL ${line}`);
if (args.includes('--keep') || args.includes('--out')) console.log(`Files: ${OUT}`);
else fs.rmSync(OUT, { recursive: true, force: true });
process.exit(failed.length ? 2 : seen.length ? 1 : 0);
