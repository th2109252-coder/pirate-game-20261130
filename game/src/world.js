// Blacktide world: the rules and state, with no drawing and no browser in it.
// The player's galleon, enemy ships, cannonballs, floating loot, islands, waves
// and the win/lose conditions. step() advances one fixed step and returns event
// flags, so the caller can react (sounds, messages) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import { CREW, ENEMY, PANEL_X, SEA, SHIP, START_BALLS, START_GOLD, START_RUM, START_SPICE, WIN_GOLD } from './config.js';
import { angleDelta, angleTo, clamp, dist2 } from './random.js';

export const EVENT_FIRE = 1;
export const EVENT_HIT = 2;
export const EVENT_SINK = 4;
export const EVENT_LOOT = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
export const EVENT_WAVE = 64;

const ISLANDS = [
  { x: 150, y: 130, r: 52, name: 'Skull Cay' },
  { x: 830, y: 120, r: 44, name: 'Rum Rock' },
  { x: 210, y: 560, r: 58, name: 'Turtle Isle' },
  { x: 760, y: 600, r: 40, name: "Widow's Rest" },
  { x: 520, y: 330, r: 30, name: 'Gull Shoal' },
];
const ROCKS = [
  { x: 420, y: 180, r: 14 },
  { x: 640, y: 470, r: 12 },
  { x: 330, y: 420, r: 10 },
  { x: 900, y: 330, r: 13 },
];

export function createWorld(random) {
  const ship = {
    x: 0, y: 0, angle: -Math.PI / 2, speed: 0, sail: 0.5,
    hull: SHIP.hullMax, cooldown: 0, aimX: 0, aimY: 0, invulnerable: 0,
  };
  const enemies = [];
  for (let i = 0; i < 10; i += 1) {
    enemies.push({ active: false, kind: 'sloop', x: 0, y: 0, angle: 0, speed: 0, hull: 1, cooldown: 0, wobble: 0 });
  }
  const balls = [];
  for (let i = 0; i < 48; i += 1) {
    balls.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, friendly: true, life: 0 });
  }
  const crates = [];
  for (let i = 0; i < 24; i += 1) {
    crates.push({ active: false, x: 0, y: 0, gold: 0, rum: 0, spice: 0, bob: 0 });
  }
  const splashes = [];
  for (let i = 0; i < 32; i += 1) {
    splashes.push({ active: false, x: 0, y: 0, r: 0, life: 0, max: 1 });
  }
  const state = {
    ship, enemies, balls, crates, splashes,
    islands: ISLANDS, rocks: ROCKS,
    gold: START_GOLD, rum: START_RUM, spice: START_SPICE, cannonballs: START_BALLS,
    score: 0, wave: 1, sunk: 0, elapsed: 0, morale: 82,
    status: 'title', // title | play | over | win
    message: '', messageTimer: 0,
    spawnTimer: 1.2, waveLeft: 0, best: 0,
  };

  function free(pool) {
    for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
    return null;
  }
  function splash(x, y, big) {
    const s = free(splashes);
    if (s === null) return;
    s.active = true; s.x = x; s.y = y; s.r = big ? 16 : 7; s.life = 0; s.max = big ? 0.9 : 0.5;
  }
  function fireBall(x, y, angle, friendly) {
    const b = free(balls);
    if (b === null) return false;
    b.active = true; b.x = x; b.y = y;
    b.vx = Math.cos(angle) * SHIP.ballSpeed;
    b.vy = Math.sin(angle) * SHIP.ballSpeed;
    b.friendly = friendly; b.life = 0;
    return true;
  }
  function spawnEnemy(kind) {
    const e = free(enemies);
    if (e === null) return;
    const spec = ENEMY[kind];
    // Sail in from a horizon edge, never on top of an island.
    const edge = Math.floor(random() * 4);
    if (edge === 0) { e.x = 30 + random() * 60; e.y = 40 + random() * (SEA.height - 80); }
    else if (edge === 1) { e.x = SEA.width - 90 - random() * 60; e.y = 40 + random() * (SEA.height - 80); }
    else if (edge === 2) { e.x = 60 + random() * (SEA.width - 120); e.y = 30 + random() * 50; }
    else { e.x = 60 + random() * (SEA.width - 120); e.y = SEA.height - 80 - random() * 50; }
    e.active = true; e.kind = kind;
    e.angle = angleTo(e.x, e.y, ship.x, ship.y);
    e.speed = spec.speed; e.hull = spec.hull;
    e.cooldown = 1 + random() * 1.5; e.wobble = random() * Math.PI * 2;
  }
  function waveSize(w) {
    return Math.min(2 + w, 7);
  }
  function startWave(w) {
    state.wave = w;
    state.waveLeft = waveSize(w);
    state.spawnTimer = 0.8;
    const kinds = w < 2 ? ['sloop', 'sloop', 'brig'] : w < 4 ? ['sloop', 'brig', 'brig', 'galleon'] : ['brig', 'brig', 'galleon', 'galleon', 'sloop'];
    state.waveKinds = kinds;
    state.message = w === 1 ? 'Wave 1 — enemy sail on the horizon!' : `Wave ${w} — the fleet sends more ships!`;
    state.messageTimer = 3;
  }
  function dropLoot(x, y, spec) {
    const c = free(crates);
    if (c === null) return;
    c.active = true; c.x = clamp(x, 40, SEA.width - 40); c.y = clamp(y, 40, SEA.height - 40);
    c.gold = spec.gold; c.rum = spec.rum; c.spice = spec.spice; c.bob = random() * Math.PI * 2;
  }
  function hitIsland(x, y, r) {
    for (const is of ISLANDS) if (dist2(x, y, is.x, is.y) < (is.r + r) * (is.r + r)) return true;
    for (const rk of ROCKS) if (dist2(x, y, rk.x, rk.y) < (rk.r + r) * (rk.r + r)) return true;
    return false;
  }

  function reset() {
    ship.x = SEA.width / 2; ship.y = SEA.height - 120;
    ship.angle = -Math.PI / 2; ship.speed = 0; ship.sail = 0.5;
    ship.hull = SHIP.hullMax; ship.cooldown = 0; ship.invulnerable = 0;
    ship.aimX = ship.x; ship.aimY = ship.y - 200;
    for (const e of enemies) e.active = false;
    for (const b of balls) b.active = false;
    for (const c of crates) c.active = false;
    for (const s of splashes) s.active = false;
    state.gold = START_GOLD; state.rum = START_RUM; state.spice = START_SPICE;
    state.cannonballs = START_BALLS; state.score = 0; state.sunk = 0;
    state.elapsed = 0; state.morale = 82; state.status = 'title';
    state.message = ''; state.messageTimer = 0;
    startWave(1);
  }

  function playerFire() {
    if (ship.cooldown > 0 || state.cannonballs <= 0 || state.status !== 'play') return 0;
    const aim = angleTo(ship.x, ship.y, ship.aimX, ship.aimY);
    const d = Math.abs(angleDelta(ship.angle, aim));
    // Broadside rule: cannons bear on a target roughly abeam or ahead — the
    // drawn arc shows exactly where they bear, so a shot outside it never fires.
    if (d > SHIP.cannonArc + 0.35) return 0;
    const range = Math.sqrt(dist2(ship.x, ship.y, ship.aimX, ship.aimY));
    if (range > SHIP.cannonRange + 30) return 0;
    ship.cooldown = SHIP.cannonCooldown;
    state.cannonballs -= 1;
    const spread = (random() - 0.5) * 0.12;
    const side = Math.cos(angleDelta(ship.angle, aim)) >= 0 ? 1 : -1;
    const ox = Math.cos(ship.angle + side * Math.PI / 2) * 16;
    const oy = Math.sin(ship.angle + side * Math.PI / 2) * 16;
    fireBall(ship.x + ox, ship.y + oy, aim + spread, true);
    return EVENT_FIRE;
  }

  function step(dt, input) {
    let events = 0;
    if (state.status !== 'play') {
      // Title backdrop: the ship drifts gently under sail; nothing scores.
      if (state.status === 'title') {
        // Drift where the title card does not cover her: lower-right chart.
        ship.angle += Math.sin(state.elapsed * 0.3) * 0.0012;
        ship.x = 880 + Math.sin(state.elapsed * 0.11) * 40;
        ship.y = 600 + Math.cos(state.elapsed * 0.09) * 24;
        state.messageTimer = 0;
      }
      state.elapsed += dt;
      return events;
    }
    state.elapsed += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // --- player ship ---
    if (input.up) ship.sail = clamp(ship.sail + dt * 0.7, 0, 1);
    if (input.down) ship.sail = clamp(ship.sail - dt * 0.7, 0, 1);
    if (input.left) ship.angle -= SHIP.turnRate * dt * (0.5 + ship.sail * 0.5);
    if (input.right) ship.angle += SHIP.turnRate * dt * (0.5 + ship.sail * 0.5);
    const targetSpeed = SHIP.maxSpeed * ship.sail;
    ship.speed += clamp(targetSpeed - ship.speed, -SHIP.accel * dt, SHIP.accel * dt);
    const nx = ship.x + Math.cos(ship.angle) * ship.speed * dt;
    const ny = ship.y + Math.sin(ship.angle) * ship.speed * dt;
    if (!hitIsland(nx, ny, SHIP.radius * 0.7) && nx > 30 && nx < SEA.width - 30 && ny > 30 && ny < SEA.height - 30) {
      ship.x = nx; ship.y = ny;
    } else {
      ship.speed *= 0.4; // scrape: lose way, no cheap hull damage
    }
    ship.aimX = input.mouseX; ship.aimY = input.mouseY;
    if (ship.cooldown > 0) ship.cooldown -= dt;
    if (ship.invulnerable > 0) ship.invulnerable -= dt;
    if (input.fire) events |= playerFire();

    // --- enemy spawning ---
    if (state.waveLeft > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const kind = state.waveKinds[(state.wave - 1 + (waveSize(state.wave) - state.waveLeft)) % state.waveKinds.length];
        spawnEnemy(kind);
        state.waveLeft -= 1;
        state.spawnTimer = 1.6 + random() * 1.2;
      }
    }

    // --- enemies: chase, keep a firing berth, shoot ---
    let alive = 0;
    for (const e of enemies) {
      if (!e.active) continue;
      alive += 1;
      const spec = ENEMY[e.kind];
      const d = Math.sqrt(dist2(e.x, e.y, ship.x, ship.y));
      const want = angleTo(e.x, e.y, ship.x, ship.y);
      e.wobble += dt;
      const weave = Math.sin(e.wobble * 0.7) * 0.35;
      let desired = want + weave;
      if (d < 150) desired = want + Math.PI / 2; // too close: sheer off
      e.angle += clamp(angleDelta(e.angle, desired), -1.4 * dt, 1.4 * dt);
      const ex = e.x + Math.cos(e.angle) * e.speed * dt;
      const ey = e.y + Math.sin(e.angle) * e.speed * dt;
      if (!hitIsland(ex, ey, 20) && ex > 24 && ex < SEA.width - 24 && ey > 24 && ey < SEA.height - 24) {
        e.x = ex; e.y = ey;
      }
      e.cooldown -= dt;
      if (e.cooldown <= 0 && d < spec.fireRange && d > 60) {
        e.cooldown = spec.fireCooldown + random() * 0.8;
        const aimErr = (random() - 0.5) * 0.25;
        fireBall(e.x, e.y, angleTo(e.x, e.y, ship.x, ship.y) + aimErr, false);
        events |= EVENT_FIRE;
      }
    }

    // --- cannonballs ---
    for (const b of balls) {
      if (!b.active) continue;
      b.life += dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life > 1.6 || b.x < 0 || b.x > SEA.width || b.y < 0 || b.y > SEA.height) {
        if (b.x >= 0 && b.x <= SEA.width && b.y >= 0 && b.y <= SEA.height) splash(b.x, b.y, false);
        b.active = false; continue;
      }
      if (b.friendly) {
        for (const e of enemies) {
          if (!e.active) continue;
          if (dist2(b.x, b.y, e.x, e.y) < 26 * 26) {
            b.active = false;
            e.hull -= SHIP.ballDamage;
            splash(b.x, b.y, true);
            events |= EVENT_HIT;
            if (e.hull <= 0) {
              e.active = false;
              const spec = ENEMY[e.kind];
              state.sunk += 1;
              state.score += spec.score;
              dropLoot(e.x, e.y, spec);
              splash(e.x, e.y, true);
              state.morale = clamp(state.morale + 3, 0, 100);
              state.message = `Sunk a ${e.kind}! +${spec.gold} gold adrift — sail over the crate.`;
              state.messageTimer = 3;
              events |= EVENT_SINK;
            }
            break;
          }
        }
      } else if (ship.invulnerable <= 0 && dist2(b.x, b.y, ship.x, ship.y) < 26 * 26) {
        b.active = false;
        ship.hull -= 6;
        ship.invulnerable = 0.6;
        state.morale = clamp(state.morale - 2, 0, 100);
        splash(b.x, b.y, true);
        events |= EVENT_HIT;
      }
    }

    // --- loot pickup ---
    for (const c of crates) {
      if (!c.active) continue;
      c.bob += dt;
      if (dist2(c.x, c.y, ship.x, ship.y) < 34 * 34) {
        c.active = false;
        state.gold += c.gold; state.rum += c.rum; state.spice += c.spice;
        state.score += c.gold;
        state.cannonballs += 4;
        state.message = `Salvaged +${c.gold} gold, +${c.rum} rum, +${c.spice} spice, +4 shot.`;
        state.messageTimer = 3;
        events |= EVENT_LOOT;
      }
    }

    // --- splashes age ---
    for (const s of splashes) {
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.max) s.active = false;
    }

    // --- wave clear / win / lose ---
    if (state.waveLeft === 0 && alive === 0 && state.status === 'play') {
      state.score += 150;
      state.cannonballs += 10;
      startWave(state.wave + 1);
      events |= EVENT_WAVE;
    }
    if (state.gold >= WIN_GOLD) {
      state.status = 'win';
      state.score += 1000;
      events |= EVENT_WIN | EVENT_OVER;
    }
    if (ship.hull <= 0) {
      ship.hull = 0;
      state.status = 'over';
      state.morale = Math.max(0, state.morale - 20);
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, startWave, playerFire, islands: ISLANDS, rocks: ROCKS };
}
