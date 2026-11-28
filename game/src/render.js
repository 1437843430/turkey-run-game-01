// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. The
// scene changes with the stage: golden farmyard, dusky barn, warm kitchen
// with its oven, green woods. Flat shapes draw the turkey (five-feather
// fan, running legs), the farmer (hat, overalls, pitchfork), knives, corn,
// pie, fences, hay and the oven, plus a HUD of score, distance, lives,
// stage and dash, and panels for title, pause and the two endings.
import { FIELD, FONT, LIVES, PALETTE, STAGE, ESCAPE_DISTANCE } from './config.js';
import {
  KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE_FALL, KIND_KNIFE_THROW,
  KIND_OVEN, KIND_PIE,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 980, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

const SKIES = [PALETTE.skyDay, PALETTE.skyDusk, PALETTE.skyNight, PALETTE.skyWoods];
const GROUNDS = [PALETTE.groundDay, PALETTE.groundBarn, PALETTE.groundKitchen, PALETTE.groundWoods];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width; canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function drawKnife(item, thrown) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    if (thrown) context.rotate(Math.PI / 2);
    context.fillStyle = PALETTE.handle;
    context.fillRect(-4, -item.height / 2, 8, item.height * 0.35);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-item.width / 2, -item.height * 0.15);
    context.lineTo(item.width / 2, -item.height * 0.15);
    context.lineTo(0, item.height / 2);
    context.closePath(); context.fill();
    context.restore();
  }

  function drawCorn(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, item.width * 0.36, item.height * 0.48, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#c98a1a';
    for (let i = -1; i <= 1; i += 1) {
      context.fillRect(cx + i * 6 - 1, cy - 8, 2, 16);
    }
  }

  function drawPie(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.pie;
    context.beginPath();
    context.moveTo(cx - 14, cy + 8);
    context.lineTo(cx + 14, cy + 8);
    context.lineTo(cx, cy - 12);
    context.closePath(); context.fill();
    context.fillStyle = '#fff6e0';
    context.fillRect(cx - 14, cy + 6, 28, 4);
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y + 8, item.width, 8);
    context.fillRect(item.x, item.y + 34, item.width, 8);
    context.fillRect(item.x + 4, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 12, item.y, 8, item.height);
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b89a3a';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 3, item.height / 3, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawOven(item, flicker) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = '#22222a';
    context.fillRect(item.x + 12, item.y + 18, item.width - 24, 44);
    context.fillStyle = PALETTE.ovenFire;
    const flame = 8 + Math.sin(flicker * 9) * 4;
    context.beginPath();
    context.moveTo(item.x + 22, item.y + 58);
    context.lineTo(item.x + item.width / 2, item.y + 58 - flame - 14);
    context.lineTo(item.x + item.width - 22, item.y + 58);
    context.closePath(); context.fill();
    context.fillStyle = '#fff6e0';
    context.font = `bold 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('HOT!', item.x + item.width / 2, item.y + 92);
  }

  /** The turkey: five-feather fan, brown body, head, beak, wattle, running legs. */
  function drawTurkey(player, hidden) {
    if (hidden > 0) {
      // Hidden in hay: only the tail feathers poke out.
      const cx = player.x + player.width / 2;
      const base = player.y + player.height;
      for (let i = 0; i < 3; i += 1) {
        context.fillStyle = PALETTE.tail[i];
        context.beginPath();
        context.arc(cx - 14 + i * 14, base - 6, 12, Math.PI, 0);
        context.fill();
      }
      return;
    }
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const legSwing = Math.sin(player.runPhase) * 10;
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.ellipse(
        cx + Math.cos(angle) * 34, base - 22 + Math.sin(angle) * 34,
        13, 26, angle + Math.PI / 2, 0, Math.PI * 2,
      );
      context.fill();
    }
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - 24, 26, 30, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#6e3d1e';
    context.beginPath();
    context.ellipse(cx + 4, base - 22, 12, 18, -0.4, 0, Math.PI * 2);
    context.fill();
    // Legs.
    context.strokeStyle = '#f2a541';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, base - 4); context.lineTo(cx - 8 + legSwing, base + 8);
    context.moveTo(cx + 8, base - 4); context.lineTo(cx + 8 - legSwing, base + 8);
    context.stroke();
    // Head, beak, wattle.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 16, base - 58, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 26, base - 60); context.lineTo(cx + 40, base - 55); context.lineTo(cx + 26, base - 51);
    context.closePath(); context.fill();
    context.fillStyle = '#222';
    context.beginPath(); context.arc(cx + 20, base - 62, 2.5, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 24, base - 50, 6, 12);
  }

  /** The farmer: straw hat, angry face, blue overalls, pitchfork, mid-chase. */
  function drawFarmer(farmer, elapsed) {
    const x = farmer.x;
    const base = farmer.y + farmer.height;
    const bob = Math.sin(elapsed * 10) * 3;
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 14, base - 52 + bob, 36, 52);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 10, base - 66 + bob, 44, 20);
    context.fillStyle = '#e8b98a';
    context.beginPath(); context.arc(x + 32, base - 78 + bob, 13, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 14, base - 96 + bob, 36, 8);
    context.fillRect(x + 20, base - 108 + bob, 24, 14);
    context.fillStyle = '#222';
    context.fillRect(x + 26, base - 82 + bob, 4, 4);
    context.fillRect(x + 36, base - 82 + bob, 4, 4);
    // Pitchfork, held high.
    context.strokeStyle = '#8a6b4a';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 54, base - 60 + bob); context.lineTo(x + 62, base - 108 + bob);
    context.stroke();
    context.fillStyle = PALETTE.knife;
    context.fillRect(x + 56, base - 116 + bob, 3, 10);
    context.fillRect(x + 62, base - 116 + bob, 3, 10);
    // Shout bubble.
    context.fillStyle = '#fff6e0';
    context.font = `bold 20px ${FONT}`;
    context.textAlign = 'left';
    context.fillText('COME BACK HERE!', x - 10, base - 122 + bob);
  }

  function drawScenery(state) {
    const stage = state.stage;
    context.fillStyle = SKIES[stage];
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun or moon, clouds, and the stage's landmark.
    context.fillStyle = stage === 2 ? '#f2e8c9' : '#fff2b0';
    context.beginPath();
    context.arc(1120, 90, stage === 2 ? 34 : 44, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.85)';
    const cloudX = (state.elapsed * 12) % 1400 - 60;
    context.beginPath();
    context.ellipse(cloudX, 110, 70, 22, 0, 0, Math.PI * 2);
    context.ellipse(cloudX + 520, 70, 60, 18, 0, 0, Math.PI * 2);
    context.fill();
    if (stage === 0) {
      context.fillStyle = '#a34a2a';
      context.fillRect(80, 420, 180, 200);
      context.fillStyle = '#7a3418';
      context.beginPath();
      context.moveTo(60, 420); context.lineTo(170, 330); context.lineTo(280, 420);
      context.closePath(); context.fill();
      context.fillStyle = '#fff6e0';
      context.fillRect(150, 500, 40, 60);
    } else if (stage === 1) {
      context.fillStyle = '#7a3418';
      context.fillRect(60, 380, 220, 240);
      context.fillStyle = '#5a2410';
      context.beginPath();
      context.moveTo(40, 380); context.lineTo(170, 290); context.lineTo(300, 380);
      context.closePath(); context.fill();
    } else if (stage === 2) {
      context.fillStyle = '#5a3a2a';
      context.fillRect(0, 64, FIELD.width, 120);
      context.fillStyle = '#8a6b4a';
      for (let i = 0; i < 6; i += 1) context.fillRect(60 + i * 210, 84, 120, 80);
      context.fillStyle = '#fff6e0';
      context.font = `bold 22px ${FONT}`;
      context.textAlign = 'left';
      context.fillText('THANKSGIVING KITCHEN', 60, 104);
    } else {
      context.fillStyle = '#2d5a2d';
      for (let i = 0; i < 5; i += 1) {
        const tx = 90 + i * 260;
        context.beginPath();
        context.moveTo(tx, 620); context.lineTo(tx + 50, 380); context.lineTo(tx + 100, 620);
        context.closePath(); context.fill();
      }
    }
    // Ground and a dirt track.
    context.fillStyle = GROUNDS[stage];
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Distance markers every 100 m.
    context.fillStyle = 'rgba(255,246,224,0.7)';
    context.font = `16px ${FONT}`;
    context.textAlign = 'center';
    const marker = Math.floor(state.distance / 100) * 100;
    context.fillText(`${marker} m`, FIELD.width - 90, FIELD.groundY + 34);
  }

  function drawField(state) {
    drawScenery(state);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else if (item.kind === KIND_PIE) drawPie(item);
      else if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else if (item.kind === KIND_KNIFE_FALL) drawKnife(item, false);
      else if (item.kind === KIND_KNIFE_THROW) drawKnife(item, true);
    }
    drawFarmer(state.farmer, state.elapsed);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, player.hidden);
    }
    if (state.burst > 0) {
      context.fillStyle = PALETTE.tail[2];
      for (let i = 0; i < 6; i += 1) {
        context.beginPath();
        context.arc(
          player.x + 32 + Math.cos(i * 1.1) * 30 * state.burst,
          player.y + 30 + Math.sin(i * 1.1) * 30 * state.burst, 5, 0, Math.PI * 2,
        );
        context.fill();
      }
    }
    if (player.hidden > 0) {
      context.fillStyle = '#fff6e0';
      context.font = `bold 22px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('HIDDEN!', player.x + 32, player.y - 14);
    }
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    // Top bar.
    context.fillStyle = 'rgba(20,14,10,0.55)';
    context.fillRect(0, 0, FIELD.width, 64);
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    text(`Distance ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, FIELD.width / 2, 18, 24, PALETTE.text, 'center');
    text(STAGE.names[state.stage], FIELD.width / 2, 44, 18, PALETTE.muted, 'center');
    const firstLife = FIELD.width - 24 - LIVES * 28;
    text('Lives', firstLife - 14, 18, 24, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(firstLife + life * 28 + 10, 32, 10, 0, Math.PI * 2);
      context.fill();
    }
    // Escape progress bar + dash meter, bottom left.
    const barW = 320;
    context.fillStyle = 'rgba(20,14,10,0.55)';
    context.fillRect(24, FIELD.height - 44, barW + 16, 28);
    context.fillStyle = PALETTE.corn;
    context.fillRect(32, FIELD.height - 36, barW * Math.min(1, state.distance / ESCAPE_DISTANCE), 12);
    text('ESCAPE', 360, FIELD.height - 38, 18, PALETTE.text, 'left');
    const dashReady = state.player.dashCooldown <= 0;
    text(dashReady ? 'DASH READY  [Shift]' : 'dash…', 24, FIELD.height - 78, 18, dashReady ? PALETTE.corn : PALETTE.muted, 'left');
    if (state.message) {
      text(state.message, FIELD.width / 2, 84, 26, PALETTE.corn, 'center');
    }
    void best;
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer wants you for dinner.',
    'Run 1000 m: farmyard → barn → kitchen → woods. Outrun the farmer!',
    'Jump fences, dodge carving knives, hide in hay, dash past the oven.',
    '← → or A D to run · Space / click to jump · Shift to dash · ↓ to hide',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const OVER_CAUGHT = ['', '', 'The farmer caught you. Thanksgiving dinner it is.'];
  const OVER_ESCAPED = ['', '', 'You made it to the woods. No dinner today!'];

  /** Paint one frame: the field, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to start  ·  Gobble gobble!', PALETTE.panelEdge);
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume', PALETTE.panelEdge);
    } else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        OVER_ESCAPED[0] = finalLabel(state.score);
        OVER_ESCAPED[1] = bestLabel(best);
        drawPanel('ESCAPED!', OVER_ESCAPED, 'Press Space or click to run again', PALETTE.corn);
      } else {
        OVER_CAUGHT[0] = finalLabel(state.score);
        OVER_CAUGHT[1] = bestLabel(best);
        drawPanel('CAUGHT FOR DINNER', OVER_CAUGHT, 'Press Space or click to try again', PALETTE.danger);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
