import { advance, changeLane, createGame, reverse, sectors, start, TAU } from './engine.mjs';

const byId = id => document.getElementById(id);
const canvas = byId('radar');
const ctx = canvas.getContext('2d');
const overlay = byId('overlay');
const launch = byId('launch');
const soundButton = byId('sound');
const center = [340, 305];
const radii = [100, 171, 244];
const stars = Array.from({ length: 148 }, (_, index) => ({
  x: (index * 157.887) % 680, y: (index * 91.113) % 610, radius: index % 11 === 0 ? 1.4 : .65
}));
const colors = { gold: '#ffcc74', red: '#ff7f86', mint: '#80f8c5', muted: '#42666d' };
let best = 0;
try { best = Number(localStorage.getItem('orbital-relay-best')) || 0; } catch {}
const game = createGame(best);
let lastFrame;
let audio;
const particles = [];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function circle(x, y, radius, color, filled = true) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (filled) { ctx.fillStyle = color; ctx.fill(); }
  else { ctx.strokeStyle = color; ctx.stroke(); }
}

function point(lane, angle) {
  return [center[0] + Math.cos(angle) * radii[lane], center[1] + Math.sin(angle) * radii[lane]];
}

function glyph(lane, angle, color, shape, glow = 0) {
  ctx.save();
  ctx.translate(...point(lane, angle));
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.beginPath();
  if (shape === 'signal') {
    ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0);
  } else if (shape === 'debris') {
    ctx.rotate(angle);
    ctx.moveTo(-9, -8); ctx.lineTo(11, 0); ctx.lineTo(-8, 9); ctx.lineTo(-4, 0);
  } else {
    ctx.rotate(angle + game.direction * Math.PI / 2);
    ctx.moveTo(16, 0); ctx.lineTo(-10, 9); ctx.lineTo(-5, 0); ctx.lineTo(-10, -9);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function draw() {
  const background = ctx.createRadialGradient(...center, 20, ...center, 370);
  background.addColorStop(0, '#132c36');
  background.addColorStop(1, '#08121b');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 680, 610);
  for (const star of stars) circle(star.x, star.y, star.radius, '#81b3bc52');
  ctx.lineWidth = 1;
  for (let index = 0; index < 24; index++) {
    const angle = index * TAU / 24;
    ctx.beginPath();
    ctx.moveTo(center[0] + 71 * Math.cos(angle), center[1] + 71 * Math.sin(angle));
    ctx.lineTo(center[0] + 258 * Math.cos(angle), center[1] + 258 * Math.sin(angle));
    ctx.strokeStyle = '#8ac3d017';
    ctx.stroke();
  }
  for (const [lane, radius] of radii.entries()) {
    const active = lane === game.lane;
    ctx.lineWidth = active ? 2 : 1;
    circle(...center, radius, active ? '#66cfb591' : '#466571', false);
  }
  circle(...center, 57, '#4e8a8c', false);
  circle(...center, 47, '#112831');
  ctx.fillStyle = '#a1c9ca';
  ctx.textAlign = 'center';
  ctx.font = '700 13px monospace';
  ctx.fillText('RELAY', center[0], center[1] - 1);
  ctx.font = '12px monospace';
  ctx.fillText('0' + (game.level + 1), center[0], center[1] + 17);

  const gateOpen = game.signals.every(signal => signal.collected);
  const gate = point(1, 0);
  ctx.lineWidth = 2;
  circle(...gate, 19, gateOpen ? colors.mint : colors.muted, false);
  circle(...gate, 13, gateOpen ? '#80f8c555' : '#10222d');
  for (const signal of game.signals) {
    if (!signal.collected) glyph(signal.lane, signal.angle, colors.gold, 'signal', 17);
  }
  for (const debris of game.debris) glyph(debris.lane, debris.angle, colors.red, 'debris', 10);
  if (!game.invincible || reduceMotion.matches || Math.floor(game.invincible * 10) % 2 === 0) {
    for (let i = 5; i > 0; i--) {
      const angle = game.angle - i * .052 * game.direction;
      circle(...point(game.lane, angle), (7 - i) * .72, 'rgba(128,248,197,' + (6 - i) / 12 + ')');
    }
    glyph(game.lane, game.angle, colors.mint, 'ship', 20);
  }
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life * 2);
    circle(particle.x, particle.y, particle.size, particle.color);
  }
  ctx.globalAlpha = 1;
}

const screens = {
  ready: ['Flight briefing', 'Run the relay.', 'Collect every signal, dodge moving debris, then reach the gate on the middle orbit.', 'Launch mission'],
  paused: ['Flight suspended', 'Mission paused.', 'Resume when you’re ready.', 'Resume flight'],
  between: ['Gate cleared', 'Sector complete.', 'Your remaining shields carry into the next sector.', 'Enter next sector'],
  won: ['Mission complete', 'Relay restored.', 'You cleared all three sectors. Try another run and keep more shields intact.', 'Fly again'],
  lost: ['Mission ended', 'Signal lost.', 'Your shields are down. Switch lanes or reverse when debris closes in.', 'Try again']
};
let previousMode;
let previousTelemetry;

function updateInterface() {
  const collected = game.signals.filter(signal => signal.collected).length;
  const telemetry = [game.level, game.score, game.shields, game.best, collected, game.mode].join();
  if (telemetry !== previousTelemetry) {
    previousTelemetry = telemetry;
    byId('flight-sector').textContent = 'SECTOR 0' + (game.level + 1) + ' / 0' + sectors.length;
    byId('sector-name').textContent = game.name;
    byId('signals').textContent = collected + ' / ' + game.signals.length;
    byId('shields').textContent = game.shields + ' / 3';
    byId('score').textContent = String(game.score).padStart(4, '0');
    byId('best').textContent = String(game.best).padStart(4, '0');
    byId('route').replaceChildren(...sectors.map((_, index) => {
      const segment = document.createElement('span');
      segment.className = index < game.level || game.mode === 'won' ? 'complete' : index === game.level ? 'current' : '';
      return segment;
    }));
  }
  if (game.mode === previousMode) return;
  previousMode = game.mode;
  overlay.hidden = game.mode === 'playing';
  if (overlay.hidden) return;
  const [kicker, title, copy, action] = screens[game.mode];
  byId('overlay-kicker').textContent = kicker;
  byId('overlay-title').textContent = title;
  byId('overlay-copy').textContent = game.mode === 'won'
    ? 'Score ' + game.score + ' · ' + game.shields + ' shields remaining.'
    : copy;
  launch.firstChild.textContent = action + ' ';
  if (game.mode !== 'ready') launch.focus({ preventScroll: true });
}

function handleAction(action) {
  if (action === 'in') changeLane(game, -1);
  if (action === 'out') changeLane(game, 1);
  if (action === 'reverse') reverse(game);
  if (action === 'pause' && ['paused', 'playing'].includes(game.mode)) {
    game.mode = game.mode === 'playing' ? 'paused' : 'playing';
  }
  updateInterface();
}

function ping(type) {
  if (!audio || soundButton.getAttribute('aria-pressed') !== 'true') return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type === 'hit' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime({signal: 695, hit: 125, reverse: 340, sector: 880}[type], audio.currentTime);
  gain.gain.setValueAtTime(.09, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .22);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + .23);
}

function handleEvents() {
  for (const {type} of game.events.splice(0)) {
    ping(type);
    const note = { signal: 'Signal recovered.', hit: 'Debris hit. ' + game.shields + ' shields remaining.', sector: 'Gate cleared.' }[type];
    if (note) byId('announcement').textContent = note;
    if (type !== 'reverse' && !reduceMotion.matches) {
      const [x, y] = point(game.lane, game.angle);
      for (let i = 0; i < 15; i++) {
        const angle = i * TAU / 15;
        const speed = 34 + (i % 5) * 20;
        particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .45 + (i % 3) * .12, color: type === 'hit' ? colors.red : colors.gold, size: 1 + i % 3 });
      }
    }
  }
  if (game.best !== best) {
    best = game.best;
    try { localStorage.setItem('orbital-relay-best', String(best)); } catch {}
  }
}

function frame(now) {
  const dt = lastFrame === undefined ? 0 : Math.min((now - lastFrame) / 1000, .04);
  lastFrame = now;
  advance(game, dt);
  handleEvents();
  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    if (particle.life <= 0) particles.splice(i, 1);
  }
  updateInterface();
  draw();
  requestAnimationFrame(frame);
}

launch.addEventListener('click', () => {
  if (game.mode === 'between' || game.mode === 'paused') game.mode = 'playing';
  else { particles.length = 0; start(game); }
  updateInterface();
  canvas.focus({ preventScroll: true });
});
canvas.tabIndex = -1;
soundButton.addEventListener('click', async () => {
  if (soundButton.getAttribute('aria-pressed') === 'true') {
    soundButton.setAttribute('aria-pressed', 'false');
    soundButton.textContent = 'Sound off';
    return;
  }
  try {
    audio ??= new AudioContext();
    await audio.resume();
    soundButton.setAttribute('aria-pressed', 'true');
    soundButton.textContent = 'Sound on';
    ping('signal');
  } catch { soundButton.textContent = 'Sound unavailable'; }
});
document.querySelectorAll('[data-control]').forEach(button => {
  button.addEventListener('click', () => handleAction(button.dataset.control));
});
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'Space' && event.target instanceof HTMLButtonElement) return;
  const action = { ArrowUp: 'in', KeyW: 'in', ArrowDown: 'out', KeyS: 'out', Space: 'reverse', Escape: 'pause', KeyP: 'pause' }[event.code];
  if (!action || (game.mode !== 'playing' && game.mode !== 'paused')) return;
  event.preventDefault();
  if (!event.repeat) handleAction(action);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'playing') handleAction('pause');
});
updateInterface();
requestAnimationFrame(frame);
