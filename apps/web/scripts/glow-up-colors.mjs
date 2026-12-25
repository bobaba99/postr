/**
 * The color sets that "New colors" makes in the Glow up panel
 * (src/glowup/fresh/colors.ts): a picture to look at, and the lowest contrasts
 * over many sets. It fails when a contrast falls under its limit.
 *
 *   node scripts/glow-up-colors.mjs [--out sets.png] [--sets 24] [--seed 7] [--keep main:#8c1515,chart:#175e54] [--measure 4000]
 *
 * Every set is shown on two small posters, Day over Night, under its six
 * colors. The topics take turns, so the drawings are judged on it too.
 * Exit: 0 all limits kept, 1 one is broken.
 */
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { loadGlowUpCode } from './lib/glowUpCode.mjs';

const args = process.argv.slice(2);
const valueOf = (name, usual) => (args.includes(name) ? args[args.indexOf(name) + 1] : usual);
const out = path.resolve(valueOf('--out', path.join(tmpdir(), 'glow-up-colors.png')));
const kept = Object.fromEntries(valueOf('--keep', '').split(',').filter(Boolean).map((pair) => pair.split(':')));

const { TOPICS, TOPIC_IDS, LANDSCAPE, contrast, drawLook, freshColors, hueDistance, newLook, oklchOf, posterBoxes } = await loadGlowUpCode(
  ['fresh/colors', 'topics', 'drawing/lookLayer', 'drawing/colors', 'drawing/oklch', 'look', '__tests__/posterBoxes'],
);

/** The same throws for the same seed, so that a set can be looked at again. */
function diceOf(seed) {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

/** `count` clicks on New colors, one after another, from a topic's own colors. */
function clicks(count, dice, topic) {
  const sets = [];
  let colors = { ...TOPICS[topic].colors, ...kept, ...(kept.dark ? { night: kept.dark } : {}) };
  for (let i = 0; i < count; i += 1) {
    const last = sets.slice(-5);
    sets.push(freshColors({ colors, kept: Object.keys(kept), seen: last.map((made) => made.colors), taken: last.map(({ name }) => name), dice }));
    colors = sets.at(-1).colors;
  }
  return sets;
}

// ── The numbers ──

const lightness = (color) => oklchOf(color)[0];
const LIMITS = [
  ['words on the banner', 7, ({ main, dark }) => contrast(main, dark), 'main'],
  ['words on white paper', 11, ({ dark }) => contrast(dark, '#ffffff'), 'dark'],
  ['white on Night’s banner', 7, ({ night }) => contrast(night, '#ffffff'), 'dark'],
  ['small details on Night', 3, ({ bright, night }) => contrast(bright, night), 'dark'],
  ['first chart color on white', 4.5, ({ chart }) => contrast(chart, '#ffffff'), 'chart'],
  ['second chart color on white', 3, ({ chart2 }) => contrast(chart2, '#ffffff'), 'chart'],
  ['chart colors apart in lightness', 0.15, ({ chart, chart2 }) => Math.abs(lightness(chart) - lightness(chart2)), 'chart'],
  ['chart colors apart in hue', 65, ({ chart, chart2 }) => hueDistance(oklchOf(chart)[2], oklchOf(chart2)[2]), 'chart'],
];
const total = Number(valueOf('--measure', '4000'));
const measured = TOPIC_IDS.flatMap((topic, i) => clicks(Math.ceil(total / TOPIC_IDS.length), diceOf(100 + i), topic));
console.log(`${measured.length} sets, ${new Set(measured.map(({ name }) => name)).size} names`);
let isBroken = false;
for (const [what, limit, read, which] of LIMITS) {
  const least = Math.min(...measured.map(({ colors }) => read(colors)));
  const isGiven = which in kept; // somebody's own color; words on paper and charts are darkened where they are drawn
  isBroken ||= least < limit && !isGiven;
  console.log(`${least < limit && !isGiven ? 'LOW ' : 'ok  '} ${what.padEnd(34)} at least ${least.toFixed(2)} (limit ${limit}${isGiven ? ', a color that is given' : ''})`);
}

// ── The picture ──

function smallPoster(set, id, topic, place) {
  const look = { ...newLook(id, topic), colorSet: set.name, colors: set.colors, versions: { headingLines: place % 5 } };
  const blocks = posterBoxes(LANDSCAPE);
  const { markup, colors } = drawLook({ look, topics: TOPICS, blocks, sheet: LANDSCAPE, paper: '#ffffff', logoId: 'logo', clipId: `clip-${place}-${id}` });
  const inkOf = { title: colors.title, authors: colors.names, heading: colors.headingWords };
  const words = blocks.flatMap(({ type, lines }) => lines.map(([l, t, r, b]) => `<rect x="${l}" y="${t + 2}" width="${r - l}" height="${(b - t) * 0.6}" rx="2" fill="${inkOf[type] ?? '#9a9aa5'}"/>`)).join('');
  const bars = [60, 76, 48, 70].map((height, i) => `<rect x="${172 + i * 30 + (i > 1 ? 8 : 0)}" y="${190 - height}" width="26" height="${height}" fill="${i % 2 ? colors.chart2 : colors.chart}"/>`).join('');
  return `<svg viewBox="0 0 480 200" width="340" height="142" style="display:block;background:#fff">${markup}${words}${bars}</svg>`;
}

const cells = clicks(Number(valueOf('--sets', '24')), diceOf(Number(valueOf('--seed', '7'))), 'cats').map((set, i) => {
  const topic = TOPIC_IDS[i % TOPIC_IDS.length];
  const stripes = Object.values(set.colors).map((color) => `<i style="flex:1;height:9px;background:${color}"></i>`).join('');
  return `<div><b>${i + 1}. ${set.name}</b><div style="display:flex">${stripes}</div>${smallPoster(set, 'day', topic, i)}${smallPoster(set, 'night', topic, i)}</div>`;
});
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } });
await page.setContent(`<body style="margin:8px;font:13px system-ui;background:#ddd;display:flex;flex-wrap:wrap;gap:12px">${cells.join('')}</body>`);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(out);
process.exit(isBroken ? 1 : 0);
