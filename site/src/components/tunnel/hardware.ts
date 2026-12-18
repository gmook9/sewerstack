import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  PlaneGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BAY,
  CHAMBER_CX,
  CULVERT,
  CHAMBER_R,
  GRATE_Z,
  HATCH,
  JUNCTIONS,
  LAMPS,
  LAMP_Z0,
  LEVELS,
  R,
  STEPS,
  WALK_EDGE,
  WALK_Y,
  WATER_Y,
  WEIR_DEPTH,
  Z_FAR,
  Z_NEAR,
  angleAtHeight,
  chambers,
  dyAt,
  inChamber,
  lampState,
  onWall,
  pieces,
  signGrid,
  wallR,
} from "./layout";

type Part = "iron" | "pipe" | "copper" | "galv" | "stone" | "glass" | "void" | "glow" | "spill";
type V3 = [number, number, number];

const UP = new Vector3(0, 1, 0);

export const LAMP_X = 1.84;
export const BULB_Y = 0.39;
const STREET_Z = GRATE_Z - 18.4;
export const STREET_LAMP: V3 = [1.1, 2.1 + dyAt(STREET_Z), STREET_Z];
export const lampZ = (k: number) => LAMP_Z0 - k * BAY;

// where each sign hangs, in world space
export const signAt = (i: number): V3 => {
  const z = chambers[i].sign;
  return [JUNCTIONS[i].signX, JUNCTIONS[i].signY + dyAt(z), z];
};

function scaleUv(g: BufferGeometry, su: number, sv: number) {
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

// rod between two points, about one texture tile per 40cm
function rod(r: number, a: V3, b: V3, segments = 10) {
  const va = new Vector3(...a);
  const vb = new Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const g = new CylinderGeometry(r, r, len, segments, 1, true);
  scaleUv(g, Math.max(1, (Math.PI * 2 * r) / 0.4), len / 0.4);
  const q = new Quaternion().setFromUnitVectors(UP, dir.normalize());
  g.applyMatrix4(new Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
  return g;
}

// box with local x along the inward normal at angle a around (cx, 0)
function wallBox(a: number, r: number, z: number, depth: number, height: number, width: number, cx = 0) {
  const g = new BoxGeometry(depth, height, width);
  scaleUv(g, 0.6, 0.6);
  const [x, y] = onWall(a, r);
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), a + Math.PI);
  g.applyMatrix4(new Matrix4().compose(new Vector3(x + cx, y, z), q, new Vector3(1, 1, 1)));
  return g;
}

function box(size: V3, at: V3, uv = 0.6) {
  const g = new BoxGeometry(...size);
  scaleUv(g, uv, uv);
  return g.translate(...at);
}

function placed(g: BufferGeometry, at: V3, rotX = 0) {
  const m = new Matrix4().makeRotationX(rotX).setPosition(...at);
  return g.applyMatrix4(m);
}

// glass carries its lamp index so each one can warm up on its own
function lampGlass(g: BufferGeometry, k: number) {
  const n = g.getAttribute("position").count;
  g.setAttribute("aLamp", new Float32BufferAttribute(new Float32Array(n).fill(k), 1));
  return g;
}

// a float per vertex, for parts that read their own brightness
function tagged(g: BufferGeometry, name: string, value: (x: number, y: number) => number) {
  const g2 = g.index ? g.toNonIndexed() : g;
  const pos = g2.getAttribute("position");
  const arr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) arr[i] = value(pos.getX(i), pos.getY(i));
  g2.setAttribute(name, new Float32BufferAttribute(arr, 1));
  return g2;
}

// brightness and warm or cool tint, for the additive glow parts
function glowing(g: BufferGeometry, value: (x: number, y: number) => number, tint: number) {
  return tagged(tagged(g, "aGlow", value), "aTint", () => tint);
}

// small caged bulkhead with a bare bulb, x faces out from the wall, tilt turns it to sit flat on a curved wall
function bulkhead(add: Add, at: V3, facing: 1 | -1, dy: number, tilt = 0) {
  const [x, y, z] = at;
  const turn = new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationZ(tilt)).multiply(new Matrix4().makeTranslation(-x, -y, -z));
  const put = (p: Part, g: BufferGeometry) => add(p, g.applyMatrix4(turn), dy);
  put("iron", box([0.04, 0.2, 0.16], [x - facing * 0.05, y, z]));
  put("iron", placed(new TorusGeometry(0.075, 0.008, 5, 14).rotateY(Math.PI / 2), [x + facing * 0.02, y, z]));
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const dz = Math.cos(a) * 0.075;
    const dyy = Math.sin(a) * 0.075;
    put("iron", rod(0.005, [x - facing * 0.03, y + dyy, z + dz], [x + facing * 0.06, y, z], 4));
  }
  put("glow", glowing(placed(new SphereGeometry(0.035, 10, 8), [x + facing * 0.02, y, z]), () => 2.2, 1));
}

// wall and crown of the chamber or the bore at depth z, on its own level
const wideAt = (z: number) => inChamber(z);
const leftWallX = (y: number, z: number) =>
  wideAt(z) ? CHAMBER_CX - Math.sqrt(CHAMBER_R ** 2 - y * y) : -Math.sqrt(R * R - y * y);
const rightWallX = (y: number, z: number) =>
  wideAt(z) ? CHAMBER_CX + Math.sqrt(CHAMBER_R ** 2 - y * y) : Math.sqrt(R * R - y * y);
const crownY = (x: number, z: number) =>
  wideAt(z) ? Math.sqrt(CHAMBER_R ** 2 - (x - CHAMBER_CX) ** 2) : Math.sqrt(R * R - x * x);

const STAIR_TREAD = 0.3;
const stairRise = (d: number) => Math.max(2, Math.round(d / 0.19));

export function buildFixtures() {
  const parts: Record<Part, BufferGeometry[]> = {
    iron: [],
    pipe: [],
    copper: [],
    galv: [],
    stone: [],
    glass: [],
    void: [],
    glow: [],
    spill: [],
  };
  const add = (p: Part, g: BufferGeometry, dy = 0) => parts[p].push(dy ? g.translate(0, dy, 0) : g);

  // lamps on the right wall, one per bay, fewer and worse further down
  const lampAngle = angleAtHeight(0.56, 1);
  const boxAngle = angleAtHeight(0.92, 1);
  const runAngle = angleAtHeight(1.22, 1);
  const conduitR = R - 0.04;
  const armY = 0.62;
  const lampX = LAMP_X;
  const n = [-Math.cos(lampAngle), -Math.sin(lampAngle)];

  for (let k = 0; k < LAMPS; k++) {
    const z = lampZ(k);
    const dy = dyAt(z);
    const lamp = (p: Part, g: BufferGeometry) => add(p, g, dy);
    const plateR = wallR(lampAngle, z) - 0.018;
    const plateC = onWall(lampAngle, plateR);
    // inner face of the mounting plate, solved for x at a given height
    const plateX = (y: number) => plateC[0] + (0.015 - (y - plateC[1]) * n[1]) / n[0];

    lamp("iron", wallBox(lampAngle, plateR, z, 0.03, 0.26, 0.16));
    const boxR = wallR(boxAngle, z) - 0.04;
    lamp("galv", wallBox(boxAngle, boxR, z, 0.08, 0.13, 0.13));
    lamp("galv", wallBox(boxAngle, boxR - 0.043, z, 0.008, 0.145, 0.145));
    const [cx, cy] = onWall(boxAngle + 0.026, boxR);
    const [dx, dy2] = onWall(runAngle, conduitR);
    lamp("galv", rod(0.017, [cx, cy, z], [dx, dy2, z]));
    lamp("galv", placed(new SphereGeometry(0.024, 10, 8), [dx, dy2, z]));

    if (lampState(k) === 3) {
      // fitting gone, a snapped arm and a loose lead
      lamp("iron", rod(0.018, [plateX(armY), armY, z], [plateX(armY) - 0.12, armY - 0.01, z]));
      const [ax, ay] = onWall(boxAngle - 0.026, boxR);
      lamp("galv", rod(0.006, [ax, ay, z], [ax - 0.1, ay - 0.38, z + 0.04], 4));
      continue;
    }

    lamp("iron", rod(0.018, [plateX(armY), armY, z], [lampX - 0.02, armY, z]));
    lamp("iron", rod(0.012, [plateX(0.47), 0.47, z], [2.02, armY - 0.01, z], 8));
    lamp("iron", placed(new SphereGeometry(0.022, 10, 8), [lampX, armY, z]));

    lamp("iron", rod(0.016, [lampX, armY, z], [lampX, 0.565, z], 8));
    lamp("iron", placed(scaleUv(new CylinderGeometry(0.055, 0.095, 0.09, 16), 1, 0.3), [lampX, 0.525, z]));
    lamp("iron", placed(new TorusGeometry(0.092, 0.012, 6, 20), [lampX, 0.478, z], Math.PI / 2));
    lamp("iron", placed(new TorusGeometry(0.088, 0.007, 5, 20), [lampX, 0.4, z], Math.PI / 2));
    lamp("iron", placed(new TorusGeometry(0.084, 0.007, 5, 20), [lampX, 0.33, z], Math.PI / 2));
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2 + 0.3;
      const bx = lampX + Math.cos(t) * 0.088;
      const bz = z + Math.sin(t) * 0.088;
      lamp("iron", rod(0.0055, [bx, 0.478, bz], [bx, 0.33, bz], 5));
      lamp("iron", rod(0.0055, [bx, 0.33, bz], [lampX, 0.262, z], 5));
    }
    lamp("iron", placed(new SphereGeometry(0.016, 8, 6), [lampX, 0.262, z]));
    lamp("glass", lampGlass(placed(new CylinderGeometry(0.066, 0.06, 0.13, 16), [lampX, 0.415, z]), k));
    lamp(
      "glass",
      lampGlass(placed(new SphereGeometry(0.06, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [lampX, 0.35, z]), k),
    );
    const [ax, ay] = onWall(lampAngle + 0.055, plateR - 0.02);
    const [bx, by] = onWall(boxAngle - 0.026, boxR);
    lamp("galv", rod(0.017, [ax, ay, z], [bx, by, z]));
  }

  // conduit run with saddles that reach back to the wall
  const [rx, ry] = onWall(runAngle, conduitR);
  for (const p of pieces(Z_NEAR, Z_FAR)) add("galv", rod(0.017, [rx, ry, p.near], [rx, ry, p.far], 8), LEVELS[p.level].dy);
  for (let z = LAMP_Z0 - 0.75; z > Z_FAR; z -= 1.5) {
    const w = wallR(runAngle, z);
    add("galv", wallBox(runAngle, (w + conduitR) / 2, z, w - conduitR + 0.01, 0.05, 0.03), dyAt(z));
    add("galv", wallBox(runAngle, conduitR, z, 0.045, 0.012, 0.032), dyAt(z));
  }

  // two pipes below the lamps, on brackets that stand them off the brick
  const pipes = [
    { part: "pipe" as const, r: 0.11, gap: 0.07, y: -0.42, collar: 0.135, collarLen: 0.16 },
    { part: "copper" as const, r: 0.042, gap: 0.06, y: -0.04, collar: 0.052, collarLen: 0.06 },
  ];
  for (const p of pipes) {
    const centreR = R - p.gap - p.r;
    const a = angleAtHeight(p.y, 1);
    const [px, py] = onWall(a, centreR);
    for (const piece of pieces(Z_NEAR, Z_FAR)) {
      add(p.part, rod(p.r, [px, py, piece.near], [px, py, piece.far], 20), LEVELS[piece.level].dy);
    }

    for (let z = LAMP_Z0; z > Z_FAR; z -= BAY / 2) {
      if (STEPS.some((s) => Math.abs(s - z) < 0.3)) continue;
      add(p.part, rod(p.collar, [px, py, z + p.collarLen / 2], [px, py, z - p.collarLen / 2], 20), dyAt(z));
    }
    for (let z = LAMP_Z0 - BAY / 4; z > Z_FAR; z -= BAY / 2) {
      // wall plate, stand-off arm, clamp ring and its bolt lugs
      const dy = dyAt(z);
      const w = wallR(a, z);
      add("iron", wallBox(a, w - 0.012, z, 0.022, 0.2, 0.09), dy);
      add("iron", wallBox(a, (w - 0.02 + centreR + p.r) / 2, z, w - 0.02 - centreR - p.r + 0.01, 0.035, 0.05), dy);
      add("iron", placed(new TorusGeometry(p.r + 0.011, 0.011, 6, 24), [px, py, z]), dy);
      const lugA = a + Math.PI / 2;
      for (const s of [1, -1]) {
        const lx = px + Math.cos(lugA) * (p.r + 0.02) * s;
        const ly = py + Math.sin(lugA) * (p.r + 0.02) * s;
        const lug = new BoxGeometry(0.03, 0.03, 0.035);
        lug.applyMatrix4(new Matrix4().makeRotationZ(a).setPosition(lx, ly, z));
        add("iron", lug, dy);
      }
    }

    // each run turns down at a step
    STEPS.forEach((s, i) => {
      const top = py + LEVELS[i].dy;
      const bottom = py + LEVELS[i + 1].dy;
      add(p.part, rod(p.r, [px, top, s + p.r], [px, bottom, s + p.r], 20));
      add(p.part, placed(new SphereGeometry(p.r * 1.02, 16, 10), [px, top, s + p.r]));
      add(p.part, placed(new SphereGeometry(p.r * 1.02, 16, 10), [px, bottom, s + p.r]));
      add(p.part, rod(p.r, [px, top, s + p.r], [px, top, s], 20));
      add(p.part, rod(p.r, [px, bottom, s + p.r], [px, bottom, s], 20));
    });
  }

  // the conduit drops down the face of each step
  STEPS.forEach((s, i) => {
    const top = ry + LEVELS[i].dy;
    const bottom = ry + LEVELS[i + 1].dy;
    const bx = rightWallX(ry, s) - 0.05;
    add("galv", rod(0.017, [rx, top, s + 0.03], [Math.min(bx, rx), bottom, s + 0.03], 8));
  });

  // handrail along the walkway, down the stairs at each step
  const railX = -WALK_EDGE - 0.12;
  const stairs = STEPS.map((s, i) => {
    const d = LEVELS[i].dy - LEVELS[i + 1].dy;
    const count = stairRise(d);
    return { s, i, d, count, end: s - count * STAIR_TREAD };
  });
  const onStairs = (z: number) => stairs.some((st) => z < st.s + 0.05 && z > st.end - 0.05);
  for (let z = LAMP_Z0 - BAY / 2; z > Z_FAR; z -= BAY / 4) {
    if (onStairs(z)) continue;
    const dy = dyAt(z);
    add("iron", rod(0.02, [railX, WALK_Y, z], [railX, WALK_Y + 0.98, z], 8), dy);
    add("iron", placed(new CylinderGeometry(0.045, 0.05, 0.025, 12), [railX, WALK_Y + 0.0125, z]), dy);
    add("iron", placed(new SphereGeometry(0.026, 8, 6), [railX, WALK_Y + 0.98, z]), dy);
  }
  let railNear = Z_NEAR;
  for (const st of stairs) {
    for (const [y, r] of [
      [0.98, 0.019],
      [0.52, 0.014],
    ]) {
      const up = WALK_Y + y + LEVELS[st.i].dy;
      const down = WALK_Y + y + LEVELS[st.i + 1].dy;
      add("iron", rod(r, [railX, up, railNear], [railX, up, st.s], 10));
      add("iron", rod(r, [railX, up, st.s], [railX, down, st.end], 10));
    }
    railNear = st.end;
    for (const [z, level] of [
      [st.s, st.i],
      [st.end, st.i + 1],
    ]) {
      const dy = LEVELS[level].dy;
      add("iron", rod(0.02, [railX, WALK_Y, z], [railX, WALK_Y + 0.98, z], 8), dy);
      add("iron", placed(new SphereGeometry(0.026, 8, 6), [railX, WALK_Y + 0.98, z]), dy);
    }
    // stone treads down to the next level
    for (let k = 1; k <= st.count; k++) {
      const top = WALK_Y + LEVELS[st.i].dy - (st.d * k) / st.count;
      const z0 = st.s - (k - 1) * STAIR_TREAD;
      const lx = leftWallX(WALK_Y, st.s) - 0.1;
      const h = top - (WALK_Y + LEVELS[st.i + 1].dy) + 0.3;
      add("stone", box([-WALK_EDGE - lx, h, STAIR_TREAD], [(lx - WALK_EDGE) / 2, top - h / 2, z0 - STAIR_TREAD / 2], 0.8));
    }
    // weir lip across the channel, and the water going over it
    const upper = WATER_Y + LEVELS[st.i].dy + LEVELS[st.i].rise;
    const lower = WATER_Y + LEVELS[st.i + 1].dy + LEVELS[st.i + 1].rise;
    const right = rightWallX(WATER_Y, st.s) + 0.3;
    // top sits just under the water, a sliver of lit stone above it broke into dashes far off
    add("stone", box([right + WALK_EDGE, upper - lower + 0.4, WEIR_DEPTH], [(right - WALK_EDGE) / 2, (upper + lower - 0.4) / 2 - 0.01, st.s - WEIR_DEPTH / 2], 1));
    // sheet starts just under the surface so its top edge never pokes out as a bright line
    add("spill", spillSheet(-WALK_EDGE, right - 0.3, upper - 0.006, lower, st.s - WEIR_DEPTH));
    const spray = new PlaneGeometry(right + WALK_EDGE - 0.3, upper - lower + 0.5, 6, 2);
    const sprayAt: V3 = [(right - 0.3 - WALK_EDGE) / 2, (upper + lower + 0.5) / 2, st.s - 0.7];
    add("glow", glowing(placed(spray, sprayAt), (_, y) => (y < (upper + lower) / 2 ? 0.05 : 0), 1));
  }
  for (const y of [0.98, 0.52]) {
    add("iron", rod(y > 0.9 ? 0.019 : 0.014, [railX, WALK_Y + y + dyAt(Z_FAR), railNear], [railX, WALK_Y + y + dyAt(Z_FAR), Z_FAR], 10));
  }

  // stone kerb blocks on the walkway edge
  const block = BAY / 8;
  for (let z = Z_NEAR; z > Z_FAR + 0.01; z -= block) {
    const mid = z - block / 2;
    if (onStairs(mid)) continue;
    add("stone", box([0.32, 0.15, block - 0.014], [-WALK_EDGE - 0.11, WALK_Y - 0.05, mid], 0.8), dyAt(mid));
  }

  // each chamber gets its own sign mount and one piece of kit
  chambers.forEach((c, i) => {
    const { w, h } = signGrid(JUNCTIONS[i].label);
    const [sx, sy, sz] = signAt(i);
    const dy = dyAt(sz);
    add("iron", box([w + 0.1, h + 0.1, 0.1], [sx, sy, sz - 0.01]));
    const signTop = sy + h / 2 + 0.05;

    if (i === 0) {
      // hung from the crown on two rods, feed down a third
      for (const s of [-1, 1]) {
        const x = sx + s * (w / 2 - 0.1);
        const crown = crownY(x, sz) + dy;
        // the vault slopes under the plate, so it is deep enough for its high side to stay in the brick
        add("iron", rod(0.014, [x, signTop, sz - 0.01], [x, crown - 0.02, sz - 0.01], 6));
        add("iron", box([0.14, 0.06, 0.1], [x, crown - 0.01, sz - 0.01]));
      }
      add("galv", rod(0.017, [sx, signTop, sz - 0.04], [sx, crownY(sx, sz) + dy + 0.03, sz - 0.04], 8));
      ladderShaft(add, dy);
    } else if (i === 1) {
      // two chains to one eye in the crown
      const eye = crownY(sx, sz) + dy - 0.06;
      for (const s of [-1, 1]) {
        const x = sx + s * (w / 2 - 0.12);
        add("iron", rod(0.009, [x, signTop - 0.03, sz - 0.01], [sx + s * 0.04, eye, sz - 0.01], 5));
      }
      add("iron", placed(new TorusGeometry(0.035, 0.009, 5, 12), [sx, eye + 0.03, sz - 0.01]));
      add("iron", box([0.2, 0.04, 0.12], [sx, eye + 0.06, sz - 0.01]));
      culvertKit(add, c.far, dyAt(c.far));
    } else if (i === 2) {
      // cantilever off the right wall
      const armY = signTop + 0.16;
      // upright plate set back to where the curved wall bulges most, arm and strut start inside it
      const plate = rightWallX(armY - dy - 0.28, sz) - 0.01;
      const tip = sx - w / 2 + 0.1;
      add("iron", rod(0.022, [plate, armY, sz - 0.01], [tip, armY, sz - 0.01], 8));
      add("iron", rod(0.016, [plate, armY - 0.55, sz - 0.01], [sx + 0.1, armY, sz - 0.01], 8));
      add("iron", wallBox(0, plate, sz - 0.01, 0.03, 0.7, 0.18), armY - 0.28);
      for (const x of [tip, sx + w / 2 - 0.1]) add("iron", rod(0.01, [x, armY, sz - 0.01], [x, signTop, sz - 0.01], 5));
      valveGallery(add, c, dy);
      // back plate half sunk in the brick, turned square to the wall
      const tilt = -Math.asin(1.35 / CHAMBER_R);
      const bx = leftWallX(1.35, sz) + Math.cos(tilt) * 0.05;
      bulkhead(add, [bx, 1.35 + Math.sin(tilt) * 0.05, c.sign - 1.6], 1, dy, tilt);
    } else {
      // gantry across the chamber over the weir
      const beamY = signTop + 0.1;
      // ends run into the brick at the bottom flange, where the walls are furthest apart
      const left = leftWallX(beamY - dy - 0.02, sz) - 0.02;
      const right = rightWallX(beamY - dy - 0.02, sz) + 0.02;
      add("iron", box([right - left, 0.16, 0.12], [(left + right) / 2, beamY + 0.08, sz - 0.01], 0.4));
      add("iron", box([right - left, 0.02, 0.22], [(left + right) / 2, beamY + 0.17, sz - 0.01], 0.4));
      add("iron", box([right - left, 0.02, 0.22], [(left + right) / 2, beamY - 0.01, sz - 0.01], 0.4));
      for (const x of [sx - w / 2 + 0.12, sx + w / 2 - 0.12]) add("iron", box([0.04, 0.08, 0.04], [x, signTop + 0.04, sz - 0.01]));
      // work lamp clamped under the beam, aimed at the weir
      const lampX = sx + w / 2 + 0.5;
      add("iron", rod(0.01, [lampX, beamY, sz - 0.01], [lampX, beamY - 0.18, sz - 0.12], 5));
      add("iron", placed(new CylinderGeometry(0.05, 0.09, 0.09, 12, 1, true), [lampX, beamY - 0.22, sz - 0.14]));
      add("glow", glowing(placed(new SphereGeometry(0.04, 10, 8), [lampX, beamY - 0.25, sz - 0.14]), () => 2.2, 1));
    }
  });

  // outfall: a grate across the bore, then a quay with a street lamp
  const gz = GRATE_Z + 0.05;
  const gdy = dyAt(gz);
  for (let x = -R + 0.1; x < R - 0.05; x += 0.2) {
    const bottom = x < -WALK_EDGE ? WALK_Y : WATER_Y - 0.4;
    const topY = Math.sqrt(R * R - x * x) - 0.03;
    if (topY > bottom + 0.05) add("iron", rod(0.014, [x, bottom, gz], [x, topY, gz], 6), gdy);
  }
  for (const y of [-0.95, -0.1, 0.8, 1.7]) {
    const half = Math.sqrt(R * R - y * y) - 0.03;
    const left = y < WALK_Y ? -WALK_EDGE : -half;
    add("iron", box([half - left, 0.06, 0.025], [(half + left) / 2, y, gz]), gdy);
  }
  for (let i = 0; i < 40; i++) {
    const a0 = -0.6 + ((Math.PI + 1.2) * i) / 40;
    const a1 = -0.6 + ((Math.PI + 1.2) * (i + 1)) / 40;
    const [x0, y0] = onWall(a0, R - 0.03);
    const [x1, y1] = onWall(a1, R - 0.03);
    add("iron", rod(0.03, [x0, y0, gz], [x1, y1, gz], 6), gdy);
  }

  add("stone", box([6, 0.6, 18], [-WALK_EDGE - 3, WALK_Y - 0.3, GRATE_Z - 9], 3), gdy);
  add("stone", box([40, 0.9, 6], [0, WALK_Y - 0.2, GRATE_Z - 21], 4), gdy);
  const [slx, sly, slz] = STREET_LAMP;
  const ground = WALK_Y + gdy;
  add("iron", rod(0.06, [slx - 0.55, ground, slz], [slx - 0.55, sly + 0.3, slz], 10));
  add("iron", rod(0.035, [slx - 0.55, sly + 0.3, slz], [slx, sly + 0.25, slz], 8));
  add("iron", placed(new CylinderGeometry(0.06, 0.2, 0.14, 12), [slx, sly + 0.16, slz]));
  add("glass", lampGlass(placed(new CylinderGeometry(0.17, 0.12, 0.08, 12), [slx, sly + 0.05, slz]), LAMPS));

  const out = {} as Record<Part, BufferGeometry>;
  for (const key of Object.keys(parts) as Part[]) {
    out[key] = mergeGeometries(parts[key].map((g) => (g.index ? g.toNonIndexed() : g)));
    for (const g of parts[key]) g.dispose();
  }
  return out;
}

type Add = (p: Part, g: BufferGeometry, dy?: number) => void;

// one extra light per chamber that shows off its piece of kit, handed along like the lamps
export const PROPS = chambers.map((c, i) => {
  const dy = dyAt(c.sign);
  if (i === 0) return { at: [HATCH.x + 0.05, WALK_Y + 1.3 + dy, HATCH.z] as V3, color: "#ffad66", power: 2.6, reach: 6 };
  if (i === 1) return { at: [-2.95, WALK_Y + 0.9 + dyAt(c.far), c.far + 1.1] as V3, color: "#6fb3a2", power: 2.4, reach: 5 };
  if (i === 2) return { at: [-2.75, 1.2 + dy, c.sign - 1.6] as V3, color: "#5fcfae", power: 3.4, reach: 7 };
  const { w, h } = signGrid(JUNCTIONS[i].label);
  const [sx, sy] = [JUNCTIONS[i].signX, JUNCTIONS[i].signY];
  return { at: [sx + w / 2 + 0.5, sy + h / 2 + dy - 0.1, c.sign - 0.4] as V3, color: "#5fcfae", power: 3.4, reach: 7 };
});

// water over a weir: a curved sheet from the lip down to the pool, v runs top to bottom
function spillSheet(x0: number, x1: number, top: number, bottom: number, z: number) {
  const cols = 12;
  const rows = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const drop = top - bottom;
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    // falls away from the lip, then straight down
    const y = top - drop * v;
    const out = Math.sqrt(v) * Math.min(0.35, drop * 0.45);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      pos.push(x0 + (x1 - x0) * u, y, z - out);
      uv.push(u * (x1 - x0), v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  // water speeding up over the last metre before the lip
  const run = pos.length / 3;
  for (let r = 0; r <= 1; r++) {
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      pos.push(x0 + (x1 - x0) * u, top + 0.014, z + WEIR_DEPTH + (1 - r) * 1.2);
      uv.push(u * (x1 - x0), -1 + r);
    }
  }
  for (let c = 0; c < cols; c++) {
    const a = run + c;
    const b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // foam where it lands
  const base = pos.length / 3;
  const fz = z - Math.min(0.35, drop * 0.45);
  for (let r = 0; r <= 1; r++) {
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      pos.push(x0 + (x1 - x0) * u, bottom + 0.01, fz - r * 1.1);
      uv.push(u * (x1 - x0), 1 + r);
    }
  }
  for (let c = 0; c < cols; c++) {
    const a = base + c;
    const b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// examples: a square access shaft up through the crown, a ladder into it and a little light coming down
function ladderShaft(add: Add, dy: number) {
  const { x, z, half } = HATCH;
  const crown = crownY(x, z);
  const top = crown + 1.6;
  // the vault slopes across the opening, so the walls and the frame follow it
  const vault = (px: number) => crownY(px, z);
  add("stone", shaftWalls(x, z, half, top, vault), dy);
  // daylight catching the shaft walls, brighter further up
  const lit = (_: number, y: number) => 0.03 + 0.12 * Math.min(1, Math.max(0, (y - crown) / 1.4));
  add("glow", glowing(shaftWalls(x, z, half - 0.01, top, vault), lit, 0), dy);
  add("void", box([half * 2 + 0.1, 0.02, half * 2 + 0.1], [x, top, z]), dy);
  // iron frame round the opening, sunk half into the brick
  const x0 = x - half;
  const x1 = x + half;
  for (const ez of [z - half, z + half]) {
    for (let i = 0; i < 4; i++) {
      const a = x0 + (half / 2) * i - (i === 0 ? 0.03 : 0);
      const b = x0 + (half / 2) * (i + 1) + (i === 3 ? 0.03 : 0);
      add("iron", rod(0.03, [a, vault(a) - 0.01, ez], [b, vault(b) - 0.01, ez], 6), dy);
    }
  }
  for (const ex of [x0, x1]) add("iron", rod(0.03, [ex, vault(ex) - 0.01, z - half - 0.03], [ex, vault(ex) - 0.01, z + half + 0.03], 6), dy);

  // ladder close to the shaft's left wall
  const lx = x0 + 0.15;
  const rung = 0.28;
  for (const s of [-0.2, 0.2]) {
    add("iron", rod(0.02, [lx, WALK_Y, z + s], [lx, top - 0.1, z + s], 8), dy);
    add("iron", placed(new CylinderGeometry(0.035, 0.04, 0.02, 10), [lx, WALK_Y + 0.01, z + s]), dy);
    // short stay into the shaft wall
    add("iron", box([lx - x0 + 0.02, 0.04, 0.012], [(lx + x0 - 0.02) / 2, crown + 0.8, z + s]), dy);
  }
  for (let y = WALK_Y + rung; y < top - 0.2; y += rung) add("iron", rod(0.013, [lx, y, z - 0.2], [lx, y, z + 0.2], 6), dy);

  // stays at two rung heights: a plate flush on the curved brick, a flat bar out level to each stile
  for (const k of [7, 10]) {
    const y = WALK_Y + k * rung;
    const a = Math.PI - Math.asin(y / CHAMBER_R);
    const wx = leftWallX(y, z);
    for (const s of [-0.2, 0.2]) {
      add("iron", wallBox(a, CHAMBER_R - 0.008, z + s, 0.022, 0.16, 0.1, CHAMBER_CX), dy);
      add("iron", box([lx - wx, 0.04, 0.012], [(lx + wx) / 2, y, z + s]), dy);
    }
  }

  // a cone of light from above and the patch it leaves on the walkway
  const cone = new CylinderGeometry(half * 0.85, 0.75, crown - WALK_Y - 0.02, 16, 1, true);
  const h = crown - WALK_Y;
  add("glow", glowing(placed(cone, [x, WALK_Y + h / 2, z]), (_, y) => (y > 0 ? 0.12 : 0), 0), dy);
  const pool = glowing(new CircleGeometry(0.85, 20), (px, py) => 0.06 * (1 - Math.hypot(px, py) / 0.85), 0);
  add("glow", placed(pool, [x + 0.05, WALK_Y + 0.008, z], -Math.PI / 2), dy);
}

// four walls facing in, each bottom edge running along the vault so they meet the brick
function shaftWalls(x: number, z: number, half: number, top: number, vault: (x: number) => number) {
  const corners: [number, number][] = [
    [x - half, z - half],
    [x + half, z - half],
    [x + half, z + half],
    [x - half, z + half],
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const n = 6;
  corners.forEach(([ax, az], w) => {
    const [bx, bz] = corners[(w + 1) % 4];
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const bottom = vault(px) - 0.04;
      pos.push(px, bottom, pz, px, top, pz);
      uv.push((t * half * 2) / 0.8, bottom / 0.8, (t * half * 2) / 0.8, top / 0.8);
    }
    for (let i = 0; i < n; i++) {
      const a = base + i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// files: bars across the culvert mouth, one bent out of line, and a sill stone
function culvertKit(add: Add, z: number, dy: number) {
  const { x0, x1, sill, spring } = CULVERT;
  for (let i = 1; i < 6; i++) {
    const x = x0 + ((x1 - x0) * i) / 6;
    const r = (x1 - x0) / 2;
    const cx = (x0 + x1) / 2;
    const topY = sill + spring + Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) - 0.02;
    if (i === 4) add("iron", rod(0.014, [x, sill, z - 0.1], [x + 0.14, topY - 0.25, z + 0.18], 6), dy);
    else add("iron", rod(0.014, [x, sill, z - 0.1], [x, topY, z - 0.1], 6), dy);
  }
  add("iron", box([x1 - x0, 0.04, 0.04], [(x0 + x1) / 2, sill + spring - 0.05, z - 0.1]), dy);
  add("stone", box([x1 - x0 + 0.3, 0.06, 0.5], [(x0 + x1) / 2, sill + 0.01, z + 0.2], 0.8), dy);
}

// stack: a row of valves on risers along the chamber's left wall, wheels facing the channel
function valveGallery(add: Add, c: { near: number; far: number; sign: number }, dy: number) {
  const x = -3.05;
  const zs = [c.sign + 0.2, c.sign - 1, c.sign - 2.2, c.sign - 3.4];
  const header = WALK_Y + 0.26;
  add("pipe", rod(0.07, [x, header, c.near - 0.4], [x, header, c.far + 0.4], 14), dy);
  zs.forEach((z, i) => {
    const wx = x + 0.32;
    const wy = WALK_Y + 1.02;
    add("pipe", rod(0.085, [x, header, z], [x, crownY(x, z) + 0.2, z], 14), dy);
    add("pipe", placed(new SphereGeometry(0.1, 12, 8), [x, header, z]), dy);
    // valve body, stem and wheel
    add("iron", box([0.22, 0.3, 0.26], [x + 0.06, wy, z], 0.5), dy);
    add("galv", rod(0.018, [x + 0.15, wy, z], [wx + 0.04, wy, z], 6), dy);
    const wheel = new TorusGeometry(0.24, 0.022, 6, 24).rotateY(Math.PI / 2);
    add("iron", placed(wheel, [wx, wy, z]), dy);
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI + i * 0.4;
      const dz = Math.cos(a) * 0.23;
      const dyy = Math.sin(a) * 0.23;
      add("iron", rod(0.01, [wx, wy - dyy, z - dz], [wx, wy + dyy, z + dz], 5), dy);
    }
    add("copper", placed(new CylinderGeometry(0.03, 0.03, 0.025, 10).rotateZ(Math.PI / 2), [wx + 0.02, wy, z]), dy);
    // tag plate on the riser
    add("galv", box([0.01, 0.07, 0.12], [x + 0.09, wy + 0.32, z], 0.3), dy);
  });
}
