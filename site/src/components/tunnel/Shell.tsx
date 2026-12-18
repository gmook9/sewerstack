"use client";

import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
  ShaderChunk,
  TextureLoader,
  Vector2,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  CHAMBER_CX,
  CHAMBER_R,
  CULVERT,
  HATCH,
  R,
  TILE,
  WALK_EDGE,
  WALK_Y,
  LEVELS,
  STEPS,
  WATER_Y,
  Z_FAR,
  Z_NEAR,
  chambers,
  inChamber,
  levelAt,
  pieces,
} from "./layout";

type Pt = [number, number];
const BELOW = WATER_Y - 0.4;

function vaultArc(cx: number, r: number, steps: number) {
  const pts: Pt[] = [];
  const a0 = -Math.asin(-BELOW / r);
  const a1 = Math.PI + Math.asin(-WALK_Y / r);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

// cross-section strips, wound so the left-hand normal faces inwards:
// right wall, crown, left wall, walkway top, channel face
// gap, if given, leaves the crown open between those two x for the shaft
function profile(cx: number, r: number, gap?: [number, number]): Pt[][] {
  const vault = vaultArc(cx, r, 128);
  const foot = vault[vault.length - 1][0];
  const top: Pt[] = [];
  for (let i = 0; i <= 6; i++) top.push([foot + ((-WALK_EDGE - foot) * i) / 6, WALK_Y]);
  const face: Pt[] = [
    [-WALK_EDGE, WALK_Y],
    [-WALK_EDGE, BELOW],
  ];
  if (!gap) return [vault, top, face];
  const [left, right] = gap;
  const crown = (x: number): Pt => [x, Math.sqrt(r * r - (x - cx) ** 2)];
  const i = vault.findIndex(([x, y]) => y > 0 && x <= right);
  const j = vault.findIndex(([x, y]) => y > 0 && x < left);
  return [[...vault.slice(0, i), crown(right)], [crown(left), ...vault.slice(j)], top, face];
}

// sweep strips along z
function sweep(strips: Pt[][], near: number, far: number) {
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let s = 0;
  let last: Pt | null = null;
  for (const pts of strips) {
    const base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      // counts across a gap between strips too, so the bricks line up either side
      if (last) s += Math.hypot(x - last[0], y - last[1]);
      last = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const nx = -(next[1] - prev[1]);
      const ny = next[0] - prev[0];
      const len = Math.hypot(nx, ny);
      for (const z of [near, far]) {
        pos.push(x, y, z);
        nrm.push(nx / len, ny / len, 0);
        uv.push(z / TILE, s / TILE);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = base + i * 2;
      const b = base + (i + 1) * 2;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g.toNonIndexed();
}

function culvertOutline(steps = 16): Pt[] {
  const { x0, x1, sill, spring } = CULVERT;
  const cx = (x0 + x1) / 2;
  const r = (x1 - x0) / 2;
  const pts: Pt[] = [
    [x0, sill],
    [x1, sill],
  ];
  for (let i = 0; i <= steps; i++) {
    const a = (Math.PI * i) / steps;
    pts.push([cx + Math.cos(a) * r, sill + spring + Math.sin(a) * r]);
  }
  return pts;
}

// flat wall at the far end of a chamber, the files one has the culvert mouth cut out
function endWall(z: number, culvert: boolean) {
  const outer = vaultArc(CHAMBER_CX, CHAMBER_R, 96);
  const inner = vaultArc(0, R, 96).reverse();
  const shape = new Shape([...outer, ...inner].map(([x, y]) => new Vector2(x, y)));
  if (culvert) shape.holes.push(new Shape(culvertOutline().map(([x, y]) => new Vector2(x, y))));
  const g = new ShapeGeometry(shape, 1);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  g.translate(0, 0, z);
  return g.index ? g.toNonIndexed() : g;
}

function culvert(z: number) {
  const { x0, x1, sill, spring } = CULVERT;
  const outline = culvertOutline();
  const arc = outline.slice(2);
  const strips: Pt[][] = [
    [
      [x0, sill],
      [x1, sill],
    ],
    [
      [x1, sill],
      [x1, sill + spring],
    ],
    arc,
    [
      [x0, sill + spring],
      [x0, sill],
    ],
  ];
  return sweep(strips, z, z - CULVERT.depth);
}

// wall left above a step where the lower bore drops below the upper one
function crescent(cx: number, r: number, upper: number, lower: number, z: number, steps = 64) {
  const d = upper - lower;
  const au = Math.asin(-d / 2 / r);
  const al = Math.asin(d / 2 / r);
  const pts: Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = au + ((Math.PI - 2 * au) * i) / steps;
    pts.push(new Vector2(cx + Math.cos(a) * r, upper + Math.sin(a) * r));
  }
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - al - ((Math.PI - 2 * al) * i) / steps;
    pts.push(new Vector2(cx + Math.cos(a) * r, lower + Math.sin(a) * r));
  }
  const g = new ShapeGeometry(new Shape(pts), 1);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  g.translate(0, 0, z);
  return g.index ? g.toNonIndexed() : g;
}

// lift a piece onto its floor level and tag it so the shader knows where the water is
function onLevel(g: BufferGeometry, level: number, lift = true) {
  const { dy, rise } = LEVELS[level];
  if (lift) g.translate(0, dy, 0);
  const n = g.getAttribute("position").count;
  g.setAttribute("aDy", new Float32BufferAttribute(new Float32Array(n).fill(dy), 1));
  g.setAttribute("aWater", new Float32BufferAttribute(new Float32Array(n).fill(WATER_Y + dy + rise), 1));
  return g;
}

function shellGeometry() {
  const parts: BufferGeometry[] = [];
  const tunnel = profile(0, R);
  const wide = profile(CHAMBER_CX, CHAMBER_R);
  const run = (strips: Pt[][], near: number, far: number) => {
    for (const p of pieces(near, far)) parts.push(onLevel(sweep(strips, p.near, p.far), p.level));
  };
  const hatched = profile(CHAMBER_CX, CHAMBER_R, [HATCH.x - HATCH.half, HATCH.x + HATCH.half]);
  let near = Z_NEAR;
  chambers.forEach((c, i) => {
    run(tunnel, near, c.near);
    if (HATCH.z < c.near && HATCH.z > c.far) {
      run(wide, c.near, HATCH.z + HATCH.half);
      run(hatched, HATCH.z + HATCH.half, HATCH.z - HATCH.half);
      run(wide, HATCH.z - HATCH.half, c.far);
    } else run(wide, c.near, c.far);
    const level = levelAt(c.far);
    parts.push(onLevel(endWall(c.far, i === CULVERT.chamber), level));
    if (i === CULVERT.chamber) parts.push(onLevel(culvert(c.far), level));
    near = c.far;
  });
  run(tunnel, near, Z_FAR);
  STEPS.forEach((z, i) => {
    const wideHere = inChamber(z);
    const g = crescent(wideHere ? CHAMBER_CX : 0, wideHere ? CHAMBER_R : R, LEVELS[i].dy, LEVELS[i + 1].dy, z);
    parts.push(onLevel(g, i + 1, false));
  });
  return mergeGeometries(parts);
}

// the culvert fades into black a few metres in
function culvertEnd() {
  const g = new ShapeGeometry(new Shape(culvertOutline().map(([x, y]) => new Vector2(x, y))), 1);
  const c = chambers[CULVERT.chamber];
  return g.translate(0, LEVELS[levelAt(c.far)].dy, c.far - CULVERT.depth);
}

function brickMaterial(color: Texture, normal: Texture, orm: Texture, grime: Texture) {
  for (const t of [color, normal, orm]) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
  }
  color.colorSpace = SRGBColorSpace;

  const mat = new MeshStandardMaterial({
    map: color,
    normalMap: normal,
    normalScale: new Vector2(0.9, 0.9),
    roughnessMap: orm,
    aoMap: orm,
    aoMapIntensity: 1,
    roughness: 1,
    metalness: 0,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrime = { value: grime };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aDy;
        attribute float aWater;
        varying vec3 vWorldPos;
        varying vec3 vWorldNrm;
        varying float vDy;
        varying float vWater;`,
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWorldNrm = normalize(mat3(modelMatrix) * objectNormal);
        vDy = aDy;
        vWater = aWater;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D uGrime;
        varying vec3 vWorldPos;
        varying vec3 vWorldNrm;
        varying float vDy;
        varying float vWater;
        float gWet;
        float gSeep;
        float gSlime;`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 orm = texture2D(roughnessMap, vRoughnessMapUv).rgb;
          float above = vWorldPos.y - vWater;
          float ly = vWorldPos.y - vDy;
          float arc = atan(ly, vWorldPos.x) * ${R.toFixed(2)};
          float z = vWorldPos.z;
          vec4 broad = texture2D(uGrime, vec2(z / 9.0, arc / 9.0));
          vec4 runs = texture2D(uGrime, vec2(z / 2.0, arc / 26.0));
          float up = smoothstep(0.6, 0.9, vWorldNrm.y);

          // old bricks: knock back the red, sink and dirty the mortar
          vec3 c = diffuseColor.rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(l), c, 0.78) * vec3(0.76, 0.71, 0.65);
          float mortar = 1.0 - smoothstep(0.18, 0.55, orm.b);
          c = mix(c, vec3(0.045, 0.05, 0.042), mortar * 0.7);
          c *= mix(0.6, 1.0, orm.r);

          // patchy grime, darker browner areas, soot towards the crown
          c *= mix(0.4, 1.05, broad.r);
          c *= mix(vec3(1.0), vec3(0.6, 0.66, 0.58), smoothstep(0.45, 0.85, broad.g));
          c *= mix(1.0, 0.45, smoothstep(1.2, 2.3, ly) * (0.5 + broad.g * 0.5));

          // seepage from the crown: dark wet runs and pale mineral ones
          float streak = smoothstep(0.5, 0.78, runs.a) * smoothstep(0.25, 0.6, broad.b);
          streak *= smoothstep(-0.6, 0.8, ly + runs.g * 1.4) * (1.0 - up);
          float mineral = smoothstep(0.72, 0.92, runs.r) * smoothstep(0.4, 0.75, broad.a) * (1.0 - up);
          mineral *= smoothstep(-0.8, 0.4, ly + runs.b) * smoothstep(0.55, 0.8, texture2D(uGrime, vec2(z / 3.0, arc / 4.0)).g);

          // waterline: slime, then a pale tide mark above it
          float line = above - (broad.g - 0.5) * 0.3 - (runs.g - 0.5) * 0.12;
          float slime = (1.0 - smoothstep(0.25, 0.55, line)) * (1.0 - up);
          float tide = smoothstep(0.52, 0.62, line) * (1.0 - smoothstep(0.66, 0.95, line)) * (1.0 - up);
          float damp = 1.0 - smoothstep(0.4, 1.3, line);

          // standing water on the walkway
          float puddle = up * smoothstep(0.5, 0.62, broad.b + mortar * 0.15);

          gWet = clamp(max(damp * 0.9, puddle), 0.0, 1.0);
          gSeep = streak;
          gSlime = slime;

          c = mix(c, vec3(0.42, 0.42, 0.37) * (0.7 + broad.r * 0.5), mineral * 0.5);
          c = mix(c, vec3(0.46, 0.45, 0.38), tide * (0.45 + broad.b * 0.45));
          c *= mix(1.0, 0.5, gWet);
          c *= mix(1.0, 0.42, streak);
          c = mix(c, c * vec3(0.75, 1.0, 0.8), streak * broad.g);
          vec3 algae = mix(vec3(0.045, 0.07, 0.03), vec3(0.11, 0.15, 0.055), runs.r);
          c = mix(c, algae, slime * 0.9);
          diffuseColor.rgb = c;
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        ShaderChunk.normal_fragment_maps.replace("normalScale", "normalScale * (1.0 - gWet * 0.45)"),
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.16, gWet * 0.9);
        roughnessFactor = mix(roughnessFactor, 0.4, gSeep * 0.8);
        roughnessFactor = mix(roughnessFactor, 0.22, gSlime);`,
      );
  };

  return mat;
}

export function Shell({ grime }: { grime: Texture }) {
  const [color, normal, orm] = useLoader(TextureLoader, [
    "/textures/bricks094/color.jpg",
    "/textures/bricks094/normal.jpg",
    "/textures/bricks094/orm.jpg",
  ]);
  const geometry = useMemo(() => shellGeometry(), []);
  const end = useMemo(() => culvertEnd(), []);
  const material = useMemo(() => brickMaterial(color, normal, orm, grime), [color, normal, orm, grime]);

  return (
    <>
      <mesh geometry={geometry} material={material} />
      <mesh geometry={end}>
        <meshBasicMaterial color="#030504" />
      </mesh>
    </>
  );
}
