import * as T from "three";
import { fadeNearby, mesh, glow, V, PI, rnd } from "./world";
const up = new V(0, 1, 0);
const names = [
  "Pólen",
  "Faísca",
  "Neve",
  "Cinza",
  "Véu",
  "Gota",
  "Ocre",
  "Lume",
];
const sites = [
  "Bosque dos Ecos",
  "Estação dos Anéis",
  "Arquivo Glacial",
  "Forja Antiga",
  "Farol Violeta",
  "Boias de Sonar",
  "Templo Solar",
  "Observatório Polar",
];

export function satellites(scene, planets) {
  return planets.map((parent, i) => {
    const r = 24 + i * 2,
      body = new T.Group();
    scene.add(body);
    const geo = new T.IcosahedronGeometry(r, 9),
      p = geo.attributes.position,
      colors = [];
    for (let j = 0; j < p.count; j += 3) {
      const c = new T.Color(parent.tint)
        .lerp(new T.Color(0xaaa8b8), 0.6)
        .multiplyScalar(0.48 + rnd() * 0.64);
      for (let k = 0; k < 3; k++) colors.push(...c.toArray());
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    mesh(
      body,
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    );
    const moon = {
      name: names[i],
      id: 8 + i,
      parent,
      r,
      body,
      pos: body.position,
      tint: parent.tint,
      gravity: 1.4 + i * 0.23,
      orbit(t) {
        const d = parent.r * (i === 1 || i === 4 ? 2.8 : 2.04) + r;
        const a =
          t * Math.sqrt((parent.gravity * parent.r ** 2) / d ** 3) * 0.25 +
          i * 2.4 +
          0.23;
        body.position
          .set(Math.cos(a), Math.sin(a) * 0.45, Math.sin(a) * 0.893)
          .multiplyScalar(d)
          .add(parent.pos);
      },
    };
    moon.orbit(0);
    parent.moon = moon;
    return moon;
  });
}

// Quadrupole tide plus two travelling waves. The hull samples the same sea as the mesh.
export function ocean(w) {
  const g = new T.SphereGeometry(1, 192, 112);
  const p = g.attributes.position,
    dirs = p.clone(),
    n = new V(),
    axis = new V();
  w.body.children[0].visible = false;
  const water = mesh(
    w.body,
    g,
    new T.MeshPhongMaterial({
      color: 0x008ba9,
      specular: 0xa3ffff,
      shininess: 26,
      flatShading: true,
      vertexColors: true,
    }),
  );
  const clock = { value: 0 };
  w.hull = new V(10000, 0, 0);
  w.course = new V();
  water.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      clock,
      hull: { value: w.hull },
      course: { value: w.course },
    });
    shader.vertexShader =
      "varying vec3 oceanPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n oceanPoint=position*156.;",
      );
    shader.fragmentShader =
      "varying vec3 oceanPoint; uniform float clock; uniform vec3 hull,course;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 p=oceanPoint;
      float ripples=sin(dot(p,vec3(1.7,2.,1.1))+clock*2.)+sin(dot(p,vec3(-1.,1.7,2.6))-clock*1.6)+sin(dot(p,vec3(.7,-1.2,2.3))+clock);
      vec3 delta=p-hull;
      float behind=-dot(delta,course);
      float spread=length(delta+behind*course);
      float wake=(1.-smoothstep(.3,1.4,abs(spread-1.-behind*.42)))*smoothstep(0.,1.,behind)*(1.-smoothstep(2.,13.,behind));
      outgoingLight+=vec3(.48,.88,1.)*(smoothstep(2.45,3.,ripples)*.55+wake*(.55+.16*ripples));
      #include <opaque_fragment>
    `,
      );
  };
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  g.setAttribute("color", colors);
  let time = 0;
  w.height = (v) =>
    1.7 * (3 * v.dot(axis) ** 2 - 1) +
    0.52 * Math.sin(38 * v.x + 26 * v.y + time * 1.9) +
    0.34 * Math.sin(51 * v.z - 19 * v.x - time * 2.5);
  return (t) => {
    clock.value = time = t;
    axis.copy(w.moon.pos).sub(w.pos).normalize();
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(dirs, i);
      const h = w.height(n);
      const crest = Math.max(0, h - 1.7 * (3 * n.dot(axis) ** 2 - 1));
      colors.setXYZ(i, 0.5, 0.54 + crest * 1.7, 0.75 + crest * 0.72);
      n.multiplyScalar(1 + h / w.r);
      p.setXYZ(i, n.x, n.y, n.z);
    }
    colors.needsUpdate = p.needsUpdate = true;
  };
}

export function expedition(scene, camera, craft, notify, play) {
  const normal = new V(),
    forward = new V(),
    right = new V(),
    point = new V(),
    origin = new V(),
    rotation = new T.Quaternion();
  const marks = [],
    relics = new Set();
  try {
    for (const id of JSON.parse(localStorage.getItem("relics") || "[]"))
      relics.add(id);
  } catch {}
  for (let i = 0; i < 3; i++) {
    const group = new T.Group();
    scene.add(group);
    group.visible = false;
    const color = [0x54ffff, 0xffb73d, 0xed85ff][i];
    const light = new T.MeshBasicMaterial({ color });
    mesh(group, new T.CylinderGeometry(1.8, 2.4, 2, 8), 0x293452, 0, 0, 0);
    for (const s of [-1, 1])
      mesh(group, new T.BoxGeometry(0.58, 6, 0.7), 0x58627e, s * 1.7, 2, 0);
    const ring = mesh(
      group,
      new T.TorusGeometry(1.65, 0.13, 6, 24),
      light,
      0,
      4,
      0,
    );
    mesh(group, new T.OctahedronGeometry(0.83), light, 0, 4, 0);
    glow(group, color, 10).position.y = 4;
    mesh(
      group,
      new T.CylinderGeometry(0.06, 0.26, 28, 6),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 }),
      0,
      16,
      0,
    );
    marks.push({ group, ring, dir: new V() });
  }
  // Each expedition gets a local landscape around the landing site.
  const pillars = new T.InstancedMesh(
    new T.CylinderGeometry(0.62, 1, 1, 5),
    new T.MeshStandardMaterial({ flatShading: true }),
    96,
  );
  const tips = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({ flatShading: true }),
    96,
  );
  tips.material.onBeforeCompile = pillars.material.onBeforeCompile = fadeNearby;
  scene.add(pillars, tips);
  pillars.visible = tips.visible = false;
  const item = new T.Object3D();
  function landmarks(w) {
    pillars.visible = tips.visible = true;
    const size = w.parent ? 0.45 : 1;
    const baseColor = new T.Color(w.tint);
    for (let i = 0; i < 96; i++) {
      const dir = normal
        .clone()
        .applyAxisAngle(right, -(rnd() * 2 + 0.05))
        .applyAxisAngle(normal, (i % 2 ? 1 : -1) * (0.24 + rnd() * 2.8));
      const h = (w.height ? 4 : 2 + rnd() ** 2 * 16) * size;
      const width = (0.6 + rnd() * 1.9) * size;
      item.quaternion.setFromUnitVectors(up, dir);
      item.position.copy(dir).multiplyScalar(w.r + h * 0.35);
      item.scale.set(width, h, width);
      item.updateMatrix();
      pillars.setMatrixAt(i, item.matrix);
      pillars.setColorAt(
        i,
        baseColor.clone().multiplyScalar(0.15 + rnd() * 0.4),
      );
      item.position.copy(dir).multiplyScalar(w.r + h * 0.85);
      item.scale.set(width * 0.7, width * (w.id === 6 ? 3 : 0.84), width * 0.7);
      item.updateMatrix();
      tips.setMatrixAt(i, item.matrix);
      tips.setColorAt(
        i,
        baseColor.clone().lerp(new T.Color(0xffffff), rnd() * 0.5),
      );
    }
    for (const group of [pillars, tips]) {
      group.instanceMatrix.needsUpdate = group.instanceColor.needsUpdate = true;
      group.computeBoundingSphere();
    }
  }
  let world = null,
    elapsed = 0,
    alt = 0,
    vertical = 0,
    look = 0,
    heading = 0;
  function leave() {
    pillars.visible = tips.visible = false;
    if (world?.hull) world.hull.set(10000, 0, 0);
    if (world && !world.parent) world.atmosphere.visible = true;
    world = null;
    for (const m of marks) m.group.visible = false;
    document.body.classList.remove("landed");
  }
  function land(w) {
    world = w;
    elapsed = alt = vertical = look = heading = 0;
    document.body.classList.add("landed");
    origin.copy(camera.position);
    rotation.copy(camera.quaternion);
    normal.copy(origin).sub(w.pos).normalize();
    camera.getWorldDirection(forward).projectOnPlane(normal);
    if (forward.lengthSq() < 0.001) forward.copy(up).projectOnPlane(normal);
    if (forward.lengthSq() < 0.001) forward.set(1, 0, 0);
    forward.normalize();
    right.crossVectors(forward, normal).normalize();
    landmarks(w);
    if (!w.parent) w.atmosphere.visible = false;
    marks.forEach((m, i) => {
      m.dir
        .copy(normal)
        .applyAxisAngle(right, -Math.min(0.78, 45 / w.r) * (i + 1))
        .applyAxisAngle(normal, [0, 0.25, -0.18][i]);
      m.group.quaternion.setFromUnitVectors(up, m.dir);
      m.group.visible = !relics.has(w.id * 3 + i);
    });
  }
  function update(dt, t, turn, tilt, speed) {
    elapsed += dt;
    const w = world;
    look = T.MathUtils.clamp(look + tilt, -0.18, 0.45);
    pillars.position.copy(w.pos);
    tips.position.copy(w.pos);
    forward.applyAxisAngle(normal, -turn);
    right.crossVectors(forward, normal).normalize();
    const angle = (-speed * dt) / w.r;
    normal.applyAxisAngle(right, angle).normalize();
    forward.crossVectors(normal, right).normalize();
    const height = w.height?.(normal) || 0;
    // A damped buoyancy spring tracks the displaced ocean surface.
    vertical += ((height - alt) * w.gravity * 2 - vertical * 5) * dt;
    alt += vertical * dt;
    if (w.height) alt = Math.max(alt, height - 0.16);
    point
      .copy(w.pos)
      .addScaledVector(normal, w.r + alt + (w.height ? 0.55 : 1.05));
    if (w.hull) {
      w.hull.copy(point).sub(w.pos);
      w.course.copy(forward).multiplyScalar(Math.min(1, speed / 8));
    }
    const pitch = (w.parent ? -0.39 : -0.26) - look;
    const back = camera.aspect < 1 ? 13 : 11;
    const offset = camera.aspect < 1 ? 3.6 : 2.24;
    const q = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(right, normal, forward.clone().negate()),
    );
    q.multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), pitch));
    const k = T.MathUtils.smoothstep(elapsed, 0, 1.65);
    camera.position
      .set(0, offset, back)
      .applyQuaternion(q)
      .add(point)
      .lerp(origin, 1 - k);
    camera.quaternion.copy(rotation).slerp(q, k);
    craft.position.set(0, -offset, -back);
    craft.rotation.set(
      -pitch + (w.height ? vertical * 0.045 : 0),
      0,
      T.MathUtils.damp(craft.rotation.z, -turn * 0.9, 6, dt),
    );
    let nearest = Infinity;
    marks.forEach(({ group, ring, dir }, i) => {
      if (!group.visible) return;
      group.position
        .copy(w.pos)
        .addScaledVector(dir, w.r + (w.height?.(dir) || 0));
      ring.rotation.y = t * 1.35;
      const d = w.r * normal.angleTo(dir);
      if (d < 5) {
        group.visible = false;
        relics.add(w.id * 3 + i);
        try {
          localStorage.setItem("relics", JSON.stringify([...relics]));
        } catch {}
        play(w.parent?.id ?? w.id);
        notify("Relíquia recuperada · " + w.name + " · " + count(w) + "/3");
      } else if (d < nearest) {
        nearest = d;
        heading = Math.atan2(dir.dot(right), dir.dot(forward));
      }
    });
    const guide =
      nearest === Infinity
        ? "Área concluída"
        : (Math.abs(heading) < Math.min(0.12, 4 / nearest)
            ? "↑"
            : heading > 0
              ? "→"
              : "←") +
          " Relíquia a " +
          Math.round(nearest) +
          " m";
    return (w.parent ? "Ruínas de " + w.name : sites[w.id]) + " · " + guide;
  }
  function count(w) {
    return [0, 1, 2].filter((i) => relics.has(w.id * 3 + i)).length;
  }
  return {
    land,
    leave,
    update,
    count,
    normal,
    get world() {
      return world;
    },
    get ready() {
      return elapsed >= 1.65;
    },
  };
}
