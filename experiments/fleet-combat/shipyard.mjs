// All hulls use local +X for the bow, +Y for the bridge and Z for the outriggers.
// The inspection portrait and the moving models share the same deck geometry.
import { randomGenerator } from '../3d-flocking/swarm.mjs';
const cache = new Map();
const palette = [
  '#cfdeea',
  '#738ba3',
  '#304561',
  '#1c2a41',
  '#25c6b7',
  '#ff9455',
  '#abffff',
  '#ecfaff',
  '#465873',
];
const hostile = [
  '#aa99dc',
  '#7559a2',
  '#45315e',
  '#241d40',
  '#ad56f4',
  '#ff689d',
  '#ffcaff',
  '#fff1ff',
  '#533764',
];
const profile = [
  [-0.72, 1],
  [0.72, 1],
  [1, 0.46],
  [1, -0.5],
  [0.64, -1],
  [-0.64, -1],
  [-1, -0.5],
  [-1, 0.46],
];
const light = [1, 0.92, 0.64, 0.44, 0.34, 0.42, 0.59, 0.8];
const tint = (hex, l) =>
  [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * l)));
export function geometry(kind, side = 0, fine = false) {
  const key = kind + ':' + side + ':' + fine;
  if (cache.has(key)) return cache.get(key);
  const random = randomGenerator(117);
  const faces = [],
    engines = [];
  const colors = side ? hostile : palette;
  function face(vertices, mat, l = 1) {
    const rgb = tint(colors[mat], mat === 6 || mat === 7 ? 1 : l);
    faces.push({ vertices, rgb, color: 'rgb(' + rgb.join(',') + ')' });
  }
  function pod(z, slices, mat) {
    let last;
    for (let i = 0; i < slices.length; i++) {
      const [x, y, w, h, m] = slices[i];
      const ring = profile.map(([u, v]) => [x, y + h * v, z + w * u]);
      if (last)
        for (let j = 0; j < 8; j++) {
          const next = (j + 1) % 8;
          face([last[j], ring[j], ring[next], last[next]], m ?? mat, light[j]);
        }
      if (i === 0 || i === slices.length - 1) face(ring, m ?? mat, i === 0 ? 0.5 : 0.78);
      last = ring;
    }
  }
  function block(x, y, z, l, h, w, m, cut = 0.15) {
    pod(
      z,
      [
        [x - l * 0.5, y, w * (1 - cut), h * 0.81],
        [x - l * 0.38, y, w, h],
        [x + l * 0.36, y, w, h],
        [x + l * 0.5, y, w * (1 - cut), h * 0.68],
      ],
      m,
    );
  }
  function stripe(x, y, z, l, h, w, m) {
    pod(
      z,
      [
        [x - l * 0.5, y, w, h],
        [x + l * 0.5, y, w, h],
      ],
      m,
    );
  }
  function engine(x, y, z, r) {
    engines.push([x, y, z, r]);
    pod(
      z,
      [
        [x - 0.35, y, r * 0.68, r * 0.65],
        [x, y, r * 0.87, r * 0.78, 6],
        [x + 0.4, y, r, r, 2],
        [x + 1.3, y, r, r * 0.94, 8],
      ],
      3,
    );
  }
  function tower(x, y, z, sz) {
    block(x, y, z, 3.8 * sz, 0.68 * sz, 1.5 * sz, 2, 0.34);
    block(x - 0.38 * sz, y + 0.6 * sz, z, 2.1 * sz, 0.52 * sz, 1.1 * sz, 1);
    block(x - 0.38 * sz, y + 1.1 * sz, z, 2.4 * sz, 0.18 * sz, 1.38 * sz, 3);
    stripe(x - 0.25 * sz, y + 1.12 * sz, z, 2 * sz, 0.047 * sz, 1.396 * sz, 6);
    block(x - 0.45 * sz, y + 1.39 * sz, z, 2.68 * sz, 0.18 * sz, 1.5 * sz, 0);
    if (fine) {
      stripe(x - 0.78 * sz, y + 2.08 * sz, z, 0.11 * sz, 0.65 * sz, 0.064 * sz, 8);
      stripe(x - 0.78 * sz, y + 2.77 * sz, z, 0.13 * sz, 0.06 * sz, 0.08 * sz, 5);
    }
  }
  function panels(x, y, z, l, r) {
    if (!fine) return;
    for (let i = 0; i < l * 2; i++) {
      const dx = x + (random() - 0.5) * l,
        dz = z + (random() - 0.5) * r;
      stripe(
        dx,
        y,
        dz,
        0.16 + random() * 0.68,
        0.03 + random() * 0.052,
        0.06 + random() * 0.16,
        random() > 0.48 ? 1 : 2,
      );
    }
  }
  const carrier = kind === 'carrier',
    tank = kind === 'bastion',
    boss = kind === 'eclipse';
  const width = tank ? 4.1 : boss ? 3.8 : carrier ? 2.8 : 2.1;
  pod(
    0,
    [
      [-10, 0, width * 0.76, 1],
      [-8, 0, width * 0.89, 1.28, 8],
      [-5, 0, width, 1.4],
      [-2, 0, width, 1.5, 1],
      [4, 0, width * 0.87, 1.3, 2],
      [9, 0.15, width * 0.58, 0.94, 1],
      [11, 0.22, width * 0.22, 0.44, 0],
    ],
    3,
  );
  block(-4, 1.28, 0, 7, 0.42, width * 0.67, 1);
  tower(-5.25, 1.96, 0, tank ? 1.26 : 1);
  block(-1.5, 1.75, 0, 3, 0.21, 1.22, 0, 0.32);
  if (carrier) {
    pod(
      0,
      [
        [-2, 1.25, 1.75, 0.43],
        [2, 1.28, 1.98, 0.5],
        [8, 1.15, 1.6, 0.36],
        [11, 0.65, 1.25, 0.32],
        [12, 0.36, 0.75, 0.22, 1],
      ],
      0,
    );
    stripe(4, 1.81, 0, 2, 0.036, 1.32, 4);
    stripe(5.4, 1.76, 0, 0.32, 0.03, 1.19, 4);
    block(4, 1.83, 0, 8, 0.09, 0.31, 2);
  } else if (tank) {
    for (let j = 0; j < 3; j++)
      block(1.2 + j * 3, 1.15 - j * 0.14, 0, 2.8, 0.95, 3.1 - j * 0.43, j === 1 ? 4 : 0, 0.32);
  } else {
    stripe(5, 1.5, 0, 14, 0.2, 0.44, 2);
    stripe(5, 1.7, 0, 14, 0.105, 0.19, 6);
  }
  for (const sign of [-1, 1]) {
    const z = (tank ? 5.15 : boss ? 5.95 : carrier ? 4.35 : 3.06) * sign;
    block(-3, 0, z * 0.69, 8, 1.02, Math.abs(z) * 0.55, 2);
    block(-3, 1.06, z * 0.68, 6, 0.27, Math.abs(z) * 0.48, 8);
    if (carrier) {
      pod(
        z,
        [
          [-10.8, 0.2, 1, 0.58],
          [-8, 0.2, 1.44, 1.25, 8],
          [-4, 0.2, 1.46, 1.25, 0],
          [2, 0.2, 1.4, 1, 1],
          [7.4, 0.15, 1, 0.82, 0],
          [9, 0.1, 0.79, 0.52, 4],
        ],
        2,
      );
      block(-0.92, 0.93, z, 16.4, 0.42, 1.44, 0);
      stripe(-0.9, 1.39, z, 13.8, 0.055, 0.88, 3);
      stripe(-0.9, 1.47, z, 13.6, 0.05, 0.075, 6);
      for (let j = 0; j < 3; j++) stripe(2.9 + j * 0.63, 1.49, z, 0.37, 0.04, 0.76, 5);
      stripe(-2.6, 0.18, z + sign * 1.36, 9.6, 0.39, 0.18, 3);
      stripe(-2.6, 0.14, z + sign * 1.55, 9, 0.068, 0.035, 6);
      for (let j = 0; j < 4; j++) block(-7 + j * 2.16, 0.27, z + sign * 1.57, 0.45, 0.62, 0.13, 1);
      block(-6.4, 1.37, z + sign * 0.74, 3.7, 0.25, 0.36, 4);
    } else if (tank) {
      pod(
        z,
        [
          [-8, 0, 0.99, 0.88],
          [-5, 0, 2, 1.48, 1],
          [4, 0, 2.12, 1.87, 8],
          [8, 0.12, 1.38, 1.44, 1],
          [9, 0.2, 0.82, 0.9, 4],
        ],
        2,
      );
      for (let i = 0; i < 4; i++) {
        block(-4 + i * 2.67, 1.3, z, 2.45, 0.86, 1.91, i === 2 ? 4 : 0, 0.3);
        stripe(-4 + i * 2.67, 0.12, z + 2 * sign, 1.95, 0.12, 0.17, 6);
      }
      tower(-4, 2, z, 0.55);
    } else {
      const nose = boss ? 11 : 14;
      pod(
        z,
        [
          [-10.4, 0, 0.82, 0.9],
          [-7, 0, 1.5, 1.26, 2],
          [-2, 0.3, 1.5, 1.22, 0],
          [2, 0.45, 1.22, 1.04, 1],
          [nose - 1, 0.76, 0.8, 0.58, 0],
          [nose, 0.75, 0.44, 0.34, 4],
        ],
        1,
      );
      stripe(3, 0.8, z - sign * 0.85, 14, 0.25, 0.25, 6);
      block(-3, 1.48, z, 5, 0.28, 1.12, 4);
      block(-3.8, 1.68, z, 2.2, 0.44, 0.5, 2);
      if (boss) {
        block(-2, 0, z * 1.49, 10, 1.2, 3, 2, 0.6);
        for (let k = 0; k < 3; k++)
          block(-2 - k * 1.8, 1, z * (1.5 + k * 0.25), 12 - k * 2, 0.96, 1.28, k === 1 ? 4 : 1, 0.8);
        tower(-2, 1.62, z, 1.18);
      }
    }
    engine(tank ? -8 : -10.6, 0.17, z, 0.97);
    engine(-10.1, 0, sign * 1.03, 1.03);
    if (fine) {
      panels(-1, 1.77, sign * 1.1, 2, 0.6);
      panels(-4.2, 1.73, sign * 1.4, 4, 0.88);
      for (let i = 0; i < 18; i++) {
        const x = -7.3 + i * 0.55;
        stripe(x, 0.28, z + sign * (tank ? 2.05 : 1.44), 0.22, 0.057, 0.048, i % 5 ? 6 : 5);
        if (i % 3 === 0) block(x, -0.42, z + sign * 1.02, 0.87, 0.18, 0.51, 8);
      }
      for (let j = 0; j < 5; j++) stripe(-7.6 + j * 0.53, 1.52, z - sign * 0.63, 0.21, 0.06, 0.31, 2);
    }
  }
  const mesh = { faces, engines };
  cache.set(key, mesh);
  return mesh;
}

// Depth-test the hangar model at double resolution, once per selected ship.
export function portrait(canvas, kind, side = 0, small = false) {
  const w = (canvas.width = small ? 368 : 1500),
    h = (canvas.height = small ? 190 : 800);
  const ctx = canvas.getContext('2d');
  const { faces, engines } = geometry(kind, side, !small);
  const pixels = ctx.createImageData(w, h),
    zbuf = new Float32Array(w * h).fill(-Infinity);
  const yaw = 0.54,
    pitch = 0.54,
    co = Math.cos(yaw),
    si = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const scale = w / (kind === 'eclipse' ? 36 : kind === 'lance' ? 30 : 28.5);
  function project([x, y, z]) {
    const depth = x * si + z * co;
    return [
      w * 0.49 + (-x * co + z * si) * scale,
      h * 0.5 + (depth * sp - y * cp) * scale,
      (depth * cp + y * sp) * scale,
    ];
  }
  function triangle(a, b, c, rgb) {
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      maxX = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      maxY = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const ax = b[0] - a[0],
      ay = b[1] - a[1],
      bx = c[0] - a[0],
      by = c[1] - a[1],
      det = ax * by - ay * bx;
    if (Math.abs(det) < 0.001) return;
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const u = ((x - a[0]) * by - (y - a[1]) * bx) / det;
        const v = ((y - a[1]) * ax - (x - a[0]) * ay) / det;
        if (u < -0.0001 || v < -0.0001 || u + v > 1.0001) continue;
        const i = y * w + x,
          d = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (d < zbuf[i]) continue;
        zbuf[i] = d;
        const shade = 0.88 + (0.16 * x) / w + (0.1 * d) / w;
        for (let j = 0; j < 3; j++) pixels.data[i * 4 + j] = rgb[j] * shade;
        pixels.data[i * 4 + 3] = 255;
      }
  }
  for (const face of faces) {
    const points = face.vertices.map(project);
    for (let i = 1; i < points.length - 1; i++) triangle(points[0], points[i], points[i + 1], face.rgb);
  }
  const offset = small ? 1 : 3;
  for (let i = w * offset + offset; i < w * h; i++) {
    if (!Number.isFinite(zbuf[i])) continue;
    const delta = Math.max(zbuf[i - offset], zbuf[i - w * offset]) - zbuf[i];
    if (delta > scale * 0.08) for (let j = 0; j < 3; j++) pixels.data[i * 4 + j] *= 0.57;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  for (const e of engines) {
    const [x, y] = project(e);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.29);
    ctx.scale(1, 0.19);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, Math.min(w - x, scale * 6)));
    g.addColorStop(0, '#efffff');
    g.addColorStop(0.19, side ? '#dd96ff' : '#65f7ff');
    g.addColorStop(1, side ? '#b44cff00' : '#16aaff00');
    ctx.fillStyle = g;
    ctx.fillRect(-scale, -scale * 7, scale * 7, scale * 14);
    ctx.restore();
  }
  ctx.restore();
}
export function drawHull(scene, c, breakup = 0) {
  const ctx = scene.ctx;
  const mesh = geometry(c.kind, c.side);
  const scale = c.kind === 'eclipse' ? 1.75 : 1.37;
  const project = ([x, y, z]) =>
    scene.project(
      c.x + (c.hx * x - c.hz * z) * scale,
      c.y + y * scale,
      c.z + (c.hz * x + c.hx * z) * scale,
    );
  if (!breakup)
    for (const v of mesh.engines) {
      const a = project(v),
        b = project([v[0] - 4.5, v[1], v[2]]);
      ctx.strokeStyle = c.side ? '#c788ff94' : '#5cfaff94';
      ctx.lineWidth = Math.max(1.6, a.scale * 1.2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  // Detached hull panels coast and tumble in world space after the reactor fails.
  const plates = mesh.faces.map((f, i) => {
    let vertices = f.vertices;
    if (breakup) {
      const t = Math.max(0, breakup - (i % 9) * 0.014);
      const off = f.vertices[0],
        a = i * 2.39996,
        spin = t * Math.sin(a) * 7;
      const dx = (off[0] * 0.9 + Math.cos(a) * 13) * t;
      const dy = (off[1] + Math.sin(i * 5.6) * 15) * t;
      const dz = (off[2] * 1.6 + Math.sin(a) * 14) * t;
      const cos = Math.cos(spin),
        sin = Math.sin(spin);
      vertices = f.vertices.map(([x, y, z]) => [
        dx + off[0] + (x - off[0]) * cos - (y - off[1]) * sin,
        dy + off[1] + (x - off[0]) * sin + (y - off[1]) * cos,
        z + dz,
      ]);
    }
    const points = vertices.map(project);
    return { color: f.color, points, depth: points.reduce((a, b) => a + b.depth, 0) / points.length };
  });
  plates.sort((a, b) => b.depth - a.depth);
  ctx.strokeStyle = '#101a3577';
  ctx.lineWidth = 0.4;
  if (breakup) ctx.globalAlpha = Math.max(0, 1 - breakup * 1.15);
  for (const { color, points } of plates) {
    if (points.some((p) => p.depth < 5)) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (breakup) {
    ctx.globalAlpha = 1;
    return;
  }
  const p = scene.project(c.x, c.y, c.z);
  if (c.lit > 0 || c.barrier > 0) {
    ctx.fillStyle = c.barrier ? '#78faffa8' : 'rgba(255,159,97,' + c.lit + ')';
    ctx.globalAlpha = c.barrier ? 0.21 : 0.62;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.scale * 15, p.scale * 8, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
