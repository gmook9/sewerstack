import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

// Seeded so the textures are the same every load
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Layers = { color: CanvasRenderingContext2D; bump: CanvasRenderingContext2D; rough: CanvasRenderingContext2D };

function layers(size: number) {
  const make = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    return canvas.getContext("2d")!;
  };
  return { color: make(), bump: make(), rough: make() };
}

function finish(l: Layers, repeat: [number, number]) {
  const wrap = (ctx: CanvasRenderingContext2D, srgb: boolean) => {
    const texture = new CanvasTexture(ctx.canvas);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 4;
    if (srgb) texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  return { map: wrap(l.color, true), bumpMap: wrap(l.bump, false), roughnessMap: wrap(l.rough, false) };
}

function speckle(ctx: CanvasRenderingContext2D, rand: () => number, count: number, size: number, tones: string[], alpha: number) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * rand();
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    const s = 1 + rand() * size;
    ctx.fillRect(rand() * ctx.canvas.width, rand() * ctx.canvas.height, s, s);
  }
  ctx.globalAlpha = 1;
}

function blot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// Old block wall, wet at the bottom
function blocks(seed: number, { wet, streaks }: { wet: boolean; streaks: boolean }) {
  const size = 512;
  const rand = random(seed);
  const l = layers(size);
  const cols = 4;
  const rows = 8;
  const w = size / cols;
  const h = size / rows;

  l.color.fillStyle = "#1b1c19";
  l.color.fillRect(0, 0, size, size);
  l.bump.fillStyle = "#000";
  l.bump.fillRect(0, 0, size, size);
  l.rough.fillStyle = "#e6e6e6";
  l.rough.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const shift = r % 2 ? w / 2 : 0;
    for (let c = -1; c < cols; c++) {
      const x = c * w + shift + 3;
      const y = r * h + 3;
      const tone = 74 + rand() * 30;
      const warm = rand() * 8;
      l.color.fillStyle = `rgb(${tone + warm}, ${tone + warm * 0.6}, ${tone - 4})`;
      l.color.fillRect(x, y, w - 6, h - 6);
      l.bump.fillStyle = `hsl(0 0% ${60 + rand() * 20}%)`;
      l.bump.fillRect(x, y, w - 6, h - 6);
      // chipped corners
      if (rand() > 0.6) {
        l.color.fillStyle = "#24251f";
        l.color.fillRect(x + (rand() > 0.5 ? 0 : w - 18), y, 12 + rand() * 6, 6 + rand() * 6);
      }
    }
  }

  speckle(l.color, rand, 9000, 2, ["#0d0e0c", "#5e5d54", "#3a3b33"], 0.5);
  speckle(l.bump, rand, 6000, 2, ["#000", "#fff"], 0.35);

  for (let i = 0; i < 14; i++) {
    blot(l.color, rand() * size, rand() * size, 20 + rand() * 60, rand() > 0.5 ? "#2d2a1f" : "#11130f", 0.5);
  }

  if (streaks) {
    for (let i = 0; i < 70; i++) {
      const x = rand() * size;
      const len = 60 + rand() * 260;
      const g = l.color.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, rand() > 0.8 ? "rgba(90,60,30,0.55)" : "rgba(8,9,8,0.55)");
      g.addColorStop(1, "transparent");
      l.color.fillStyle = g;
      l.color.fillRect(x, 0, 1 + rand() * 5, len);
    }
  }

  if (wet) {
    const band = size * 0.7;
    const g = l.color.createLinearGradient(0, band, 0, size);
    g.addColorStop(0, "transparent");
    g.addColorStop(0.35, "rgba(10,16,13,0.7)");
    g.addColorStop(1, "rgba(18,40,32,0.9)");
    l.color.fillStyle = g;
    l.color.fillRect(0, band, size, size - band);
    // tide line
    l.color.fillStyle = "rgba(70,62,40,0.35)";
    for (let x = 0; x < size; x += 2) l.color.fillRect(x, band + 30 + Math.sin(x * 0.05) * 4 + rand() * 3, 2, 2);

    const r = l.rough.createLinearGradient(0, band, 0, size);
    r.addColorStop(0, "#e6e6e6");
    r.addColorStop(0.5, "#5a5a5a");
    r.addColorStop(1, "#2a2a2a");
    l.rough.fillStyle = r;
    l.rough.fillRect(0, band, size, size - band);
  }

  // damp patches stay shiny
  for (let i = 0; i < 10; i++) blot(l.rough, rand() * size, rand() * size, 30 + rand() * 60, "#303030", 0.6);

  return l;
}

// Concrete for the ledges
function concrete(seed: number) {
  const size = 256;
  const rand = random(seed);
  const l = layers(size);

  l.color.fillStyle = "#3b3c36";
  l.color.fillRect(0, 0, size, size);
  l.bump.fillStyle = "#808080";
  l.bump.fillRect(0, 0, size, size);
  l.rough.fillStyle = "#d8d8d8";
  l.rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) blot(l.color, rand() * size, rand() * size, 10 + rand() * 50, rand() > 0.4 ? "#1a1b17" : "#4d4a3e", 0.6);
  speckle(l.color, rand, 5000, 2, ["#151512", "#55554c"], 0.6);
  speckle(l.bump, rand, 5000, 2, ["#000", "#fff"], 0.4);

  // a few cracks
  l.color.strokeStyle = "#0e0f0d";
  l.bump.strokeStyle = "#000";
  for (let i = 0; i < 4; i++) {
    let x = rand() * size;
    let y = rand() * size;
    for (const ctx of [l.color, l.bump]) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    for (let s = 0; s < 8; s++) {
      x += (rand() - 0.5) * 30;
      y += rand() * 18;
      l.color.lineTo(x, y);
      l.bump.lineTo(x, y);
    }
    l.color.stroke();
    l.bump.stroke();
  }

  // wet edge along one side
  const g = l.color.createLinearGradient(0, size * 0.75, 0, size);
  g.addColorStop(0, "transparent");
  g.addColorStop(1, "rgba(14,24,20,0.85)");
  l.color.fillStyle = g;
  l.color.fillRect(0, size * 0.75, size, size * 0.25);
  return l;
}

// Rusty iron
function rust(seed: number) {
  const size = 256;
  const rand = random(seed);
  const l = layers(size);

  l.color.fillStyle = "#2c2a26";
  l.color.fillRect(0, 0, size, size);
  l.bump.fillStyle = "#808080";
  l.bump.fillRect(0, 0, size, size);
  l.rough.fillStyle = "#b0b0b0";
  l.rough.fillRect(0, 0, size, size);

  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 34;
    blot(l.color, x, y, r, rand() > 0.5 ? "#6b3a1c" : "#4a2a17", 0.75);
    blot(l.rough, x, y, r, "#ffffff", 0.8);
    blot(l.bump, x, y, r * 0.7, "#b0b0b0", 0.5);
  }
  speckle(l.color, rand, 3000, 2, ["#8a4b22", "#1a1816", "#3d362e"], 0.6);
  speckle(l.bump, rand, 4000, 2, ["#000", "#fff"], 0.5);
  return l;
}

// Soft noise for the water
function ripples(seed: number) {
  const size = 256;
  const rand = random(seed);
  const ctx = layers(size).bump;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 22;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) {
      blot(ctx, x + dx, y + dy, r, rand() > 0.5 ? "#ffffff" : "#000000", 0.25);
    }
  }
  const texture = new CanvasTexture(ctx.canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

type Maps = Record<"map" | "bumpMap" | "roughnessMap", Texture>;
type Textures = { wall: Maps; vault: Maps; rib: Maps; ledgeTop: Maps; ledgeSide: Maps; pipe: Maps; water: Texture };

let cache: Textures | null = null;

// Built once, shared by every preview
export function sewerTextures(length: number): Textures {
  if (cache) return cache;
  cache = {
    wall: finish(blocks(7, { wet: true, streaks: true }), [length / 2, 1]),
    vault: finish(blocks(11, { wet: false, streaks: false }), [4, length / 2]),
    rib: finish(blocks(19, { wet: true, streaks: true }), [0.25, 1]),
    ledgeTop: finish(concrete(3), [1, length / 1.5]),
    ledgeSide: finish(concrete(9), [length / 1.5, 0.5]),
    pipe: finish(rust(5), [1, length / 2]),
    water: ripples(2),
  };
  return cache;
}
