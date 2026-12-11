// Shared constants for When the Mountain Calls: the pass is nine regions in a
// 3 x 3 grid, each region 24 x 12 tiles, joined by mountain gates.
export const REGION_W = 24;
export const REGION_H = 12;
export const REGIONS_X = 3;
export const REGIONS_Y = 3;
export const COLS = REGION_W * REGIONS_X;
export const ROWS = REGION_H * REGIONS_Y;

// Tile glyphs. Plain ASCII only: the whole mountain is drawn in characters.
export const TILE = {
  WALL: '#',
  FLOOR: '.',
  GRASS: ',',
  PINE: 'T',
  SNOW: '*',
  ICE: '=',
  CHASM: '~',
  BOULDER: 'O',
  HEARTH: 'H',
  SIGNPOST: '?',
  ALTAR: 'X',
  RELIC: '%',
};

export const THEMES = {
  meadow: { name: 'Meadow', floor: TILE.GRASS },
  forest: { name: 'Pine Forest', floor: TILE.FLOOR },
  scree: { name: 'Scree Slope', floor: TILE.FLOOR },
  frozen: { name: 'Frozen Fall', floor: TILE.FLOOR },
  cave: { name: 'Dark Cave', floor: TILE.FLOOR },
  chasm: { name: 'Deep Chasm', floor: TILE.FLOOR },
  blizzard: { name: 'Blizzard Ridge', floor: TILE.FLOOR },
  shrine: { name: 'Old Shrine', floor: TILE.FLOOR },
  summit: { name: 'The Summit', floor: TILE.SNOW },
};

// The terrain that gates a region, and the gear that opens it.
export const GATES = {
  frozen: { tile: TILE.ICE, gear: 'crampons', verb: 'Too slick — crampons open the ice.' },
  chasm: { tile: TILE.CHASM, gear: 'rope', verb: 'Too wide to cross — a rope opens the way.' },
  cave: { tile: null, gear: 'lantern', verb: 'Too dark to see — a lantern opens the cave.' },
  blizzard: { tile: TILE.SNOW, gear: 'cloak', verb: 'The wind bites — a warm cloak opens the ridge.' },
};

export const GEAR = {
  axe: { glyph: 'a', name: 'Iron Axe', text: 'Iron Axe (+2 damage)' },
  torch: { glyph: 't', name: 'Torch', text: 'Torch (scares wolves, 3 charges)' },
  crampons: { glyph: 'c', name: 'Crampons', text: 'Crampons (cross ice)' },
  rope: { glyph: 'r', name: 'Rope', text: 'Rope (cross the chasm)' },
  lantern: { glyph: 'l', name: 'Lantern', text: 'Lantern (see in the dark)' },
  cloak: { glyph: 'C', name: 'Warm Cloak', text: 'Warm Cloak (stand the blizzard)' },
};

export const QUESTS = {
  relic: { name: 'Recover the Relic', target: 'the Sunken Relic at the summit shrine' },
  curse: { name: 'Break the Curse', target: 'the cursed altar at the summit' },
  beast: { name: 'Drive Out the Beast', target: 'the beast lairing at the summit' },
};

export const COLORS = {
  bg: '#0b0e14',
  panel: '#11161f',
  line: '#2a3442',
  header: '#e8e2d0',
  dim: '#5a6b7d',
  text: '#c9d4e0',
  bright: '#f2ead8',
  gold: '#ffd75e',
  wall: '#5a6b7d',
  floor: '#7d8b9a',
  grass: '#6a8f5f',
  pine: '#3f7a4a',
  snow: '#cfd8e3',
  ice: '#7fd4e6',
  chasm: '#3a6ea5',
  boulder: '#8a97a5',
  hearth: '#ff9d5c',
  signpost: '#ffd75e',
  altar: '#b78cff',
  relic: '#ffd75e',
  player: '#ffd75e',
  wolf: '#c98a5a',
  brigand: '#e06c5a',
  beast: '#ff4d6d',
  gear: '#ffd75e',
  danger: '#ff6b5e',
  ok: '#7ddc8a',
};
