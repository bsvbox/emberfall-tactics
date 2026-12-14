// Emberfall Tactics: board geometry, terrain and unit class tables.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 28;
export const BOARD_Y = 96;
export const PANEL_X = 800;

export const TERRAIN = {
  '.': { name: 'Plains', cost: 1, def: 0, evade: 0, heal: 0, color: '#7d9b52', dark: '#6d8a46' },
  'F': { name: 'Emberwood', cost: 2, def: 1, evade: 20, heal: 0, color: '#4a6b3a', dark: '#3e5c30' },
  'H': { name: 'High Ridge', cost: 2, def: 1, evade: 10, heal: 0, color: '#9a8a68', dark: '#877857' },
  'W': { name: 'Ashwater', cost: 99, def: 0, evade: 0, heal: 0, color: '#3d6a8a', dark: '#33597a' },
  'B': { name: 'Stone Bridge', cost: 1, def: 0, evade: 0, heal: 0, color: '#8d8578', dark: '#7a7264' },
  'T': { name: 'Wayfort', cost: 1, def: 2, evade: 10, heal: 5, color: '#a08b62', dark: '#8d7952' },
};

// The ford at Emberfall: a river splits the field, one bridge, woods on both banks.
export const MAP_ROWS = [
  '....F.W..F..',
  '.F....W...H.',
  '...H..W.F...',
  '.T....B.....',
  '....F.W..F..',
  '..F...W...T.',
  '.H....W.F...',
  '....F.W.....',
  '..F...W..H..',
];

export const CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 32, atk: 10, def: 4, move: 4, range: [1, 1], speed: 5, skill: 6, color: '#4a7fc9', trim: '#d8e6f5', weapon: 'Ember Blade', blurb: 'Armoured anchor. Holds the bridge.' },
  archer: { label: 'Archer', glyph: 'A', hp: 21, atk: 9, def: 1, move: 4, range: [2, 3], speed: 8, skill: 10, color: '#58a05c', trim: '#e4f2d8', weapon: 'Yew Longbow', blurb: 'Strikes from two or three tiles.' },
  mage:   { label: 'Mage', glyph: 'M', hp: 19, atk: 12, def: 0, move: 4, range: [1, 2], speed: 6, skill: 8, color: '#9a5fc0', trim: '#efdcff', weapon: 'Cinder Tome', blurb: 'Fire splashes onto neighbours.' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 22, atk: 6, def: 2, move: 4, range: [1, 1], speed: 7, skill: 7, color: '#e0c46a', trim: '#fff3cf', weapon: 'Dawn Mace', blurb: 'Heals allies for 11 HP.' },
  lancer: { label: 'Lancer', glyph: 'L', hp: 27, atk: 9, def: 2, move: 6, range: [1, 1], speed: 9, skill: 7, color: '#c96a4a', trim: '#ffe3d3', weapon: 'Ash Lance', blurb: 'Charge: +3 damage after moving 3+.' },
  brute:  { label: 'Ashen Brute', glyph: 'B', hp: 30, atk: 11, def: 3, move: 4, range: [1, 1], speed: 4, skill: 4, color: '#8a4a4a', trim: '#f0d0c8', weapon: 'Scrap Maul', blurb: 'Slow, and hits like a falling gate.' },
  cinder: { label: 'Cinder Archer', glyph: 'c', hp: 20, atk: 8, def: 1, move: 4, range: [2, 3], speed: 8, skill: 8, color: '#a05a3a', trim: '#ffd9b8', weapon: 'Charred Bow', blurb: 'Picks at your back line.' },
  hexer:  { label: 'Hex Adept', glyph: 'h', hp: 18, atk: 11, def: 0, move: 4, range: [1, 2], speed: 6, skill: 8, color: '#6a4a7a', trim: '#e2d2f2', weapon: 'Hex Rod', blurb: 'Ash magic, splashes like fire.' },
  wolf:   { label: 'Thorn Wolf', glyph: 'w', hp: 18, atk: 7, def: 1, move: 7, range: [1, 1], speed: 11, skill: 9, color: '#5a5a66', trim: '#d8d8e2', weapon: 'Thorn Fangs', blurb: 'Fast. Circles to your flank.' },
  captain:{ label: 'Ember Captain', glyph: 'E', hp: 36, atk: 12, def: 4, move: 5, range: [1, 1], speed: 7, skill: 9, color: '#b03a2e', trim: '#ffd9a8', weapon: 'Captain’s Brand', blurb: 'The host breaks when he falls.' },
};

export const ROSTER = [
  { cls: 'knight', side: 'player', name: 'Ser Branna', x: 2, y: 3 },
  { cls: 'archer', side: 'player', name: 'Wren', x: 1, y: 1 },
  { cls: 'mage', side: 'player', name: 'Odile', x: 1, y: 5 },
  { cls: 'cleric', side: 'player', name: 'Tomas', x: 0, y: 3 },
  { cls: 'lancer', side: 'player', name: 'Perrin', x: 2, y: 7 },
  { cls: 'brute', side: 'enemy', name: 'Ghor', x: 8, y: 3 },
  { cls: 'cinder', side: 'enemy', name: 'Sable', x: 10, y: 1 },
  { cls: 'hexer', side: 'enemy', name: 'Mirelle', x: 10, y: 5 },
  { cls: 'wolf', side: 'enemy', name: 'Thornfang', x: 8, y: 7 },
  { cls: 'wolf', side: 'enemy', name: 'Briarjaw', x: 9, y: 2 },
  { cls: 'brute', side: 'enemy', name: 'Usk', x: 9, y: 6 },
  { cls: 'captain', side: 'enemy', name: 'Captain Vey', x: 10, y: 3 },
];
