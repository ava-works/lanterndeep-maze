// Deterministic scenes for screenshots: the game's own code, posed mid-run
// so the cover shows a real maze, a real map half-filled, and a real HUD.

export function shotPlan(name) {
  const plans = {
    cover: {
      depth: 1, seed: 12070032, phase: "playing", routeFraction: 0.55,
      keysHeld: 1, oil: 68, time: 47, steps: 84, score: 1840,
      chalkLeft: 9, wispHits: 0, message: "One sun-key found — the gate wants one more.",
    },
    title: {
      depth: 0, seed: 12071201, phase: "title", routeFraction: 0.3,
      keysHeld: 0, oil: 100, time: 0, steps: 0, score: 0,
      chalkLeft: 14, wispHits: 0, message: "",
    },
    deep: {
      depth: 3, seed: 12070034, phase: "playing", routeFraction: 0.48,
      keysHeld: 2, oil: 41, time: 83, steps: 204, score: 5120,
      chalkLeft: 6, wispHits: 1, message: "Oil low — find a brazier, or dim the lantern (F).",
    },
    victory: {
      depth: 4, seed: 12070040, phase: "victory", routeFraction: 0.97,
      keysHeld: 3, oil: 57, time: 118, steps: 286, score: 9840,
      chalkLeft: 4, wispHits: 2, message: "",
    },
  };
  return plans[name] || null;
}

export function shotNames() {
  return ["cover", "title", "deep", "victory"];
}
