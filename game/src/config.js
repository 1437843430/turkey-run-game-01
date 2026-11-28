// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The turkey runs from the farmyard,
// through the barn, into the kitchen, and out to the woods: distance is
// the progress that drives the stages, the farmer, and the win.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to escape Thanksgiving dinner. */
export const ESCAPE_DISTANCE = 1000;

export const PLAYER = {
  width: 64,
  height: 72,
  speed: 300,
  jumpVelocity: 820,
  gravity: 2000,
  dashSpeed: 720,
  dashTime: 0.22,
  dashCooldown: 1.6,
  invulnerable: 1.6,
  hideTime: 2.2,
};

export const LIVES = 3;

export const FARMER = {
  width: 66,
  height: 92,
  baseSpeed: 55,
  speedPerStage: 12,
  catchBackoff: 320,
  shoutInterval: 4.5,
};

export const KNIFE = {
  width: 46,
  height: 40,
  fallSpeed: 260,
  fallPerStage: 45,
  throwSpeed: 480,
  interval: 1.8,
  intervalScale: 0.92,
  minInterval: 0.5,
  dodgePoints: 2,
};

export const CORN = {
  size: 26,
  points: 10,
  interval: 1.1,
  intervalJitter: 0.9,
};

export const PIE = { size: 30, points: 25, interval: 7.5 };

export const OBSTACLE = {
  fenceWidth: 54,
  fenceHeight: 62,
  hayWidth: 84,
  hayHeight: 58,
  ovenWidth: 84,
  ovenHeight: 90,
  interval: 2.4,
  intervalScale: 0.93,
  minInterval: 1.0,
  scrollSpeed: 230,
  scrollPerStage: 35,
};

/** Stage names, in distance order; the last stage is the escape. */
export const STAGE = {
  names: ['Farmyard', 'The Barn', 'The Kitchen', 'The Woods'],
  metresPerStage: 300,
  max: 3,
};

export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#171310',
  skyDay: '#f7c873',
  skyDusk: '#e08a5a',
  skyNight: '#3a2a4d',
  skyWoods: '#7fb069',
  groundDay: '#8a6b3d',
  groundBarn: '#6e5233',
  groundKitchen: '#7a4a3a',
  groundWoods: '#4d7a3d',
  player: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#f2c94c'],
  head: '#e8eef7',
  beak: '#f2a541',
  wattle: '#e5534b',
  farmerHat: '#5a4632',
  farmerShirt: '#4a7ab5',
  farmerOveralls: '#3a5a8a',
  knife: '#d7dce3',
  handle: '#7a4a26',
  corn: '#f2c94c',
  pie: '#d98a4a',
  oven: '#3d3d46',
  ovenFire: '#ff7a2a',
  hay: '#e8c96a',
  fence: '#8a6b4a',
  panel: '#241d18',
  panelEdge: '#f2c94c',
  text: '#fff6e0',
  muted: '#d8c9a8',
  danger: '#ff5a4a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
