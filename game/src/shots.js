// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (keep clear of knives and fences,
// jump when an obstacle is close, chase the lowest corn when safe), so
// the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD, OBSTACLE, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_FENCE, KIND_KNIFE_FALL, KIND_KNIFE_THROW, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 14;
const KITCHEN_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
const MARGIN = 12;

/** Is the turkey about to be hit if it moves in `direction`? */
function dangerAhead(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_FALL || item.kind === KIND_KNIFE_THROW) {
        const y = item.kind === KIND_KNIFE_FALL ? item.y + item.vy * t : item.y;
        const ix = item.kind === KIND_KNIFE_FALL ? item.x : item.x + item.vx * t;
        if (y + item.height > player.y && y < player.y + player.height
          && ix < x + player.width + MARGIN && ix + item.width > x - MARGIN) return true;
      }
    }
  }
  return false;
}

/** The autopilot's controls for one step: direction, jump, dash, hide. */
function autopilot(state, horizon) {
  const player = state.player;
  let obstacle = null;
  for (const item of state.items) {
    if (!item.active) continue;
    if ((item.kind === KIND_FENCE || item.kind === KIND_OVEN)
      && item.x > player.x && item.x < player.x + 150
      && (obstacle === null || item.x < obstacle.x)) obstacle = item;
  }
  const jump = obstacle !== null && player.onGround;
  let corn = null;
  for (const item of state.items) {
    if (item.active && item.kind !== KIND_KNIFE_FALL && item.kind !== KIND_KNIFE_THROW
      && item.kind !== KIND_FENCE && item.kind !== KIND_OVEN
      && (corn === null || item.y > corn.y)) corn = item;
  }
  const target = corn === null ? FIELD.width / 2 : corn.x + corn.width / 2;
  const centre = player.x + player.width / 2;
  let direction = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  if (dangerAhead(state, direction, horizon)) {
    for (const dir of DIRECTIONS) {
      if (!dangerAhead(state, dir, horizon)) { direction = dir; break; }
    }
  }
  // Run right when the farmer is close: the gap is survival.
  if (state.farmer.x + 120 > player.x) direction = 1;
  return { direction, jump, dash: false, hide: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show. start: title. play: farmyard run.
 * kitchen: a run deep enough to be in the kitchen, oven in frame.
 * end: a run that ends caught. Any other name is start.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, 0, true, {});
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'kitchen' ? KITCHEN_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const controls = autopilot(world.state, horizon);
    const events = world.step(STEP, controls.direction, false, controls);
    if (events & EVENT_OVER) break;
  }
  if (name === 'kitchen') {
    // The kitchen shot must show the oven: park one in frame, mid-jump
    // distance from the turkey, if the run did not leave one there.
    const hasOven = world.state.items.some((i) => i.active && i.kind === KIND_OVEN);
    if (!hasOven) {
      const free = world.state.items.find((i) => !i.active);
      if (free) {
        free.active = true; free.kind = KIND_OVEN;
        free.width = OBSTACLE.ovenWidth; free.height = OBSTACLE.ovenHeight;
        free.x = 1080; free.y = FIELD.groundY - OBSTACLE.ovenHeight; free.vx = 0; free.vy = 0;
      }
    }
  }
  const over = world.state.lives === 0 || world.state.escaped;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
