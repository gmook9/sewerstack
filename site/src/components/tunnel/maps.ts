import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace } from "three";

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// tileable value noise, cells must divide the size
function valueNoise(size: number, cells: number, rand: () => number) {
  const lattice = new Float32Array(cells * cells).map(() => rand());
  const out = new Float32Array(size * size);
  const step = size / cells;
  for (let y = 0; y < size; y++) {
    const gy = y / step;
    const y0 = Math.floor(gy);
    const fy = gy - y0;
    const sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < size; x++) {
      const gx = x / step;
      const x0 = Math.floor(gx);
      const fx = gx - x0;
      const sx = fx * fx * (3 - 2 * fx);
      const a = lattice[(y0 % cells) * cells + (x0 % cells)];
      const b = lattice[(y0 % cells) * cells + ((x0 + 1) % cells)];
      const c = lattice[((y0 + 1) % cells) * cells + (x0 % cells)];
      const d = lattice[((y0 + 1) % cells) * cells + ((x0 + 1) % cells)];
      out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}

function fbm(size: number, baseCells: number, octaves: number, seed: number) {
  const rand = rng(seed);
  const out = new Float32Array(size * size);
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const layer = valueNoise(size, baseCells << o, rand);
    for (let i = 0; i < out.length; i++) out[i] += layer[i] * amp;
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function stretch(field: Float32Array) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of field) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - lo) / (hi - lo);
  return field;
}

function dataTexture(data: Uint8Array, size: number, srgb = false) {
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// four noise fields, one per channel, for grime, streaks and mist
export function grimeNoise() {
  const size = 256;
  const fields = [fbm(size, 4, 5, 11), fbm(size, 8, 4, 23), fbm(size, 4, 5, 37), fbm(size, 16, 3, 51)].map(stretch);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    for (let c = 0; c < 4; c++) data[i * 4 + c] = fields[c][i] * 255;
  }
  return dataTexture(data, size);
}

// small ripples for the water, as a normal map
export function rippleNormals() {
  const size = 256;
  const rand = rng(91);
  const height = fbm(size, 8, 4, 77);
  const waves: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const kx = Math.round((rand() - 0.5) * 10);
    const ky = Math.round(2 + rand() * 9);
    waves.push([kx, ky, rand() * Math.PI * 2, 0.06 + rand() * 0.06]);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0;
      for (const [kx, ky, ph, amp] of waves) h += Math.sin(((kx * x + ky * y) / size) * Math.PI * 2 + ph) * amp;
      height[y * size + x] = height[y * size + x] * 0.7 + h;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  const strength = 2.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      data[i] = (-dx / len) * 127.5 + 127.5;
      data[i + 1] = (-dy / len) * 127.5 + 127.5;
      data[i + 2] = (1 / len) * 127.5 + 127.5;
      data[i + 3] = 255;
    }
  }
  return dataTexture(data, size);
}

type Palette = { base: [number, number, number]; spot: [number, number, number]; dark: [number, number, number] };

// painted or bare metal with rust and pitting
function weathered(seed: number, p: Palette, coverage: number) {
  const size = 256;
  const broad = stretch(fbm(size, 4, 5, seed));
  const fine = stretch(fbm(size, 32, 2, seed + 1));
  const streak = stretch(fbm(size, 8, 3, seed + 2));
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const rust = Math.min(1, Math.max(0, (broad[i] * 0.7 + fine[i] * 0.3 - (1 - coverage)) * 4));
    const grime = 0.65 + streak[i] * 0.35;
    const pit = fine[i] > 0.82 ? 0.6 : 1;
    for (let c = 0; c < 3; c++) {
      const v = (p.base[c] * (1 - rust) + p.spot[c] * rust) * grime * pit;
      data[i * 4 + c] = Math.min(255, v * (1 - streak[i] * 0.25) + p.dark[c] * streak[i] * 0.25);
    }
    data[i * 4 + 3] = 255;
  }
  return dataTexture(data, size, true);
}

export function ironMap() {
  return weathered(5, { base: [44, 48, 44], spot: [96, 52, 30], dark: [12, 12, 10] }, 0.45);
}

export function pipeMap() {
  return weathered(9, { base: [62, 60, 56], spot: [104, 62, 38], dark: [16, 14, 12] }, 0.5);
}

export function copperMap() {
  return weathered(13, { base: [92, 62, 44], spot: [70, 130, 112], dark: [20, 24, 20] }, 0.55);
}

export function galvMap() {
  return weathered(17, { base: [92, 96, 92], spot: [84, 70, 52], dark: [20, 22, 20] }, 0.3);
}

export function stoneMap() {
  return weathered(29, { base: [62, 60, 54], spot: [40, 48, 38], dark: [12, 14, 10] }, 0.55);
}

export function glowSprite() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.45)");
  g.addColorStop(0.5, "rgba(255,255,255,0.1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}
