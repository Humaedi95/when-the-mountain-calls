// The screenshot scenes behind ?shot=start|play|return|end. Each one plays the
// real rules forward from a fresh world, steered by a small driver that walks
// real paths (breadth-first, through the same gates and gear the player
// faces), so every frame is what a short game really looks like and the same
// seed always gives the same frame.
import { TILE } from './config.js';

const DIRS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

function nearestEnemy(world) {
  let best = null;
  let bestDist = Infinity;
  for (const e of world.enemies) {
    const d = Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

// Walk beside a foe and bump into it, fighting until it falls. A wolf is
// scared off with the torch instead when charges remain — the blocking foe
// is gone either way, and the climber keeps their blood.
function fightFoe(world, foe, cap) {
  let guard = 0;
  let idle = 0;
  while (world.enemies.includes(foe) && guard < cap) {
    guard++;
    if (world.over) return false;
    if (world.pendingChoice) {
      const scared = world.pendingChoice.canTorch && world.player.hp <= 10;
      world.resolveChoice(scared ? 't' : 'f');
      if (scared) return true;
      continue;
    }
    if (foe.kind === 'wolf' && world.player.torch > 0 && world.player.hp <= 10) {
      const dist = Math.abs(foe.x - world.player.x) + Math.abs(foe.y - world.player.y);
      if (dist === 1) {
        world.pendingChoice = { enemy: foe, canTorch: true, iceNear: false };
        world.resolveChoice('t');
        return true;
      }
    }
    const dist = Math.abs(foe.x - world.player.x) + Math.abs(foe.y - world.player.y);
    if (dist === 1) {
      const dx = Math.sign(foe.x - world.player.x);
      const dy = Math.sign(foe.y - world.player.y);
      world.tryMove(dx, dy);
      continue;
    }
    // Step onto the best tile beside the foe. The approach walks straight
    // at it, through any lesser foe in the way — bumping one opens the
    // choice, and the fight clears the road.
    let bestPath = null;
    for (const [ax, ay] of DIRS) {
      const tx = foe.x + ax;
      const ty = foe.y + ay;
      if (world.tileAt(tx, ty) === TILE.WALL) continue;
      if (world.enemyAt(tx, ty)) continue;
      const path = world.findPath(world.player.x, world.player.y, tx, ty, true);
      if (path && (bestPath === null || path.length < bestPath.length)) bestPath = path;
    }
    if (!bestPath || bestPath.length === 0) {
      // The foe is cornered away from every approach: wait; it wanders.
      // After a while of no approach at all, admit it cannot be reached.
      world.wait();
      idle++;
      if (idle > 10) return false;
      continue;
    }
    idle = 0;
    const [dx, dy] = bestPath[0];
    const res = world.tryMove(dx, dy);
    if (res.why === 'choice') world.resolveChoice('f');
    if (res.why === 'blocked') world.wait();
  }
  return !world.enemies.includes(foe);
}

// Walk the real path to (tx, ty), fighting any foe that ends up standing in
// a narrow spot on the way. A foe that keeps stepping onto the path without
// ever coming close enough to bump — the sidestep dance — is settled by
// going to it and fighting it once the same ground is walked twice.
function walkTo(world, tx, ty, cap) {
  let guard = 0;
  const recent = [];
  while ((world.player.x !== tx || world.player.y !== ty) && guard < cap) {
    guard++;
    if (world.over) return false;
    if (world.pendingChoice) {
      world.resolveChoice('f');
      continue;
    }
    // Hurt mid-journey and not already heading home: detour to the hearth,
    // mend, and come back for the road. (The hearth walk itself skips this,
    // or the climber would turn back forever.)
    if (world.player.hp <= 6 && (tx !== world.camp.x || ty !== world.camp.y)) {
      healAtHearth(world);
      if (world.over) return false;
      recent.length = 0;
      continue;
    }
    // A foe standing next to the climber is dealt with before another step:
    // walking on while it chews is how climbers die.
    const beside = world.enemies.find(
      (e) => Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) === 1,
    );
    if (beside) {
      const dx = Math.sign(beside.x - world.player.x);
      const dy = Math.sign(beside.y - world.player.y);
      const bumped = world.tryMove(dx, dy);
      if (bumped.why === 'choice') {
        // Torchlight is precious: spend it only when hurt, else fight.
        const scare = world.pendingChoice.canTorch && world.player.hp <= 10;
        world.resolveChoice(scare ? 't' : 'f');
      }
      continue;
    }
    const here = `${world.player.x},${world.player.y}`;
    if (recent.includes(here)) {
      const foe = nearestEnemy(world);
      if (!foe) throw new Error('walkTo: no path and no foe to fight');
      if (!fightFoe(world, foe, 400)) throw new Error('walkTo: foe would not fall');
      recent.length = 0;
      continue;
    }
    recent.push(here);
    if (recent.length > 6) recent.shift();
    const path = world.findPath(world.player.x, world.player.y, tx, ty);
    if (!path || path.length === 0) {
      // No way through: try the nearest foes in turn — one of them is the
      // block, and one stranded beyond the chasm is skipped, not chased.
      const foes = world.enemies
        .slice()
        .sort(
          (a, b) =>
            Math.abs(a.x - world.player.x) + Math.abs(a.y - world.player.y) -
            (Math.abs(b.x - world.player.x) + Math.abs(b.y - world.player.y)),
        )
        .slice(0, 3);
      let cleared = false;
      for (const foe of foes) {
        if (fightFoe(world, foe, 120)) {
          cleared = true;
          break;
        }
        if (world.over) return false;
      }
      if (!cleared) throw new Error('walkTo: no path and no foe to fight');
      continue;
    }
    const [dx, dy] = path[0];
    const res = world.tryMove(dx, dy);
    if (res.why === 'choice') {
      const scare = world.pendingChoice.canTorch && world.player.hp <= 10;
      world.resolveChoice(scare ? 't' : 'f');
    }
    if (res.why === 'blocked') throw new Error('walkTo: a path step is blocked');
  }
  if (guard >= cap) throw new Error('walkTo: step cap reached');
  return world.player.x === tx && world.player.y === ty;
}

// A few real steps toward a target, for the return scene.
function walkToward(world, tx, ty, steps) {
  for (let i = 0; i < steps; i++) {
    if (world.over) return;
    if (world.pendingChoice) {
      world.resolveChoice('f');
      continue;
    }
    const path = world.findPath(world.player.x, world.player.y, tx, ty);
    if (!path || path.length === 0) return;
    const [dx, dy] = path[0];
    const res = world.tryMove(dx, dy);
    if (res.why === 'choice') world.resolveChoice('f');
  }
}

// Rest on the hearth until whole again. A foe that wanders up while the
// climber rests is dealt with first — nobody heals while being chewed on.
function healAtHearth(world) {
  walkTo(world, world.camp.x, world.camp.y, 1500);
  let guard = 0;
  while (world.player.hp < world.player.maxHp && guard < 20 && !world.over) {
    guard++;
    const foe = world.enemies.find(
      (e) => Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) === 1,
    );
    if (foe) {
      if (foe.kind === 'wolf' && world.player.torch > 0 && world.player.hp <= 10) {
        world.pendingChoice = { enemy: foe, canTorch: true, iceNear: false };
        world.resolveChoice('t');
      } else {
        const dx = Math.sign(foe.x - world.player.x);
        const dy = Math.sign(foe.y - world.player.y);
        world.tryMove(dx, dy);
        if (world.pendingChoice) world.resolveChoice('f');
      }
      continue;
    }
    world.wait();
  }
}

// Play the quest through for real: take every piece of gear, read the
// signpost, settle the summit, and (for the end scene) come home.
function completeQuest(world) {
  // The axe first: it doubles the player's damage, so the brigands guarding
  // the high gates stop being a wall. Then the torch, then the rest. A piece
  // no road reaches yet (an axe inside an ice pocket, say) is left for a
  // later pass, once the gear that opens its road is in hand.
  const priority = { axe: 0, torch: 1 };
  let remaining = world.items.slice().sort((a, b) => (priority[a.gear] ?? 2) - (priority[b.gear] ?? 2));
  while (remaining.length > 0) {
    if (world.over) return;
    if (world.player.hp <= 12) healAtHearth(world);
    if (world.over) return;
    let moved = false;
    for (const item of remaining.slice()) {
      if (world.over) return;
      if (!world.items.includes(item)) {
        remaining.splice(remaining.indexOf(item), 1);
        moved = true;
        continue;
      }
      try {
        walkTo(world, item.x, item.y, 1500);
        moved = true;
      } catch (err) {
        // No road yet: try the next piece, and come back for this one.
        continue;
      }
      remaining.splice(remaining.indexOf(item), 1);
    }
    if (!moved) throw new Error('completeQuest: no gear left reachable');
    remaining = remaining.filter((item) => world.items.includes(item));
  }
  if (world.over) return;
  walkTo(world, world.signpost.x, world.signpost.y, 1500);
  if (world.over) return;
  healAtHearth(world);
  if (world.over) return;
  if (world.quest.kind === 'beast') {
    const beast = world.enemies.find((e) => e.kind === 'beast');
    if (beast) fightFoe(world, beast, 800);
    return;
  }
  walkTo(world, world.objective.x, world.objective.y, 1500);
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'play') {
    // Take the axe and the torch, rest whole at the hearth, then walk up to
    // the nearest wolf and bump it, so the encounter choice is open on screen.
    for (const gear of ['axe', 'torch']) {
      const item = world.items.find((it) => it.gear === gear);
      if (item) walkTo(world, item.x, item.y, 1500);
    }
    if (world.over) return 'end';
    healAtHearth(world);
    let guard = 0;
    while (guard < 400 && !world.over) {
      guard++;
      if (world.pendingChoice) return 'play';
      // Any wolf standing next to the player will do for the shot.
      const near = world.enemies.find(
        (e) => e.kind === 'wolf' && Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) === 1,
      );
      if (near) {
        const dx = Math.sign(near.x - world.player.x);
        const dy = Math.sign(near.y - world.player.y);
        world.tryMove(dx, dy);
        if (world.pendingChoice) return 'play';
        continue;
      }
      if (world.player.hp <= 8) {
        healAtHearth(world);
        if (world.over) return 'end';
        continue;
      }
      const wolf = world.enemies.find((e) => e.kind === 'wolf');
      if (!wolf) return 'play';
      let bestPath = null;
      for (const [ax, ay] of DIRS) {
        const tx = wolf.x + ax;
        const ty = wolf.y + ay;
        if (world.enemyAt(tx, ty)) continue;
        const path = world.findPath(world.player.x, world.player.y, tx, ty);
        if (path && (bestPath === null || path.length < bestPath.length)) bestPath = path;
      }
      if (!bestPath || bestPath.length === 0) {
        world.wait();
        continue;
      }
      const [dx, dy] = bestPath[0];
      const res = world.tryMove(dx, dy);
      if (res.why === 'choice') return 'play';
    }
    return 'play';
  }
  if (name === 'return') {
    completeQuest(world);
    if (world.over) return 'end';
    // A few real steps back toward camp through the changed pass.
    walkToward(world, world.camp.x, world.camp.y, 4);
    return 'play';
  }
  if (name === 'end') {
    completeQuest(world);
    if (world.over) return 'end';
    // Hurt after the summit? Gather the nearest herbs before the long walk home.
    if (world.player.hp <= 12 && world.herbs.length > 0) {
      const herb = world.herbs
        .slice()
        .sort(
          (a, b) =>
            Math.abs(a.x - world.player.x) + Math.abs(a.y - world.player.y) -
            (Math.abs(b.x - world.player.x) + Math.abs(b.y - world.player.y)),
        )[0];
      walkTo(world, herb.x, herb.y, 1500);
    }
    if (world.over) return 'end';
    walkTo(world, world.camp.x, world.camp.y, 1500);
    return world.over ? 'end' : 'play';
  }
  return 'title';
}
