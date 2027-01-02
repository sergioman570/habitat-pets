/* Habitat Pets — mini games.
   Two hands-on games plus a training course. All canvas, all touch- and
   pointer-friendly, all sized to the container. */

import { sfx, haptic } from './audio.js';
import { petSVG } from './art.js';
import { announce } from './ui.js';

/* ---------------------------------------------------------------- helpers */

function makeCanvasAccessible(canvas, label) {
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', label);
}

function fitCanvas(canvas, wrap, aspect) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = wrap.clientWidth;
  const h = Math.round(w * aspect);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------------------------------------------------------------- FETCH */
/* Drag back from the ball to aim, release to throw. The pet runs, the
   wind pushes the ball, and a good throw brings a good return. */

export function mountFetch(wrap, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-cv';
  makeCanvasAccessible(canvas, 'Fetch game. Drag back from the ball and release to throw it. With a keyboard, move the aim point with the arrow keys and press Space or Enter to throw.');
  wrap.appendChild(canvas);
  let { ctx, w, h } = fitCanvas(canvas, wrap, 0.82);
  const sprite = loadPetSprite(opts.petArt);

  const state = {
    ball: { x: w * 0.5, y: h * 0.46, vx: 0, vy: 0, r: 11, flying: false },
    dog: { x: w * 0.5, y: h * 0.72, speed: 1 },
    phase: 'idle', // idle | fetch | return | done
    aiming: false,
    aimNow: null,
    throws: 0,
    catches: 0,
    targetThrows: opts.throws || 6,
    wind: (Math.random() - 0.5) * 2.2,
    score: 0,
    over: false,
    t: 0,
    message: 'Drag back from the ball and release to throw',
    msgUntil: performance.now() + 3400,
    restingUntil: 0,
  };

  function say(msg, ms = 1700) {
    state.message = msg;
    state.msgUntil = performance.now() + ms;
    announce(msg);
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: (p.clientX - r.left) * (w / r.width), y: (p.clientY - r.top) * (h / r.height) };
  }

  const home = { x: w * 0.5, y: h * 0.715 };
  let ballHome = { x: w * 0.5, y: h * 0.46 };
  const kbdAim = { x: w * 0.5, y: h * 0.46 + 78 };

  function resetBall() {
    state.ball.x = ballHome.x;
    state.ball.y = ballHome.y;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.flying = false;
  }

  function throwFrom(aim) {
    if (state.over || state.ball.flying) return false;
    if (state.phase === 'chase' || state.phase === 'return') return false;
    if (!aim) return false;
    const b = state.ball;
    const dx = b.x - aim.x;
    const dy = b.y - aim.y;
    const power = Math.min(1, Math.hypot(dx, dy) / 130);
    if (power < 0.1) { say('Pull back further, then let go.'); return false; }
    state.aiming = false;
    b.flying = true;
    b.vx = dx * 0.14 * power;
    b.vy = dy * 0.14 * power;
    state.throws++;
    state.phase = 'flying';
    say('Go on, then!');
    sfx('throw');
    haptic('soft');
    return true;
  }
  function down(e) {
    if (state.over || state.ball.flying) return;
    if (state.phase === 'chase' || state.phase === 'return') return;
    const p = pos(e);
    state.aiming = true;
    state.aimNow = p;
    e.preventDefault();
  }
  function move(e) {
    if (!state.aiming) return;
    state.aimNow = pos(e);
    e.preventDefault();
  }
  function up(e) {
    if (!state.aiming) return;
    state.aiming = false;
    throwFrom(state.aimNow);
    e.preventDefault();
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', (e) => {
    if (state.over) return;
    const stepAmt = Math.max(10, w * 0.035);
    if (e.key === 'ArrowLeft') kbdAim.x -= stepAmt;
    else if (e.key === 'ArrowRight') kbdAim.x += stepAmt;
    else if (e.key === 'ArrowUp') kbdAim.y -= stepAmt;
    else if (e.key === 'ArrowDown') kbdAim.y += stepAmt;
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (state.phase === 'chase' || state.phase === 'return' || state.ball.flying) return;
      throwFrom(kbdAim);
      return;
    } else return;
    e.preventDefault();
    kbdAim.x = Math.max(12, Math.min(w - 12, kbdAim.x));
    kbdAim.y = Math.max(12, Math.min(h - 12, kbdAim.y));
    if (state.phase === 'chase' || state.phase === 'return' || state.ball.flying) return;
    state.aiming = true;
    state.aimNow = { x: kbdAim.x, y: kbdAim.y };
  });

  function moveToward(obj, tx, ty, speed) {
    const dx = tx - obj.x, dy = ty - obj.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.5) return true;
    const stepLen = Math.min(dist, speed);
    obj.x += (dx / dist) * stepLen;
    obj.y += (dy / dist) * stepLen;
    return dist - stepLen < 1.5;
  }

  function step(dt) {
    if (state.over) return;
    state.t += dt;
    const b = state.ball;
    const d = state.dog;

    if (b.flying) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 0.03 * dt;
      b.vx += state.wind * 0.0016 * dt;
      b.vx *= 0.995;
      b.vy *= 0.995;
      if (b.x < b.r) { b.x = b.r; b.vx *= -0.62; }
      if (b.x > w - b.r) { b.x = w - b.r; b.vx *= -0.62; }
      if (b.y < b.r) { b.y = b.r; b.vy *= -0.5; }
      if (b.y + b.r > h * 0.79) {
        b.y = h * 0.79 - b.r;
        b.vy *= -0.4;
        b.vx *= 0.72;
        if (Math.abs(b.vy) < 0.5) {
          b.vy = 0; b.vx = 0; b.flying = false;
          state.phase = 'chase';
          sfx('catch');
          haptic('soft');
        }
      }
      return;
    }

    if (state.phase === 'chase') {
      const arrived = moveToward(d, b.x, h * 0.715, 2.6 * dt);
      if (arrived) {
        state.phase = 'return';
        state.catches++;
        state.score += 24;
        sfx('catch');
        haptic('light');
        say(['Got it!', 'Brought it back!', 'Again, again!'][Math.min(2, state.catches - 1)] || 'Again!');
      }
      return;
    }

    if (state.phase === 'return') {
      const arrived = moveToward(d, home.x, home.y, 2.5 * dt);
      // ball rides with the pet
      b.x = d.x;
      b.y = d.y - 26;
      if (arrived) {
        state.phase = 'idle';
        resetBall();
        if (state.throws >= state.targetThrows) {
          state.over = true;
          say('All done.');
          setTimeout(() => {
            opts.onEnd && opts.onEnd({
              won: state.catches >= Math.ceil(state.targetThrows * 0.55),
              score: state.score, catches: state.catches, throws: state.throws,
            });
          }, 500);
        }
      }
      return;
    }

    // idle: gentle breathing settle back home
    if (state.phase === 'idle') moveToward(d, home.x, home.y, 1.6 * dt);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    sky.addColorStop(0, '#b6dbee');
    sky.addColorStop(0.62, '#e9f2dd');
    sky.addColorStop(1, '#f2e6c8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.76);
    // low sun with a wide warm glow
    const sunX = w * 0.82, sunY = h * 0.15, sunR = h * 0.085;
    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 3.6);
    glow.addColorStop(0, 'rgba(255,236,180,0.8)');
    glow.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - sunR * 3.6, sunY - sunR * 3.6, sunR * 7.2, sunR * 7.2);
    ellipse(ctx, sunX, sunY, sunR, sunR, '#fff3cc');
    // slow clouds
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [cx, cy, cr] of [[0.22, 0.16, 0.075], [0.5, 0.09, 0.055], [0.66, 0.25, 0.05]]) {
      const x = w * cx, y = h * cy, r = h * cr;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r * 0.6, 0, 0, Math.PI * 2);
      ctx.ellipse(x + r * 0.7, y + r * 0.2, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.ellipse(x - r * 0.7, y + r * 0.24, r * 0.85, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // hills, two depths
    ctx.fillStyle = '#b9d09c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    ctx.quadraticCurveTo(w * 0.2, h * 0.44, w * 0.42, h * 0.54);
    ctx.quadraticCurveTo(w * 0.68, h * 0.64, w, h * 0.5);
    ctx.lineTo(w, h * 0.78);
    ctx.lineTo(0, h * 0.78);
    ctx.fill();
    ctx.fillStyle = '#a3c086';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.6, h * 0.62);
    ctx.quadraticCurveTo(w * 0.82, h * 0.68, w, h * 0.6);
    ctx.lineTo(w, h * 0.78);
    ctx.lineTo(0, h * 0.78);
    ctx.fill();
    // a tree at each edge of the park
    const tree = (tx, ty, s) => {
      ctx.fillStyle = '#8a6a45';
      ctx.fillRect(tx - s * 0.07, ty - s * 0.8, s * 0.14, s * 0.82);
      ellipse(ctx, tx, ty - s * 1.05, s * 0.62, s * 0.5, '#7fa864');
      ellipse(ctx, tx - s * 0.38, ty - s * 0.88, s * 0.4, s * 0.32, '#8fb774');
      ellipse(ctx, tx + s * 0.36, ty - s * 0.9, s * 0.36, s * 0.3, '#76995c');
      ellipse(ctx, tx - s * 0.12, ty - s * 1.24, s * 0.3, s * 0.24, '#96be7a');
    };
    tree(w * 0.07, h * 0.7, h * 0.24);
    tree(w * 0.94, h * 0.68, h * 0.2);
    // ground
    const grd = ctx.createLinearGradient(0, h * 0.66, 0, h);
    grd.addColorStop(0, '#c9d9a2');
    grd.addColorStop(0.5, '#b6ca8d');
    grd.addColorStop(1, '#9fb77a');
    ctx.fillStyle = grd;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 5; i++) ctx.fillRect(0, h * 0.72 + i * h * 0.055, w, h * 0.028);
    ctx.fillStyle = 'rgba(90,120,70,0.18)';
    ctx.fillRect(0, h * 0.7, w, h * 0.012);
    // grass tufts and small flowers
    ctx.strokeStyle = 'rgba(110,140,80,0.42)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 53) % w);
      const y = h * 0.74 + ((i * 31) % (h * 0.22));
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 2, y - 6);
      ctx.moveTo(x + 3, y); ctx.lineTo(x + 4, y - 5);
      ctx.stroke();
    }
    for (const [fx, fy, fc] of [[0.16, 0.86, '#f7d98a'], [0.38, 0.92, '#f2b6c4'], [0.62, 0.84, '#fffdf4'], [0.8, 0.93, '#f7d98a'], [0.92, 0.82, '#f2b6c4']]) {
      ellipse(ctx, w * fx, h * fy, 3.2, 3.2, fc);
      ellipse(ctx, w * fx, h * fy, 1.1, 1.1, '#e8b04b');
    }
    // wind indicator
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#5b7a8c';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const yy = h * 0.16 + i * 9;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 16, yy);
      ctx.lineTo(w * 0.5 - 16 + state.wind * 12, yy);
      ctx.lineTo(w * 0.5 - 16 + state.wind * 12 - 4 * Math.sign(state.wind || 1), yy - 3);
      ctx.stroke();
    }
    ctx.restore();
    // aim guide
    if (state.aiming && state.aimNow) {
      const b = state.ball;
      ctx.save();
      ctx.strokeStyle = 'rgba(201,107,74,0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(state.aimNow.x, state.aimNow.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // projected path
      const dx = b.x - state.aimNow.x;
      const dy = b.y - state.aimNow.y;
      const power = Math.min(1, Math.hypot(dx, dy) / 140);
      let px = b.x, py = b.y, pvx = dx * 0.16 * power, pvy = dy * 0.16 * power;
      ctx.fillStyle = 'rgba(201,107,74,0.5)';
      for (let i = 0; i < 26; i++) {
        px += pvx * 2; py += pvy * 2; pvy += 0.028 * 2;
        if (i % 3 === 0) ellipse(ctx, px, py, 2.4, 2.4, 'rgba(201,107,74,0.42)');
      }
      ctx.restore();
    }
    // pet
    const petSize = Math.max(46, w * 0.135);
    const petMode = (state.phase === 'chase' || state.phase === 'return') ? 'run' : 'ready';
    const petFacing = (state.phase === 'chase' || state.phase === 'return') ? (state.ball.x < state.dog.x ? -1 : 1) : 1;
    if (!drawPetSprite(ctx, sprite, state.dog.x, state.dog.y, petSize, petFacing, state.t, petMode)) {
      drawPet(ctx, state.dog.x, state.dog.y, Math.max(38, w * 0.11), petMode, state.t);
    }
    // ball
    const b = state.ball;
    ellipse(ctx, b.x, b.y + 3, b.r * 0.95, b.r * 0.32, 'rgba(80,60,40,0.16)');
    ellipse(ctx, b.x, b.y, b.r, b.r, '#e8e2d0');
    ctx.strokeStyle = '#c96b4a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.94, -0.6, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.94, 2.5, 4.2);
    ctx.stroke();
    // HUD inside canvas
    ctx.save();
    ctx.font = `600 ${Math.round(w * 0.036)}px ui-rounded, system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(58,50,40,0.66)';
    ctx.textAlign = 'center';
    ctx.fillText(`Throws ${state.throws}/${state.targetThrows}   ·   Returned ${state.catches}`, w / 2, h - 14);
    if (state.message && performance.now() < state.msgUntil) {
      ctx.fillStyle = 'rgba(58,50,40,0.8)';
      ctx.font = `650 ${Math.round(w * 0.042)}px ui-rounded, system-ui, sans-serif`;
      ctx.fillText(state.message, w / 2, h * 0.13);
    }
    ctx.restore();
  }

  let raf = 0, last = performance.now();
  function loop(t) {
    const dt = Math.min(3, (t - last) / 16.67);
    last = t;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  function onResize() {
    const r = fitCanvas(canvas, wrap, 0.82);
    ctx = r.ctx; w = r.w; h = r.h;
    home.x = w * 0.5; home.y = h * 0.715;
    ballHome = { x: w * 0.5, y: h * 0.46 };
    kbdAim.x = w * 0.5; kbdAim.y = h * 0.46 + 78;
    if (state.phase === 'idle') { state.dog.x = home.x; state.dog.y = home.y; resetBall(); }
  }
  window.addEventListener('resize', onResize);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      canvas.remove();
    },
  };
}

/* a small drawn pet for canvas games — a rounded little animal silhouette
   built from the breed's coat, matching the SVG art's feel */
function loadPetSprite(svg) {
  if (!svg || typeof Image === 'undefined') return null;
  try {
    const sprite = { img: new Image(), ready: false };
    sprite.img.onload = () => { sprite.ready = true; };
    sprite.img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return sprite;
  } catch (e) { return null; }
}

/* the real pet SVG, drawn onto the canvas when it has loaded; falls back to
   the hand-drawn silhouette if anything is unavailable */
function drawPetSprite(ctx, sprite, x, y, size, facing, t, mode) {
  if (!sprite || !sprite.ready) return false;
  const bounce = mode === 'run' ? Math.abs(Math.sin(t * 0.24)) * size * 0.13 : Math.sin(t * 0.06) * size * 0.025;
  ctx.save();
  ellipse(ctx, x, y + size * 0.05, size * 0.42, size * 0.1, 'rgba(60,45,30,0.2)');
  ctx.translate(x, y - bounce);
  if (facing < 0) ctx.scale(-1, 1);
  const dim = size * 1.3;
  ctx.drawImage(sprite.img, -dim / 2, -dim * 0.94, dim, dim);
  ctx.restore();
  return true;
}

function drawPet(ctx, x, y, size, mode, t) {
  const bounce = mode === 'run' ? Math.abs(Math.sin(t * 0.22)) * size * 0.16 : Math.sin(t * 0.05) * size * 0.03;
  const by = y - bounce;
  ctx.save();
  // shadow
  ellipse(ctx, x, y + 4, size * 0.5, size * 0.12, 'rgba(70,55,40,0.16)');
  // body
  ellipse(ctx, x, by - size * 0.34, size * 0.42, size * 0.34, '#e6c48c');
  // head
  ellipse(ctx, x + size * 0.2, by - size * 0.66, size * 0.28, size * 0.26, '#e6c48c');
  // ears
  ellipse(ctx, x + size * 0.05, by - size * 0.78, size * 0.11, size * 0.14, '#cfa966');
  ellipse(ctx, x + size * 0.35, by - size * 0.78, size * 0.11, size * 0.14, '#cfa966');
  // muzzle
  ellipse(ctx, x + size * 0.27, by - size * 0.6, size * 0.12, size * 0.09, '#f7e6c4');
  // eyes
  ellipse(ctx, x + size * 0.16, by - size * 0.7, size * 0.035, size * 0.042, '#3d2c1d');
  ellipse(ctx, x + size * 0.3, by - size * 0.7, size * 0.035, size * 0.042, '#3d2c1d');
  // nose
  ellipse(ctx, x + size * 0.27, by - size * 0.58, size * 0.038, size * 0.03, '#40332a');
  // legs
  const legSwing = mode === 'run' ? Math.sin(t * 0.22) * size * 0.1 : 0;
  ctx.strokeStyle = '#d6b57c';
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.14, by - size * 0.16); ctx.lineTo(x - size * 0.14 + legSwing, by - size * 0.02);
  ctx.moveTo(x + size * 0.14, by - size * 0.16); ctx.lineTo(x + size * 0.14 - legSwing, by - size * 0.02);
  ctx.stroke();
  // tail
  ctx.strokeStyle = '#cfa966';
  ctx.lineWidth = size * 0.075;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.38, by - size * 0.44);
  ctx.quadraticCurveTo(x - size * 0.6, by - size * 0.6 - Math.sin(t * 0.14) * size * 0.1, x - size * 0.52, by - size * 0.78);
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------- FIND IT */
/* Something is hidden under one of several patches of grass. Watch the
   wiggles, then tap the right patch. Nose-work. */

export function mountFind(wrap, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-cv';
  makeCanvasAccessible(canvas, 'Find-it game. A three by three grid of grass patches, one of which moves. Use the arrow keys to choose a patch and press Enter or Space to check it, or tap the patch.');
  wrap.appendChild(canvas);
  let { ctx, w, h } = fitCanvas(canvas, wrap, 0.86);

  const COLS = 3, ROWS = 3;
  const state = {
    hud: 'Watch where the grass moves\u2026',
    phase: 'watch',
    t: 0,
    target: Math.floor(Math.random() * COLS * ROWS),
    guesses: 0,
    found: 0,
    maxGuess: opts.guesses || 3,
    round: 0,
    score: 0,
    wiggleAt: 0,
    solved: false,
    over: false,
    focusCell: 4,
    kbdActive: false,
    cells: Array.from({ length: COLS * ROWS }, (_, i) => ({ i, found: false, wrong: false, wrongUntil: 0 })),
  };
  const setHud = (msg) => { state.hud = msg; announce(msg); };

  function cellRect(i) {
    const pad = w * 0.06;
    const cw = (w - pad * 2) / COLS;
    const ch = (h * 0.62) / ROWS;
    const cx = pad + (i % COLS) * cw;
    const cy = h * 0.26 + Math.floor(i / COLS) * ch;
    return { x: cx, y: cy, w: cw, h: ch };
  }

  function beginRound() {
    state.phase = 'watch';
    state.target = Math.floor(Math.random() * COLS * ROWS);
    state.guesses = 0;
    state.t = 0;
    state.wiggleAt = performance.now() + 700;
    setHud('Watch where the grass moves\u2026');
    for (const c of state.cells) { c.found = false; c.wrong = false; c.wrongUntil = 0; }
  }

  function chooseCell(i) {
    if (state.over || i < 0 || i >= COLS * ROWS) return;
    if (state.phase === 'watch') {
      setHud('Wait for it\u2026');
      state.phase = 'guess';
      state.t = 0;
    }
    if (state.phase !== 'guess') return;
    state.guesses++;
    if (i === state.target) {
      state.cells[i].found = true;
      state.phase = 'found';
      state.found++;
      state.score += 40;
      sfx('right');
      haptic('light');
      setHud(['Found it!', 'Good nose!', 'That was the one.'][state.round % 3]);
      setTimeout(nextRound, 900);
    } else {
      state.cells[i].wrong = true;
      state.cells[i].wrongUntil = performance.now() + 500;
      sfx('wrong');
      haptic('error');
      setHud('Not there. Try again.');
      if (state.guesses >= state.maxGuess) {
        state.phase = 'found';
        state.cells[state.target].found = true;
        setHud('It was under here all along!');
        setTimeout(nextRound, 1100);
      }
    }
  }

  function tap(e) {
    if (state.over) return;
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    const x = (p.clientX - r.left) * (w / r.width);
    const y = (p.clientY - r.top) * (h / r.height);
    for (let i = 0; i < COLS * ROWS; i++) {
      const cr = cellRect(i);
      if (x > cr.x && x < cr.x + cr.w && y > cr.y && y < cr.y + cr.h) {
        state.kbdActive = false;
        chooseCell(i);
        e.preventDefault();
        return;
      }
    }
  }
  canvas.addEventListener('pointerdown', tap);
  canvas.addEventListener('keydown', (e) => {
    if (state.over) return;
    let row = Math.floor(state.focusCell / COLS), col = state.focusCell % COLS;
    let moved = false;
    if (e.key === 'ArrowLeft') { col = Math.max(0, col - 1); moved = true; }
    else if (e.key === 'ArrowRight') { col = Math.min(COLS - 1, col + 1); moved = true; }
    else if (e.key === 'ArrowUp') { row = Math.max(0, row - 1); moved = true; }
    else if (e.key === 'ArrowDown') { row = Math.min(ROWS - 1, row + 1); moved = true; }
    if (moved) {
      state.kbdActive = true;
      state.focusCell = row * COLS + col;
      e.preventDefault();
      announce(`Row ${row + 1} of ${ROWS}, column ${col + 1} of ${COLS}.`);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      state.kbdActive = true;
      e.preventDefault();
      chooseCell(state.focusCell);
    }
  });

  function nextRound() {
    if (state.over) return;
    state.round++;
    if (state.round >= (opts.rounds || 4)) {
      state.over = true;
      setHud('Done!');
      opts.onEnd && opts.onEnd({ won: state.found >= 3, score: state.score, found: state.found });
      return;
    }
    beginRound();
  }

  function step(dt) {
    state.t += dt;
    if (state.phase === 'watch' && performance.now() > state.wiggleAt) {
      state.phase = 'guess';
      setHud('Which patch moved? Pick it with Enter or Space, or tap it.');
    }
    const nowT = performance.now();
    for (const c of state.cells) if (c.wrong && nowT > c.wrongUntil) c.wrong = false;
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#cfe3cb');
    g.addColorStop(1, '#b6c998');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // a strip of sky and far hills behind the meadow
    const sky2 = ctx.createLinearGradient(0, 0, 0, h * 0.22);
    sky2.addColorStop(0, '#bfe0ee');
    sky2.addColorStop(1, '#ecf2e0');
    ctx.fillStyle = sky2;
    ctx.fillRect(0, 0, w, h * 0.22);
    const hx = w * 0.82, hy = h * 0.07, hr = h * 0.045;
    ellipse(ctx, hx, hy, hr, hr, '#fff3cc');
    ctx.fillStyle = '#b9d09c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.2);
    ctx.quadraticCurveTo(w * 0.26, h * 0.1, w * 0.52, h * 0.19);
    ctx.quadraticCurveTo(w * 0.8, h * 0.26, w, h * 0.14);
    ctx.lineTo(w, h * 0.24);
    ctx.lineTo(0, h * 0.24);
    ctx.fill();
    ctx.fillStyle = '#a3c086';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.23);
    ctx.quadraticCurveTo(w * 0.34, h * 0.16, w * 0.66, h * 0.23);
    ctx.quadraticCurveTo(w * 0.84, h * 0.26, w, h * 0.2);
    ctx.lineTo(w, h * 0.26);
    ctx.lineTo(0, h * 0.26);
    ctx.fill();
    // scattered stones and meadow flowers
    for (let i = 0; i < 12; i++) {
      ellipse(ctx, (i * 97) % w, h * 0.9 - ((i * 41) % 20), 6 + (i % 3) * 2, 3.4, 'rgba(150,150,140,0.28)');
    }
    for (const [fx, fy, fc] of [[0.08, 0.36, '#f7d98a'], [0.94, 0.46, '#f2b6c4'], [0.5, 0.3, '#fffdf4'], [0.03, 0.62, '#f2b6c4'], [0.97, 0.72, '#f7d98a']]) {
      ellipse(ctx, w * fx, h * fy, 3, 3, fc);
      ellipse(ctx, w * fx, h * fy, 1, 1, '#e8b04b');
    }
    const wiggle = Math.sin(state.t * 0.4) * 0.5 + 0.5;
    for (let i = 0; i < COLS * ROWS; i++) {
      const cr = cellRect(i);
      const cell = state.cells[i];
      const cx = cr.x + cr.w / 2;
      const cy = cr.y + cr.h / 2;
      const reveal = state.phase === 'found' && i === state.target;
      const isTarget = i === state.target;
      let amp = 0;
      if (state.phase === 'watch' && isTarget) amp = wiggle * 5;
      else if (state.phase === 'guess' && isTarget) amp = Math.sin(state.t * 0.16) * 1.6;
      // grass patch
      ctx.save();
      ctx.translate(cx, cy + amp);
      // base mound
      ellipse(ctx, 0, cr.h * 0.18, cr.w * 0.3, cr.h * 0.14, 'rgba(120,150,95,0.34)');
      ctx.strokeStyle = cell.wrong ? '#c96b4a' : '#7d9a6b';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const blades = 9;
      for (let b = 0; b < blades; b++) {
        const bx = (-cr.w * 0.26) + (b / (blades - 1)) * cr.w * 0.52;
        const hh = cr.h * (0.3 + ((b * 7) % 5) / 14);
        const sway = Math.sin(state.t * 0.08 + b) * 3 + amp;
        ctx.beginPath();
        ctx.moveTo(bx, cr.h * 0.16);
        ctx.quadraticCurveTo(bx + sway * 0.4, cr.h * 0.16 - hh * 0.6, bx + sway, cr.h * 0.16 - hh);
        ctx.strokeStyle = cell.wrong ? 'rgba(201,107,74,0.8)' : `rgba(125,154,107,${0.6 + b * 0.03})`;
        ctx.stroke();
      }
      if (reveal) {
        ellipse(ctx, 0, cr.h * 0.14, cr.w * 0.16, cr.w * 0.11, '#e8c48c');
        ellipse(ctx, -cr.w * 0.05, cr.h * 0.1, cr.w * 0.04, cr.w * 0.03, '#3d2c1d');
        ellipse(ctx, cr.w * 0.05, cr.h * 0.1, cr.w * 0.04, cr.w * 0.03, '#3d2c1d');
        ellipse(ctx, 0, cr.h * 0.17, cr.w * 0.03, cr.w * 0.02, '#40332a');
      }
      ctx.restore();
      if (cell.wrong) {
        ctx.fillStyle = 'rgba(201,107,74,0.6)';
        ctx.font = `700 ${Math.round(w * 0.05)}px ui-rounded, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('?', cx, cy + cr.h * 0.06);
      }
      if (state.kbdActive && i === state.focusCell) {
        ctx.save();
        ctx.strokeStyle = '#3f6b85';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        roundRect(ctx, cr.x + 6, cr.y + 6, cr.w - 12, cr.h - 12, 10);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.fillStyle = 'rgba(58,50,40,0.72)';
    ctx.font = `650 ${Math.round(w * 0.04)}px ui-rounded, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(state.hud, w / 2, h * 0.14);
    ctx.font = `600 ${Math.round(w * 0.034)}px ui-rounded, system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(58,50,40,0.52)';
    ctx.fillText(`Found ${state.found}  ·  Round ${Math.min(state.round + 1, opts.rounds || 4)}/${opts.rounds || 4}`, w / 2, h - 16);
  }

  let raf = 0, last = performance.now();
  function loop(t) {
    const dt = Math.min(3, (t - last) / 16.67);
    last = t;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  beginRound();
  raf = requestAnimationFrame(loop);

  function onResize() { const r = fitCanvas(canvas, wrap, 0.86); ctx = r.ctx; w = r.w; h = r.h; }
  window.addEventListener('resize', onResize);

  return { destroy() { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); canvas.remove(); } };
}

/* ---------------------------------------------------------------- WEAVE */
/* Steer the pet down the lane with horizontal drag or tilt-free dragging.
   Hurdles and slalom poles. Speed climbs. */

export function mountWeave(wrap, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'game-cv';
  makeCanvasAccessible(canvas, 'Weave game. Steer between the slalom poles and through the gaps in the hurdles. With a keyboard, use the left and right arrow keys to change lane.');
  wrap.appendChild(canvas);
  let { ctx, w, h } = fitCanvas(canvas, wrap, 1.5);
  const sprite = loadPetSprite(opts.petArt);

  const state = {
    lane: 0.5,
    targetLane: 0.5,
    speed: 0.9,
    dist: 0,
    cleared: 0,
    hit: 0,
    score: 0,
    over: false,
    t: 0,
    obstacles: [],
    nextAt: 60,
    dragging: false,
    hud: 'Drag to steer',
  };

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return (p.clientX - r.left) / r.width;
  }
  function down(e) { state.dragging = true; state.targetLane = clamp01(pos(e)); e.preventDefault(); }
  function move(e) { if (state.dragging) { state.targetLane = clamp01(pos(e)); e.preventDefault(); } }
  function up() { state.dragging = false; }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointerleave', up);

  const LANES = 5;
  canvas.addEventListener('keydown', (e) => {
    if (state.over) return;
    let dir = 0;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = -1;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 1;
    if (!dir) return;
    e.preventDefault();
    const idx = Math.round(state.targetLane * (LANES - 1));
    const next = Math.max(0, Math.min(LANES - 1, idx + dir));
    state.targetLane = next / (LANES - 1);
    announce(`Lane ${next + 1} of ${LANES}.`);
  });
  function spawn() {
    const isPole = Math.random() < 0.45;
    if (isPole) {
      const lane = Math.floor(Math.random() * LANES);
      state.obstacles.push({ type: 'pole', lane, y: -40, passed: false });
    } else {
      const gapLane = Math.floor(Math.random() * LANES);
      state.obstacles.push({ type: 'hurdle', gap: gapLane, y: -40, passed: false });
    }
    state.nextAt = state.dist + 42 + Math.random() * 34;
  }

  function step(dt) {
    if (state.over) return;
    state.t += dt;
    state.speed += 0.0012 * dt;
    const move = state.speed * dt;
    state.dist += move;
    state.lane += (state.targetLane - state.lane) * 0.16 * dt;
    if (state.dist > state.nextAt) spawn();
    const laneW = 1 / LANES;
    for (const o of state.obstacles) {
      o.y += move * 5;
      if (!o.passed && o.y > h * 0.74 && o.y < h * 0.94) {
        o.passed = true;
        const myLane = Math.floor(state.lane * LANES);
        if (o.type === 'pole') {
          if (o.lane === myLane) { state.hit++; state.score = Math.max(0, state.score - 8); sfx('wrong'); haptic('error'); announce('Knocked a pole.'); }
          else { state.cleared++; state.score += 12; sfx('tap'); }
        } else {
          if (o.gap === myLane) { state.cleared++; state.score += 16; sfx('tap'); }
          else { state.hit++; state.score = Math.max(0, state.score - 6); sfx('wrong'); haptic('error'); announce('Hit a hurdle.'); }
        }
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.y < h + 60);
    if (state.dist > 240) {
      state.over = true;
      opts.onEnd && opts.onEnd({ won: state.cleared >= state.hit, score: state.score, cleared: state.cleared, hits: state.hit });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.3);
    sky.addColorStop(0, '#b6dbee');
    sky.addColorStop(0.7, '#e4efe0');
    sky.addColorStop(1, '#f1e6cb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.3);
    // the showground beyond the course: low sun, hills, a hedge
    const sx = w * 0.84, sy = h * 0.1, sr = h * 0.06;
    const gl = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 3.4);
    gl.addColorStop(0, 'rgba(255,238,186,0.75)');
    gl.addColorStop(1, 'rgba(255,238,186,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(sx - sr * 3.4, sy - sr * 3.4, sr * 6.8, sr * 6.8);
    ellipse(ctx, sx, sy, sr, sr, '#fff3cc');
    ctx.fillStyle = '#b9d09c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.2);
    ctx.quadraticCurveTo(w * 0.24, h * 0.12, w * 0.5, h * 0.19);
    ctx.quadraticCurveTo(w * 0.76, h * 0.26, w, h * 0.15);
    ctx.lineTo(w, h * 0.3);
    ctx.lineTo(0, h * 0.3);
    ctx.fill();
    const hr = w / 22;
    ctx.fillStyle = '#84a869';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const hx = (i + 0.5) * (w / 10);
      ctx.moveTo(hx + hr, h * 0.25);
      ctx.arc(hx, h * 0.25, hr, 0, Math.PI * 2);
    }
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const hx = (i + 0.5) * (w / 10);
      ellipse(ctx, hx - hr * 0.3, h * 0.25 - hr * 0.32, hr * 0.42, hr * 0.3, 'rgba(160,196,130,0.5)');
    }
    // the course itself: mown grass with rope lane lines
    const grd = ctx.createLinearGradient(0, h * 0.25, 0, h);
    grd.addColorStop(0, '#c6d7a0');
    grd.addColorStop(0.5, '#bcd091');
    grd.addColorStop(1, '#a9c07e');
    ctx.fillStyle = grd;
    ctx.fillRect(0, h * 0.25, w, h * 0.75);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 6; i++) ctx.fillRect(0, h * 0.25 + i * (h * 0.125), w, h * 0.0625);
    ctx.fillStyle = 'rgba(90,120,70,0.2)';
    ctx.fillRect(0, h * 0.25, w, h * 0.012);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 12]);
    for (let i = 1; i < LANES; i++) {
      ctx.beginPath();
      ctx.moveTo((w / LANES) * i, h * 0.25);
      ctx.lineTo((w / LANES) * i, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // scrolling texture
    const scroll = (state.dist * 5) % 40;
    ctx.strokeStyle = 'rgba(120,150,95,0.18)';
    for (let y = h * 0.25 + scroll; y < h; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // obstacles
    for (const o of state.obstacles) {
      const laneW = w / LANES;
      if (o.type === 'pole') {
        const x = laneW * o.lane + laneW / 2;
        ellipse(ctx, x, o.y + 14, 9, 4, 'rgba(70,55,40,0.16)');
        ctx.strokeStyle = '#c96b4a';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, o.y + 12); ctx.lineTo(x, o.y - 18); ctx.stroke();
        ellipse(ctx, x, o.y - 20, 5, 5, '#e8b04b');
      } else {
        const gy = o.y;
        for (let l = 0; l < LANES; l++) {
          if (l === o.gap) continue;
          const x = laneW * l + 4;
          const ww = laneW - 8;
          ctx.fillStyle = '#f0e6d2';
          roundRect(ctx, x, gy - 10, ww, 18, 5);
          ctx.fill();
          ctx.fillStyle = '#c96b4a';
          roundRect(ctx, x, gy - 10, ww, 6, 3);
          ctx.fill();
          ctx.strokeStyle = 'rgba(160,130,100,0.5)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(x + 2, gy - 2, ww - 4, 8);
        }
        // gap marker
        const gx = laneW * o.gap + laneW / 2;
        ctx.fillStyle = 'rgba(125,154,107,0.3)';
        roundRect(ctx, laneW * o.gap + 6, gy - 8, laneW - 12, 14, 4);
        ctx.fill();
      }
    }
    // pet
    const px = w * state.lane;
    const petSize = Math.max(40, w * 0.12);
    if (!drawPetSprite(ctx, sprite, px, h * 0.84, petSize, 1, state.t, 'run')) {
      drawPet(ctx, px, h * 0.84, Math.max(34, w * 0.1), 'run', state.t);
    }
    // HUD
    ctx.fillStyle = 'rgba(58,50,40,0.72)';
    ctx.font = `650 ${Math.round(w * 0.042)}px ui-rounded, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`Cleared ${state.cleared}  ·  Knocked ${state.hit}`, w / 2, h * 0.2);
    const pct = Math.min(1, state.dist / 240);
    ctx.fillStyle = 'rgba(58,50,40,0.14)';
    roundRect(ctx, w * 0.1, h * 0.06, w * 0.8, 7, 3.5); ctx.fill();
    ctx.fillStyle = '#7d9a6b';
    roundRect(ctx, w * 0.1, h * 0.06, w * 0.8 * pct, 7, 3.5); ctx.fill();
  }

  let raf = 0, last = performance.now();
  function loop(t) {
    const dt = Math.min(3, (t - last) / 16.67);
    last = t;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  function onResize() { const r = fitCanvas(canvas, wrap, 1.5); ctx = r.ctx; w = r.w; h = r.h; }
  window.addEventListener('resize', onResize);

  return { destroy() { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); canvas.remove(); } };
}

export const MINIGAME_MOUNTERS = { fetch: mountFetch, hide: mountFind, weave: mountWeave };
