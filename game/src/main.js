// Boot for When the Mountain Calls: build the seeded world, draw it, and run
// keyboard turns. A ?shot= URL stages one fixed scene for the screenshots.
import { createWorld } from './world.js';
import { drawGame } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

function seedFromUrl() {
  const seed = params.get('seed');
  if (seed && seed.length > 0) return seed;
  return 'MTN-' + String(Math.floor(Math.random() * 9000) + 1000);
}

let world = createWorld(seedFromUrl());
let screen = 'title';

function render() {
  drawGame(ctx, world, screen);
}

function newWorld(seedText) {
  world = createWorld(seedText);
  screen = 'title';
  render();
}

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  screen = staged;
  render();
} else {
  render();
}

bindInput({
  start() {
    if (screen === 'title') {
      screen = 'play';
      render();
    }
  },
  newSeed() {
    newWorld('MTN-' + String(Math.floor(Math.random() * 9000) + 1000));
  },
  restart() {
    newWorld(world.seed);
  },
  choiceOpen() {
    return world.pendingChoice !== null;
  },
  choice(key) {
    if (world.resolveChoice(key)) render();
  },
  wait() {
    if (screen !== 'play' || world.over) return;
    world.wait();
    if (world.over) screen = 'end';
    render();
  },
  torch() {
    if (screen !== 'play' || world.over || world.pendingChoice) return;
    // Torch scare without a bump: works on any wolf standing next to you.
    const foe = world.enemies.find(
      (e) => e.kind === 'wolf' && Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) === 1,
    );
    if (foe && world.player.torch > 0) {
      world.pendingChoice = { enemy: foe, canTorch: true, iceNear: false };
      world.resolveChoice('t');
      if (world.over) screen = 'end';
      render();
    } else {
      world.say(world.player.torch <= 0 ? 'The torch is spent.' : 'No wolf close enough to scare.');
      render();
    }
  },
  move(dx, dy) {
    if (screen !== 'play' || world.over) return;
    world.tryMove(dx, dy);
    if (world.over) screen = 'end';
    render();
  },
});
