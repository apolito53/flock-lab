import { Sky } from './sky.mjs';
import { randomGenerator } from '../3d-flocking/swarm.mjs';
import { portrait } from './shipyard.mjs';

const shapes = {
  dart: 'M12 1 23 22 12 16 1 22Z M12 16v6',
  maul: 'M2 6 7 9 12 2 17 9 22 6 21 19 14 16 12 21 10 16 3 19Z',
  wisp: 'M2 3 9 11 12 8 15 11 22 3 19 20 12 15 5 20Z',
  armor: 'M12 2 21 5v6c0 6-6 10-9 11-3-1-9-5-9-11V5ZM12 2v19',
  repair: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  alloy: 'm12 2 9 6-3 10-6 4-6-4L3 8zM3 8h18M12 2 8 8l4 14 4-14Z',
  sound: 'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3zM17 9l5 6m-5 0 5-6',
  guide: 'M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.4M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  repeat: 'M4 11V8q0-3 3-3h13l-3-3m3 3-3 3M20 13v3q0 3-3 3H4l3 3m-3-3 3-3',
  lock: 'M6 10h12v11H6zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  close: 'M5 5l14 14M19 5 5 19',
  fleet: 'm12 2 4 8-4-2-4 2Zm-6 10 4 8-4-2-4 2Zm12 0 4 8-4-2-4 2Z',
  orbit: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M4 18C-1 16 19 1 21 6S6 21 4 18Z',
  play: 'M6 4v16l14-8z',
  pause: 'M6 5h3v14H6zm9 0h3v14h-3z',
  trails: 'M2 9 18 5M4 14l16-4M6 19l16-4',
  carrier: 'M2 9h17l3 4-6 3H5ZM7 9V5h5v4M5 12h11',
  bastion: 'M12 2 4 6v6q0 6 8 10 8-4 8-10V6ZM9 12l2 2 5-5',
  lance: 'M4 20 8 11 21 3 13 16ZM8 11l5 5',
  eclipse: 'M12 1 22 6 19 19 12 23 5 19 2 6ZM12 1v22M3 7l9 6 9-6',
  check: 'm4 12 5 5L20 6',
  exit: 'M12 3H4v18h8M8 12h13m-5-5 5 5-5 5',
  yard: 'M3 19 3 9l4-5 3 2-3 5v5h10v-5l-3-5 3-2 4 5v10M2 20h20M12 8v5',
};
export function icon(key) {
  return (
    '<svg class="icon ' +
    key +
    '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    shapes[key] +
    '"/></svg>'
  );
}
const mini = new Map();
export function portraits(parent) {
  for (const canvas of parent.querySelectorAll('canvas[data-ship]')) {
    const kind = canvas.dataset.ship,
      enemy = Number(canvas.hasAttribute('data-enemy')),
      small = !canvas.classList.contains('hero');
    if (!small) {
      portrait(canvas, kind, enemy);
      continue;
    }
    const key = kind + enemy;
    if (!mini.has(key)) {
      const source = document.createElement('canvas');
      portrait(source, kind, enemy, true);
      mini.set(key, source);
    }
    const c = mini.get(key);
    canvas.width = c.width;
    canvas.height = c.height;
    canvas.getContext('2d').drawImage(c, 0, 0);
  }
}
export function paintPort(canvas, sky) {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width,
    h = rect.height;
  if (!w || !h) return;
  const ratio = Math.min(1.6, devicePixelRatio);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const rng = randomGenerator(1053);
  ctx.filter = 'saturate(1.55) brightness(1.36)';
  ctx.drawImage(sky.cloud, -0.07 * w, -0.15 * h, w * 1.26, h * 1.32);
  ctx.filter = 'none';
  function glow(x, y, size, c) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, c);
    g.addColorStop(1, '#111c4300');
    ctx.fillStyle = g;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  glow(0.54 * w, 0.45 * h, 0.45 * w, '#1e8bc455');
  glow(0.87 * w, 0.19 * h, 0.39 * w, '#4d7fd246');
  for (let i = 0; i < Math.max(730, w * h * 0.00158); i++) {
    const x = rng() * w,
      y = rng() * h,
      p = rng() ** 6,
      size = 0.5 + p * 1.35;
    ctx.fillStyle = 'rgba(197,227,255,' + (0.12 + rng() * 0.7) + ')';
    ctx.fillRect(x, y, size, size);
    if (p > 0.94) glow(x, y, 9, '#74dfff9c');
  }
  const r = Math.min(w * 0.216, h * 0.36);
  ctx.save();
  ctx.translate(w * 0.9, h * 0.09);
  ctx.rotate(-0.37);
  glow(0, 0, r * 1.45, '#6993d6a8');
  ctx.globalAlpha = 0.54;
  ctx.drawImage(sky.planet, -r, -r, r * 2, r * 2);
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 75; i++) {
    ctx.beginPath();
    ctx.strokeStyle = i % 4 ? '#a6c1f444' : '#e2e9ff75';
    ctx.lineWidth = rng() * 1.7;
    ctx.ellipse(0, 0, r * (1.29 + i * 0.006), r * (0.21 + i * 0.001), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  const dim = ctx.createLinearGradient(0, 0, w, 0);
  dim.addColorStop(0, '#060e1bf0');
  dim.addColorStop(0.32, '#07111dc9');
  dim.addColorStop(0.65, '#08101b1a');
  dim.addColorStop(1, '#060d1c30');
  ctx.fillStyle = dim;
  ctx.fillRect(0, 0, w, h);
  const floor = ctx.createLinearGradient(0, 0, 0, h);
  floor.addColorStop(0.4, '#070d1800');
  floor.addColorStop(1, '#060c19f0');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, w, h);
}
