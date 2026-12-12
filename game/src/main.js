// Lanterndeep: carry the light through five sunken depths, gather the
// sun-keys each gate demands, and keep the oil alive until the last door opens.

import { DEPTHS, TUNING } from "./config.js";
import { cellIndex, generateDepth, openNeighbours } from "./maze.js";
import { compassBearing, findPath, pathLength } from "./pathfind.js";
import { clamp, seedFromText } from "./random.js";
import { createSoundBank } from "./audio.js";
import { createInput } from "./input.js";
import { drawScene, formatTime, layoutFor } from "./render.js";
import { shotPlan } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const sound = createSoundBank();
const params = new URLSearchParams(window.location.search);

const game = {
  phase: "title",
  depthIndex: 0,
  spec: DEPTHS[0],
  level: null,
  player: { x: 0, y: 0, facing: { x: 1, y: 0 }, moving: false, dashing: false },
  wisps: [],
  explored: new Set(),
  visible: new Set(),
  chalkMarks: [],
  chalkLeft: TUNING.chalkPerDepth,
  chalkDropped: 0,
  oil: 100,
  dim: false,
  keysHeld: 0,
  time: 0,
  totalTime: 0,
  steps: 0,
  totalSteps: 0,
  score: 0,
  mapPercent: 0,
  wispHits: 0,
  message: "",
  messageUntil: 0,
  route: [],
  hoverCell: null,
  layout: null,
  buttons: {},
  muted: false,
  hurtUntil: 0,
  grade: "—",
  gateBearing: "north",
  gateDistance: 0,
  lastDepth: { time: 0, steps: 0, mapPercent: 0, score: 0 },
};

let runSeed = params.has("seed") ? seedFromText(params.get("seed")) : (Date.now() % 100000000);
let wallSegments = [];
let checkpoint = { x: 0, y: 0 };
let scoreAtDepthStart = 0;
let mapPercentScored = 0;
let graceUntil = 0;
let bumpAt = 0;
let lockedAt = 0;
let stepSoundAt = 0;
let oilWarned = false;
let lastCellKey = "";

function say(text, now, seconds) {
  game.message = text;
  game.messageUntil = now + (seconds || 3.2) * 1000;
}

function buildWallSegments(maze) {
  const segments = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const cell = maze.cells[cellIndex(maze, x, y)];
      if (cell.walls[0]) segments.push({ x1: x, y1: y, x2: x + 1, y2: y });
      if (cell.walls[3]) segments.push({ x1: x, y1: y, x2: x, y2: y + 1 });
      if (x === maze.cols - 1 && cell.walls[1]) segments.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 });
      if (y === maze.rows - 1 && cell.walls[2]) segments.push({ x1: x, y1: y + 1, x2: x + 1, y2: y + 1 });
    }
  }
  return segments;
}

function setupDepth(depthIndex, seed) {
  game.depthIndex = depthIndex;
  game.spec = DEPTHS[depthIndex];
  game.level = generateDepth(game.spec, seed + depthIndex * 7919);
  wallSegments = buildWallSegments(game.level.maze);
  game.player.x = game.level.start.x;
  game.player.y = game.level.start.y;
  game.player.facing = { x: 1, y: 0 };
  game.player.moving = false;
  checkpoint = { ...game.level.start };
  game.explored = new Set();
  game.visible = new Set();
  game.chalkMarks = [];
  game.chalkLeft = TUNING.chalkPerDepth;
  game.oil = game.spec.oil;
  game.dim = false;
  game.keysHeld = 0;
  game.time = 0;
  game.steps = 0;
  game.route = [];
  game.hoverCell = null;
  mapPercentScored = 0;
  game.mapPercent = 0;
  scoreAtDepthStart = game.score;
  oilWarned = false;
  lastCellKey = `${game.level.start.x},${game.level.start.y}`;
  game.wisps = game.level.wisps.map((wisp) => {
    const path = findPath(game.level.maze, wisp.from, wisp.to, null) || [wisp.from];
    const at = path[Math.floor(wisp.phase * (path.length - 1))] || wisp.from;
    return {
      x: at.x, y: at.y, path, index: Math.floor(wisp.phase * (path.length - 1)),
      direction: 1, phase: wisp.phase,
    };
  });
  refreshSight(performance.now());
  refreshGateCompass();
}

function startRun() {
  game.score = 0;
  game.totalTime = 0;
  game.totalSteps = 0;
  game.wispHits = 0;
  game.chalkDropped = 0;
  setupDepth(0, runSeed);
  game.phase = "playing";
  say("Depth 1 — find the sun-key, then the golden gate.", performance.now(), 4);
  sound.unlock();
}

function refreshSight(now) {
  const { maze } = game.level;
  const origin = {
    x: clamp(Math.round(game.player.x), 0, maze.cols - 1),
    y: clamp(Math.round(game.player.y), 0, maze.rows - 1),
  };
  const reach = game.dim || game.oil <= 0 ? 2 : 4;
  const dist = new Map([[cellIndex(maze, origin.x, origin.y), 0]]);
  const queue = [origin];
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    const d = dist.get(cellIndex(maze, here.x, here.y));
    if (d >= reach) continue;
    const cell = maze.cells[cellIndex(maze, here.x, here.y)];
    const steps = [
      { x: here.x, y: here.y - 1, wall: cell.walls[0] },
      { x: here.x + 1, y: here.y, wall: cell.walls[1] },
      { x: here.x, y: here.y + 1, wall: cell.walls[2] },
      { x: here.x - 1, y: here.y, wall: cell.walls[3] },
    ];
    for (const step of steps) {
      if (step.wall || step.x < 0 || step.y < 0 || step.x >= maze.cols || step.y >= maze.rows) continue;
      const at = cellIndex(maze, step.x, step.y);
      if (!dist.has(at)) {
        dist.set(at, d + 1);
        queue.push({ x: step.x, y: step.y });
      }
    }
  }
  game.visible = new Set(dist.keys());
  for (const at of game.visible) game.explored.add(at);
  const percent = Math.round((game.explored.size / (maze.cols * maze.rows)) * 100);
  game.mapPercent = percent;
  if (percent > mapPercentScored && game.phase === "playing") {
    game.score += (percent - mapPercentScored) * TUNING.mapScorePerPercent;
    mapPercentScored = percent;
  }
  void now;
}

function refreshGateCompass() {
  const here = { x: Math.round(game.player.x), y: Math.round(game.player.y) };
  game.gateBearing = compassBearing(here, game.level.exit);
  const length = pathLength(game.level.maze, here, game.level.exit);
  game.gateDistance = Math.max(0, length);
}

function distanceToSegment(px, py, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq === 0 ? 0 : ((px - seg.x1) * dx + (py - seg.y1) * dy) / lengthSq;
  t = clamp(t, 0, 1);
  const cx = seg.x1 + t * dx;
  const cy = seg.y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function collides(x, y) {
  const centreX = x + 0.5;
  const centreY = y + 0.5;
  for (const seg of wallSegments) {
    if (Math.abs(seg.x1 - centreX) > 1.6 && Math.abs(seg.x2 - centreX) > 1.6) continue;
    if (Math.abs(seg.y1 - centreY) > 1.6 && Math.abs(seg.y2 - centreY) > 1.6) continue;
    if (distanceToSegment(centreX, centreY, seg) < 0.40) return true;
  }
  return false;
}

function tryMove(dx, dy, now) {
  let moved = false;
  if (dx !== 0 && !collides(game.player.x + dx, game.player.y)) {
    game.player.x += dx;
    moved = true;
  }
  if (dy !== 0 && !collides(game.player.x, game.player.y + dy)) {
    game.player.y += dy;
    moved = true;
  }
  if (!moved && (dx !== 0 || dy !== 0) && now - bumpAt > 450) {
    bumpAt = now;
    sound.bump();
  }
  return moved;
}

function dropChalk(now) {
  const cell = { x: Math.round(game.player.x), y: Math.round(game.player.y) };
  if (game.chalkMarks.some((mark) => mark.x === cell.x && mark.y === cell.y)) {
    say("That corridor is already chalked.", now, 1.8);
    return;
  }
  if (game.chalkLeft <= 0) {
    say("No chalk left on this depth.", now, 2.2);
    return;
  }
  game.chalkLeft -= 1;
  game.chalkDropped += 1;
  game.chalkMarks.push(cell);
  sound.chalk();
  say(`Chalk mark dropped — ${game.chalkLeft} left.`, now, 1.8);
}

function collectAt(now) {
  for (const key of game.level.keys) {
    if (!key.taken && Math.hypot(game.player.x - key.x, game.player.y - key.y) < 0.58) {
      key.taken = true;
      game.keysHeld += 1;
      game.score += TUNING.keyScore;
      sound.key();
      if (game.keysHeld >= game.spec.keys) say("All sun-keys held — the golden gate is open!", now, 4);
      else say(`Gate locked — ${game.spec.keys - game.keysHeld} sun-key${game.spec.keys - game.keysHeld > 1 ? "s" : ""} remain${game.spec.keys - game.keysHeld > 1 ? "" : "s"}. +${TUNING.keyScore}`, now, 3.2);
    }
  }
  for (const brazier of game.level.braziers) {
    if (!brazier.lit && Math.hypot(game.player.x - brazier.x, game.player.y - brazier.y) < 0.62) {
      brazier.lit = true;
      game.oil = Math.min(100, game.oil + TUNING.brazierOil);
      game.score += TUNING.brazierScore;
      checkpoint = { x: brazier.x, y: brazier.y };
      oilWarned = false;
      sound.brazier();
      say("Brazier lit — oil restored, checkpoint set.", now, 3.2);
    }
  }
  const gate = game.level.exit;
  if (Math.hypot(game.player.x - gate.x, game.player.y - gate.y) < 0.55) {
    if (game.keysHeld >= game.spec.keys) clearDepth(now);
    else if (now - lockedAt > 2600) {
      lockedAt = now;
      sound.gateLocked();
      say(`Locked — the gate wants ${game.spec.keys - game.keysHeld} more sun-key${game.spec.keys - game.keysHeld > 1 ? "s" : ""}.`, now, 3);
    }
  }
}

function clearDepth(now) {
  const parBonus = Math.max(0, Math.round(game.spec.par - game.time)) * 12;
  const oilBonus = Math.round(game.oil) * 4;
  game.score += TUNING.depthScore + parBonus + oilBonus;
  game.lastDepth = {
    time: game.time,
    steps: game.steps,
    mapPercent: game.mapPercent,
    score: game.score - scoreAtDepthStart,
  };
  game.route = [];
  if (game.depthIndex >= DEPTHS.length - 1) {
    game.phase = "victory";
    game.grade = game.score >= 9500 ? "S — Keeper of the Deep Light"
      : game.score >= 7800 ? "A — Bright Keeper"
        : game.score >= 6000 ? "B — Steady Lantern"
          : game.score >= 4200 ? "C — Flickering but through" : "D — The dark nearly kept you";
    sound.victory();
  } else {
    game.phase = "depthclear";
    sound.depthClear();
  }
  void now;
}

function wispTouch(now) {
  game.wispHits += 1;
  game.time += TUNING.wispPenaltySeconds;
  game.totalTime += TUNING.wispPenaltySeconds;
  game.score = Math.max(0, game.score - 150);
  game.player.x = checkpoint.x;
  game.player.y = checkpoint.y;
  game.route = [];
  game.hurtUntil = now + 900;
  graceUntil = now + 2600;
  sound.wispHit();
  say(`A wisp snuffs your place — +${TUNING.wispPenaltySeconds}s, back to the last brazier.`, now, 4);
  refreshSight(now);
}

function updateWisps(dt, now) {
  for (const wisp of game.wisps) {
    if (wisp.path.length < 2) continue;
    let target = wisp.path[wisp.index + wisp.direction];
    if (!target) {
      wisp.direction *= -1;
      target = wisp.path[wisp.index + wisp.direction];
    }
    const dx = target.x - wisp.x;
    const dy = target.y - wisp.y;
    const distance = Math.hypot(dx, dy);
    const travel = TUNING.wispSpeed * dt * (1 + game.depthIndex * 0.08);
    if (distance <= travel) {
      wisp.x = target.x;
      wisp.y = target.y;
      wisp.index += wisp.direction;
      if (wisp.index >= wisp.path.length - 1) wisp.direction = -1;
      if (wisp.index <= 0) wisp.direction = 1;
    } else {
      wisp.x += (dx / distance) * travel;
      wisp.y += (dy / distance) * travel;
    }
    if (game.phase === "playing" && now > graceUntil
      && Math.hypot(game.player.x - wisp.x, game.player.y - wisp.y) < 0.52) {
      wispTouch(now);
      break;
    }
  }
}

function updatePlayer(dt, now) {
  const vector = input.moveVector();
  let move = vector;
  if (input.anyMoveKey()) game.route = [];
  if (move.x === 0 && move.y === 0 && game.route.length > 0) {
    const target = game.route[0];
    const dx = target.x - game.player.x;
    const dy = target.y - game.player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.08) {
      game.route.shift();
    } else {
      move = { x: dx / distance, y: dy / distance };
    }
  }
  const wantsDash = input.state.dash && game.oil > 1;
  const speed = (wantsDash ? TUNING.dashSpeed : TUNING.walkSpeed) * (game.oil <= 0 ? 0.72 : 1);
  game.player.dashing = wantsDash && (move.x !== 0 || move.y !== 0);
  game.player.moving = move.x !== 0 || move.y !== 0;
  if (game.player.moving) {
    if (Math.abs(move.x) > 0.2) game.player.facing = { x: Math.sign(move.x), y: 0 };
    else if (Math.abs(move.y) > 0.2) game.player.facing = { x: 0, y: Math.sign(move.y) };
    tryMove(move.x * speed * dt, move.y * speed * dt, now);
    if (now - stepSoundAt > (game.player.dashing ? 210 : 330)) {
      stepSoundAt = now;
      sound.step(game.player.dashing);
    }
  }
  const cellKey = `${Math.round(game.player.x)},${Math.round(game.player.y)}`;
  if (cellKey !== lastCellKey) {
    lastCellKey = cellKey;
    game.steps += 1;
    game.totalSteps += 1;
    refreshGateCompass();
  }
}

function update(dt, now) {
  if (game.frozen || game.phase !== "playing") return;
  game.time += dt;
  game.totalTime += dt;
  const drain = game.dim ? TUNING.dimOilPerSecond : TUNING.oilPerSecond;
  game.oil = Math.max(0, game.oil - drain * dt
    - (game.player.dashing ? TUNING.dashOilPerSecond * dt : 0));
  if (game.oil < 22 && game.oil > 0 && !oilWarned) {
    oilWarned = true;
    say("Oil low — find a brazier, or dim the lantern with F.", now, 3.6);
  }
  if (game.oil <= 0 && oilWarned) {
    oilWarned = false;
    say("The lantern is out — slow going until a brazier.", now, 3.6);
  }
  updatePlayer(dt, now);
  updateWisps(dt, now);
  refreshSight(now);
  collectAt(now);
}

function cellFromPoint(point) {
  if (!game.layout) return null;
  const layout = game.layout;
  const x = Math.floor((point.x - layout.x) / layout.tile);
  const y = Math.floor((point.y - layout.y) / layout.tile);
  if (x < 0 || y < 0 || x >= game.level.maze.cols || y >= game.level.maze.rows) return null;
  return { x, y };
}

function insideButton(point, button) {
  return button && point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h;
}

function onClick(point) {
  sound.unlock();
  const now = performance.now();
  if (game.phase === "title" && insideButton(point, game.buttons.start)) {
    startRun();
    return;
  }
  if (game.phase === "depthclear" && insideButton(point, game.buttons.next)) {
    setupDepth(game.depthIndex + 1, runSeed);
    game.phase = "playing";
    say(`Depth ${game.depthIndex + 1} — ${game.spec.name}.`, now, 3.6);
    return;
  }
  if (game.phase === "victory" && insideButton(point, game.buttons.again)) {
    runSeed = (runSeed * 1103515245 + 12345) % 100000000;
    startRun();
    return;
  }
  if (game.phase !== "playing") return;
  const cell = cellFromPoint(point);
  if (!cell) return;
  const { maze } = game.level;
  if (!game.explored.has(cellIndex(maze, cell.x, cell.y))) {
    say("That corridor is still dark — explore it first.", now, 2.4);
    return;
  }
  const here = { x: Math.round(game.player.x), y: Math.round(game.player.y) };
  const path = findPath(maze, here, cell, (x, y) => game.explored.has(cellIndex(maze, x, y)));
  if (!path || path.length < 2) {
    say("No mapped route there yet.", now, 2.4);
    return;
  }
  game.route = path.slice(1);
  say(`Walking the mapped route — ${path.length - 1} corridors.`, now, 2);
}

function onKey(code) {
  const now = performance.now();
  sound.unlock();
  if (code === "KeyM") {
    game.muted = sound.toggleMute();
    return;
  }
  if (code === "Enter") {
    if (game.phase === "title" || game.phase === "victory") {
      if (game.phase === "victory") runSeed = (runSeed * 1103515245 + 12345) % 100000000;
      startRun();
    } else if (game.phase === "depthclear") {
      setupDepth(game.depthIndex + 1, runSeed);
      game.phase = "playing";
      say(`Depth ${game.depthIndex + 1} — ${game.spec.name}.`, now, 3.6);
    }
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (game.phase === "playing") game.phase = "paused";
    else if (game.phase === "paused") game.phase = "playing";
    return;
  }
  if (game.phase !== "playing") return;
  if (code === "Space") dropChalk(now);
  if (code === "KeyF") {
    game.dim = !game.dim;
    say(game.dim ? "Lantern dimmed — oil lasts, sight shortens." : "Lantern bright — the map drinks the light.", now, 2.6);
    refreshSight(now);
  }
  if (code === "KeyR") {
    setupDepth(game.depthIndex, runSeed);
    say("Depth restarted from the entrance rug.", now, 2.6);
  }
}

const input = createInput(canvas, { onKey, onClick });

function applyShot(name) {
  const plan = shotPlan(name);
  if (!plan) return false;
  game.score = plan.score;
  game.totalTime = plan.time + plan.depth * 74;
  game.totalSteps = plan.steps + plan.depth * 150;
  game.wispHits = plan.wispHits;
  game.chalkDropped = TUNING.chalkPerDepth - plan.chalkLeft;
  setupDepth(plan.depth, plan.seed);
  const { maze } = game.level;
  const toKey = game.level.keys.length
    ? findPath(maze, game.level.start, game.level.keys[0], null) : [];
  const toGate = findPath(maze, game.level.keys[0] || game.level.start, game.level.exit, null) || [];
  const route = [...(toKey || []), ...toGate.slice(1)];
  const upto = Math.max(2, Math.floor(route.length * plan.routeFraction));
  const walked = route.slice(0, upto);
  const here = walked[walked.length - 1] || game.level.start;
  game.player.x = here.x;
  game.player.y = here.y;
  game.player.facing = { x: 1, y: 0 };
  game.explored = new Set();
  const revealAround = (cell, radius) => {
    for (let y = cell.y - radius; y <= cell.y + radius; y += 1) {
      for (let x = cell.x - radius; x <= cell.x + radius; x += 1) {
        if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
        if (Math.hypot(x - cell.x, y - cell.y) <= radius + 0.4) {
          game.explored.add(cellIndex(maze, x, y));
        }
      }
    }
  };
  for (const cell of walked) revealAround(cell, 2);
  let frontier = walked.slice();
  for (let ring = 0; ring < 1; ring += 1) {
    const next = [];
    for (const cell of frontier) {
      for (const neighbour of openNeighbours(maze, cell.x, cell.y)) {
        const at = cellIndex(maze, neighbour.x, neighbour.y);
        if (!game.explored.has(at)) {
          game.explored.add(at);
          next.push(neighbour);
        }
      }
    }
    frontier = next;
  }
  revealAround(game.level.exit, 2);
  for (const key of game.level.keys) revealAround(key, 1);
  game.keysHeld = plan.keysHeld;
  game.level.keys.forEach((key, i) => { key.taken = i < plan.keysHeld; });
  game.level.braziers.forEach((brazier, i) => { brazier.lit = i === 0; });
  game.chalkMarks = walked.filter((cell, i) => i > 4 && i % 11 === 0);
  game.chalkLeft = plan.chalkLeft;
  game.oil = plan.oil;
  game.time = plan.time;
  game.steps = plan.steps;
  game.score = plan.score;
  game.phase = plan.phase;
  if (plan.phase === "victory") game.grade = "A — Bright Keeper";
  if (game.wisps.length > 0 && walked.length > 12) {
    const spot = walked[Math.floor(walked.length * 0.82)];
    game.wisps[0].x = spot.x;
    game.wisps[0].y = spot.y;
  }
  refreshSight(performance.now());
  game.mapPercent = Math.round((game.explored.size / (maze.cols * maze.rows)) * 100);
  mapPercentScored = game.mapPercent;
  game.score = plan.score;
  game.frozen = true;
  refreshGateCompass();
  if (plan.message) say(plan.message, performance.now(), 600);
  return true;
}

setupDepth(0, runSeed);
if (params.has("shot")) applyShot(params.get("shot"));
else say("", performance.now(), 0);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt, now);
  if (input.state.pointer && game.phase === "playing") {
    game.hoverCell = cellFromPoint(input.state.pointer);
  } else {
    game.hoverCell = null;
  }
  drawScene(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.lanterndeep = {
  game,
  startRun,
  formatTime,
  layout: () => layoutFor(game.level.maze),
};
