// Keyboard turns for When the Mountain Calls: arrows, WASD and vi keys move
// one tile a turn; F / T / R answer an open encounter choice.
const MOVES = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  W: [0, -1],
  S: [0, 1],
  A: [-1, 0],
  D: [1, 0],
  k: [0, -1],
  j: [0, 1],
  h: [-1, 0],
  l: [1, 0],
  K: [0, -1],
  J: [0, 1],
  H: [-1, 0],
  L: [1, 0],
};

export function bindInput(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      handlers.start();
      event.preventDefault();
      return;
    }
    if (key === 'n' || key === 'N') {
      handlers.newSeed();
      event.preventDefault();
      return;
    }
    if (key === 'r' || key === 'R') {
      handlers.restart();
      event.preventDefault();
      return;
    }
    if (handlers.choiceOpen()) {
      const lower = key.toLowerCase();
      if (lower === 'f' || lower === 't' || lower === 'r') {
        handlers.choice(lower);
        event.preventDefault();
      }
      return;
    }
    if (key === '.' || key === ' ') {
      handlers.wait();
      event.preventDefault();
      return;
    }
    if (key === 't' || key === 'T') {
      handlers.torch();
      event.preventDefault();
      return;
    }
    const move = MOVES[key];
    if (move) {
      handlers.move(move[0], move[1]);
      event.preventDefault();
    }
  });
}
