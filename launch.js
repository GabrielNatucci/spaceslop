import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { glow, mesh, rnd, PI } from "./world";

const { smoothstep, lerp } = T.MathUtils;
const tau = PI * 2;
const steel = 0x394560,
  dark = 0x192338,
  silver = 0xa2aec2,
  orange = 0xff6824;
const lit = (color) => new T.MeshBasicMaterial({ color });
const amber = lit(0xffb245),
  ice = lit(0x89ffff),
  white = lit(0xffefc9);

function buildBase(base) {
  // Batch the fixed scenery by material, keeping the lights and smoke separate.
  const batches = new Map();
  function add(g, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.applyMatrix4(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"))
        .setPosition(x, y, z),
    );
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push(g.index ? g.toNonIndexed() : g);
  }
  const box = (x, y, z, w, h, d, c, ry = 0, rz = 0) =>
    add(new T.BoxGeometry(w, h, d), c, x, y, z, 0, ry, rz);
  const cyl = (x, y, z, r, h, c, n = 12) =>
    add(new T.CylinderGeometry(r, r, h, n), c, x, y, z);
  const ring = (r, w, h, c, a = 0, b = tau) =>
    add(
      new T.RingGeometry(
        r,
        r + w,
        Math.max(3, Math.ceil((80 * b) / tau)),
        1,
        a,
        b,
      ),
      c,
      0,
      h,
      0,
      -PI / 2,
    );
  function beacon(x, y, z, mat, size = 1) {
    cyl(x, y, z, 0.1 * size, 0.24 * size, mat);
    glow(base, mat.color, 2.8 * size).position.set(x, y + 0.1, z);
  }
  // Basalt ridges and a rocky crater below the elevated runway.
  for (let j = 0; j < 3; j++) {
    const depth = 32 + j * 36;
    for (let i = 0; i < 42; i++) {
      const x = (i - 20) * depth * 0.11,
        z = -depth - rnd() * depth * 0.3;
      const height =
        (0.055 + rnd() * 0.18) *
        depth *
        Math.min(1, (Math.abs(x) / depth) * 2.2);
      const rock = new T.DodecahedronGeometry(1).scale(
        depth * 0.16,
        depth * 0.25 + height,
        depth * 0.16,
      );
      add(
        rock,
        [0x303456, 0x504b74, 0x776792][j],
        x,
        -depth * 0.25 - 3,
        z,
        0,
        rnd() * 5,
      );
    }
  }
  cyl(0, -13, 0, 120, 5, 0x373656, 48);
  cyl(0, -4.6, 0, 8.5, 9, steel, 32);
  cyl(0, -0.42, 0, 9, 0.72, dark, 48);
  cyl(0, -0.1, 0, 7.9, 0.2, steel, 64);
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    ring(3.6, 3.65, 0.01, i % 2 ? 0x49566b : 0x435168, a, 0.192);
    ring(4.65, 0.23, 0.028, i % 4 ? orange : white, a, 0.183);
    ring(5.1, 0.055, 0.03, white, a, 0.18);
    ring(7.35, 0.33, 0.02, i % 2 ? dark : orange, a, 0.18);
    if (i % 2 === 0) ring(6.85, 0.12, 0.035, ice, a, 0.09);
  }
  ring(3.4, 0.08, 0.025, silver);
  ring(2.75, 0.18, 0.025, orange);
  box(0, -0.65, -17, 10, 1, 30, dark);
  box(0, -0.17, -19, 8, 0.12, 24, steel);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = -8 - i * 3;
      box(s * 3.68, -0.09, z, 0.14, 0.02, 2.8, silver);
      box(s * 0.68, -0.09, z, 1.54, 0.04, 0.28, white, -s * 0.5);
      box(s * 4.5, 0, z, 0.84, 0.48, 1, dark);
      box(s * 4.5, 0.26, z, 0.64, 0.12, 0.76, ice);
      glow(base, 0x27cfff, 2.7, 0.8).position.set(s * 4.5, 0.41, z);
    }
    for (let i = 0; i < 3; i++) {
      box(s * 0.59, 0.04, -3.45 - i * 0.74, 1.35, 0.02, 0.21, white, -s * 0.47);
    }
    // Service decks, crates, railings and floodlight masts.
    box(s * 11, -0.74, -6, 10, 1, 15, steel);
    for (let i = 0; i < 6; i++) {
      const x = s * (7.4 + 1.6 * (i % 3)),
        z = -3 - Math.floor(i / 3) * 1.55;
      box(x, 0.42, z, 1.44, 1.34, 1.4, i % 3 ? orange : silver);
      for (const q of [-1, 1])
        box(x + q * 0.48, 0.42, z, 0.1, 1.39, 1.46, dark);
      box(x, 0.58, z + 0.71, 0.46, 0.18, 0.03, white);
    }
    for (let i = 0; i < 9; i++) {
      box(s * 6.38, 0.17, -4 - i, 0.08, 0.86, 0.08, orange);
    }
    box(s * 6.38, 0.63, -8, 0.09, 0.08, 8.1, orange);
    for (const z of [-1, -5]) {
      let x = s * (z === -1 ? 5.9 : 5.3);
      cyl(x, 0.32, z, 0.36, 0.65, dark);
      cyl(x, 0.83, z, 0.19, 0.72, orange);
      cyl(x, 0.9, z, 0.2, 0.12, white);
      beacon(x, 1.28, z, amber, 1.6);
    }
    const x = s * 8.7,
      z = -10;
    box(x, 0.54, z, 2.8, 1.6, 2.8, dark);
    const h = s === 1 ? 7.5 : 6;
    for (const q of [-1, 1]) {
      box(x + q * 0.8, h / 2, z, 0.24, h, 0.49, silver);
      box(x + q * 0.8, h * 0.72, z + 0.26, 0.25, 1.14, 0.04, orange);
    }
    for (let i = 0; i < h - 1; i++)
      box(x, i + 0.7, z, 1.84, 0.16, 0.23, steel, 0, i % 2 ? 0.56 : -0.56);
    box(x, h, z, 2.5, 0.92, 1, dark);
    for (let i = -1; i <= 1; i++)
      box(x + i * 0.75, h, z + 0.52, 0.61, 0.5, 0.1, white);
    glow(base, 0xffb456, 5, 0.7).position.set(x, h, z + 0.7);
    cyl(x + 0.64, h + 1.4, z, 0.07, 2.8, silver);
    beacon(x + 0.64, h + 2.85, z, amber);
    box(s * 13, 1, -10, 6, 3, 4, dark);
    for (let i = 0; i < 8; i++)
      box(
        s * (10.5 + i * 0.7),
        1.6,
        -7.98,
        0.5,
        0.5,
        0.04,
        i % 3 ? ice : steel,
      );
    box(s * 13, 2.54, -10, 6.32, 0.19, 4.36, silver);
  }
  // Radio telescope.
  cyl(-14, 3.9, -10, 0.46, 3.2, steel);
  const dish = new T.SphereGeometry(3.25, 16, 5, 0, tau, 0, 1.09);
  add(
    dish,
    new T.MeshStandardMaterial({
      color: 0xe7dcce,
      side: T.DoubleSide,
      flatShading: true,
    }),
    -12.2,
    8,
    -10,
    0,
    0,
    2.55,
  );
  for (const [material, pieces] of batches)
    mesh(base, mergeGeometries(pieces), material);
}

export function launchSite(scene) {
  const base = new T.Group();
  base.position.set(0, -42, 160);
  scene.add(base);
  buildBase(base);
  const shadow = mesh(
    base,
    new T.CircleGeometry(1, 40),
    new T.MeshBasicMaterial({
      color: 0x060b1a,
      transparent: true,
      opacity: 0.65,
    }),
    0,
    0.06,
    0.25,
  );
  shadow.rotation.x = -PI / 2;
  shadow.scale.set(2.9, 1.56, 1);
  const flare = new T.PointLight(0x3cefff, 0, 10);
  base.add(flare);
  flare.position.set(0, 1, 1.8);
  const mist = [];
  for (let i = 0; i < 44; i++) {
    const puff = glow(base, i % 4 ? 0xacebff : 0xffc47d, 1, 0);
    mist.push({
      puff,
      a: rnd() * tau,
      start: rnd() * 1.4,
      drift: 2 + rnd() * 4,
    });
  }
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(0.026, 0.026, 0.25),
    amber,
    120,
  );
  const particle = new T.Object3D();
  base.add(sparks);
  sparks.frustumCulled = false;
  const paths = Array.from({ length: sparks.count }, () => ({
    start: rnd(),
    vx: (rnd() - 0.5) * 10,
    vy: rnd() * 5,
    vz: rnd() * 7 + 4,
  }));
  let elapsed = 0;
  function update(dt, camera, craft, running, fov) {
    if (running) elapsed += dt;
    const t = elapsed,
      charge = smoothstep(t, 0, 0.85),
      lift = smoothstep(t, 0.55, 2.2),
      fly = smoothstep(t, 1.35, 4.8);
    const thrust = charge * (1 - smoothstep(t, 3.1, 4.8));
    const shake = thrust * (1 - fly) * 0.036;
    const altitude = 0.78 + lift * 3 + 38.22 * fly;
    // Integrate a constant acceleration, matching the cruise velocity at handoff.
    const travel = Math.min(4, Math.max(0, t - 0.8));
    const forward = 10 * travel * travel;
    const portrait = camera.aspect < 1;
    const depth = portrait ? 13 : 11.2;
    // The pad is fixed in world space. Ease into the normal chase camera.
    const tilt = lerp(-0.095, 0, lift) + 0.21 * thrust * lift;
    camera.rotation.set(tilt, 0, 0, "YXZ");
    craft.position.set(
      0,
      lerp(portrait ? -2.8 : -1.65, portrait ? -4 : -2.75, lift),
      -depth,
    );
    craft.rotation.set(-tilt + 0.36 * lift + 0.12 * thrust, 0, 0);
    camera.position.copy(base.position);
    camera.position.y += altitude + shake * Math.sin(73 * t);
    camera.position.x += shake * Math.sin(97 * t);
    camera.position.z -= forward;
    camera.position.sub(
      craft.position.clone().applyQuaternion(camera.quaternion),
    );
    camera.fov = fov + thrust * 10;
    camera.updateProjectionMatrix();
    shadow.material.opacity = 0.73 * (1 - lift);
    flare.intensity = 2 + charge * (1 - lift) * 23;
    mist.forEach(({ puff, a, start, drift }, i) => {
      const age = Math.max(0, t - start);
      puff.visible = age > 0 && age < 1.65;
      if (!puff.visible) return;
      puff.position.set(
        (i % 2 ? 1 : -1) * 1.28 + Math.cos(a) * age * drift,
        0.18 + age * 0.36,
        1.5 + age * (2 + Math.sin(a) * drift),
      );
      puff.scale.setScalar(1 + age * 4);
      puff.material.opacity = 0.39 * Math.sin(PI * Math.min(1, age / 1.65));
    });
    sparks.visible = t > 0 && t < 2.5;
    if (sparks.visible) {
      paths.forEach(({ start, vx, vy, vz }, i) => {
        const age = Math.max(0, t - start);
        const y = 0.3 + vy * age - 5 * age * age;
        particle.position.set(
          (i % 2 ? 1 : -1) * 1.28 + vx * age,
          y,
          1.5 + vz * age,
        );
        particle.scale.setScalar(age && y > 0 ? 1 : 0);
        particle.rotation.set(
          -Math.atan2(vy - 10 * age, vz),
          Math.atan2(vx, vz),
          0,
        );
        particle.updateMatrix();
        sparks.setMatrixAt(i, particle.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;
    }
    return {
      thrust,
      speed: 20 * travel,
      finished: t >= 4.8,
    };
  }
  return {
    update,
    restart() {
      elapsed = 0;
    },
  };
}
