/**
 * Pictures of every drawing of a Glow up topic, to look at them: nothing here
 * passes or fails. (What every drawing has to keep to is tested in
 * src/glowup/__tests__/drawings.test.ts.)
 *
 *   node scripts/glow-up-drawings.mjs <topic ...|all> [--out folder] [--only subjects,posters,small,scenery,mixes]
 *
 * For each topic it writes into the folder:
 *   <topic>-subjects.png    each subject on Day's and Night's banner and in Close-up, large
 *   <topic>-poster-N.png    version N of everything on a 48 x 36 inch poster: Day, Night (drawing on the left), Close-up
 *   <topic>-small.png       the heading icons, large and as small as on paper, and the bottom borders
 *   <topic>-scenery.png     the objects of each scenery on Day's and Night's colors
 *   <topic>-mixes.png       every subject with every scenery, as "New graphics" throws them together
 */
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { loadGlowUpCode } from './lib/glowUpCode.mjs';

const args = process.argv.slice(2);
const valueOf = (name, usual) => (args.includes(name) ? args[args.indexOf(name) + 1] : usual);
const out = path.resolve(valueOf('--out', path.join(tmpdir(), 'glow-up-drawings')));
const only = valueOf('--only', 'subjects,posters,small,scenery,mixes').split(',');
const names = args.filter((arg, i) => !arg.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!names.length) {
  console.error('Name a topic, for example: node scripts/glow-up-drawings.mjs cats');
  process.exit(2);
}

const code = await loadGlowUpCode(['topics', 'drawing/lookLayer', 'drawing/versions', 'drawing/scheme', 'drawing/colors', 'drawing/light', 'look', '__tests__/posterBoxes']);
const { TOPICS, TOPIC_IDS, LANDSCAPE, WHITE, drawLook, newLook, posterBoxes, versionOf, versionsOf, schemeFor, subjectColors, paperColors, relight, shadingFor } = code;
const topics = names.includes('all') ? TOPIC_IDS : names;
let clips = 0;

const svg = (inner, [x, y, w, h], width, background = 'none') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${width}" height="${(width * h) / w}" style="display:block;background:${background};flex:none">${inner}</svg>`;
const label = (text) => `<p>${text}</p>`;
const row = (...cells) => `<div class="row">${cells.join('')}</div>`;
const every = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');

/** What a look's colors are for a topic that nobody changed. */
function schemeOf(topic, style) {
  const colors = paperColors(topic.colors);
  return { colors, scheme: schemeFor({ colors, style, own: {}, hasBanner: true, hasScenery: true }) };
}

/** One subject by itself, standing on the line, at 5 px a unit. */
function subjectCell(topic, style) {
  const { colors, scheme } = schemeOf(topic, style);
  const drawing = style === 'closeup' ? topic.closeup : topic.standing;
  const context = {
    ...subjectColors(topic, colors, style, scheme.banner, undefined), colors, banner: scheme.banner,
    behind: scheme.scenery?.glow[2] ?? scheme.banner ?? WHITE, scale: 1, mirrored: false, reach: 40, hang: 20,
  };
  const lit = (markup) => relight(markup, shadingFor(colors), { smallestArea: 40 });
  const top = Math.min(...drawing.outline.map((box) => box[1]));
  const half = Math.max(48, ...drawing.outline.flatMap((box) => [-box[0], box[2]])) + 4;
  const ground = scheme.banner ? `<rect x="${-half}" y="${top - 8}" width="${2 * half}" height="${8 - top}" fill="${context.behind}"/>` : '';
  const line = scheme.banner ? '' : `<rect x="${-half}" y="-.9" width="${2 * half}" height="1.8" fill="${colors.dark}"/>`;
  const boxes = drawing.outline.map(([l, t, r, b]) => `<rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" fill="none" stroke="#ff00cc" stroke-width=".25" stroke-dasharray="1 1"/>`).join('');
  const clip = `cut${(clips += 1)}`;
  const body = lit(drawing.draw(context));
  const cut = style === 'closeup' ? `<clipPath id="${clip}"><rect x="-200" y="-200" width="400" height="200"/></clipPath><g clip-path="url(#${clip})">${body}</g>` : body;
  const front = drawing.drawFront ? lit(drawing.drawFront(context)) : '';
  return `<div>${label(`${style}`)}${svg(ground + line + cut + front + boxes, [-half, top - 8, 2 * half, 34 - top], 500, '#ffffff')}</div>`;
}

const subjects = (topic) => every(versionsOf(topic, 'drawing'), (v) => {
  const shown = versionOf(topic, 'drawing', v);
  return `<h2>${topic.id} subject ${v}${v ? `: ${topic.more.subjects[v - 1].name}` : ' (first)'}</h2>${row(...['day', 'night', 'closeup'].map((style) => subjectCell(shown, style)))}`;
});

/** The markup of a dressed poster, with bars in place of its words. */
function dressed(topic, versions, id, side) {
  const clipId = `clip${(clips += 1)}`;
  const look = { ...newLook(id, topic.id), versions, drawingSide: side };
  const blocks = posterBoxes(LANDSCAPE, { titleWidth: 210 });
  const { markup, colors } = drawLook({ look, topics: TOPICS, blocks, sheet: LANDSCAPE, paper: '#ffffff', logoId: 'logo', clipId });
  const words = blocks.map(({ type, lines }) => lines.map(([l, t, r, b]) => {
    const fill = type === 'title' ? colors.title : type === 'authors' ? colors.names : type === 'heading' ? colors.headingWords : '#c9ccd4';
    return `<rect x="${l}" y="${t + (b - t) * 0.2}" width="${r - l}" height="${(b - t) * 0.6}" rx="1" fill="${fill ?? '#333'}" opacity="${type === 'text' ? 0.6 : 0.85}"/>`;
  }).join('')).join('');
  return { all: markup + words, clipId };
}

/** A whole poster's header, one row of headings and its lower edge. */
function posterStrip(topic, version, id, side) {
  const versions = Object.fromEntries(['drawing', 'scenery', 'headingIcons', 'bottomBorder'].map((piece) => [piece, Math.min(version, versionsOf(topic, piece) - 1)]));
  const { all, clipId } = dressed(topic, versions, id, side);
  return `${label(`${id}, drawing ${side}`)}${svg(all, [0, 0, 480, 112], 1060, '#fff')}${svg(all.replaceAll(clipId, `${clipId}b`), [0, 332, 480, 28], 1060, '#fff')}`;
}

const poster = (topic, version) =>
  `<h2>${topic.id}, version ${version} of everything</h2>${posterStrip(topic, version, 'day', 'right')}${posterStrip(topic, version, 'night', 'left')}${posterStrip(topic, version, 'closeup', 'right')}`;

function small(topic) {
  const day = schemeOf(topic, 'day').scheme;
  const night = schemeOf(topic, 'night').scheme;
  const close = schemeOf(topic, 'closeup').scheme;
  const icon = (shown, { iconCircle, icon: color }, width) =>
    svg(iconCircle ? `<circle r="10" fill="${iconCircle}"/><g transform="scale(1.07)">${shown.headingIcon(color, iconCircle)}</g>` : `<g transform="scale(1.45)">${shown.headingIcon(color, WHITE)}</g>`, [-11, -11, 22, 22], width, '#fff');
  const icons = every(versionsOf(topic, 'headingIcons'), (v) => {
    const shown = versionOf(topic, 'headingIcons', v);
    return row(`<b>icon ${v}</b>`, ...[day, night, close].flatMap((scheme) => [icon(shown, scheme, 150), icon(shown, scheme, 24)]));
  });
  const colors = paperColors(topic.colors);
  const context = { ...subjectColors(topic, colors, 'day', day.banner, undefined), colors, banner: day.banner };
  const borders = every(versionsOf(topic, 'bottomBorder'), (v) => {
    const shown = versionOf(topic, 'bottomBorder', v);
    const roomy = { left: 10, right: 451, bottom: 356.8, thin: 6, tall: 18, objectLeft: 421 };
    const narrow = { ...roomy, thin: 4.6, tall: 0 };
    const draw = (zone) => svg(relight(shown.bottomBorder({ ...context, zone }), shadingFor(colors), { smallestArea: 26 }), [0, 334, 480, 26], 1400, '#fff');
    return `${label(`border ${v}: with room for its object, and thin`)}${draw(roomy)}${draw(narrow)}`;
  });
  return `<h2>${topic.id}: heading icons (large, and about as small as on paper seen from two meters)</h2>${icons}<h2>${topic.id}: bottom borders</h2>${borders}`;
}

function scenery(topic) {
  return every(versionsOf(topic, 'scenery'), (v) => {
    const { scenery: shown } = versionOf(topic, 'scenery', v);
    const cells = ['day', 'night'].flatMap((style) => {
      const { scenery: tones, banner } = schemeOf(topic, style).scheme;
      const full = { ...tones, banner, dark: topic.colors.dark };
      return [...shown.objects, ...(shown.inTheAir ? [shown.inTheAir] : [])].map((object) =>
        `<div>${label(`${style}: ${object.width} x ${object.height}`)}${svg(
          `<rect x="${-object.width / 2 - 3}" y="0" width="${object.width + 6}" height="3" fill="${full.near}"/>${object.draw(full)}<rect x="${-object.width / 2}" y="${-object.height}" width="${object.width}" height="${object.height}" fill="none" stroke="#ff00cc" stroke-width=".15" stroke-dasharray=".6 .6"/>`,
          [-object.width / 2 - 3, -object.height - 3, object.width + 6, object.height + 6], 175, banner)}</div>`);
    });
    return `<h2>${topic.id} scenery ${v}: ${shown.far} / ${shown.near}, ${shown.specks}</h2>${row(...cells)}`;
  });
}

/** The two ends of a banner: what stands on the hills on the left, and the subject on the right. */
function ends(topic, versions, id) {
  const { all, clipId } = dressed(topic, versions, id, 'right');
  return `<div style="display:flex">${svg(all, [0, 0, 135, 84], 216, '#fff')}${svg(all.replaceAll(clipId, `${clipId}b`), [365, 0, 115, 84], 184, '#fff')}</div>`;
}

const mixes = (topic) => every(versionsOf(topic, 'scenery'), (scene) => ['day', 'night'].map((id) =>
  row(...Array.from({ length: versionsOf(topic, 'drawing') }, (_, drawing) => ends(topic, { drawing, scenery: scene }, id)))).join(''));

const STYLE = '<style>body{margin:0;padding:14px;font:15px system-ui;background:#e9ebf0;color:#222;width:max-content}h2{font-size:17px;margin:12px 0 6px}p{margin:6px 0 3px;color:#555}.row{display:flex;gap:10px;align-items:end;margin-bottom:8px}</style>';

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1560, height: 900 }, deviceScaleFactor: 1 });
  const shoot = async (name, html) => {
    await page.setContent(`<!doctype html>${STYLE}<body>${html}</body>`);
    const file = path.join(out, `${name}.png`);
    await (await page.$('body')).screenshot({ path: file });
    console.log(file);
  };
  for (const id of topics) {
    const topic = TOPICS[id];
    if (!topic) throw new Error(`No topic "${id}". There are: ${TOPIC_IDS.join(', ')}`);
    if (only.includes('subjects')) await shoot(`${id}-subjects`, subjects(topic));
    if (only.includes('posters')) {
      const last = Math.max(...['drawing', 'scenery', 'headingIcons', 'bottomBorder'].map((piece) => versionsOf(topic, piece)));
      for (let version = 0; version < last; version += 1) await shoot(`${id}-poster-${version}`, poster(topic, version));
    }
    if (only.includes('small')) await shoot(`${id}-small`, small(topic));
    if (only.includes('scenery')) await shoot(`${id}-scenery`, scenery(topic));
    if (only.includes('mixes')) await shoot(`${id}-mixes`, `<h2>${id}</h2>${mixes(topic)}`);
  }
} finally {
  await browser.close();
}

