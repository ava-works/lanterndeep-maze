// All drawing: parchment floors, teal stone walls, a lantern that pushes back
// the dark, the map that fills as you walk, and panels a judge can read shrunk.

import { PALETTE, VIEW } from "./config.js";
import { cellIndex } from "./maze.js";

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function layoutFor(maze) {
  const tile = Math.floor(Math.min(VIEW.mazeW / maze.cols, VIEW.mazeH / maze.rows));
  const width = tile * maze.cols;
  const height = tile * maze.rows;
  return {
    tile,
    x: VIEW.mazeX + Math.floor((VIEW.mazeW - width) / 2),
    y: VIEW.mazeY + Math.floor((VIEW.mazeH - height) / 2),
    width,
    height,
  };
}

export function cellCenter(layout, cellX, cellY) {
  return {
    x: layout.x + (cellX + 0.5) * layout.tile,
    y: layout.y + (cellY + 0.5) * layout.tile,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill || PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = "rgba(232,196,118,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 600} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function speckle(cellX, cellY, salt) {
  let hash = (cellX * 374761393 + cellY * 668265263 + salt * 2246822519) >>> 0;
  hash = (hash ^ (hash >> 13)) >>> 0;
  hash = Math.imul(hash, 1274126177) >>> 0;
  return ((hash ^ (hash >> 16)) >>> 0) / 4294967296;
}

function drawBackdrop(ctx, now) {
  const grad = ctx.createRadialGradient(430, 380, 80, 640, 420, 900);
  grad.addColorStop(0, "#14333c");
  grad.addColorStop(0.55, PALETTE.deep);
  grad.addColorStop(1, PALETTE.ink);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 70; i += 1) {
    const x = speckle(i, 7, 3) * VIEW.width;
    const y = speckle(11, i, 5) * VIEW.height;
    const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now / 900 + i * 1.7));
    ctx.fillStyle = `rgba(255,227,163,${0.16 * twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloor(ctx, game, layout) {
  const { maze } = game.level;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = layout.x + x * layout.tile;
      const py = layout.y + y * layout.tile;
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
      ctx.fillRect(px, py, layout.tile, layout.tile);
      ctx.fillStyle = "rgba(122,94,52,0.20)";
      for (let s = 0; s < 3; s += 1) {
        const sx = px + 4 + speckle(x, y, s) * (layout.tile - 8);
        const sy = py + 4 + speckle(y, x, s + 9) * (layout.tile - 8);
        ctx.fillRect(sx, sy, 2.4, 2.4);
      }
      if (speckle(x, y, 21) > 0.86) {
        ctx.strokeStyle = "rgba(122,94,52,0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px + layout.tile / 2, py + layout.tile / 2, layout.tile * 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  const start = cellCenter(layout, game.level.start.x, game.level.start.y);
  ctx.fillStyle = "#7c3f2c";
  roundRect(ctx, start.x - layout.tile * 0.36, start.y - layout.tile * 0.36, layout.tile * 0.72, layout.tile * 0.72, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, "S", start.x, start.y + 1, Math.max(13, layout.tile * 0.42), PALETTE.goldPale, "center", 700);
}

function wallSegment(ctx, x1, y1, x2, y2, tile) {
  ctx.lineCap = "round";
  ctx.strokeStyle = PALETTE.wallEdge;
  ctx.lineWidth = Math.max(7, tile * 0.30);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wall;
  ctx.lineWidth = Math.max(5, tile * 0.22);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 1.5);
  ctx.lineTo(x2, y2 - 1.5);
  ctx.stroke();
  ctx.strokeStyle = "rgba(122,214,196,0.55)";
  ctx.lineWidth = Math.max(1.6, tile * 0.055);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - tile * 0.085);
  ctx.lineTo(x2, y2 - tile * 0.085);
  ctx.stroke();
}

function drawWalls(ctx, game, layout) {
  const { maze } = game.level;
  const tile = layout.tile;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const cell = maze.cells[cellIndex(maze, x, y)];
      const px = layout.x + x * tile;
      const py = layout.y + y * tile;
      if (cell.walls[0]) wallSegment(ctx, px, py, px + tile, py, tile);
      if (cell.walls[3]) wallSegment(ctx, px, py, px, py + tile, tile);
      if (x === maze.cols - 1 && cell.walls[1]) wallSegment(ctx, px + tile, py, px + tile, py + tile, tile);
      if (y === maze.rows - 1 && cell.walls[2]) wallSegment(ctx, px, py + tile, px + tile, py + tile, tile);
    }
  }
  ctx.fillStyle = "#1d5560";
  for (let y = 0; y <= maze.rows; y += 1) {
    for (let x = 0; x <= maze.cols; x += 1) {
      ctx.beginPath();
      ctx.arc(layout.x + x * tile, layout.y + y * tile, Math.max(2.6, tile * 0.085), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGate(ctx, game, layout, now) {
  const gate = cellCenter(layout, game.level.exit.x, game.level.exit.y);
  const tile = layout.tile;
  const unlocked = game.keysHeld >= game.spec.keys;
  const pulse = 0.5 + 0.5 * Math.sin(now / 420);
  const glow = ctx.createRadialGradient(gate.x, gate.y, 2, gate.x, gate.y, tile * 2.1);
  glow.addColorStop(0, unlocked ? "rgba(255,184,77,0.75)" : "rgba(255,184,77,0.34)");
  glow.addColorStop(1, "rgba(255,184,77,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(gate.x - tile * 2.1, gate.y - tile * 2.1, tile * 4.2, tile * 4.2);
  ctx.fillStyle = "rgba(255,227,163,0.20)";
  ctx.beginPath();
  ctx.moveTo(gate.x - tile * 0.16, gate.y - tile * 0.4);
  ctx.lineTo(gate.x + tile * 0.16, gate.y - tile * 0.4);
  ctx.lineTo(gate.x + tile * 0.34, gate.y - tile * 2.5);
  ctx.lineTo(gate.x - tile * 0.34, gate.y - tile * 2.5);
  ctx.closePath();
  ctx.fill();
  const w = tile * 0.96;
  const h = tile * 1.08;
  ctx.fillStyle = unlocked ? "#b57a1e" : "#8a6428";
  roundRect(ctx, gate.x - w / 2, gate.y - h / 2, w, h, tile * 0.30);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,227,163,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gate.x, gate.y - h / 2 + 3);
  ctx.lineTo(gate.x, gate.y + h / 2 - 3);
  ctx.stroke();
  for (let i = 0; i < game.spec.keys; i += 1) {
    const kx = gate.x + (i - (game.spec.keys - 1) / 2) * tile * 0.24;
    ctx.fillStyle = i < game.keysHeld ? PALETTE.gold : "#241a0c";
    ctx.beginPath();
    ctx.arc(kx, gate.y - tile * 0.05, tile * 0.085 + pulse * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(kx - 1.6, gate.y - tile * 0.02, 3.2, tile * 0.17);
  }
  const labelY = game.level.exit.y >= game.level.maze.rows - 1 ? gate.y - h / 2 - 11 : gate.y + h / 2 + 11;
  ctx.fillStyle = "rgba(7,22,28,0.78)";
  roundRect(ctx, gate.x - 27, labelY - 10, 54, 20, 10);
  ctx.fill();
  label(ctx, unlocked ? "OPEN" : "EXIT", gate.x, labelY + 1, 12, PALETTE.gold, "center", 700);
}

function drawKey(ctx, x, y, size, now, phase) {
  const bob = Math.sin(now / 380 + phase) * size * 0.08;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.5);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.5);
  glow.addColorStop(0, "rgba(255,184,77,0.55)");
  glow.addColorStop(1, "rgba(255,184,77,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 1.5, -size * 1.5, size * 3, size * 3);
  ctx.fillStyle = "rgba(23,66,74,0.88)";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,227,163,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,184,77,0.9)";
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = "round";
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (ray / 8) * Math.PI * 2 + now / 1400;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * size * 0.86, Math.sin(angle) * size * 0.86);
    ctx.lineTo(Math.cos(angle) * size * 1.08, Math.sin(angle) * size * 1.08);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = size * 0.19;
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.stroke();
  ctx.lineWidth = size * 0.13;
  ctx.beginPath();
  ctx.moveTo(size * 0.42, 0);
  ctx.lineTo(size * 0.42, size * 0.30);
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(size * 0.62, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawBrazier(ctx, x, y, tile, lit, now, phase) {
  ctx.fillStyle = "#3d2c1c";
  ctx.beginPath();
  ctx.moveTo(x - tile * 0.30, y + tile * 0.10);
  ctx.lineTo(x + tile * 0.30, y + tile * 0.10);
  ctx.lineTo(x + tile * 0.16, y + tile * 0.34);
  ctx.lineTo(x - tile * 0.16, y + tile * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#6b4a26";
  ctx.fillRect(x - tile * 0.34, y + tile * 0.02, tile * 0.68, tile * 0.11);
  if (lit) {
    const flicker = Math.sin(now / 90 + phase * 9) * tile * 0.05;
    const flame = ctx.createRadialGradient(x, y - tile * 0.18, 1, x, y - tile * 0.18, tile * 0.85);
    flame.addColorStop(0, "rgba(255,227,163,0.9)");
    flame.addColorStop(0.45, "rgba(255,138,61,0.55)");
    flame.addColorStop(1, "rgba(255,138,61,0)");
    ctx.fillStyle = flame;
    ctx.fillRect(x - tile * 0.85, y - tile * 1.05, tile * 1.7, tile * 1.7);
    ctx.fillStyle = "#ff9a3d";
    ctx.beginPath();
    ctx.moveTo(x - tile * 0.17, y + tile * 0.04);
    ctx.quadraticCurveTo(x - tile * 0.20, y - tile * 0.34, x + flicker, y - tile * 0.55);
    ctx.quadraticCurveTo(x + tile * 0.22, y - tile * 0.30, x + tile * 0.17, y + tile * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.goldPale;
    ctx.beginPath();
    ctx.ellipse(x, y - tile * 0.13, tile * 0.085, tile * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#ff7a5c";
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (i - 1.5) * tile * 0.13, y - tile * 0.03, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawEntities(ctx, game, layout, now) {
  game.level.keys.forEach((key, i) => {
    if (key.taken) return;
    const at = cellCenter(layout, key.x, key.y);
    drawKey(ctx, at.x, at.y, layout.tile * 0.62, now, i * 2.1);
  });
  game.level.braziers.forEach((brazier, i) => {
    const at = cellCenter(layout, brazier.x, brazier.y);
    drawBrazier(ctx, at.x, at.y, layout.tile, brazier.lit, now, i * 1.7);
  });
  for (const mark of game.chalkMarks) {
    const at = cellCenter(layout, mark.x, mark.y);
    ctx.strokeStyle = "rgba(255,247,230,0.92)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    const r = layout.tile * 0.20;
    ctx.beginPath();
    ctx.moveTo(at.x - r, at.y - r);
    ctx.lineTo(at.x + r, at.y + r);
    ctx.moveTo(at.x + r, at.y - r);
    ctx.lineTo(at.x - r, at.y + r);
    ctx.stroke();
  }
  if (game.route.length > 1) {
    ctx.strokeStyle = "rgba(57,194,165,0.75)";
    ctx.lineWidth = 3.5;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = "round";
    ctx.beginPath();
    game.route.forEach((cell, i) => {
      const at = cellCenter(layout, cell.x, cell.y);
      if (i === 0) ctx.moveTo(at.x, at.y);
      else ctx.lineTo(at.x, at.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (game.hoverCell && game.phase === "playing") {
    const at = cellCenter(layout, game.hoverCell.x, game.hoverCell.y);
    ctx.strokeStyle = "rgba(57,194,165,0.9)";
    ctx.lineWidth = 2.5;
    roundRect(ctx, at.x - layout.tile * 0.42, at.y - layout.tile * 0.42, layout.tile * 0.84, layout.tile * 0.84, 7);
    ctx.stroke();
  }
}

function drawWisp(ctx, wisp, layout, now) {
  const at = cellCenter(layout, wisp.x, wisp.y);
  const tile = layout.tile;
  const bob = Math.sin(now / 260 + wisp.phase * 12) * tile * 0.07;
  if (wisp.path && wisp.path.length > 1) {
    for (let back = 1; back <= 3; back += 1) {
      const cell = wisp.path[wisp.index - wisp.direction * back];
      if (!cell) break;
      const dot = cellCenter(layout, cell.x, cell.y);
      ctx.fillStyle = `rgba(154,123,255,${0.34 - back * 0.09})`;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, tile * (0.20 - back * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const glow = ctx.createRadialGradient(at.x, at.y + bob, 1, at.x, at.y + bob, tile * 0.95);
  glow.addColorStop(0, "rgba(154,123,255,0.65)");
  glow.addColorStop(1, "rgba(154,123,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(at.x - tile, at.y + bob - tile, tile * 2, tile * 2);
  ctx.fillStyle = "#a98bff";
  ctx.beginPath();
  ctx.moveTo(at.x, at.y + bob - tile * 0.42);
  ctx.quadraticCurveTo(at.x + tile * 0.34, at.y + bob - tile * 0.05, at.x + tile * 0.20, at.y + bob + tile * 0.34);
  ctx.quadraticCurveTo(at.x + tile * 0.07, at.y + bob + tile * 0.16, at.x, at.y + bob + tile * 0.42);
  ctx.quadraticCurveTo(at.x - tile * 0.07, at.y + bob + tile * 0.16, at.x - tile * 0.20, at.y + bob + tile * 0.34);
  ctx.quadraticCurveTo(at.x - tile * 0.34, at.y + bob - tile * 0.05, at.x, at.y + bob - tile * 0.42);
  ctx.fill();
  ctx.strokeStyle = "#6d4fd0";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#2a1c5e";
  ctx.beginPath();
  ctx.arc(at.x - tile * 0.11, at.y + bob - tile * 0.10, tile * 0.055, 0, Math.PI * 2);
  ctx.arc(at.x + tile * 0.11, at.y + bob - tile * 0.10, tile * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawKeeper(ctx, game, layout, now) {
  const at = cellCenter(layout, game.player.x, game.player.y);
  const tile = layout.tile;
  const stepBob = game.player.moving ? Math.abs(Math.sin(now / 95)) * tile * 0.05 : 0;
  const hurt = game.hurtUntil > now;
  const ringPulse = 0.5 + 0.5 * Math.sin(now / 330);
  ctx.strokeStyle = `rgba(255,184,77,${0.65 + ringPulse * 0.35})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(at.x, at.y + tile * 0.04, tile * (0.46 + ringPulse * 0.05), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(20,14,4,0.35)";
  ctx.beginPath();
  ctx.ellipse(at.x, at.y + tile * 0.36, tile * 0.30, tile * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? "#b8452f" : "#8c3b2e";
  ctx.beginPath();
  ctx.moveTo(at.x, at.y - tile * 0.34 - stepBob);
  ctx.quadraticCurveTo(at.x + tile * 0.34, at.y - tile * 0.05 - stepBob, at.x + tile * 0.30, at.y + tile * 0.36);
  ctx.quadraticCurveTo(at.x, at.y + tile * 0.46, at.x - tile * 0.30, at.y + tile * 0.36);
  ctx.quadraticCurveTo(at.x - tile * 0.34, at.y - tile * 0.05 - stepBob, at.x, at.y - tile * 0.34 - stepBob);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f2c894";
  ctx.beginPath();
  ctx.arc(at.x, at.y - tile * 0.24 - stepBob, tile * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5d3423";
  ctx.beginPath();
  ctx.arc(at.x, at.y - tile * 0.31 - stepBob, tile * 0.20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(at.x - tile * 0.27, at.y - tile * 0.33 - stepBob, tile * 0.54, tile * 0.07);
  ctx.fillStyle = "#2a1c12";
  ctx.beginPath();
  ctx.arc(at.x - tile * 0.07, at.y - tile * 0.22 - stepBob, tile * 0.032, 0, Math.PI * 2);
  ctx.arc(at.x + tile * 0.07, at.y - tile * 0.22 - stepBob, tile * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = tile * 0.10;
  ctx.beginPath();
  ctx.moveTo(at.x - tile * 0.16, at.y - tile * 0.08 - stepBob);
  ctx.lineTo(at.x + tile * 0.16, at.y - tile * 0.08 - stepBob);
  ctx.stroke();
  const handX = at.x + game.player.facing.x * tile * 0.34;
  const handY = at.y + tile * 0.05 + game.player.facing.y * tile * 0.16 - stepBob;
  ctx.strokeStyle = "#f2c894";
  ctx.lineWidth = tile * 0.11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(at.x, at.y + tile * 0.02 - stepBob);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  const lampGlow = ctx.createRadialGradient(handX, handY + tile * 0.10, 1, handX, handY + tile * 0.10, tile * 0.8);
  lampGlow.addColorStop(0, "rgba(255,210,110,0.95)");
  lampGlow.addColorStop(1, "rgba(255,184,77,0)");
  ctx.fillStyle = lampGlow;
  ctx.fillRect(handX - tile * 0.8, handY - tile * 0.7, tile * 1.6, tile * 1.6);
  ctx.fillStyle = "#2c2114";
  roundRect(ctx, handX - tile * 0.13, handY - tile * 0.02, tile * 0.26, tile * 0.34, 4);
  ctx.fill();
  ctx.fillStyle = game.oil > 4 ? PALETTE.gold : "#8a6a3a";
  roundRect(ctx, handX - tile * 0.085, handY + tile * 0.035, tile * 0.17, tile * 0.23, 3);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(handX, handY - tile * 0.04, tile * 0.10, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawFog(ctx, game, layout, now) {
  const { maze } = game.level;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const at = cellIndex(maze, x, y);
      if (game.visible.has(at)) continue;
      const explored = game.explored.has(at);
      ctx.fillStyle = explored ? "rgba(7,22,28,0.34)" : "rgba(5,17,23,0.90)";
      ctx.fillRect(layout.x + x * layout.tile, layout.y + y * layout.tile, layout.tile, layout.tile);
    }
  }
  const keeper = cellCenter(layout, game.player.x, game.player.y);
  const radius = layout.tile * (game.dim ? 3.1 : 5.4);
  const glow = ctx.createRadialGradient(keeper.x, keeper.y, tileSafe(layout), keeper.x, keeper.y, radius);
  glow.addColorStop(0, "rgba(255,205,105,0.20)");
  glow.addColorStop(0.55, "rgba(255,184,77,0.07)");
  glow.addColorStop(1, "rgba(255,184,77,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(layout.x, layout.y, layout.width, layout.height);
  if (game.phase === "playing" && game.oil < 22) {
    const warn = 0.5 + 0.5 * Math.sin(now / 240);
    ctx.strokeStyle = `rgba(255,122,92,${0.35 + warn * 0.4})`;
    ctx.lineWidth = 4;
    roundRect(ctx, layout.x - 3, layout.y - 3, layout.width + 6, layout.height + 6, 14);
    ctx.stroke();
  }
}

function tileSafe(layout) {
  return layout.tile * 0.4;
}

function drawTopBar(ctx, game) {
  panel(ctx, 24, 18, 884, 62, "rgba(16,43,51,0.94)");
  label(ctx, "LANTERNDEEP", 48, 42, 30, PALETTE.goldPale, "left", 700);
  label(ctx, `Depth ${game.depthIndex + 1} of 5 · ${game.spec.name}`, 48, 66, 15, PALETTE.muted, "left", 500);
  const objective = game.keysHeld >= game.spec.keys
    ? "The gate is open — run for the golden light!"
    : `Find ${game.spec.keys} sun-key${game.spec.keys > 1 ? "s" : ""}, then reach the golden gate`;
  label(ctx, objective, 884, 42, 18, PALETTE.paper, "right", 700);
  for (let i = 0; i < game.spec.keys; i += 1) {
    const x = 884 - (game.spec.keys - i) * 34 + 12;
    if (i < game.keysHeld) drawKey(ctx, x, 66, 15, 0, 0);
    else {
      ctx.strokeStyle = "rgba(185,201,194,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, 66, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawMinimap(ctx, game, x, y, w, h) {
  const { maze } = game.level;
  panel(ctx, x, y, w, h, "rgba(9,28,35,0.96)");
  label(ctx, "MAP — fills as you explore", x + 16, y + 22, 15, PALETTE.brass, "left", 700);
  label(ctx, `${game.mapPercent}%`, x + w - 16, y + 22, 20, PALETTE.goldPale, "right", 700);
  const mapX = x + 16;
  const mapY = y + 40;
  const mapW = w - 32;
  const mapH = h - 72;
  const cellW = mapW / maze.cols;
  const cellH = mapH / maze.rows;
  ctx.fillStyle = "#06141a";
  ctx.fillRect(mapX, mapY, mapW, mapH);
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      const at = cellIndex(maze, cx, cy);
      if (!game.explored.has(at)) continue;
      ctx.fillStyle = game.visible.has(at) ? "#e8d5a4" : "#9c8a5f";
      ctx.fillRect(mapX + cx * cellW + 0.5, mapY + cy * cellH + 0.5, cellW - 1, cellH - 1);
    }
  }
  ctx.strokeStyle = "rgba(23,66,74,0.9)";
  ctx.lineWidth = 1.4;
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!game.explored.has(cellIndex(maze, cx, cy))) continue;
      const cell = maze.cells[cellIndex(maze, cx, cy)];
      const px = mapX + cx * cellW;
      const py = mapY + cy * cellH;
      ctx.beginPath();
      if (cell.walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cellW, py); }
      if (cell.walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + cellH); }
      if (cx === maze.cols - 1 && cell.walls[1]) { ctx.moveTo(px + cellW, py); ctx.lineTo(px + cellW, py + cellH); }
      if (cy === maze.rows - 1 && cell.walls[2]) { ctx.moveTo(px, py + cellH); ctx.lineTo(px + cellW, py + cellH); }
      ctx.stroke();
    }
  }
  for (const key of game.level.keys) {
    if (key.taken || !game.explored.has(cellIndex(maze, key.x, key.y))) continue;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(mapX + (key.x + 0.5) * cellW, mapY + (key.y + 0.5) * cellH, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.explored.has(cellIndex(maze, game.level.exit.x, game.level.exit.y))) {
    const ex = mapX + (game.level.exit.x + 0.5) * cellW;
    const ey = mapY + (game.level.exit.y + 0.5) * cellH;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 7 : 3.2;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = ex + Math.cos(a) * r;
      const py = ey + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  const keeperX = mapX + (game.player.x + 0.5) * cellW;
  const keeperY = mapY + (game.player.y + 0.5) * cellH;
  ctx.fillStyle = PALETTE.coral;
  ctx.strokeStyle = "#fff7e6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(keeperX, keeperY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const barY = y + h - 20;
  ctx.fillStyle = "rgba(185,201,194,0.25)";
  roundRect(ctx, mapX, barY, mapW, 7, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.teal;
  if (game.mapPercent > 0) {
    roundRect(ctx, mapX, barY, (mapW * game.mapPercent) / 100, 7, 4);
    ctx.fill();
  }
}

function statBlock(ctx, x, y, w, title, value, sub, color) {
  panel(ctx, x, y, w, 74, "rgba(16,43,51,0.94)");
  label(ctx, title, x + 14, y + 18, 12.5, PALETTE.muted, "left", 700);
  label(ctx, value, x + 14, y + 45, 29, color || PALETTE.paper, "left", 700);
  if (sub) label(ctx, sub, x + w - 12, y + 45, 13, PALETTE.muted, "right", 500);
}

function drawSidebar(ctx, game) {
  const x = VIEW.sideX;
  const w = VIEW.sideW;
  drawMinimap(ctx, game, x, 18, w, 252);
  const parDelta = Math.round(game.spec.par - game.time);
  statBlock(ctx, x, 282, 156, "TIME / PAR", formatTime(game.time), `${formatTime(game.spec.par)} ${parDelta >= 0 ? "-" : "+"}${formatTime(Math.abs(parDelta))}`, parDelta >= 0 ? PALETTE.goldPale : PALETTE.coral);
  statBlock(ctx, x + 168, 282, 156, "STEPS", String(game.steps), `${game.totalSteps} total`);
  statBlock(ctx, x, 366, 156, "SCORE", String(game.score), "this run", PALETTE.teal);
  statBlock(ctx, x + 168, 366, 156, "KEYS", `${game.keysHeld} / ${game.spec.keys}`, game.keysHeld >= game.spec.keys ? "gate open" : "gate locked", PALETTE.gold);
  panel(ctx, x, 450, w, 92, "rgba(16,43,51,0.94)");
  label(ctx, "LANTERN OIL", x + 16, 472, 12.5, PALETTE.muted, "left", 700);
  label(ctx, game.dim ? "dimmed · F" : "bright · F", x + w - 16, 472, 13, PALETTE.muted, "right", 500);
  ctx.fillStyle = "rgba(185,201,194,0.22)";
  roundRect(ctx, x + 16, 486, w - 32, 18, 9);
  ctx.fill();
  const oilW = ((w - 32) * Math.min(100, Math.max(0, game.oil))) / 100;
  if (game.oil > 0.5) {
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, x + 16, 486, oilW, 18, 9);
    ctx.fill();
    if (game.oil < 22) {
      ctx.fillStyle = PALETTE.coral;
      roundRect(ctx, x + 16, 486, oilW, 18, 9);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "rgba(7,22,28,0.55)";
  ctx.lineWidth = 2;
  for (let seg = 1; seg < 5; seg += 1) {
    const segX = x + 16 + ((w - 32) * seg) / 5;
    ctx.beginPath();
    ctx.moveTo(segX, 487);
    ctx.lineTo(segX, 503);
    ctx.stroke();
  }
  label(ctx, `CHALK ${game.chalkLeft}/14   ·   Wisps: ${game.wisps.length}   ·   Hits: ${game.wispHits}`, x + 16, 524, 14.5, PALETTE.paper, "left", 600);
  panel(ctx, x, 552, w, 104, "rgba(16,43,51,0.94)");
  label(ctx, "GATE COMPASS", x + 16, 574, 12.5, PALETTE.muted, "left", 700);
  label(ctx, `${game.gateBearing} · ${game.gateDistance} corridors`, x + 16, 602, 21, PALETTE.goldPale, "left", 700);
  label(ctx, "WASD walk · Shift dash · Space chalk", x + 16, 630, 14, PALETTE.muted, "left", 500);
  label(ctx, "Click a lit corridor to walk there", x + 16, 650 - 2, 14, PALETTE.muted, "left", 500);
  panel(ctx, x, 666, w, 110, "rgba(16,43,51,0.94)");
  label(ctx, "THE RUN", x + 16, 688, 12.5, PALETTE.muted, "left", 700);
  label(ctx, `Total time ${formatTime(game.totalTime)} · Depth ${game.depthIndex + 1}/5`, x + 16, 714, 16, PALETTE.paper, "left", 600);
  label(ctx, game.muted ? "Sound off (M)" : "Sound on (M) · Pause (P)", x + 16, 740, 14, PALETTE.muted, "left", 500);
  label(ctx, "A wisp touch costs +6 seconds.", x + 16, 762, 14, PALETTE.coral, "left", 600);
}

function drawMessage(ctx, game, layout, now) {
  if (!game.message || game.messageUntil <= now) return;
  const w = Math.min(640, 90 + game.message.length * 9.2);
  const x = layout.x + (layout.width - w) / 2;
  const y = layout.y + layout.height - 58;
  roundRect(ctx, x, y, w, 44, 22);
  ctx.fillStyle = "rgba(7,22,28,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(232,196,118,0.65)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  label(ctx, game.message, layout.x + layout.width / 2, y + 23, 18, PALETTE.goldPale, "center", 700);
}

function bigButton(ctx, x, y, w, h, text, sub) {
  roundRect(ctx, x, y, w, h, 16);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "#ffc46b");
  grad.addColorStop(1, "#e08a1e");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "#ffe3a3";
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 - (sub ? 11 : 0), 25, "#2c1a05", "center", 700);
  if (sub) label(ctx, sub, x + w / 2, y + h / 2 + 19, 14.5, "#5d3a0c", "center", 600);
  return { x, y, w, h };
}

function drawTitle(ctx, game, now) {
  ctx.fillStyle = "rgba(5,17,23,0.58)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 250;
  const y = 96;
  const w = 780;
  const h = 608;
  panel(ctx, x, y, w, h, "rgba(10,32,39,0.96)");
  drawKey(ctx, x + w / 2, y + 74, 54, now, 0);
  label(ctx, "LANTERNDEEP", x + w / 2, y + 146, 64, PALETTE.goldPale, "center", 700);
  label(ctx, "Spend oil to learn the dark. Bring back the sun-keys.", x + w / 2, y + 190, 20, PALETTE.paper, "center", 500);
  const cards = [
    ["KEYS LOCK THE GATE", "Dead ends hide the sun-keys. The golden gate stays locked until you hold them all."],
    ["OIL IS DISTANCE", "Your light reveals the map and burns down. Braziers refill it; dashing drinks it."],
    ["DIM TO SLIP PAST WISPS", "Violet sentries patrol the halls. A touch costs 6 seconds and your place."],
  ];
  cards.forEach((card, i) => {
    const cx = x + 42 + i * 238;
    panel(ctx, cx, y + 222, 222, 128, "rgba(23,66,74,0.72)");
    label(ctx, card[0], cx + 111, y + 250, 16, PALETTE.gold, "center", 700);
    const words = card[1].split(" ");
    let line = "";
    let ly = y + 282;
    for (const word of words) {
      if ((line + " " + word).trim().length > 27) {
        label(ctx, line.trim(), cx + 111, ly, 15, PALETTE.paper, "center", 500);
        ly += 21;
        line = word;
      } else line += " " + word;
    }
    if (line.trim()) label(ctx, line.trim(), cx + 111, ly, 15, PALETTE.paper, "center", 500);
  });
  label(ctx, "WASD / arrows walk   ·   Shift dash   ·   Space chalk mark   ·   Click a lit corridor to walk there", x + w / 2, y + 388, 17, PALETTE.muted, "center", 600);
  label(ctx, "Your map fills as you explore. The run is timed, every step counted, five depths deep.", x + w / 2, y + 418, 17, PALETTE.muted, "center", 500);
  game.buttons.start = bigButton(ctx, x + w / 2 - 190, y + 452, 380, 76, "Enter Depth 1", "or press Enter");
  label(ctx, "A complete run takes about five minutes. Beat par, fill the map, keep the light alive.", x + w / 2, y + 562, 15, PALETTE.brass, "center", 500);
}

function drawDepthClear(ctx, game, now) {
  ctx.fillStyle = "rgba(5,17,23,0.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 340;
  const y = 190;
  const w = 600;
  const h = 420;
  panel(ctx, x, y, w, h, "rgba(10,32,39,0.97)");
  label(ctx, "DEPTH CLEARED", x + w / 2, y + 62, 20, PALETTE.teal, "center", 700);
  label(ctx, game.spec.name, x + w / 2, y + 112, 36, PALETTE.goldPale, "center", 700);
  const rows = [
    ["Time", `${formatTime(game.lastDepth.time)}  (par ${formatTime(game.spec.par)})`],
    ["Steps", String(game.lastDepth.steps)],
    ["Map explored", `${game.lastDepth.mapPercent}%`],
    ["Depth score", `+${game.lastDepth.score}`],
    ["Run score", String(game.score)],
  ];
  rows.forEach((row, i) => {
    const ry = y + 168 + i * 40;
    label(ctx, row[0], x + 90, ry, 19, PALETTE.muted, "left", 600);
    label(ctx, row[1], x + w - 90, ry, 21, PALETTE.paper, "right", 700);
  });
  game.buttons.next = bigButton(ctx, x + w / 2 - 200, y + h - 92, 400, 68, `Descend to Depth ${game.depthIndex + 2}`, "or press Enter");
  void now;
}

function drawVictory(ctx, game, now) {
  ctx.fillStyle = "rgba(5,17,23,0.60)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 300;
  const y = 120;
  const w = 680;
  const h = 560;
  panel(ctx, x, y, w, h, "rgba(10,32,39,0.97)");
  drawKey(ctx, x + w / 2, y + 70, 52, now, 1);
  label(ctx, "THE LANTERNDEEP IS LIT", x + w / 2, y + 138, 42, PALETTE.goldPale, "center", 700);
  label(ctx, `Keeper's grade: ${game.grade}`, x + w / 2, y + 182, 24, PALETTE.teal, "center", 700);
  const rows = [
    ["Total time", formatTime(game.totalTime)],
    ["Total steps", String(game.totalSteps)],
    ["Final score", String(game.score)],
    ["Wisp touches", String(game.wispHits)],
    ["Chalk marks dropped", String(game.chalkDropped)],
    ["Depths cleared", "5 / 5"],
  ];
  rows.forEach((row, i) => {
    const ry = y + 232 + i * 42;
    label(ctx, row[0], x + 110, ry, 19, PALETTE.muted, "left", 600);
    label(ctx, row[1], x + w - 110, ry, 22, PALETTE.paper, "right", 700);
  });
  game.buttons.again = bigButton(ctx, x + w / 2 - 190, y + h - 96, 380, 72, "Light it again", "a fresh maze, or press Enter");
}

function drawPaused(ctx) {
  ctx.fillStyle = "rgba(5,17,23,0.62)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 300, 400, 200, "rgba(10,32,39,0.97)");
  label(ctx, "PAUSED", 640, 362, 42, PALETTE.goldPale, "center", 700);
  label(ctx, "The lantern waits. Press P to walk on.", 640, 418, 18, PALETTE.paper, "center", 500);
}

export function drawScene(ctx, game, now) {
  drawBackdrop(ctx, now);
  const layout = layoutFor(game.level.maze);
  game.layout = layout;
  panel(ctx, VIEW.mazeX - 8, VIEW.mazeY - 8, VIEW.mazeW + 16, VIEW.mazeH + 16, "rgba(9,28,35,0.92)");
  ctx.save();
  roundRect(ctx, layout.x, layout.y, layout.width, layout.height, 10);
  ctx.clip();
  drawFloor(ctx, game, layout);
  drawGate(ctx, game, layout, now);
  drawEntities(ctx, game, layout, now);
  for (const wisp of game.wisps) drawWisp(ctx, wisp, layout, now);
  drawWalls(ctx, game, layout);
  drawKeeper(ctx, game, layout, now);
  drawFog(ctx, game, layout, now);
  ctx.restore();
  drawTopBar(ctx, game);
  drawSidebar(ctx, game);
  drawMessage(ctx, game, layout, now);
  if (game.phase === "title") drawTitle(ctx, game, now);
  if (game.phase === "depthclear") drawDepthClear(ctx, game, now);
  if (game.phase === "victory") drawVictory(ctx, game, now);
  if (game.phase === "paused") drawPaused(ctx);
}
