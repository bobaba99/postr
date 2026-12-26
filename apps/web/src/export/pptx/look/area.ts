/**
 * What several flat areas have in common, as polygons. PowerPoint has no clips
 * and fills every second layer of a path that crosses itself, so a shape that
 * the poster cuts off, or fills in another way, is worked out here.
 *
 * Whole numbers on a fine grid keep it exact: every edge is split where it
 * meets another one, then an edge stays when the common area lies on one side
 * of it only. Those edges always close into loops.
 */
import type { Point } from './paths';

export interface Area {
  polygons: readonly (readonly Point[])[];
  /** Which places count as inside, as in SVG. */
  rule: 'nonzero' | 'evenodd';
}

/** Steps of the grid in one unit (1/10 inch). */
const GRID = 1000;
/** Loops smaller than this, in square units, are left out: a tenth of a square millimeter on paper. */
const SMALLEST = 0.015;

interface Edge {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

/** An edge that lies in several outlines at once. */
interface SharedEdge extends Edge {
  /** For each area: how often the edge runs from a to b, less how often from b to a. */
  runs: number[];
}

interface OwnedEdge extends Edge {
  owner: number;
}

/** The loops around everything that lies in all areas. The inside is on the same side of each loop, so both fill rules agree on it. */
export function commonArea(areas: readonly Area[]): Point[][] {
  const edges = shared(split(edgesOf(areas)), areas.length);
  const kept: Edge[] = [];
  for (const edge of edges) {
    const { left, right } = windingsBeside(edge, edges);
    const [isLeft, isRight] = [left, right].map((windings) => areas.every(({ rule }, i) => isInside(windings[i]!, rule)));
    if (isLeft === isRight) continue;
    kept.push(isLeft ? edge : { ax: edge.bx, ay: edge.by, bx: edge.ax, by: edge.ay });
  }
  return loopsOf(kept)
    .map(withoutStraightPoints)
    .filter((loop) => loop.length > 2 && Math.abs(sizeOf(loop)) > SMALLEST * GRID * GRID)
    .map((loop) => loop.map(([x, y]): Point => [x / GRID, y / GRID]));
}

/** True when both fill rules paint the same: nowhere is a place wrapped twice. */
export function rulesAgree(polygons: readonly (readonly Point[])[]): boolean {
  const edges = shared(split(edgesOf([{ polygons, rule: 'nonzero' }])), 1);
  return edges.every((edge) => {
    const { left, right } = windingsBeside(edge, edges);
    return Math.abs(left[0]!) < 2 && Math.abs(right[0]!) < 2;
  });
}

const isInside = (winding: number, rule: Area['rule']): boolean => (rule === 'nonzero' ? winding !== 0 : winding % 2 !== 0);

function edgesOf(areas: readonly Area[]): OwnedEdge[] {
  return areas.flatMap(({ polygons }, owner) =>
    polygons.flatMap((polygon) => {
      const points = polygon.map(([x, y]) => [Math.round(x * GRID), Math.round(y * GRID)] as const);
      return points.flatMap(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length]!;
        return ax === bx && ay === by ? [] : [{ ax, ay, bx, by, owner }];
      });
    }),
  );
}

/** Which side of a → b a point is on: positive on one, negative on the other, 0 on the line. */
const sideOf = ({ ax, ay, bx, by }: Edge, x: number, y: number): number => (bx - ax) * (y - ay) - (x - ax) * (by - ay);

/**
 * Splits every edge where another one crosses, touches or covers it. A crossing
 * moves to the grid, which can push an edge across a neighbor, so every edge
 * also goes through each corner it passes within half a step (iterated snap
 * rounding). The parts of an edge are shorter than the edge, so this comes to
 * an end.
 */
function split(edges: readonly OwnedEdge[]): readonly OwnedEdge[] {
  const corners = cornersOf(edges);
  let now = edges;
  for (;;) {
    const next = now.flatMap((edge) => pieces(edge, corners));
    if (next.length === now.length) return next;
    now = next;
  }
}

type Corner = readonly [x: number, y: number];

/** Where edges end and where they cross, from left to right. */
function cornersOf(edges: readonly OwnedEdge[]): Corner[] {
  const corners = new Map<string, Corner>();
  const add = (x: number, y: number) => corners.set(`${x} ${y}`, [x, y]);
  const order = [...edges].sort((e, f) => Math.min(e.ax, e.bx) - Math.min(f.ax, f.bx));
  order.forEach((e, place) => {
    add(e.ax, e.ay);
    add(e.bx, e.by);
    const [right, top, bottom] = [Math.max(e.ax, e.bx), Math.min(e.ay, e.by), Math.max(e.ay, e.by)];
    for (let next = place + 1; next < order.length; next += 1) {
      const f = order[next]!;
      if (Math.min(f.ax, f.bx) > right) break;
      if (Math.min(f.ay, f.by) > bottom || Math.max(f.ay, f.by) < top) continue;
      const [startOfE, endOfE] = [sideOf(f, e.ax, e.ay), sideOf(f, e.bx, e.by)];
      if (sideOf(e, f.ax, f.ay) * sideOf(e, f.bx, f.by) >= 0 || startOfE * endOfE >= 0) continue;
      // multiplied first, so that half a step stays exactly half a step
      const along = (way: number) => (startOfE * way) / (startOfE - endOfE);
      add(Math.round(e.ax + along(e.bx - e.ax)), Math.round(e.ay + along(e.by - e.ay)));
    }
  });
  return [...corners.values()].sort(([x], [otherX]) => x - otherX);
}

/** An edge as the stretches between the corners it passes. */
function pieces(edge: OwnedEdge, corners: readonly Corner[]): OwnedEdge[] {
  const { ax, ay, bx, by, owner } = edge;
  const [left, right] = [Math.min(ax, bx), Math.max(ax, bx)];
  const [top, bottom] = [Math.min(ay, by), Math.max(ay, by)];
  const reach = (right - left + bottom - top) / 2;
  const passed: Corner[] = [];
  for (let i = firstFrom(corners, left); i < corners.length && corners[i]![0] <= right; i += 1) {
    const [x, y] = corners[i]!;
    if (y < top || y > bottom || (x === ax && y === ay) || (x === bx && y === by)) continue;
    const side = sideOf(edge, x, y);
    // Halfway between corners it passes the one to its lower right only, where Math.round puts a crossing too.
    if (Math.abs(side) < reach || (Math.abs(side) === reach && 2 * side === bx - ax - (by - ay))) passed.push(corners[i]!);
  }
  if (!passed.length) return [edge];
  const along = ([x, y]: Corner) => (x - ax) * (bx - ax) + (y - ay) * (by - ay);
  const points = [[ax, ay] as const, ...passed.sort((p, q) => along(p) - along(q)), [bx, by] as const];
  return points.slice(1).map(([x, y], i) => ({ ax: points[i]![0], ay: points[i]![1], bx: x, by: y, owner }));
}

/** The place of the first corner that is not left of x. */
function firstFrom(corners: readonly Corner[], x: number): number {
  let [from, to] = [0, corners.length];
  while (from < to) {
    const middle = (from + to) >> 1;
    if (corners[middle]![0] < x) from = middle + 1;
    else to = middle;
  }
  return from;
}

/** Edges on the same two points become one, which remembers whose it is and which way it ran. */
function shared(edges: readonly OwnedEdge[], owners: number): SharedEdge[] {
  const found = new Map<string, SharedEdge>();
  for (const { ax, ay, bx, by, owner } of edges) {
    const isForward = ax < bx || (ax === bx && ay < by);
    const [a, b] = isForward ? [[ax, ay], [bx, by]] : [[bx, by], [ax, ay]];
    const key = `${a} ${b}`;
    const edge = found.get(key) ?? { ax: a![0]!, ay: a![1]!, bx: b![0]!, by: b![1]!, runs: new Array<number>(owners).fill(0) };
    edge.runs[owner]! += isForward ? 1 : -1;
    found.set(key, edge);
  }
  return [...found.values()].filter(({ runs }) => runs.some(Boolean));
}

/** How often each outline goes around the places right beside the middle of an edge. */
function windingsBeside(edge: SharedEdge, edges: readonly SharedEdge[]): { left: number[]; right: number[] } {
  // twice as large, so that the middle of an edge is a whole number too
  const [x, y] = [edge.ax + edge.bx, edge.ay + edge.by];
  const windings = edge.runs.map(() => 0);
  for (const other of edges) {
    if (other === edge || (2 * other.ay <= y) === (2 * other.by <= y)) continue;
    const isUp = other.by > other.ay;
    const side = 2 * (other.bx - other.ax) * (y - 2 * other.ay) - 2 * (x - 2 * other.ax) * (other.by - other.ay);
    if (isUp ? side <= 0 : side >= 0) continue;
    other.runs.forEach((runs, i) => {
      windings[i]! += isUp ? runs : -runs;
    });
  }
  // counted toward larger x: right of an edge that goes up, left of any other
  return edge.by > edge.ay
    ? { right: windings, left: windings.map((count, i) => count + edge.runs[i]!) }
    : { left: windings, right: windings.map((count, i) => count - edge.runs[i]!) };
}

function loopsOf(edges: readonly Edge[]): Point[][] {
  const from = new Map<string, Edge[]>();
  for (const edge of edges) {
    const key = `${edge.ax} ${edge.ay}`;
    from.set(key, [...(from.get(key) ?? []), edge]);
  }
  const loops: Point[][] = [];
  for (const first of edges) {
    const loop: Point[] = [];
    let at = `${first.ax} ${first.ay}`;
    for (let next = from.get(at)?.pop(); next; next = from.get(at)?.pop()) {
      loop.push([next.ax, next.ay]);
      at = `${next.bx} ${next.by}`;
    }
    if (loop.length) loops.push(loop);
  }
  return loops;
}

/** Half a step of the grid: a point this near to a straight line came from rounding. */
const STRAIGHT = 0.5;

/** Leaves out points on a straight line, one after the other: of two points close together at a corner, one has to stay. */
function withoutStraightPoints(loop: readonly Point[]): Point[] {
  const kept: Point[] = [];
  let left: Point[] = [];
  loop.forEach((point, i) => {
    const before = kept.at(-1);
    const next = loop[(i + 1) % loop.length]!;
    if (before && [...left, point].every((between) => distanceTo(before, next, between) <= STRAIGHT)) {
      left = [...left, point];
      return;
    }
    kept.push(point);
    left = [];
  });
  return kept;
}

/** How far a point is from the stretch between two others. */
function distanceTo([ax, ay]: Point, [bx, by]: Point, [x, y]: Point): number {
  const length = (bx - ax) ** 2 + (by - ay) ** 2;
  const along = length ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length)) : 0;
  return Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay));
}

function sizeOf(loop: readonly Point[]): number {
  return loop.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = loop[(i + 1) % loop.length]!;
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);
}
