// Blacktide — Captain's Fortune. Boot, fixed-step loop, screens and sounds.
// ?seed=N replays a chart; ?shot=start|play|battle|end stages one deterministic
// screenshot scene, renders it once and stops, so the frame is reproducible.
import { BEST_KEY, STEP } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, EVENT_FIRE, EVENT_HIT, EVENT_LOOT, EVENT_OVER, EVENT_SINK, EVENT_WIN } from './world.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot');
const random = mulberry32(seed);
const world = createWorld(random);
const state = world.state;
window.__blacktide = { state, world };
const input = createInput(canvas);
const audio = createAudio();

try {
  state.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  state.best = 0;
}

let screen = SCREEN_TITLE;
let paused = false;
let statusTimer = 0;

function announce(text) {
  statusEl.textContent = text;
  statusTimer = 3;
}

function react(events) {
  if (events & EVENT_FIRE) audio.boom();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_SINK) audio.sink();
  if (events & EVENT_LOOT) audio.loot();
  if (events & EVENT_WIN) audio.win();
  if (events & EVENT_OVER) {
    if (state.score > state.best) {
      state.best = state.score;
      try { localStorage.setItem(BEST_KEY, String(state.best)); } catch { /* private mode */ }
    }
    announce(state.status === 'win' ? `Victory! Score ${state.score}.` : `Ship lost. Score ${state.score}.`);
  }
}

function frame(dt) {
  const pressed = input.consume();
  if (pressed.mute) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
  if (pressed.pause && state.status === 'play') {
    paused = !paused;
    announce(paused ? 'Paused.' : 'Sailing on.');
  }
  if (pressed.start) audio.unlock();
  if (screen === SCREEN_TITLE && pressed.start && state.status === 'title') {
    state.status = 'play';
    screen = SCREEN_PLAY;
    announce('Set sail! Sink ships, loot the crates, reach 1,500 gold.');
  }
  if ((screen === SCREEN_OVER || screen === SCREEN_WIN) && pressed.restart) {
    world.reset();
    state.status = 'play';
    screen = SCREEN_PLAY;
    paused = false;
    announce('A fresh voyage begins.');
  }
  if (!paused && state.status === 'play') {
    const events = world.step(dt, input);
    react(events);
    if (state.status === 'over') screen = SCREEN_OVER;
    if (state.status === 'win') screen = SCREEN_WIN;
  } else if (state.status === 'title') {
    world.step(dt, { up: false, down: false, left: false, right: false, fire: false, mouseX: state.ship.x, mouseY: state.ship.y - 200 });
  }
  if (statusTimer > 0) statusTimer -= dt;
}

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  // Screenshot mode: stage the scene, draw one frame, stop. Deterministic.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  state.best = Math.max(state.best, staged.best);
  draw(ctx, state, 1.2, screen);
  document.title = `Blacktide — ${shot}`;
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      frame(STEP);
      acc -= STEP;
    }
    draw(ctx, state, now / 1000, screen);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
