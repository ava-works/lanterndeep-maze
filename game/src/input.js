// Keyboard and mouse, translated into intentions the game loop can read.

const KEY_DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

export function createInput(canvas, handlers) {
  const held = new Set();
  const state = {
    dash: false,
    pointer: null,
  };

  function onKeyDown(event) {
    if (KEY_DIRECTIONS[event.code] || event.code === "Space") event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") state.dash = true;
    handlers.onKey(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") state.dash = false;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerMove(event) {
    state.pointer = canvasPoint(event);
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    state.pointer = point;
    handlers.onClick(point);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);

  return {
    state,
    moveVector() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const dir = KEY_DIRECTIONS[code];
        if (dir) {
          x += dir.x;
          y += dir.y;
        }
      }
      const length = Math.hypot(x, y);
      if (length === 0) return { x: 0, y: 0 };
      return { x: x / length, y: y / length };
    },
    anyMoveKey() {
      for (const code of held) if (KEY_DIRECTIONS[code]) return true;
      return false;
    },
  };
}
