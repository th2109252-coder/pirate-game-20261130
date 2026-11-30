// Keyboard + mouse input, mapped into the plain object the world steps with.
// Mouse coordinates are converted from page pixels into the 1280x720 chart.
import { PANEL_X, VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    fire: false, mouseX: VIEW.width / 2, mouseY: 200,
    pressedStart: false, pressedRestart: false, pressedPause: false, pressedMute: false,
  };
  const keys = {};
  function toChart(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys[event.code] = true;
    if (event.code === 'Enter' || event.code === 'Space') input.pressedStart = true;
    if (event.code === 'KeyR') input.pressedRestart = true;
    if (event.code === 'KeyP') input.pressedPause = true;
    if (event.code === 'KeyM') input.pressedMute = true;
    if (event.code === 'Space') event.preventDefault();
    sync();
  });
  window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
    sync();
  });
  function sync() {
    input.up = !!(keys.KeyW || keys.ArrowUp);
    input.down = !!(keys.KeyS || keys.ArrowDown);
    input.left = !!(keys.KeyA || keys.ArrowLeft);
    input.right = !!(keys.KeyD || keys.ArrowRight);
    input.fire = !!(keys.Space || input.mouseDown);
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toChart(event.clientX, event.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toChart(event.clientX, event.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
    input.mouseDown = true;
    input.pressedStart = true;
    sync();
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    sync();
  });
  input.consume = () => {
    const out = {
      start: input.pressedStart, restart: input.pressedRestart,
      pause: input.pressedPause, mute: input.pressedMute,
    };
    input.pressedStart = false; input.pressedRestart = false;
    input.pressedPause = false; input.pressedMute = false;
    return out;
  };
  return input;
}
