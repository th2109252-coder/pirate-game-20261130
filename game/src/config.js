// Blacktide — Captain's Fortune. Every tuning number and colour in one place.
// The chart is a fixed 1280x720 logical area; the renderer scales it to the window.
// The right-hand strip (x >= 1004) is the crew & cargo panel; the sea is x < 1004.
export const VIEW = { width: 1280, height: 720 };
export const PANEL_X = 1004;
export const SEA = { x: 0, y: 0, width: PANEL_X, height: VIEW.height };

export const STEP = 1 / 60;

export const SHIP = {
  maxSpeed: 170,
  accel: 90,
  turnRate: 1.9,
  radius: 26,
  hullMax: 100,
  cannonRange: 270,
  cannonArc: 0.62, // half-angle of the firing cone, radians
  cannonCooldown: 0.55,
  ballSpeed: 420,
  ballDamage: 34,
};

export const ENEMY = {
  sloop: { hull: 40, speed: 95, fireRange: 230, fireCooldown: 2.6, damage: 6, gold: 60, rum: 2, spice: 1, score: 100 },
  brig: { hull: 80, speed: 75, fireRange: 250, fireCooldown: 2.2, damage: 9, gold: 120, rum: 4, spice: 2, score: 200 },
  galleon: { hull: 140, speed: 58, fireRange: 270, fireCooldown: 1.9, damage: 13, gold: 220, rum: 6, spice: 4, score: 350 },
};

export const WIN_GOLD = 1500;
export const START_GOLD = 120;
export const START_RUM = 6;
export const START_SPICE = 3;
export const START_BALLS = 40;

export const CREW = [
  { name: 'Mara Voss', role: 'Captain', skill: 'Dead reckoning' },
  { name: 'Jonah Pike', role: 'First Mate', skill: 'Rigging' },
  { name: 'Bess Okafor', role: 'Master Gunner', skill: 'Broadside' },
  { name: 'Tomas Rye', role: 'Cook', skill: 'Hardtack' },
  { name: 'Kit Marlowe', role: 'Lookout', skill: 'Sharp eyes' },
  { name: 'Ana Duarte', role: 'Carpenter', skill: 'Hull repair' },
  { name: 'Finn Halloran', role: 'Boatswain', skill: 'Knots' },
  { name: 'Sable Quinn', role: 'Quartermaster', skill: 'Cargo' },
];

export const PALETTE = {
  seaDeep: '#0d3a5c',
  sea: '#14608c',
  seaLight: '#1b7aa8',
  chartLine: 'rgba(214, 186, 130, 0.20)',
  chartInk: '#d8c08a',
  parchment: '#e8d5a4',
  parchmentDark: '#c9ad72',
  panel: '#1d2f45',
  panelEdge: '#d8c08a',
  ink: '#20242a',
  text: '#f3ead2',
  muted: '#9fb4c4',
  gold: '#f2c94c',
  hull: '#7ee787',
  hullLow: '#e5534b',
  rum: '#c98a3d',
  spice: '#b06ab0',
  enemySail: '#e8e0d0',
  playerSail: '#f7f1de',
  flag: '#d43d2a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'blacktide.best';
