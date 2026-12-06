import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, changeLane, createGame, gap, reverse, start, TAU } from './engine.mjs';

test('angles wrap, lane movement is bounded, and reversing has a cooldown', () => {
  assert.ok(gap(.01, TAU - .01) < .021);
  const game = createGame();
  start(game);
  changeLane(game, -1);
  changeLane(game, -1);
  assert.equal(game.lane, 0);
  reverse(game);
  reverse(game);
  assert.equal(game.direction, -1);
  advance(game, .72);
  reverse(game);
  assert.equal(game.direction, 1);
});

test('an overlapping hazard costs one shield during invincibility', () => {
  const game = createGame();
  start(game);
  game.invincible = 0;
  game.debris = [{lane: 1, angle: 0, speed: 0}, {lane: 1, angle: 0, speed: 0}];
  advance(game, .01);
  assert.equal(game.shields, 2);
  assert.deepEqual(game.events.map(event => event.type), ['hit']);
});

test('collecting the last signal opens the gate and advances every sector', () => {
  const game = createGame();
  start(game);
  for (let sector = 0; sector < 3; sector++) {
    game.debris = [];
    game.signals = [{lane: 1, angle: 0, collected: false}];
    advance(game, 0);
    assert.equal(game.score, 300 * (sector + 1) + (sector === 2 ? 450 : 0));
    assert.equal(game.mode, sector < 2 ? 'between' : 'won');
    if (sector < 2) game.mode = 'playing';
  }
  assert.equal(game.best, 1350);
});
