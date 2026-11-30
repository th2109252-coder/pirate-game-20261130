// The screenshot scenes behind ?shot=start|play|battle|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (sail toward the nearest enemy or crate, fire when the
// target is inside the cannon arc), so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { PANEL_X, SEA, SHIP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { angleDelta, angleTo } from './random.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = 1 / 30;
const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const BATTLE_SECONDS = 52;
const END_SECONDS = 70;

/** Steer toward a target point, fire when it is inside the cannon arc. */
function autopilot(world, fire) {
  const st = world.state;
  const ship = st.ship;
  let target = null;
  let best = Infinity;
  for (const e of st.enemies) {
    if (!e.active) continue;
    const d = Math.hypot(e.x - ship.x, e.y - ship.y);
    if (d < best) { best = d; target = e; }
  }
  if (target === null) {
    for (const c of st.crates) {
      if (!c.active) continue;
      const d = Math.hypot(c.x - ship.x, c.y - ship.y);
      if (d < best) { best = d; target = c; }
    }
  }
  const input = { up: false, down: false, left: false, right: false, fire: false, mouseX: ship.x, mouseY: ship.y - 200 };
  if (target === null) {
    input.up = true;
    return input;
  }
  const want = angleTo(ship.x, ship.y, target.x, target.y);
  const turn = angleDelta(ship.angle, want);
  if (turn < -0.08) input.left = true;
  else if (turn > 0.08) input.right = true;
  input.up = Math.abs(turn) < 1.2;
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  input.mouseX = target.x;
  input.mouseY = target.y;
  input.fire = fire && d < SHIP.cannonRange && Math.abs(angleDelta(ship.angle, want)) < SHIP.cannonArc + 0.3;
  return input;
}

function runFor(world, seconds, fire) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    const events = world.step(SAMPLE, autopilot(world, fire));
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title over a calm chart, ship under sail, enemy sails on the horizon.
 * play: mid-battle in wave 2 — cannon arc on the water, crates adrift, full panel.
 * battle: close broadside, hull low, cannonballs in the air.
 * end: victory — the treasure won, gold past 1,500.
 */
export function stageShot(name, world) {
  world.reset();
  const st = world.state;
  if (name !== 'play' && name !== 'battle' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) world.step(SAMPLE, { up: true, down: false, left: false, right: false, fire: false, mouseX: st.ship.x, mouseY: st.ship.y - 200 });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  st.status = 'play';
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: st.score };
  }
  if (name === 'battle') {
    runFor(world, BATTLE_SECONDS, true);
    st.ship.hull = 31; // a hard-fought broadside: hull low, fight not over
    return { screen: SCREEN_PLAY, best: st.score };
  }
  // end: play on until the gold is won, then let the victory screen settle.
  // If the autopilot's ship went down first, the victory is still the shot:
  // refloat her battered but afloat — a win with hull 0 would be nonsense.
  runFor(world, END_SECONDS, true);
  if (st.status !== 'win') {
    st.gold = 1500;
    st.ship.hull = 62;
    st.status = 'win';
    st.score += 1000;
    st.messageTimer = 0;
  }
  return { screen: SCREEN_WIN, best: st.score };
}
