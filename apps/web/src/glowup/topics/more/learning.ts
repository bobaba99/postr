/** More drawings for the topic `learning`: an owl on graduation day and a pencil at the drawing board. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { learningSubjects } from './learningSubjects';

// ── The owl ──

const GOLD = '#FFB13D';

/** A graduation cap; (0, 0) is the middle of its board. */
function cap(color: string, colors: LookColors): string {
  const board = 'M0-7.6L20.8-.7Q22 0 20.8 .7L1.2 7.2Q0 7.6-1.2 7.2L-20.8 .7Q-22 0-20.8-.7Z';
  return `<path d="M-11.8 1V9C-7 12.4 7 12.4 11.8 9V1Z" fill="${mix(color, colors.main, 0.2)}" data-flat="1"/><path d="${board}" fill="${color}"/>
  <g data-flat="1">${stroked('M0 0L17.4 1.6Q18.8 1.8 18.8 3.4V9', GOLD, 1.2)}<path d="M17.4 8.4H20.2L21.2 15.4Q18.8 16.6 16.4 15.4Z" fill="${GOLD}"/><ellipse rx="1.7" ry="1.1" fill="${GOLD}"/></g>`;
}

const OWL =
  'M-22.6-59.4Q-22-62.6-19-61.4C-13-58.8-7-56 0-56S13-58.8 19-61.4Q22-62.6 22.6-59.4C23.4-55 23-49 21.8-44' +
  'C24.8-36 25-24 21-14C17.4-5.4 9-1.8 0-1.8S-17.4-5.4-21-14C-25-24-24.8-36-21.8-44C-23-49-23.4-55-22.6-59.4Z';

const WING = 'M-21.6-37C-16.6-34.4-13-28.6-12.4-22C-11.8-15.6-14-9.6-18-6.2C-19-5.4-20.2-5.8-20.8-6.8C-25.4-14.6-27.6-25-25.4-33.6C-24.8-36.2-23.4-37.8-21.6-37Z';

const paleFront = (body: string) => mix(body, WHITE, 0.72);

/** The owl without wings and feet; (0, 0) is on the ledge under its middle. */
function owlFront({ body, colors, onDark }: DrawContext, belly = ''): string {
  const pale = paleFront(body);
  return `<path d="${OWL}" fill="${body}"/>${belly}
  <g data-flat="1"><circle cx="-9.8" cy="-42.4" r="11.4" fill="${pale}"/><circle cx="8.2" cy="-42.4" r="11.4" fill="${pale}"/>${eyes(-0.8, -41.2, 15.4, 18, { pupil: colors.dark })}
  <path d="M-4-38.6C-2.6-40.4 1-40.4 2.4-38.6C2.2-35 .8-32-.8-30.6C-2.4-32-3.8-35-4-38.6Z" fill="${GOLD}"/></g>
  <g transform="translate(1 -65) rotate(5)">${cap(onDark ? colors.main : colors.dark, colors)}</g>`;
}

const wingColor = ({ body, colors }: DrawContext) => mix(body, colors.dark, 0.2);

/** Owls hold on with two toes in front. */
function standingOwl(context: DrawContext): string {
  const toes = [-11.4, -6.4, 6.4, 11.4].map((x) => `<ellipse cx="${x}" cy="-2" rx="2.5" ry="2"/>`).join('');
  const wing = filled(WING, wingColor(context));
  const streaks = stroked('M-7.6-22.4V-20M0-22.4V-20M7.6-22.4V-20M-3.8-16V-13.6M3.8-16V-13.6M0-9.8V-8.4', context.body, 2);
  const belly = `<path data-flat="1" d="M0-28C8-28 13-24 13-17.4C13-9.6 7.6-4.6 0-4.6S-13-9.6-13-17.4C-13-24-8-28 0-28Z" fill="${paleFront(context.body)}"/>${streaks}`;
  return `<g data-flat="1" fill="${GOLD}">${toes}</g>${owlFront(context, belly)}${wing}<g transform="scale(-1 1)">${wing}</g>`;
}

const LARGE_WING =
  'M-38-34C-47-32-54-20-54-6C-54 1-52.6 6-49 6C-46.6 6-45 4.4-44.6 2.4C-43.8 5.4-41.8 7.4-39 7.4C-36.2 7.4-34.4 5.6-33.8 2.8C-32.8 5-31 6-29 6C-26 6-24.4 3.4-24.6-.6C-25-14-29-28-38-34Z';

const largeOwl = (context: DrawContext) => `<g transform="translate(0 36) scale(1.7)">${owlFront(context)}</g>`;

/** Its wing tips rest on the line. */
function largeWings(context: DrawContext): string {
  const wing = filled(LARGE_WING, wingColor(context));
  return `${wing}<g transform="scale(-1 1)">${wing}</g>`;
}

const owl: Subject = {
  name: 'Wise owl',
  coat: { onLight: 'bright', onDark: '#5E9BE0', closeup: 'bright' },
  standing: { outline: [[-9, -72.7, 7.7, -70], [-20.6, -70, 16.9, -66], [-23, -66, 23, -40], [-26.5, -40, 26.5, -10], [-23, -10, 23, 0]], draw: standingOwl },
  closeup: {
    outline: [[-23.8, -87.5, 17.6, -81], [-34.6, -81, 31.6, -75], [-39.2, -75, 39.2, -34], [-48.5, -34, 48.5, -26], [-54, -26, 54, 0]],
    draw: largeOwl,
    drawFront: largeWings,
  },
};

// ── The pencil ──

const TIN = '#C4CBD6';
const [PINE, PINE_SHADE] = ['#F6CB94', '#E0B17F'];
const [RUBBER, RUBBER_SHADE] = ['#F0808F', '#D9606F'];

/** A pencil that stands on its tip at (0, 0), 28 wide and 76 high. */
function pencil({ body, colors }: DrawContext, lead: string): string {
  const [lit, shaded] = shadingFor(colors)(body);
  return `<g data-flat="1"><path d="M-1.4-3L-14-28.4H14L1.4-3Z" fill="${PINE}"/><path d="M.6-3H1.4L14-28.4H7Z" fill="${PINE_SHADE}"/><path d="M-3.7-7.6L-1.2-1.6Q0 .6 1.2-1.6L3.7-7.6Q0-5.6-3.7-7.6Z" fill="${lead}"/>
  <path d="M-14-28Q-10.6-23-7-28Q0-20.6 7-28Q10.6-23 14-28V-60H-14Z" fill="${body}"/><path d="M-14-28Q-10.6-23-7-28V-60H-14Z" fill="${lit ?? body}"/><path d="M7-28Q10.6-23 14-28V-60H7Z" fill="${shaded ?? body}"/>
  <path d="M-13-67H13V-71Q13-75.6 8.4-75.6H-8.4Q-13-75.6-13-71Z" fill="${RUBBER}"/><path d="M6-67H13V-71Q13-75.6 8.4-75.6H4Q6-74 6-71Z" fill="${RUBBER_SHADE}"/>
  <rect x="-14.4" y="-67.4" width="28.8" height="8" rx="1" fill="${TIN}"/><path d="M-14.4-65.2H14.4V-64H-14.4ZM-14.4-62.4H14.4V-61.2H-14.4Z" fill="${mix(TIN, colors.dark, 0.3)}"/></g>`;
}

/** It stands on its tip and has just drawn a line. */
function standingPencil(context: DrawContext): string {
  const { colors, line, onDark } = context;
  const lead = onDark ? mix(colors.main, WHITE, 0.6) : colors.dark;
  return `<g data-flat="1">${stroked('M-47-2C-43-7.4-39.4-7.4-36.4-4S-30-.8-26.6-3.4S-20-1.2-12-1.2', lead, 2)}</g><g transform="translate(-11.6 -.6) rotate(15)">${pencil(context, lead)}${eyes(-0.6, -46, 10.8, 14, { pupil: colors.dark })}${smile(-0.6, -35.6, 6.6, line)}</g>`;
}

/** Leaning far back, it draws the line under the title. */
function largePencil(context: DrawContext): string {
  const { colors, line } = context;
  return `<g transform="translate(-44 -.4) rotate(48) scale(1.5)">${pencil(context, colors.dark)}</g><g transform="translate(5 -44.4) rotate(22)">${eyes(0, 0, 17, 22.4, { pupil: colors.dark })}${smile(0, 15.6, 10.4, line)}</g>`;
}

const pencilSubject: Subject = {
  name: 'Busy pencil',
  coat: { onLight: 'bright', onDark: '#FFC145', closeup: '#FFB52E' },
  standing: {
    outline: [[-5.6, -76.3, 10.4, -73], [-11.9, -73, 19.7, -54], [-15.9, -54, 17.4, -39], [-18, -39, 13.4, -18], [-15, -18, 3.7, -8], [-48.1, -8, -5.1, 0]],
    draw: standingPencil,
  },
  closeup: {
    outline: [[6.4, -88.5, 42.6, -74], [-15.8, -74, 51, -54], [-29.4, -54, 45, -37], [-35, -37, 28, -23], [-40.8, -23, 12.6, -9], [-43.8, -9, -13.6, 0]],
    draw: largePencil,
  },
};

// ── The land on graduation day: a campus ──

const campusHall: SceneryObject = {
  width: 31,
  height: 29,
  draw: ({ near, deep, rim, lit, glint, warm }) => {
    const columns = (from: number, to: number) => [-11, -4.4, 4.4, 11].map((x) => `M${round2(x + from)}-17H${round2(x + to)}V-4.4H${round2(x + from)}Z`).join('');
    return `<rect x="-12.4" y="-17" width="24.8" height="13" fill="${deep}"/><path d="M-2.4-4.4V-10.4A2.4 2.4 0 0 1 2.4-10.4V-4.4Z" fill="${warm}"/>${filled(columns(-1.6, 1.6), lit)}${filled(columns(0.5, 1.6), rim)}
    <path d="M-15.4 0V-2.2H-13.8V-4.4H13.8V-2.2H15.4V0Z" fill="${lit}"/><rect x="-13.8" y="-19.6" width="27.6" height="2.8" fill="${rim}"/><path d="M-15-19.4L-.6-28.6Q0-29 .6-28.6L15-19.4Z" fill="${glint}"/><path d="M-9-20.8L0-26.4L9-20.8Z" fill="${near}"/>`;
  },
};

/** A bell curve on the blackboard: it is the same in a mirror. */
const blackboard: SceneryObject = {
  width: 25,
  height: 22,
  draw: ({ near, deep, rim, lit, glint, warm }) =>
    `<path d="M-7.9-7H-5.7L-7.9 0H-10.1ZM7.9-7H5.7L7.9 0H10.1Z" fill="${rim}"/><rect x="-12" y="-22" width="24" height="16.4" rx="1.4" fill="${lit}"/><rect x="-10.2" y="-20.2" width="20.4" height="12.8" fill="${deep}"/><path d="M4.6-20.2H10.2V-7.4H1.6Z" fill="${near}"/>
    ${stroked('M0-17.4V-9.6', warm, 1.2, 'butt')}${stroked('M-8-10C-3.4-10-3.4-18 0-18S3.4-10 8-10', glint, 1.3)}<rect x="-12.5" y="-6.6" width="25" height="2" rx="1" fill="${glint}"/>`,
};

const inkAndQuill: SceneryObject = {
  width: 13,
  height: 16,
  draw: ({ deep, rim, lit, glint, warm }) =>
    `${stroked('M-1-6.4C-.2-9.4 1.6-12.2 4.4-14.4', lit, 1)}<path d="M6.4-16C2.6-15.8-.6-13.4-.8-9.4L.6-10.2L.4-8.2C3.8-8.6 6.8-11.4 6.4-16Z" fill="${glint}"/><path d="M6.4-16C6.8-11.4 3.8-8.6 .4-8.2C1.4-11.2 3.4-13.8 6.4-16Z" fill="${lit}"/>
    <path d="M-3.4-6.6H2.2V-5C4.6-4.4 5.6-2.8 5.6-1.2Q5.6 0 4.4 0H-5.6Q-6.8 0-6.8-1.2C-6.8-2.8-5.8-4.4-3.4-5Z" fill="${lit}"/><path d="M1.2-5H2.2C4.6-4.4 5.6-2.8 5.6-1.2Q5.6 0 4.4 0H1.4C2.4-1.6 2.2-3.8 1.2-5Z" fill="${rim}"/><rect x="-4" y="-7.4" width="6.8" height="2" rx=".9" fill="${deep}"/><rect x="-5" y="-3.7" width="5.6" height="2.4" rx=".6" fill="${warm}"/>`,
};

const tossedCap: SceneryObject = {
  width: 16,
  height: 11,
  draw: ({ rim, lit, glint, warm }) =>
    `<g transform="rotate(-14)"><path d="M-4.4-.6V3.2C-2.6 4.8 2.6 4.8 4.4 3.2V-.6Z" fill="${rim}"/><path d="M0-4.6L7.8-1.2L0 2.2L-7.8-1.2Z" fill="${glint}"/><path d="M0 2.2L7.8-1.2L0-1.2Z" fill="${lit}"/>${stroked('M0-1.2L5.6-.6V3', warm, 0.9)}<path d="M4.8 2.6H6.4L6.9 5.4H4.3Z" fill="${warm}"/></g>`,
};

// ── The land of the geometry box ──

/** Compasses: a needle on one leg, a pencil on the other. Both legs hang down from the hinge and are turned outward. */
const compasses: SceneryObject = {
  width: 20,
  height: 31,
  draw: ({ near, deep, rim, lit, glint, warm }) =>
    `<rect x="-1.4" y="-31" width="2.8" height="5" rx="1.2" fill="${rim}"/><g transform="translate(0 -24.6)"><path transform="rotate(20.9)" d="M-2.2 0H2.2L1.5 19.4L0 26.3L-1.5 19.4Z" fill="${glint}"/>
    <g transform="rotate(-20.9)"><path d="M-2.2 0H2.2L1.7 15H-1.7Z" fill="${lit}"/><path d="M-1.8 14H1.8V21L0 26.3L-1.8 21Z" fill="${warm}"/><path d="M-.95 23.5H.95L0 26.3Z" fill="${deep}"/><rect x="-3.4" y="13.2" width="6.8" height="2.4" rx="1.2" fill="${rim}"/></g><circle r="3.6" fill="${rim}"/><circle r="1.5" fill="${near}"/></g>`,
};

const setSquare: SceneryObject = {
  width: 23,
  height: 21,
  draw: ({ lit, glint, warm }) =>
    `<path fill-rule="evenodd" d="M-11 0V-19.9Q-11-21.5-9.83-20.41L10.65-1.3Q12.04 0 10.14 0ZM-7-4V-12.4L2-4Z" fill="${warm}"/>${stroked('M-8.8-1.2V-2.6M-5.4-1.2V-2.6M-2-1.2V-2.6M1.4-1.2V-2.6M4.8-1.2V-2.6', glint, 0.9, 'butt')}<path d="M-11-19.2V-19.9Q-11-21.5-9.83-20.41L10.65-1.3Q12.04 0 10.14 0H9.57Z" fill="${lit}"/>`,
};

const protractor: SceneryObject = {
  width: 21,
  height: 11,
  draw: ({ near, glint }) => {
    const ticks = [30, 60, 90, 120, 150].map((angle) => {
      const [x, y] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
      return `M${round2(9.6 * x)} ${round2(-1 - 9.2 * y)}L${round2(7.8 * x)} ${round2(-1 - 7.4 * y)}`;
    });
    return `<path fill-rule="evenodd" d="M-10.4-.8A10.4 10.2 0 0 1 10.4-.8Q10.4 0 9.6 0H-9.6Q-10.4 0-10.4-.8ZM-5.4-3H5.4A5.4 5 0 0 0-5.4-3Z" fill="${glint}"/>${stroked(ticks.join(''), near, 0.9, 'butt')}`;
  },
};

const kite: SceneryObject = {
  width: 12,
  height: 18,
  draw: ({ rim, lit, glint, warm }) =>
    `${stroked('M0 2.6C-3.2 5 2.8 6.4 0 8.8', glint, 0.8)}<path d="M0-9L5.6-3.6L0 3.6L-5.6-3.6Z" fill="${warm}"/><path d="M0-9V-3.6H-5.6ZM0-3.6H5.6L0 3.6Z" fill="${lit}"/><path d="M-2.4 5L.2 6.2L-2 7.8ZM2.8 5.4L.2 6.2L2.6 7.8Z" fill="${rim}"/>`,
};

// ── Heading icons and bottom borders ──

/** A graduation cap; the gap under the board keeps it readable when small. */
const capIcon = (color: string) =>
  `<g fill="${color}" stroke="${color}" stroke-width=".8" stroke-linejoin="round"><path d="M0-5L6.2-2L0 1L-6.2-2Z"/><path d="M-3.4 1.4L0 3L3.4 1.4V3.6C2 5 -2 5-3.4 3.6Z"/></g>${stroked('M5.6-1.4V2.6', color, 1.2)}<circle cx="5.6" cy="3.6" r="1.2" fill="${color}"/>`;

const pencilIcon = (color: string, hole: string) =>
  `<g transform="rotate(45)"><path d="M-2.4-6.2Q-2.4-7.6-1-7.6H1Q2.4-7.6 2.4-6.2V3.2L.5 7.2Q0 8-.5 7.2L-2.4 3.2Z" fill="${color}"/>${stroked('M-3-4.2H3', hole, 1.3, 'butt')}${stroked('M-3 2.6H3', hole, 1.2, 'butt')}</g>`;

/** A rolled diploma with a ribbon, 22 wide and 11 high; its lowest point is (0, 0). */
function diploma(colors: LookColors): string {
  const paper = mix(colors.main, WHITE, 0.66);
  const inside = mix(colors.main, WHITE, 0.3);
  return `<g transform="translate(0 -5.6) rotate(-13)"><path d="M-9.4-3.5H8.6V3.5H-9.4A1.8 3.5 0 0 1-9.4-3.5Z" fill="${paper}" data-lit=".6"/><g data-flat="1"><ellipse cx="8.6" rx="1.8" ry="3.5" fill="${inside}"/>${stroked('M8.8 1.6C7.6 1.4 7.8-1.8 9-1.4', paper, 0.8)}
  <path d="M-2.4-3.6H1V3.6H-2.4Z" fill="${colors.bright}"/><path d="M-2 .6L-3.6 5L-1.8 4.5L-.7 5.6L.6 1.4L2 5.2L3 3.9L4.7 4.2L1.4 .2Z" fill="${colors.bright}"/><circle cx="-.6" cy="-.2" r="2" fill="${GOLD}"/></g></g>`;
}

/** Paper bunting from the day of the party, in two tones. A diploma lies at its end where there is room. */
function bunting({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const thread = 0.9;
  const sag = 0.2 * height;
  const top = zone.bottom - height + thread / 2;
  const pennant = height - sag - thread / 2;
  const size = zone.tall ? Math.min(1.25, zone.tall / 12) : 0;
  const right = zone.right - (size ? 23 * size + 5 : thread / 2);
  const left = zone.left + thread / 2;
  const swags = Math.max(1, Math.round((right - left) / 47));
  const [span, count] = [(right - left) / swags, 6];
  const threads = Array.from({ length: swags }, (_, i) => `M${round2(left + i * span)} ${round2(top)}q${round2(span / 2)} ${round2(2 * sag)} ${round2(span)} 0`);
  const pennants = Array.from({ length: swags * count }, (_, i) => {
    const share = ((i % count) + 0.5) / count;
    const [x, y] = [left + (Math.floor(i / count) + share) * span, top + 4 * sag * share * (1 - share)];
    return `M${round2(x - 2.7)} ${round2(y)}h5.4l-2.7 ${round2(pennant)}Z`;
  });
  const every = (other: number) => pennants.filter((_, i) => i % 2 === other).join('');
  const scroll = size ? `<g transform="translate(${round2(zone.right - 11 * size)} ${zone.bottom}) scale(${round2(size)})">${diploma(colors)}</g>` : '';
  return `<g data-flat="1">${filled(every(0), colors.main)}${filled(every(1), mix(colors.main, WHITE, 0.4))}${stroked(threads.join(''), colors.main, thread)}</g>${scroll}`;
}

/** A school bag, 17 high; it stands on (0, 0). */
function schoolBag(colors: LookColors): string {
  const flap = mix(colors.bright, colors.dark, 0.3);
  return `<g data-flat="1">${stroked('M-2.3-14.6V-15.4A2.3 1.6 0 0 1 2.3-15.4V-14.6', colors.dark, 1.1)}<path d="M-6-6.4H-7.2Q-8.4-6.4-8.4-5.2V-1.8Q-8.4-.4-7-.4H7Q8.4-.4 8.4-1.8V-5.2Q8.4-6.4 7.2-6.4H6Z" fill="${flap}"/></g>
  <path d="M-6.8-2.2V-9.6C-6.8-13.6-4-15.2 0-15.2S6.8-13.6 6.8-9.6V-2.2Q6.8 0 4.6 0H-4.6Q-6.8 0-6.8-2.2Z" fill="${colors.bright}"/><g data-flat="1"><path d="M-6.8-9.6C-6.8-13.6-4-15.2 0-15.2S6.8-13.6 6.8-9.6V-8.2Q0-6-6.8-8.2Z" fill="${flap}"/>
  <rect x="-4.4" y="-5" width="8.8" height="3.6" rx="1" fill="${mix(colors.bright, WHITE, 0.45)}"/><path d="M-3.9-10.4H-2.3V-5.6H-3.9ZM2.3-10.4H3.9V-5.6H2.3Z" fill="${GOLD}"/></g>`;
}

/** Pencils in a row, all on their way to a school bag, which stands at the end where there is room. */
function pencilRow({ colors, zone }: BorderContext): string {
  const thick = 0.76 * Math.min(6, zone.thin);
  const size = zone.tall / 17.6;
  const right = zone.right - (size ? 17 * size + 5 : 0);
  const gap = 5;
  const count = Math.max(1, Math.round((right - zone.left + gap) / 62));
  const length = (right - zone.left + gap) / count - gap;
  const [pale, wood] = [mix(colors.main, WHITE, 0.35), mix(colors.main, WHITE, 0.68)];
  const [low, half, cone] = [round2(thick), thick / 2, 2.1 * thick];
  const band = (from: number, to: number, color: string) => filled(`M${round2(from)} 0H${round2(to)}V${low}H${round2(from)}Z`, color);
  /** The last `share` of the cone, up to the tip. */
  const point = (share: number, color: string) => {
    const x = round2(length - cone * share);
    return filled(`M${x} ${round2(half - half * share)}L${round2(length)} ${round2(half)}L${x} ${round2(half + half * share)}Z`, color);
  };
  const rubber = filled(`M2.8 0V${low}H1.4Q0 ${low} 0 ${round2(thick - 1.4)}V1.4Q0 0 1.4 0Z`, pale);
  const one = `${band(5.6, length - cone, colors.main)}${point(1, wood)}${point(0.36, colors.main)}${rubber}${band(3.4, 5, wood)}`;
  const pencils = Array.from({ length: count }, (_, i) => `<g transform="translate(${round2(zone.left + i * (length + gap))} ${round2(zone.bottom - thick)})">${one}</g>`);
  const bag = size ? `<g transform="translate(${round2(zone.right - 8.4 * size)} ${zone.bottom}) scale(${round2(size)})">${schoolBag(colors)}</g>` : '';
  return `<g data-flat="1">${pencils.join('')}</g>${bag}`;
}

export const learningMore: MoreDrawings = {
  subjects: [owl, pencilSubject, ...learningSubjects],
  sceneries: [
    { far: 'hills', near: 'clouds', specks: 'stars', farHeight: 0.44, nearHeight: 0.24, objects: [campusHall, blackboard, inkAndQuill], inTheAir: tossedCap },
    { far: 'peaks', near: 'hills', specks: 'bubbles', farHeight: 0.56, nearHeight: 0.22, objects: [compasses, setSquare, protractor], inTheAir: kite },
  ],
  headingIcons: [capIcon, pencilIcon],
  bottomBorders: [bunting, pencilRow],
  doubles: [[1, 1], [4, 0]], // the owl's cap, the globe
};
