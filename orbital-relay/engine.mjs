export const TAU = 2 * Math.PI;
const names = ['First Light', 'Cross Traffic', 'The Blackout'];
export const sectors = [
  { signals: [[1, 1.2], [2, 2.55], [0, 3.8], [1, 5.08]], debris: [[0, 1.7, -.42], [2, 4.45, .35]] },
  { signals: [[0, .85], [2, 1.95], [1, 3.1], [0, 4.25], [2, 5.4]], debris: [[0, 2.5, -.54], [1, 5, .37], [2, 3.6, -.48]] },
  { signals: [[2, .72], [0, 1.79], [2, 2.9], [1, 3.65], [0, 4.6], [1, 5.48]], debris: [[0, 2.75, -.65], [1, 1.12, .44], [1, 5.5, -.48], [2, 4.1, -.55]] }
];

export function createGame(best = 0) {
  return { best, score: 0, shields: 3, level: 0, mode: 'ready', events: [], ...sectorState(0) };
}

function sectorState(level) {
  return {
    name: names[level], angle: 0, lane: 1, direction: 1, invincible: .75, reverseCooldown: 0,
    time: 0, signals: sectors[level].signals.map(([lane, angle]) => ({lane, angle, collected: false})),
    debris: sectors[level].debris.map(([lane, angle, speed]) => ({lane, angle, speed}))
  };
}

export function start(game) {
  Object.assign(game, createGame(game.best), { mode: 'playing' });
}

export function changeLane(game, step) {
  if (game.mode !== 'playing') return;
  game.lane = Math.max(0, Math.min(2, game.lane + step));
}

export function reverse(game) {
  if (game.mode !== 'playing' || game.reverseCooldown > 0) return;
  game.direction *= -1;
  game.reverseCooldown = .7;
  game.events.push({ type: 'reverse' });
}

export function gap(first, second) {
  return Math.abs(Math.atan2(Math.sin(first - second), Math.cos(first - second)));
}

function contact(game, object, threshold) {
  return game.lane === object.lane && gap(game.angle, object.angle) < threshold;
}

export function advance(game, dt) {
  if (game.mode !== 'playing') return;
  game.time += dt;
  game.invincible = Math.max(0, game.invincible - dt);
  game.reverseCooldown = Math.max(0, game.reverseCooldown - dt);
  game.angle = (game.angle + game.direction * (1.12 + game.level * .14) * dt) % TAU;
  for (const object of game.debris) {
    object.angle = (object.angle + object.speed * dt) % TAU;
    if (game.invincible || !contact(game, object, .115)) continue;
    game.shields--;
    game.invincible = 1.25;
    game.events.push({ type: 'hit' });
    if (!game.shields) {
      game.mode = 'lost';
      return;
    }
  }
  for (const signal of game.signals) {
    if (signal.collected || !contact(game, signal, .15)) continue;
    signal.collected = true;
    game.score += 100;
    game.best = Math.max(game.best, game.score);
    game.events.push({ type: 'signal' });
  }
  const gate = { lane: 1, angle: 0 };
  if (!game.signals.every(signal => signal.collected) || !contact(game, gate, .17)) return;
  game.score += 200;
  game.best = Math.max(game.best, game.score);
  game.events.push({ type: 'sector' });
  if (game.level === sectors.length - 1) {
    game.score += game.shields * 150;
    game.best = Math.max(game.best, game.score);
    game.mode = 'won';
  } else {
    game.level++;
    Object.assign(game, sectorState(game.level), { mode: 'between' });
  }
}
