// The mountain itself: seeded generation of nine regions, the quest, the gear
// that gates danger, the enemies, and the pass that changes behind you.
import { COLS, ROWS, REGION_W, REGION_H, TILE, THEMES, GATES, GEAR, QUESTS } from './config.js';
import { makeRng } from './random.js';

const DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

function regionIndexAt(x, y) {
  const rx = Math.min(2, Math.floor(x / REGION_W));
  const ry = Math.min(2, Math.floor(y / REGION_H));
  return ry * 3 + rx;
}

function regionOrigin(index) {
  return { x: (index % 3) * REGION_W, y: Math.floor(index / 3) * REGION_H };
}

export function createWorld(seedText) {
  const rng = makeRng(seedText);
  const grid = [];
  for (let y = 0; y < ROWS; y++) grid.push(new Array(COLS).fill(TILE.WALL));

  // Nine regions, 3 x 3. Region 1 is the base camp meadow, region 9 the summit.
  // Region 8 (the last before the summit) always holds gated terrain, so the
  // clue can name the one gear the way to the summit truly needs.
  const gatedTheme = rng.pick(['frozen', 'chasm', 'cave', 'blizzard']);
  const others = rng.shuffle(['forest', 'scree', 'shrine', 'frozen', 'chasm', 'cave', 'blizzard']);
  const themes = ['meadow', others[0], others[1], others[2], others[3], others[4], others[5], gatedTheme, 'summit'];
  const regions = themes.map((theme, i) => ({ index: i, theme, name: THEMES[theme].name }));

  for (let i = 0; i < 9; i++) {
    const o = regionOrigin(i);
    const floor = THEMES[themes[i]].floor;
    for (let y = o.y; y < o.y + REGION_H; y++) {
      for (let x = o.x; x < o.x + REGION_W; x++) grid[y][x] = floor;
    }
  }

  // Gates between neighbouring regions. Every shared border gets one gate;
  // a few get a second, so the pass has more than one way through.
  const gates = [];
  function carveGate(x, y) {
    grid[y][x] = TILE.FLOOR;
    gates.push({ x, y });
  }
  for (let ry = 0; ry < 3; ry++) {
    for (let rx = 0; rx < 2; rx++) {
      const bx = (rx + 1) * REGION_W;
      const y0 = ry * REGION_H;
      const gy = y0 + rng.int(2, REGION_H - 3);
      carveGate(bx - 1, gy);
      carveGate(bx, gy);
      if (rng.chance(0.35)) {
        const gy2 = y0 + rng.int(2, REGION_H - 3);
        carveGate(bx - 1, gy2);
        carveGate(bx, gy2);
      }
    }
  }
  for (let ry = 0; ry < 2; ry++) {
    for (let rx = 0; rx < 3; rx++) {
      const by = (ry + 1) * REGION_H;
      const x0 = rx * REGION_W;
      const gx = x0 + rng.int(2, REGION_W - 3);
      carveGate(gx, by - 1);
      carveGate(gx, by);
      if (rng.chance(0.35)) {
        const gx2 = x0 + rng.int(2, REGION_W - 3);
        carveGate(gx2, by - 1);
        carveGate(gx2, by);
      }
    }
  }

  // Walls between regions (the borders the gates cut through) and the outer
  // rim: every border tile is rock except the gates themselves.
  const gateKeys = new Set(gates.map((g) => `${g.x},${g.y}`));
  for (let y = 0; y < ROWS; y++) {
    for (const bx of [REGION_W, REGION_W * 2]) {
      if (!gateKeys.has(`${bx},${y}`)) grid[y][bx] = TILE.WALL;
      if (!gateKeys.has(`${bx - 1},${y}`)) grid[y][bx - 1] = TILE.WALL;
    }
  }
  for (let x = 0; x < COLS; x++) {
    for (const by of [REGION_H, REGION_H * 2]) {
      if (!gateKeys.has(`${x},${by}`)) grid[by][x] = TILE.WALL;
      if (!gateKeys.has(`${x},${by - 1}`)) grid[by - 1][x] = TILE.WALL;
    }
  }
  for (let x = 0; x < COLS; x++) {
    grid[0][x] = TILE.WALL;
    grid[ROWS - 1][x] = TILE.WALL;
  }
  for (let y = 0; y < ROWS; y++) {
    grid[y][0] = TILE.WALL;
    grid[y][COLS - 1] = TILE.WALL;
  }

  function randomFloorTile(region, avoid) {
    const o = regionOrigin(region);
    for (let tries = 0; tries < 400; tries++) {
      const x = o.x + rng.int(1, REGION_W - 2);
      const y = o.y + rng.int(1, REGION_H - 2);
      if (grid[y][x] === TILE.FLOOR || grid[y][x] === TILE.GRASS || grid[y][x] === TILE.SNOW) {
        if (avoid && avoid.some((a) => a.x === x && a.y === y)) continue;
        return { x, y };
      }
    }
    return { x: o.x + 2, y: o.y + 2 };
  }

  // Terrain per theme: pines, boulders, ice, and the chasm band.
  for (let i = 0; i < 9; i++) {
    const o = regionOrigin(i);
    const theme = themes[i];
    const scatter = (glyph, n) => {
      for (let k = 0; k < n; k++) {
        const t = randomFloorTile(i, []);
        grid[t.y][t.x] = glyph;
      }
    };
    if (theme === 'forest') scatter(TILE.PINE, 26);
    if (theme === 'scree') scatter(TILE.BOULDER, 18);
    if (theme === 'shrine') {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const cx = o.x + 12 + Math.round(Math.cos(a) * 4);
        const cy = o.y + 6 + Math.round(Math.sin(a) * 2);
        if (grid[cy] && grid[cy][cx] !== TILE.WALL) grid[cy][cx] = TILE.BOULDER;
      }
    }
    if (theme === 'frozen') {
      for (let b = 0; b < 3; b++) {
        const bx = o.x + rng.int(2, REGION_W - 8);
        const by = o.y + rng.int(2, REGION_H - 5);
        for (let y = by; y < by + 3; y++) {
          for (let x = bx; x < bx + 5; x++) {
            if (grid[y][x] === TILE.FLOOR) grid[y][x] = TILE.ICE;
          }
        }
      }
    }
    if (theme === 'chasm') {
      const bandY = o.y + 5;
      for (let x = o.x + 1; x < o.x + REGION_W - 1; x++) {
        if (grid[bandY][x] === TILE.FLOOR) grid[bandY][x] = TILE.CHASM;
        if (grid[bandY + 1][x] === TILE.FLOOR) grid[bandY + 1][x] = TILE.CHASM;
      }
      // A natural stone bridge crosses the band: the rope still opens the
      // short way across, but no gear is ever stranded beyond the chasm.
      const bridgeX = o.x + rng.int(4, REGION_W - 5);
      grid[bandY][bridgeX] = TILE.FLOOR;
      grid[bandY + 1][bridgeX] = TILE.FLOOR;
    }
    if (theme === 'blizzard') {
      for (let b = 0; b < 3; b++) {
        const bx = o.x + rng.int(2, REGION_W - 8);
        const by = o.y + rng.int(2, REGION_H - 5);
        for (let y = by; y < by + 3; y++) {
          for (let x = bx; x < bx + 5; x++) {
            if (grid[y][x] === TILE.FLOOR) grid[y][x] = TILE.SNOW;
          }
        }
      }
    }
  }

  // The quest: one per seed, always at the summit (region 9).
  const questKind = rng.pick(['relic', 'curse', 'beast']);
  const quest = { kind: questKind, name: QUESTS[questKind].name, done: false };
  const summitOrigin = regionOrigin(8);
  const objective = { x: summitOrigin.x + 12, y: summitOrigin.y + 6, kind: questKind };
  grid[objective.y][objective.x] = questKind === 'relic' ? TILE.RELIC : questKind === 'curse' ? TILE.ALTAR : TILE.FLOOR;

  // The clue: a signpost near the camp that tells the truth — the quest, the
  // summit, and the one gear the gated region before it truly needs.
  const gateGear = GATES[gatedTheme].gear;
  const clueText = `${quest.name}: ${QUESTS[questKind].target}. The way runs through ${THEMES[gatedTheme].name} (region 8) — ${GEAR[gateGear].name} opens it.`;
  const signpost = randomFloorTile(1, []);
  grid[signpost.y][signpost.x] = TILE.SIGNPOST;

  // The camp hearth, where the run starts and where it must end.
  const camp = { x: regionOrigin(0).x + 12, y: regionOrigin(0).y + 6 };
  grid[camp.y][camp.x] = TILE.HEARTH;

  // Gear: one piece in each of six different regions, never the camp or summit.
  const gearRegions = rng.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, 6);
  const gearOrder = ['torch', 'axe', 'crampons', 'rope', 'lantern', 'cloak'];
  const items = [];
  gearOrder.forEach((gear, i) => {
    const region = gearRegions[i];
    let tile = randomFloorTile(region, []);
    if (themes[region] === 'chasm') {
      // Keep the gear on the near side of the chasm band, so it is reachable
      // before the rope that crosses the band.
      const o = regionOrigin(region);
      tile = { x: o.x + rng.int(2, REGION_W - 3), y: o.y + rng.int(1, 3) };
    }
    items.push({ x: tile.x, y: tile.y, gear });
  });

  // Enemies: wolves through the pass, brigands guarding the high gates, and
  // the beast itself at the summit when the quest calls for it.
  const enemies = [];
  const taken = [{ x: camp.x, y: camp.y }, signpost, objective, ...items.map((it) => ({ x: it.x, y: it.y }))];
  for (let k = 0; k < 5; k++) {
    const t = randomFloorTile(rng.int(1, 7), taken);
    taken.push(t);
    enemies.push({ x: t.x, y: t.y, kind: 'wolf', hp: 4, maxHp: 4, slipped: false, hungry: false });
  }
  for (let k = 0; k < 2; k++) {
    const g = gates[rng.int(0, gates.length - 1)];
    const t = { x: Math.max(1, Math.min(COLS - 2, g.x + rng.int(-2, 2))), y: Math.max(1, Math.min(ROWS - 2, g.y + rng.int(-1, 1))) };
    if (grid[t.y][t.x] === TILE.WALL) continue;
    enemies.push({ x: t.x, y: t.y, kind: 'brigand', hp: 6, maxHp: 6, slipped: false, hungry: false });
  }
  if (questKind === 'beast') {
    enemies.push({ x: objective.x + 1, y: objective.y, kind: 'beast', hp: 12, maxHp: 12, slipped: false, hungry: false });
  }

  // Mountain herbs: a little green '!' that mends 6 HP when picked up.
  const herbs = [];
  for (let k = 0; k < 3; k++) {
    const t = randomFloorTile(rng.int(2, 7), taken);
    taken.push(t);
    herbs.push({ x: t.x, y: t.y });
  }

  const world = {
    seed: seedText,
    grid,
    regions,
    gates,
    quest,
    clueText,
    clueKnown: false,
    signpost,
    objective,
    camp,
    items,
    herbs,
    enemies,
    changed: false,
    turn: 0,
    log: [`Seed ${seedText} — ${quest.name}. Find the signpost (?) for the true clue.`],
    over: null,
    pendingChoice: null,
    stats: { kills: 0, visited: new Set([0]), gearFound: 0 },
    player: {
      x: camp.x,
      y: camp.y - 1,
      hp: 20,
      maxHp: 20,
      gear: new Set(),
      torch: 3,
    },
  };

  world.regionIndexAt = (x, y) => regionIndexAt(x, y);
  world.regionNameAt = (x, y) => regions[regionIndexAt(x, y)].name;
  world.tileAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? TILE.WALL : grid[y][x]);
  world.enemyAt = (x, y) => world.enemies.find((e) => e.x === x && e.y === y) || null;
  world.itemAt = (x, y) => world.items.find((it) => it.x === x && it.y === y) || null;
  world.hasGear = (gear) => world.player.gear.has(gear);

  world.sightRadius = () => {
    let r = 8;
    if (regions[regionIndexAt(world.player.x, world.player.y)].theme === 'cave' && !world.hasGear('lantern')) r = 3;
    if (world.hasGear('lantern')) r = 10;
    if (world.changed) r = Math.max(3, r - 2);
    return r;
  };

  function solidForPlayer(x, y) {
    const t = world.tileAt(x, y);
    if (t === TILE.WALL || t === TILE.BOULDER || t === TILE.PINE) return 'Solid rock bars the way.';
    if (t === TILE.ICE && !world.hasGear('crampons')) return GATES.frozen.verb;
    if (t === TILE.CHASM && !world.hasGear('rope')) return GATES.chasm.verb;
    if (t === TILE.ALTAR && world.quest.kind === 'curse' && !world.hasGear('lantern')) {
      return 'The curse recoils from the dark — bring a lantern’s true light.';
    }
    return null;
  }

  function solidForEnemy(e, x, y) {
    const t = world.tileAt(x, y);
    if (t === TILE.WALL || t === TILE.BOULDER || t === TILE.PINE || t === TILE.CHASM) return true;
    if (t === TILE.ICE) return 'ice';
    if (t === TILE.ALTAR || t === TILE.RELIC || t === TILE.HEARTH || t === TILE.SIGNPOST) return true;
    if (world.enemyAt(x, y) || (world.player.x === x && world.player.y === y)) return true;
    return false;
  }

  function say(text) {
    world.log.push(text);
    if (world.log.length > 4) world.log.shift();
  }
  world.say = say;

  function checkObjective() {
    const p = world.player;
    // Coming home: the quest done and the adventurer back on the hearth.
    if (p.x === world.camp.x && p.y === world.camp.y && world.quest.done && !world.over) {
      world.over = {
        won: true,
        cause: `${world.quest.name} — done, and home by the hearth.`,
      };
      return;
    }
    if (world.quest.done) return;
    if (world.quest.kind === 'relic' && p.x === world.objective.x && p.y === world.objective.y) {
      world.quest.done = true;
      say('You lift the Sunken Relic from the shrine. The mountain stirs…');
      triggerChange();
    }
    if (world.quest.kind === 'curse' && p.x === world.objective.x && p.y === world.objective.y) {
      world.quest.done = true;
      say('Lantern light falls on the altar — the curse breaks like ice.');
      triggerChange();
    }
  }

  // The return journey: rockfall seals gates, a new goat track opens, the
  // storm closes in and the wolves grow hungry. A gate is sealed only when
  // its border keeps another way through, so the pass never closes outright.
  function triggerChange() {
    world.changed = true;
    const borderOf = (g) => {
      if (g.x % REGION_W === REGION_W - 1 || g.x % REGION_W === 0) {
        const rx = g.x % REGION_W === REGION_W - 1 ? Math.floor(g.x / REGION_W) : Math.floor(g.x / REGION_W) - 1;
        return `v:${rx}:${Math.floor(g.y / REGION_H)}`;
      }
      return `h:${Math.floor(g.x / REGION_W)}:${g.y % REGION_H === REGION_H - 1 ? Math.floor(g.y / REGION_H) : Math.floor(g.y / REGION_H) - 1}`;
    };
    const openOnBorder = (key) => gates.filter((g) => borderOf(g) === key && grid[g.y][g.x] === TILE.FLOOR).length;
    const shuffled = gates.slice().sort(() => rng.next() - 0.5);
    let sealed = 0;
    for (const g of shuffled) {
      if (sealed >= 2) break;
      if (Math.abs(g.x - world.player.x) + Math.abs(g.y - world.player.y) < 6) continue;
      if (openOnBorder(borderOf(g)) < 2) continue;
      grid[g.y][g.x] = TILE.WALL;
      sealed++;
    }
    // A goat track opens where no gate stood: carve one new opening.
    const borders = [];
    for (let ry = 0; ry < 3; ry++) {
      for (let rx = 0; rx < 2; rx++) borders.push({ vertical: true, rx, ry });
      if (ry < 2) for (let rx = 0; rx < 3; rx++) borders.push({ vertical: false, rx, ry });
    }
    const b = borders[rng.int(0, borders.length - 1)];
    if (b.vertical) {
      const bx = (b.rx + 1) * REGION_W;
      const gy = b.ry * REGION_H + rng.int(2, REGION_H - 3);
      grid[gy][bx - 1] = TILE.FLOOR;
      grid[gy][bx] = TILE.FLOOR;
      gates.push({ x: bx - 1, y: gy }, { x: bx, y: gy });
    } else {
      const by = (b.ry + 1) * REGION_H;
      const gx = b.rx * REGION_W + rng.int(2, REGION_W - 3);
      grid[by - 1][gx] = TILE.FLOOR;
      grid[by][gx] = TILE.FLOOR;
      gates.push({ x: gx, y: by - 1 }, { x: gx, y: by });
    }
    for (const e of world.enemies) {
      if (e.kind === 'wolf') {
        e.hungry = true;
      }
    }
    for (let k = 0; k < 2; k++) {
      // The new wolves den in the region before the summit, on the way home.
      const t = randomFloorTile(7, []);
      world.enemies.push({ x: t.x, y: t.y, kind: 'wolf', hp: 4, maxHp: 4, slipped: false, hungry: true });
    }
    say('THE PASS HAS CHANGED — rockfall seals the high road; a goat track opens below. The wolves grow hungry.');
  }

  function enemyTurn() {
    if (world.over) return;
    for (const e of world.enemies.slice()) {
      if (world.over) break;
      if (e.slipped) {
        e.slipped = false;
        continue;
      }
      const dist = Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y);
      const range = e.kind === 'beast' ? 8 : e.kind === 'brigand' ? 5 : 5;
      const steps = e.hungry && e.kind === 'wolf' ? 2 : 1;
      // The beast is bound to its lair at the summit: it hunts only while
      // the climber is in region 9, and drifts home otherwise.
      const lairBound = e.kind === 'beast' && regionIndexAt(world.player.x, world.player.y) !== 8;
      for (let s = 0; s < steps; s++) {
        if (world.over) break;
        if (Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) === 1) {
          const dmg = e.kind === 'beast' ? 3 : e.kind === 'brigand' ? 3 : 2;
          world.player.hp -= dmg;
          say(`${e.kind === 'wolf' ? 'Wolf' : e.kind === 'brigand' ? 'Brigand' : 'The beast'} hits you for ${dmg}.`);
          if (world.player.hp <= 0) {
            world.player.hp = 0;
            world.over = { won: false, cause: `Slain by ${e.kind === 'beast' ? 'the beast' : `a ${e.kind}`} on turn ${world.turn}.` };
          }
          break;
        }
        let dx = 0;
        let dy = 0;
        if (lairBound) {
          dx = Math.sign(world.objective.x - e.x);
          dy = Math.sign(world.objective.y - e.y);
        } else if (dist <= range) {
          dx = Math.sign(world.player.x - e.x);
          dy = Math.sign(world.player.y - e.y);
        } else {
          const d = DIRS[rng.int(0, 3)];
          dx = d[0];
          dy = d[1];
        }
        const options = [];
        if (dx !== 0) options.push([dx, 0]);
        if (dy !== 0) options.push([0, dy]);
        if (options.length === 0) options.push(DIRS[rng.int(0, 3)]);
        let moved = false;
        for (const [mx, my] of options) {
          const nx = e.x + mx;
          const ny = e.y + my;
          const block = solidForEnemy(e, nx, ny);
          if (block === 'ice') {
            e.hp -= 2;
            e.slipped = true;
            say(`${e.kind === 'wolf' ? 'A wolf' : `The ${e.kind}`} slips on the ice and is hurt (2).`);
            if (e.hp <= 0) {
              world.enemies.splice(world.enemies.indexOf(e), 1);
              world.stats.kills++;
              say(`The ${e.kind} is finished.`);
            }
            moved = true;
            break;
          }
          if (!block) {
            e.x = nx;
            e.y = ny;
            moved = true;
            break;
          }
        }
        if (!moved) break;
      }
    }
  }

  function attackEnemy(e) {
    const dmg = 3 + (world.hasGear('axe') ? 2 : 0);
    e.hp -= dmg;
    say(`You strike the ${e.kind} for ${dmg}.`);
    if (e.hp <= 0) {
      world.enemies.splice(world.enemies.indexOf(e), 1);
      world.stats.kills++;
      say(`The ${e.kind} falls.`);
      if (e.kind === 'beast' && world.quest.kind === 'beast' && !world.quest.done) {
        world.quest.done = true;
        say('The beast is driven out. The mountain stirs…');
        triggerChange();
      }
      return true;
    }
    // No counterattack here: the foe answers on its own turn, one hit a turn.
    return false;
  }
  world.attackEnemy = attackEnemy;

  // One player turn: move, wait, or bump into a foe (which opens a choice).
  world.tryMove = (dx, dy) => {
    if (world.over) return { ok: false, why: 'over' };
    if (world.pendingChoice) return { ok: false, why: 'choice' };
    const nx = world.player.x + dx;
    const ny = world.player.y + dy;
    const foe = world.enemyAt(nx, ny);
    if (foe) {
      world.pendingChoice = {
        enemy: foe,
        canTorch: world.player.torch > 0 && foe.kind === 'wolf',
        iceNear: DIRS.some(([ix, iy]) => world.tileAt(world.player.x + ix, world.player.y + iy) === TILE.ICE),
      };
      say(`${foe.kind === 'wolf' ? 'A wolf' : foe.kind === 'brigand' ? 'A brigand' : 'The beast'} blocks the pass!`);
      return { ok: false, why: 'choice', choice: world.pendingChoice };
    }
    const block = solidForPlayer(nx, ny);
    if (block) {
      say(block);
      return { ok: false, why: 'blocked' };
    }
    world.player.x = nx;
    world.player.y = ny;
    world.turn++;
    world.stats.visited.add(regionIndexAt(nx, ny));
    afterPlayerStep();
    return { ok: true };
  };

  function afterPlayerStep() {
    const p = world.player;
    const tile = world.tileAt(p.x, p.y);
    const item = world.itemAt(p.x, p.y);
    if (item) {
      p.gear.add(item.gear);
      world.stats.gearFound++;
      world.items.splice(world.items.indexOf(item), 1);
      say(`Found: ${GEAR[item.gear].text}.`);
    }
    const herb = world.herbs.find((h) => h.x === p.x && h.y === p.y);
    if (herb) {
      world.herbs.splice(world.herbs.indexOf(herb), 1);
      p.hp = Math.min(p.maxHp, p.hp + 6);
      say('Mountain herbs mend you (+6 HP).');
    }
    if (p.x === world.signpost.x && p.y === world.signpost.y && !world.clueKnown) {
      world.clueKnown = true;
      say('The signpost reads: ' + world.clueText);
    }
    if (tile === TILE.HEARTH && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 2);
      say('The hearth warms you (+2 HP).');
    }
    const region = regions[regionIndexAt(p.x, p.y)];
    if (region.theme === 'blizzard' && tile === TILE.SNOW && !world.hasGear('cloak')) {
      // The wind bites one turn in four on the snow — enough to hurt, never
      // enough to kill a careful climber outright.
      world.snowTurns = (world.snowTurns || 0) + 1;
      if (world.snowTurns % 4 === 0) {
        p.hp -= 1;
        say('The blizzard wind bites (1).');
        if (p.hp <= 0) {
          p.hp = 0;
          world.over = { won: false, cause: `Frozen on the blizzard ridge, turn ${world.turn}.` };
          return;
        }
      }
    } else {
      world.snowTurns = 0;
    }
    checkObjective();
    if (!world.over) enemyTurn();
  }

  world.wait = () => {
    if (world.over || world.pendingChoice) return;
    world.turn++;
    afterPlayerStep();
  };

  // Resolve an open encounter choice: fight, scare with the torch, or step back.
  world.resolveChoice = (key) => {
    const choice = world.pendingChoice;
    if (!choice) return false;
    const foe = choice.enemy;
    if (key === 'f') {
      world.pendingChoice = null;
      world.turn++;
      attackEnemy(foe);
      if (!world.over) enemyTurn();
      return true;
    }
    if (key === 't' && choice.canTorch) {
      world.pendingChoice = null;
      world.player.torch--;
      world.turn++;
      const away = DIRS.slice().sort(() => rng.next() - 0.5);
      for (let step = 0; step < 4; step++) {
        const [mx, my] = away[0];
        const nx = foe.x + mx;
        const ny = foe.y + my;
        if (!solidForEnemy(foe, nx, ny)) {
          foe.x = nx;
          foe.y = ny;
        } else break;
      }
      say(`Torchlight drives the wolf back! (${world.player.torch} charges left)`);
      if (!world.over) enemyTurn();
      return true;
    }
    if (key === 'r') {
      world.pendingChoice = null;
      say('You step back. The way stays blocked.');
      return true;
    }
    return false;
  };

  // Breadth-first path for the screenshot driver (and any helper that needs
  // a route): respects the gear the player already carries. With
  // ignoreEnemies, a foe on the road is a foe to bump into and fight, not a
  // wall to walk around — so a wolf dancing on the path cannot stall the
  // climber forever.
  world.findPath = (sx, sy, tx, ty, ignoreEnemies = false) => {
    if (sx === tx && sy === ty) return [];
    const prev = new Map();
    const key = (x, y) => `${x},${y}`;
    const queue = [[sx, sy]];
    prev.set(key(sx, sy), null);
    while (queue.length > 0) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        if (prev.has(key(nx, ny))) continue;
        if (solidForPlayer(nx, ny)) continue;
        if (!ignoreEnemies && world.enemyAt(nx, ny)) continue;
        prev.set(key(nx, ny), [x, y, dx, dy]);
        if (nx === tx && ny === ty) {
          const steps = [];
          let cur = [nx, ny];
          while (prev.get(key(cur[0], cur[1])) !== null) {
            const [px, py, pdx, pdy] = prev.get(key(cur[0], cur[1]));
            steps.unshift([pdx, pdy]);
            cur = [px, py];
          }
          return steps;
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  };

  return world;
}
