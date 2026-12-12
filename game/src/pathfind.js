// Breadth-first routes: click-to-walk on the explored map, wisp patrols,
// and the compass hint that always knows which way the gate lies.

import { cellIndex, openNeighbours } from "./maze.js";

export function findPath(maze, from, to, allowed) {
  const startAt = cellIndex(maze, from.x, from.y);
  const goalAt = cellIndex(maze, to.x, to.y);
  if (startAt === goalAt) return [{ x: from.x, y: from.y }];
  const cameFrom = new Array(maze.cols * maze.rows).fill(-2);
  cameFrom[startAt] = -1;
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const at = cellIndex(maze, next.x, next.y);
      if (cameFrom[at] !== -2) continue;
      if (allowed && !allowed(next.x, next.y) && at !== goalAt) continue;
      cameFrom[at] = cellIndex(maze, here.x, here.y);
      if (at === goalAt) {
        const path = [];
        let cursor = at;
        while (cursor !== -1) {
          path.push({ x: cursor % maze.cols, y: Math.floor(cursor / maze.cols) });
          cursor = cameFrom[cursor];
        }
        return path.reverse();
      }
      queue.push({ x: next.x, y: next.y });
    }
  }
  return null;
}

export function pathLength(maze, from, to) {
  const path = findPath(maze, from, to, null);
  return path ? path.length - 1 : -1;
}

export function compassBearing(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return "here";
  const angle = Math.atan2(dy, dx);
  const names = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  const slot = Math.round(angle / (Math.PI / 4));
  return names[((slot % 8) + 8) % 8];
}
