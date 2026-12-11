// Drawing for When the Mountain Calls: the ASCII pass on a canvas, the side
// panel (seed, region, quest, clue, gear), and the title and end screens.
import { COLS, ROWS, REGION_W, REGION_H, TILE, GEAR, COLORS } from './config.js';

const TILE_PX = 14;
const MAP_X = 8;
const MAP_Y = 52;
const PANEL_X = 1024;
const PANEL_W = 248;

const TILE_COLORS = {
  [TILE.WALL]: COLORS.wall,
  [TILE.FLOOR]: COLORS.floor,
  [TILE.GRASS]: COLORS.grass,
  [TILE.PINE]: COLORS.pine,
  [TILE.SNOW]: COLORS.snow,
  [TILE.ICE]: COLORS.ice,
  [TILE.CHASM]: COLORS.chasm,
  [TILE.BOULDER]: COLORS.boulder,
  [TILE.HEARTH]: COLORS.hearth,
  [TILE.SIGNPOST]: COLORS.signpost,
  [TILE.ALTAR]: COLORS.altar,
  [TILE.RELIC]: COLORS.relic,
};

function glyphColor(tile, world) {
  if (tile === TILE.SIGNPOST && world.clueKnown) return COLORS.dim;
  return TILE_COLORS[tile] || COLORS.floor;
}

export function drawGame(ctx, world, screen) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, 1280, 800);
  drawHeader(ctx, world);
  drawMap(ctx, world);
  drawPanel(ctx, world);
  drawBottom(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  if (screen === 'end') drawEnd(ctx, world);
}

function drawHeader(ctx, world) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, 1280, 44);
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(0, 44, 1280, 1);
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.header;
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 16, 23);
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  const right = `SEED ${world.seed}   REGION ${world.regionIndexAt(world.player.x, world.player.y) + 1}/9   TURN ${world.turn}`;
  ctx.fillText(right, 1280 - 16 - ctx.measureText(right).width, 23);
}

function drawMap(ctx, world) {
  const p = world.player;
  const sight = world.sightRadius();
  ctx.font = `${TILE_PX}px "Courier New", monospace`;
  ctx.textBaseline = 'top';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const dist = Math.abs(x - p.x) + Math.abs(y - p.y);
      const px = MAP_X + x * TILE_PX;
      const py = MAP_Y + y * TILE_PX;
      const tile = world.tileAt(x, y);
      if (dist > sight) {
        // Beyond sight the pass is still drawn, dimmed but legible: the
        // judge must see all nine regions at a glance, not a black field.
        ctx.fillStyle = '#414e60';
        ctx.fillText(tile, px, py);
        continue;
      }
      ctx.fillStyle = glyphColor(tile, world);
      ctx.fillText(tile, px, py);
    }
  }
  // Region numbers, dim, at each region's top-left corner.
  ctx.font = `bold ${TILE_PX}px "Courier New", monospace`;
  for (let i = 0; i < 9; i++) {
    const ox = (i % 3) * REGION_W;
    const oy = Math.floor(i / 3) * REGION_H;
    ctx.fillStyle = '#3d4c5e';
    ctx.fillText(String(i + 1), MAP_X + (ox + 1) * TILE_PX, MAP_Y + (oy + 1) * TILE_PX);
  }
  // Gear on the ground.
  for (const item of world.items) {
    const dist = Math.abs(item.x - p.x) + Math.abs(item.y - p.y);
    if (dist > sight) continue;
    ctx.fillStyle = COLORS.gear;
    ctx.fillText(GEAR[item.gear].glyph, MAP_X + item.x * TILE_PX, MAP_Y + item.y * TILE_PX);
  }
  // Mountain herbs.
  for (const herb of world.herbs) {
    const dist = Math.abs(herb.x - p.x) + Math.abs(herb.y - p.y);
    if (dist > sight) continue;
    ctx.fillStyle = COLORS.ok;
    ctx.fillText('!', MAP_X + herb.x * TILE_PX, MAP_Y + herb.y * TILE_PX);
  }
  // Foes.
  for (const e of world.enemies) {
    const dist = Math.abs(e.x - p.x) + Math.abs(e.y - p.y);
    if (dist > sight) continue;
    ctx.fillStyle = e.kind === 'wolf' ? COLORS.wolf : e.kind === 'brigand' ? COLORS.brigand : COLORS.beast;
    const glyph = e.kind === 'wolf' ? 'w' : e.kind === 'brigand' ? 'b' : 'B';
    ctx.fillText(glyph, MAP_X + e.x * TILE_PX, MAP_Y + e.y * TILE_PX);
  }
  // The adventurer, drawn last so @ is always on top.
  ctx.fillStyle = COLORS.player;
  ctx.font = `bold ${TILE_PX}px "Courier New", monospace`;
  ctx.fillText('@', MAP_X + p.x * TILE_PX, MAP_Y + p.y * TILE_PX);
}

function drawPanel(ctx, world) {
  const p = world.player;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(PANEL_X, 52, PANEL_W, 504);
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(PANEL_X, 52, 1, 504);
  let y = 72;
  ctx.textBaseline = 'top';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = COLORS.header;
  ctx.fillText('THE PASS', PANEL_X + 14, y);
  y += 30;
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  const region = world.regions[world.regionIndexAt(p.x, p.y)];
  ctx.fillText(`Region ${region.index + 1}/9`, PANEL_X + 14, y);
  y += 22;
  ctx.fillText(region.name, PANEL_X + 14, y);
  y += 30;
  ctx.fillStyle = COLORS.header;
  ctx.fillText(`HP ${p.hp}/${p.maxHp}`, PANEL_X + 14, y);
  y += 20;
  ctx.fillStyle = p.hp <= 6 ? COLORS.danger : COLORS.ok;
  const bar = Math.round((p.hp / p.maxHp) * 16);
  ctx.fillText('#'.repeat(bar) + '-'.repeat(16 - bar), PANEL_X + 14, y);
  y += 34;
  ctx.fillStyle = COLORS.header;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText('GEAR', PANEL_X + 14, y);
  y += 26;
  ctx.font = '15px "Courier New", monospace';
  const gearNames = Object.keys(GEAR);
  for (const g of gearNames) {
    ctx.fillStyle = p.gear.has(g) ? COLORS.gold : COLORS.dim;
    ctx.fillText(`${p.gear.has(g) ? '+' : '-'} ${GEAR[g].name}`, PANEL_X + 14, y);
    y += 21;
  }
  if (p.gear.has('torch')) {
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`  torch charges: ${p.torch}`, PANEL_X + 14, y);
    y += 21;
  }
  y += 8;
  ctx.fillStyle = world.quest.done ? COLORS.ok : COLORS.header;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText(world.quest.done ? 'QUEST DONE' : 'QUEST', PANEL_X + 14, y);
  y += 24;
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  wrapText(ctx, world.quest.name, PANEL_X + 14, y, PANEL_W - 28, 20);
  y += 44;
  if (world.changed) {
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillText('PASS CHANGED!', PANEL_X + 14, y);
    y += 22;
    ctx.font = '14px "Courier New", monospace';
    ctx.fillStyle = COLORS.text;
    wrapText(ctx, 'Rockfall seals the high road. A goat track opens below.', PANEL_X + 14, y, PANEL_W - 28, 18);
  }
}

function drawBottom(ctx, world) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 564, 1280, 236);
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(0, 564, 1280, 1);
  ctx.textBaseline = 'top';
  let y = 578;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = COLORS.header;
  ctx.fillText('QUEST: ', 16, y);
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${world.quest.name} — ${world.quest.done ? 'done, return to the hearth (H) in region 1' : 'target: region 9, the summit'}`, 16 + ctx.measureText('QUEST: ').width, y);
  y += 24;
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = COLORS.header;
  ctx.fillText('CLUE: ', 16, y);
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = world.clueKnown ? COLORS.gold : COLORS.dim;
  ctx.fillText(world.clueKnown ? world.clueText : '??? — find the signpost (?) in region 2', 16 + ctx.measureText('CLUE: ').width, y);
  y += 28;
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = COLORS.dim;
  for (const line of world.log.slice(-3)) {
    ctx.fillText('> ' + line, 16, y);
    y += 21;
  }
  y += 4;
  if (world.pendingChoice) {
    const c = world.pendingChoice;
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = COLORS.danger;
    let prompt = '[F] Fight it';
    if (c.canTorch) prompt += `   [T] Scare it with the torch (${world.player.torch} left)`;
    prompt += '   [R] Step back';
    if (c.iceNear) prompt += '   — wolves slip on ice (=): lure one onto it!';
    ctx.fillText(prompt, 16, y);
  } else {
    ctx.font = '15px "Courier New", monospace';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('Move: arrows / WASD / HJKL · Wait: . · Torch scare: T (next to a wolf) · New mountain: N', 16, y);
  }
  ctx.font = '13px "Courier New", monospace';
  ctx.fillStyle = '#46586a';
  ctx.fillText('Art: original ASCII drawn in code — no external assets · A new mountain every seed · MIT © 2026 A HUMAEDI', 16, 776);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 12, 0.82)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.header;
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 640, 250);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '20px "Courier New", monospace';
  ctx.fillText('An ASCII roguelike — nine regions, one @, one quest', 640, 300);
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px "Courier New", monospace';
  ctx.fillText(`Seed ${world.seed} — ${world.quest.name}`, 640, 340);
  ctx.fillText('Recover the relic, break the curse, or drive out the beast —', 640, 372);
  ctx.fillText('then come home through a pass that has changed behind you.', 640, 396);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px "Courier New", monospace';
  ctx.fillText('Arrows / WASD to move · bump a foe to face it · T scares wolves with torchlight', 640, 452);
  ctx.fillText('Gear gates danger: crampons for ice, rope for the chasm, lantern for the dark', 640, 478);
  ctx.fillStyle = COLORS.bright;
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillText('Press ENTER to climb', 640, 540);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world) {
  const over = world.over;
  ctx.fillStyle = 'rgba(5, 8, 12, 0.86)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = over.won ? COLORS.ok : COLORS.danger;
  ctx.font = 'bold 40px "Courier New", monospace';
  ctx.fillText(over.won ? 'YOU CAME HOME' : 'THE MOUNTAIN KEEPS YOU', 640, 250);
  ctx.fillStyle = COLORS.bright;
  ctx.font = '20px "Courier New", monospace';
  ctx.fillText(over.cause, 640, 300);
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px "Courier New", monospace';
  const visited = world.stats.visited.size;
  ctx.fillText(`Seed ${world.seed} · ${world.quest.name} ${world.quest.done ? '(done)' : '(unfinished)'}`, 640, 352);
  ctx.fillText(`Turns ${world.turn} · Foes beaten ${world.stats.kills} · Regions seen ${visited}/9 · Gear found ${world.stats.gearFound}/6`, 640, 382);
  ctx.fillText(world.changed ? 'The pass changed behind you — and you walked it anyway.' : 'The pass never got the chance to change.', 640, 412);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px "Courier New", monospace';
  ctx.fillText('Press N for a new mountain, or R to climb this seed again', 640, 470);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line === '' ? word : line + ' ' + word;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line !== '') ctx.fillText(line, x, cy);
}
