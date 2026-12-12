// Maze carving and placement: a perfect maze, a few loops cut through it,
// then keys in dead ends, braziers on the long road, wisps on patrol.

import { makeRng, shuffle } from "./random.js";

export const DIRS = [
  { x: 0, y: -1, wall: 0, opposite: 2, name: "north" },
  { x: 1, y: 0, wall: 1, opposite: 3, name: "east" },
  { x: 0, y: 1, wall: 2, opposite: 0, name: "south" },
  { x: -1, y: 0, wall: 3, opposite: 1, name: "west" },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[cellIndex(maze, x, y)];
}

export function openNeighbours(maze, x, y) {
  const cell = cellAt(maze, x, y);
  const result = [];
  if (!cell) return result;
  for (const dir of DIRS) {
    if (!cell.walls[dir.wall]) result.push({ x: x + dir.x, y: y + dir.y, dir });
  }
  return result;
}

export function carveMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const maze = { cols, rows, cells };
  const stack = [{ x: 0, y: rows - 1 }];
  cellAt(maze, 0, rows - 1).visited = true;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRS) {
      const nx = here.x + dir.x;
      const ny = here.y + dir.y;
      const next = cellAt(maze, nx, ny);
      if (next && !next.visited) options.push({ dir, next });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = options[Math.floor(rng() * options.length)];
    cellAt(maze, here.x, here.y).walls[chosen.dir.wall] = false;
    chosen.next.walls[chosen.dir.opposite] = false;
    chosen.next.visited = true;
    stack.push({ x: chosen.next.x, y: chosen.next.y });
  }
  return maze;
}

export function cutLoops(maze, count, rng) {
  let cut = 0;
  let guard = 0;
  while (cut < count && guard < count * 60) {
    guard += 1;
    const x = Math.floor(rng() * maze.cols);
    const y = Math.floor(rng() * maze.rows);
    const dir = DIRS[Math.floor(rng() * 4)];
    const next = cellAt(maze, x + dir.x, y + dir.y);
    const here = cellAt(maze, x, y);
    if (!next || !here.walls[dir.wall]) continue;
    here.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    cut += 1;
  }
  return cut;
}

export function distancesFrom(maze, start) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [start];
  dist[cellIndex(maze, start.x, start.y)] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    const d = dist[cellIndex(maze, here.x, here.y)];
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const at = cellIndex(maze, next.x, next.y);
      if (dist[at] === -1) {
        dist[at] = d + 1;
        queue.push({ x: next.x, y: next.y });
      }
    }
  }
  return dist;
}

export function farthestCell(maze, dist, taken) {
  let best = null;
  let bestDist = -1;
  for (const cell of maze.cells) {
    const d = dist[cellIndex(maze, cell.x, cell.y)];
    if (d > bestDist && !taken.has(cellIndex(maze, cell.x, cell.y))) {
      best = { x: cell.x, y: cell.y };
      bestDist = d;
    }
  }
  return best;
}

function spacedPicks(maze, candidates, count, minGap) {
  const picks = [];
  for (const candidate of candidates) {
    if (picks.length >= count) break;
    const farEnough = picks.every(
      (p) => Math.abs(p.x - candidate.x) + Math.abs(p.y - candidate.y) >= minGap,
    );
    if (farEnough) picks.push(candidate);
  }
  if (picks.length < count) {
    for (const candidate of candidates) {
      if (picks.length >= count) break;
      if (!picks.some((p) => p.x === candidate.x && p.y === candidate.y)) picks.push(candidate);
    }
  }
  return picks;
}

export function generateDepth(spec, seed) {
  const rng = makeRng(seed);
  const maze = carveMaze(spec.cols, spec.rows, rng);
  cutLoops(maze, spec.loops, rng);
  const start = { x: 0, y: spec.rows - 1 };
  const dist = distancesFrom(maze, start);
  const taken = new Set([cellIndex(maze, start.x, start.y)]);
  const exit = farthestCell(maze, dist, taken);
  taken.add(cellIndex(maze, exit.x, exit.y));

  const byDistance = maze.cells
    .map((cell) => ({ x: cell.x, y: cell.y, d: dist[cellIndex(maze, cell.x, cell.y)], cell }))
    .filter((entry) => !taken.has(cellIndex(maze, entry.x, entry.y)))
    .sort((a, b) => b.d - a.d);

  const deadEnds = byDistance.filter(
    (entry) => entry.cell.walls.filter(Boolean).length === 3 && entry.d > spec.cols * 0.55,
  );
  const keySpots = spacedPicks(maze, [...deadEnds, ...byDistance], spec.keys, 6);
  for (const spot of keySpots) taken.add(cellIndex(maze, spot.x, spot.y));

  const midRoad = shuffle(
    rng,
    byDistance.filter((entry) => entry.d > spec.cols * 0.35 && !taken.has(cellIndex(maze, entry.x, entry.y))),
  );
  const brazierSpots = spacedPicks(maze, midRoad, spec.braziers, 5);
  for (const spot of brazierSpots) taken.add(cellIndex(maze, spot.x, spot.y));

  const patrolSpots = spacedPicks(
    maze,
    shuffle(rng, byDistance.filter((entry) => entry.d > spec.cols * 0.5)),
    spec.wisps * 2,
    4,
  );
  const wisps = [];
  for (let i = 0; i < spec.wisps; i += 1) {
    const a = patrolSpots[i * 2] || byDistance[i];
    const b = patrolSpots[i * 2 + 1] || byDistance[byDistance.length - 1 - i];
    wisps.push({ from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y }, phase: rng() });
  }

  return {
    maze,
    start,
    exit,
    keys: keySpots.map((spot) => ({ x: spot.x, y: spot.y, taken: false })),
    braziers: brazierSpots.map((spot) => ({ x: spot.x, y: spot.y, lit: false })),
    wisps,
    solutionLength: dist[cellIndex(maze, exit.x, exit.y)],
  };
}
