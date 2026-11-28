// The game's rules and state, with no drawing and no browser in it: the
// turkey, the chasing farmer, falling and thrown carving knives, fences,
// hay bales and the kitchen oven, corn and pie to collect, stages from the
// farmyard to the woods, and the escape at 1000 metres. step() advances
// one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, KNIFE, LIVES, OBSTACLE,
  PIE, PLAYER, POOL_SIZE, STAGE,
} from './config.js';

export const KIND_KNIFE_FALL = 0;
export const KIND_KNIFE_THROW = 1;
export const KIND_CORN = 2;
export const KIND_PIE = 3;
export const KIND_FENCE = 4;
export const KIND_HAY = 5;
export const KIND_OVEN = 6;

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_HIDDEN = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x
    && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: 0, y: FIELD.groundY - PLAYER.height, width: PLAYER.width,
    height: PLAYER.height, vy: 0, onGround: true, invulnerable: 0,
    dashTime: 0, dashCooldown: 0, hidden: 0, runPhase: 0,
  };
  const farmer = {
    x: -80, y: FIELD.groundY - FARMER.height, width: FARMER.width,
    height: FARMER.height, shoutTimer: 2,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({
      active: false, kind: KIND_KNIFE_FALL, x: 0, y: 0, width: 0,
      height: 0, speed: 0, vx: 0, vy: 0,
    });
  }
  const state = {
    player, farmer, items, score: 0, lives: LIVES, stage: 0,
    distance: 0, elapsed: 0, escaped: false, over: false,
    knifeTimer: 0, cornTimer: 0, pieTimer: 0, obstacleTimer: 0,
    burst: 0, message: '', lastHit: '',
  };

  function reset() {
    player.x = 320;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0; player.onGround = true; player.invulnerable = 0;
    player.dashTime = 0; player.dashCooldown = 0; player.hidden = 0;
    player.runPhase = 0;
    farmer.x = -80; farmer.shoutTimer = 2;
    for (const item of items) item.active = false;
    state.score = 0; state.lives = LIVES; state.stage = 0;
    state.distance = 0; state.elapsed = 0; state.escaped = false;
    state.over = false; state.burst = 0; state.message = '';
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = 0.4;
    state.pieTimer = PIE.interval;
    state.obstacleTimer = 1.2;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function stageSpeed() {
    return OBSTACLE.scrollSpeed + OBSTACLE.scrollPerStage * state.stage;
  }

  function spawnKnifeFall() {
    const item = freeItem();
    if (item === null) return;
    item.active = true; item.kind = KIND_KNIFE_FALL;
    item.width = KNIFE.width; item.height = KNIFE.height;
    item.x = 120 + random() * (FIELD.width - 240);
    // Fairness: never drop a knife straight onto the turkey's head;
    // it must always have room to dodge.
    if (Math.abs(item.x + KNIFE.width / 2 - (player.x + player.width / 2)) < 110) {
      item.x = Math.min(FIELD.width - KNIFE.width - 20, Math.max(20, item.x + 260));
    }
    item.y = -item.height; item.vx = 0;
    item.vy = KNIFE.fallSpeed + KNIFE.fallPerStage * state.stage
      + random() * 90;
    item.speed = item.vy;
  }

  function spawnKnifeThrow() {
    const item = freeItem();
    if (item === null) return;
    item.active = true; item.kind = KIND_KNIFE_THROW;
    item.width = KNIFE.width; item.height = KNIFE.height;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - 130 - random() * 90;
    item.vx = -(KNIFE.throwSpeed + state.stage * 60);
    item.vy = 0; item.speed = -item.vx;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true; item.kind = KIND_CORN;
    item.width = CORN.size; item.height = CORN.size;
    item.x = FIELD.width + 20;
    item.y = FIELD.groundY - 90 - random() * 140;
    item.vx = -stageSpeed(); item.vy = 0; item.speed = stageSpeed();
  }

  function spawnPie() {
    const item = freeItem();
    if (item === null) return;
    item.active = true; item.kind = KIND_PIE;
    item.width = PIE.size; item.height = PIE.size;
    item.x = FIELD.width + 20;
    item.y = FIELD.groundY - 120 - random() * 120;
    item.vx = -stageSpeed(); item.vy = 0; item.speed = stageSpeed();
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    const roll = random();
    let kind = KIND_FENCE;
    if (state.stage === 2 && roll < 0.3) kind = KIND_OVEN;
    else if (roll < 0.3) kind = KIND_HAY;
    else if (roll < 0.45 && state.stage >= 1) kind = KIND_OVEN;
    item.active = true; item.kind = kind;
    if (kind === KIND_FENCE) {
      item.width = OBSTACLE.fenceWidth; item.height = OBSTACLE.fenceHeight;
    } else if (kind === KIND_HAY) {
      item.width = OBSTACLE.hayWidth; item.height = OBSTACLE.hayHeight;
    } else {
      item.width = OBSTACLE.ovenWidth; item.height = OBSTACLE.ovenHeight;
    }
    item.x = FIELD.width + 30;
    item.y = FIELD.groundY - item.height;
    item.vx = -stageSpeed(); item.vy = 0; item.speed = stageSpeed();
  }

  function knifeInterval() {
    return Math.max(
      KNIFE.minInterval,
      KNIFE.interval * KNIFE.intervalScale ** state.stage,
    );
  }

  function obstacleInterval() {
    return Math.max(
      OBSTACLE.minInterval,
      OBSTACLE.interval * OBSTACLE.intervalScale ** state.stage,
    );
  }

  function hurt(events, kind) {
    if (player.invulnerable > 0) return events;
    state.lastHit = kind || 'hit';
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    player.hidden = 0;
    state.burst = 0.5;
    farmer.x -= FARMER.catchBackoff;
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1. `extra` carries the
   * one-shot controls: { jump, dash, hide }. With `harmless` set (the
   * title screen's backdrop) things move but nothing touches the player
   * and nothing scores.
   */
  function step(dt, direction, harmless, extra) {
    let events = 0;
    const jump = extra && extra.jump;
    const dash = extra && extra.dash;
    const hide = extra && extra.hide;
    state.elapsed += dt;

    const nextStage = Math.min(
      STAGE.max, Math.floor(state.distance / STAGE.metresPerStage),
    );
    if (nextStage !== state.stage) {
      state.stage = nextStage;
      events |= EVENT_STAGE;
      state.message = `Now in ${STAGE.names[state.stage]}!`;
    }
    if (!harmless) state.distance += dt * 34;

    // The turkey: run, jump with gravity, dash with a cooldown, hide.
    if (dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
      player.dashTime = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
    }
    const speed = player.dashTime > 0
      ? PLAYER.dashSpeed : PLAYER.speed;
    const move = player.dashTime > 0 ? 1 : direction;
    player.x = Math.min(
      FIELD.width - player.width,
      Math.max(0, player.x + move * speed * dt),
    );
    if (player.dashTime > 0) player.dashTime -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (jump && player.onGround) {
      player.vy = -PLAYER.jumpVelocity;
      player.onGround = false;
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - PLAYER.height) {
      player.y = FIELD.groundY - PLAYER.height;
      player.vy = 0; player.onGround = true;
    }
    if (player.invulnerable > 0) {
      player.invulnerable = Math.max(0, player.invulnerable - dt);
    }
    if (player.hidden > 0) player.hidden -= dt;
    if (state.burst > 0) state.burst -= dt;
    player.runPhase += dt * (player.onGround ? 11 : 4);

    // The farmer: always closing in, slower while the turkey hides, and
    // held back while the turkey runs right or dashes — outrunning him
    // is the whole game, so standing still lets him catch up.
    const runningRight = direction === 1 || player.dashTime > 0;
    const farmerSpeed = Math.max(
      10,
      (FARMER.baseSpeed + FARMER.speedPerStage * state.stage
        - (runningRight ? 30 : 0))
      * (player.hidden > 0 ? 0.35 : 1),
    );
    farmer.x += farmerSpeed * dt;
    farmer.shoutTimer -= dt;

    // Spawning, on timers that quicken with the stage.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      if (state.stage >= 1 && random() < 0.4) spawnKnifeThrow();
      else spawnKnifeFall();
      state.knifeTimer += knifeInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }
    state.pieTimer -= dt;
    if (state.pieTimer <= 0) {
      spawnPie();
      state.pieTimer += PIE.interval;
    }
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval();
    }

    // Hiding: crouch in a hay bale and the farmer loses the trail.
    if (hide && player.onGround) {
      for (const item of items) {
        if (item.active && item.kind === KIND_HAY && overlaps(player, item)) {
          if (player.hidden <= 0) events |= EVENT_HIDDEN;
          player.hidden = PLAYER.hideTime;
          break;
        }
      }
    }

    // Move and resolve every pooled item.
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_FALL) {
        item.y += item.vy * dt;
        if (item.y > FIELD.groundY) {
          item.active = false;
          if (!harmless) state.score += KNIFE.dodgePoints;
          continue;
        }
      } else {
        item.x += item.vx * dt;
        if (item.x + item.width < -40 || item.x > FIELD.width + 80) {
          item.active = false;
          continue;
        }
      }
      if (harmless || player.hidden > 0) continue;
      if (!overlaps(item, player)) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += CORN.points;
        events |= EVENT_PICKUP;
      } else if (item.kind === KIND_PIE) {
        item.active = false;
        state.score += PIE.points;
        // Pie is a feast: it restores one lost life, up to the maximum.
        state.lives = Math.min(LIVES, state.lives + 1);
        events |= EVENT_PICKUP;
      } else if (item.kind === KIND_HAY) {
        // Hay is soft: run through it, it only hides you.
        continue;
      } else {
        item.active = false;
        const kindName = item.kind === KIND_OVEN ? 'oven'
          : item.kind === KIND_KNIFE_THROW ? 'thrown knife'
          : item.kind === KIND_KNIFE_FALL ? 'falling knife' : 'fence';
        events = hurt(events, kindName);
        if (events & EVENT_OVER) break;
      }
    }

    // The farmer catches the turkey: a hit, and he is knocked back.
    if (!harmless && player.hidden <= 0 && overlaps(player, farmer)) {
      events = hurt(events, 'farmer');
    }

    // Escape: cover the full distance and the turkey is free.
    if (!harmless && !state.escaped && state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.over = true;
      events |= EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
