// Lanterndeep tuning: five depths, one lantern, and a gate that wants its keys.

export const VIEW = {
  width: 1280,
  height: 800,
  mazeX: 24,
  mazeY: 96,
  mazeW: 884,
  mazeH: 680,
  sideX: 932,
  sideW: 324,
};

export const PALETTE = {
  ink: "#07161c",
  deep: "#0b2027",
  panel: "#102b33",
  panelEdge: "#2b4c52",
  floorA: "#d9c493",
  floorB: "#cdb281",
  floorDark: "#8a744e",
  wall: "#17424a",
  wallTop: "#2a6a6b",
  wallEdge: "#0a2c33",
  gold: "#ffb84d",
  goldPale: "#ffe3a3",
  brass: "#e8c476",
  paper: "#f7ead0",
  muted: "#b9c9c2",
  teal: "#39c2a5",
  coral: "#ff7a5c",
  violet: "#9a7bff",
  chalk: "#fff7e6",
};

export const DEPTHS = [
  { name: "The Sunken Vestibule", cols: 19, rows: 13, keys: 1, wisps: 1, braziers: 2, loops: 5, par: 55, oil: 100 },
  { name: "Halls of the Drowned Bell", cols: 21, rows: 15, keys: 2, wisps: 2, braziers: 3, loops: 7, par: 80, oil: 100 },
  { name: "The Mothlight Galleries", cols: 23, rows: 15, keys: 2, wisps: 3, braziers: 3, loops: 9, par: 95, oil: 96 },
  { name: "Vaults of the Ninth Tide", cols: 25, rows: 17, keys: 3, wisps: 4, braziers: 4, loops: 11, par: 120, oil: 94 },
  { name: "The Lanterndeep Itself", cols: 27, rows: 17, keys: 3, wisps: 5, braziers: 4, loops: 13, par: 140, oil: 92 },
];

export const TUNING = {
  walkSpeed: 3.35, // maze cells per second
  dashSpeed: 5.6,
  dashOilPerSecond: 7,
  oilPerSecond: 0.62,
  dimOilPerSecond: 0.3,
  brazierOil: 46,
  lanternRadius: 3.6, // cells revealed around the keeper
  dimRadius: 2.1,
  wispSpeed: 1.55,
  wispPenaltySeconds: 6,
  chalkPerDepth: 14,
  keyScore: 350,
  brazierScore: 60,
  mapScorePerPercent: 6,
  depthScore: 900,
};

export const CONTROLS = [
  ["WASD / Arrows", "walk the corridors"],
  ["Shift", "dash — burns lantern oil"],
  ["Space", "drop a chalk mark"],
  ["Click a lit corridor", "walk there along your map"],
  ["F", "dim the lantern — slower oil, shorter sight"],
  ["P / Esc", "pause"],
  ["M", "mute"],
];
