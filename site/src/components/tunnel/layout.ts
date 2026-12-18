// tunnel sizes in metres, the camera walks down -z
// every y below is relative to the floor level it sits on, add dyAt(z) for world space

export const R = 2.3; // vault radius, centred on the origin
export const WATER_Y = -1.15;
export const WALK_Y = -0.78; // walkway top, on the left
export const WALK_EDGE = 1.25; // walkway edge sits at x = -WALK_EDGE
export const WALL_FOOT_X = Math.sqrt(R * R - WALK_Y * WALK_Y);

export const TILE = 1.2; // brick texture tile size
export const BAY = 6; // lamp spacing
export const CAMERA_Z = 4;
export const LAMP_Z0 = 2.8; // lamp k sits at LAMP_Z0 - k * BAY

// junctions, by distance walked from the start
// sign x and y move per chamber so no two shots line up the same
export const SIGN_AHEAD = 4.5; // camera stands this far back from the sign
export const JUNCTIONS = [
  { shaft: "examples", label: "EXAMPLES", at: 18, signX: 0.45, signY: 0.42 },
  { shaft: "files", label: "FILES", at: 36, signX: -0.35, signY: 0.2 },
  { shaft: "stack", label: "STACK", at: 54, signX: 0.75, signY: -0.02 },
  { shaft: "deploy", label: "DEPLOY", at: 72, signX: 0.3, signY: 0.16 },
] as const;
export const OUTFALL_AT = 90;
export const PATH_LENGTH = OUTFALL_AT;

export const signZ = (at: number) => CAMERA_Z - at - SIGN_AHEAD;
export const GRATE_Z = CAMERA_Z - OUTFALL_AT - 5;

// chambers: a wider vault offset to the left, so the right wall barely moves
export const CHAMBER_HALF = 4;
export const CHAMBER_R = 3;
export const CHAMBER_CX = -0.69;

export const Z_NEAR = 8;
export const Z_FAR = GRATE_Z;
export const WORLD_FAR = Z_FAR - 40; // water and mist carry on past the grate
export const LAMPS = Math.floor((LAMP_Z0 - Z_FAR - 1) / BAY) + 1;

export const chambers = JUNCTIONS.map((j) => {
  const z = signZ(j.at);
  return { near: z + CHAMBER_HALF, far: z - CHAMBER_HALF, sign: z };
});

// square access shaft up through the crown of the examples chamber, half is half its width
export const HATCH = { x: -2.25, z: chambers[0].sign - 1.4, half: 0.4 };

// side culvert in the far wall of the files chamber, left of the main bore
export const CULVERT = { x0: -3.4, x1: -2.5, sill: WALK_Y + 0.02, spring: 0.55, depth: 3.2, chamber: 1 };

export function inChamber(z: number) {
  return chambers.some((c) => z <= c.near && z >= c.far);
}

// floor levels: each step drops the floor and the water sits a little higher up the walls
// the last step is the weir inside the deploy chamber
export const STEPS = [-25, -43, -61, chambers[3].sign - 1.6];
export const WEIR_DEPTH = 0.22; // weir lip, the upper water runs over it to the far edge
export const LEVELS = [
  { dy: 0, rise: 0, cool: 0 },
  { dy: -0.6, rise: 0.05, cool: 0.35 },
  { dy: -1.2, rise: 0.1, cool: 0.7 },
  { dy: -1.8, rise: 0.15, cool: 1 },
  { dy: -2.9, rise: 0.2, cool: 1 },
];

export function levelAt(z: number) {
  let i = 0;
  while (i < STEPS.length && z < STEPS[i]) i++;
  return i;
}
export const dyAt = (z: number) => LEVELS[levelAt(z)].dy;
export const waterAt = (z: number) => WATER_Y + LEVELS[levelAt(z)].dy + LEVELS[levelAt(z)].rise;

// z span of each level
export const levelSpans = LEVELS.map((_, i) => ({
  near: i === 0 ? Z_NEAR : STEPS[i - 1],
  far: i === STEPS.length ? WORLD_FAR : STEPS[i],
}));

// split [near, far] where it crosses a step
export function pieces(near: number, far: number) {
  const out: { near: number; far: number; level: number }[] = [];
  let a = near;
  for (const s of STEPS) {
    if (s < a && s > far) {
      out.push({ near: a, far: s, level: levelAt(a - 0.001) });
      a = s;
    }
  }
  out.push({ near: a, far, level: levelAt(a - 0.001) });
  return out;
}

// eased floor height for the camera, it starts to drop just before each lip
export function cameraDy(z: number) {
  let dy = 0;
  STEPS.forEach((s, i) => {
    const t = Math.min(1, Math.max(0, (s + 2.5 - z) / 4.5));
    dy += (LEVELS[i + 1].dy - LEVELS[i].dy) * t * t * (3 - 2 * t);
  });
  return dy;
}

// distance from the origin to the wall along angle a, at depth z
export function wallR(a: number, z: number) {
  if (!inChamber(z)) return R;
  const cu = CHAMBER_CX * Math.cos(a);
  return cu + Math.sqrt(cu * cu - CHAMBER_CX * CHAMBER_CX + CHAMBER_R * CHAMBER_R);
}

// a point on a circle around the origin at angle a (0 = right, PI/2 = crown)
export function onWall(a: number, r: number): [number, number] {
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export function angleAtHeight(y: number, side: 1 | -1) {
  const a = Math.asin(y / R);
  return side === 1 ? a : Math.PI - a;
}

// lamps get worse the deeper you go
// 0 steady, 1 stutters, 2 dead, 3 gone
export const LAMP_STATE = [0, 0, 1, 0, 0, 1, 0, 2, 0, 1, 3, 2, 1, 2, 3, 1];
export const lampState = (k: number) => LAMP_STATE[k] ?? 2;
export const lampCool = (k: number) => LEVELS[levelAt(LAMP_Z0 - k * BAY)].cool;

// lamps warm up in order, nearest first
export const STRIKE_STAGGER = 0.11;
export const STRIKE_TIME = 1.4;
export function strike(t: number, k: number) {
  const stepped = Math.floor(t * 12) / 12;
  return Math.min(1, Math.max(0, (stepped - k * STRIKE_STAGGER) / STRIKE_TIME));
}

// LED signs: 5x7 glyphs, one blank column between letters, one cell of border
export const SIGN_PITCH = 0.036;
export function signGrid(label: string) {
  const cols = label.length * 6 - 1 + 2;
  const rows = 9;
  return { cols, rows, w: cols * SIGN_PITCH, h: rows * SIGN_PITCH };
}
