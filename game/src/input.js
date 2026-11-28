// Keyboard and pointer input. Held keys give a steering direction;
// one-shot presses (start, jump, dash, hide, pause) are queued as bit
// flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. A click or tap jumps while playing
// and confirms on the title and end screens.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_HIDE = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const JUMP = new Set(['ArrowUp', 'KeyW']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const HIDE = new Set(['ArrowDown', 'KeyS']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (HIDE.has(event.code)) { down = true; actions |= ACTION_HIDE; }
    else if (JUMP.has(event.code)) { if (!event.repeat) actions |= ACTION_JUMP; }
    else if (DASH.has(event.code)) { if (!event.repeat) actions |= ACTION_DASH; }
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_JUMP;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (HIDE.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go.
  window.addEventListener('blur', () => {
    left = false; right = false; down = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM | ACTION_JUMP;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    hiding() { return down; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
