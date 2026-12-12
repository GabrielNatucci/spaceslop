import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const V = T.Vector3,
  PI = Math.PI;
let seed = 902;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(
    g,
    m.isMaterial
      ? m
      : new T.MeshStandardMaterial({ color: m, flatShading: true }),
  );
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
const table = Float32Array.from({ length: 65536 }, rnd);
function noise(x, y) {
  let i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j;
  a *= a * (3 - 2 * a);
  b *= b * (3 - 2 * b);
  let k = (i + j * 317) & 65535;
  return (
    (table[k] * (1 - a) + table[(k + 1) & 65535] * a) * (1 - b) +
    (table[(k + 317) & 65535] * (1 - a) + table[(k + 318) & 65535] * a) * b
  );
}
function texture(stops) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, col] of stops) g.addColorStop(t, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}
const soft = texture([
  [0, "white"],
  [0.15, "#ffffff99"],
  [0.4, "#ffffff35"],
  [1, "#ffffff00"],
]);
export function glow(parent, color, size, opacity = 1, map = soft) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  parent.add(o);
  o.scale.setScalar(size);
  return o;
}
export function sky(scene) {
  const sky = new T.Group();
  scene.add(sky);
  const c = document.createElement("canvas"),
    w = (c.width = 3072),
    h = (c.height = 1536),
    ctx = c.getContext("2d");
  let img = ctx.createImageData(w, h),
    d = img.data;
  for (let x = 0; x < w; x++) {
    let a = (x / w) * PI * 2;
    for (let y = 0; y < h; y++) {
      let u = x / 145,
        v = y / 145;
      let f =
        noise(u * 2, v * 2) * 0.44 +
        noise(u * 5, v * 5) * 0.26 +
        noise(u * 11, v * 11) * 0.16 +
        noise(u * 26, v * 26) * 0.09 +
        noise(u * 65, v * 65) * 0.05;
      let b =
        (y - h * 0.45) / h +
        0.18 * Math.sin(a * 2 + 0.7) +
        0.1 * (noise(u, v) - 0.5);
      let cloud = Math.exp(-Math.abs(b) * 19) * Math.pow(f * 1.67, 3.6),
        haze = Math.exp(-Math.abs(b) * 7);
      let pink = noise(u * 0.92, v * 0.8),
        i = (y * w + x) * 4;
      d[i] = 4 + haze * 9 + cloud * (24 + 110 * pink ** 2);
      d[i + 1] = 9 + 14 * haze + cloud * (21 + 20 * (1 - pink));
      d[i + 2] = 25 + 32 * haze + cloud * (75 + 38 * pink);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 2600; i++) {
    let x = rnd() * w,
      y = rnd() * h,
      r = 0.25 + rnd() ** 6 * 0.5;
    ctx.fillStyle = ["#fff1cf", "#c1dfff", "#fff", "#b4caff"][i % 4];
    ctx.globalAlpha = 0.25 + rnd() * 0.75;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    if (i % 30 === 0) {
      ctx.fillRect(x - 3, y - 0.35, 6, 0.7);
      ctx.fillRect(x - 0.35, y - 4, 0.7, 8);
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  mesh(
    sky,
    new T.SphereGeometry(8500, 64, 32),
    new T.MeshBasicMaterial({ side: T.BackSide, map: tex }),
  );
  const stars = [];
  for (let i = 0; i < 30000; i++) {
    const a = rnd() * 2 * PI,
      b = Math.acos(2 * rnd() - 1);
    stars.push(
      7100 * Math.sin(b) * Math.cos(a),
      7100 * Math.cos(b),
      7100 * Math.sin(b) * Math.sin(a),
    );
  }
  for (let i = 0; i < 3; i++) {
    let g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(stars.slice(i * 30000, (i + 1) * 30000), 3),
    );
    sky.add(
      new T.Points(
        g,
        new T.PointsMaterial({
          size: [1, 1.4, 2.3][i],
          sizeAttenuation: false,
          color: [0xa1caff, 0xf4e8db, 0xffead7][i],
          opacity: [0.4, 0.6, 0.78][i],
          transparent: true,
          map: i === 2 ? soft : null,
          depthWrite: false,
        }),
      ),
    );
  }
  const sun = new T.Group();
  sky.add(sun);
  sun.position.set(1800, 780, -6600);
  mesh(
    sun,
    new T.SphereGeometry(122, 40, 20),
    new T.MeshBasicMaterial({ color: 0xfffce1 }),
  );
  glow(sun, 0xff702c, 4400, 0.65);
  glow(sun, 0xffba68, 1700);
  glow(sun, 0xffebb4, 630);
  glow(sun, 0xffbc79, 2000, 0.65).scale.y = 44;
  return sky;
}
const worlds = [
  [
    "Verdália",
    -471,
    78,
    -760,
    208,
    0x58ecff,
    "O vento nas copas repete três notas. Alguém deixou uma flauta ligada à antena.",
  ],
  [
    "Âmbar",
    640,
    160,
    -1100,
    198,
    0xffab64,
    "Os anéis guardam ecos de uma tripulação cantando em coro.",
  ],
  [
    "Nimbo",
    -212,
    76,
    -1430,
    84,
    0xb7bffa,
    "Sob o gelo, um rádio ainda transmite o som da chuva.",
  ],
  [
    "Brasa",
    850,
    -190,
    510,
    164,
    0xff7043,
    "Entre as fissuras, um velho motor marca o compasso.",
  ],
  [
    "Íris",
    -790,
    270,
    850,
    184,
    0xd787ff,
    "Um farol solitário toca o último acorde. A mensagem é para quem sente saudade de casa.",
  ],
  [
    "Maré",
    -1450,
    -280,
    -260,
    156,
    0x3befff,
    "Um sonar acompanha a lua. Cada onda repete o último pulso.",
  ],
  [
    "Citrino",
    1580,
    420,
    -190,
    142,
    0xffdc65,
    "As dunas cantam quando a sombra da lua passa.",
  ],
  [
    "Boreal",
    -160,
    570,
    1440,
    177,
    0x66ffc9,
    "No polo, uma aurora desenha as coordenadas da Base Aurora.",
  ],
];
export function planets(scene) {
  return worlds.map(([name, x, y, z, r, tint, story], id) => {
    const body = new T.Group();
    scene.add(body);
    body.position.set(x, y, z);
    body.scale.setScalar(r);
    const g = new T.IcosahedronGeometry(1, id === 0 ? 44 : 26),
      p = g.attributes.position,
      cols = [];
    const trees = [],
      peaks = [];
    for (let i = 0; i < p.count; i += 3) {
      let center = new V(),
        vs = [];
      for (let j = i; j < i + 3; j++) {
        let v = new V().fromBufferAttribute(p, j);
        center.add(v);
        vs.push(v);
      }
      center.normalize();
      const { x: a, y: b, z: c } = center;
      let f =
        noise(a * 3 + c * 1.3 + 12, b * 3 - c * 2) * 0.68 +
        noise(a * 9 + c * 5, b * 9 - c * 4) * 0.32;
      let col;
      if (id === 0) {
        let h = f + Math.abs(b) * 0.1;
        col =
          h > 0.73
            ? 0x244c48
            : h > 0.62
              ? 0x36845b
              : h > 0.55
                ? 0x79ae65
                : h > 0.52
                  ? 0xf2cf8c
                  : h > 0.46
                    ? 0x25c4c1
                    : h > 0.39
                      ? 0x119da9
                      : 0x126897;
        if (h > 0.57 && rnd() < 0.1) trees.push(center);
        if (h > 0.69 && rnd() < 0.07) peaks.push(center);
        if (Math.abs(b) > 0.87 + f * 0.1) col = 0xe7fcff;
      } else if (id === 1 || id === 4) {
        const bands =
          id === 1
            ? [0xffdda1, 0xffb669, 0xef8a54, 0xd56341, 0xffbc81, 0xf59058]
            : [0x663ab2, 0x885add, 0xd493ec, 0xaa66dd];
        col = bands[Math.floor(22 + b * 10 + f * 0.86) % bands.length];
      } else if (id >= 5) {
        col = [
          [0x05396d, 0x007eaa, 0x14cdd0],
          [0xb24723, 0xff9745, 0xffdb75],
          [0x165477, 0x30bc95, 0xc2ffed],
        ][id - 5][f > 0.59 ? 2 : f > 0.4 ? 1 : 0];
      } else
        col =
          id === 2
            ? f > 0.59
              ? 0x686688
              : f > 0.4
                ? 0xa3abc8
                : 0xe2e5f4
            : f > 0.58
              ? 0x602f37
              : f > 0.4
                ? 0xaa4834
                : 0xff9e36;
      const color = new T.Color(col).multiplyScalar(0.86 + rnd() * 0.22);
      for (const v of vs) cols.push(...color.toArray());
    }
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    mesh(
      body,
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 1,
      }),
    );
    const up = new V(0, 1, 0);
    function place(v, geo, col, h) {
      const o = mesh(body, geo, col);
      o.position.copy(v).multiplyScalar(h);
      o.quaternion.setFromUnitVectors(up, v);
      return o;
    }
    if (!id) {
      for (const v of trees) {
        let s = 0.018 + rnd() * 0.04;
        place(v, new T.ConeGeometry(s * 0.32, s, 5), 0x125145, 1 + s * 0.36);
      }
      for (const v of peaks) {
        let s = 0.05 + rnd() * 0.1;
        place(v, new T.ConeGeometry(s * 0.64, s, 6), 0x63707a, 1 + s * 0.4);
        place(
          v,
          new T.ConeGeometry(s * 0.29, s * 0.44, 6),
          0xfff8e6,
          1 + s * 0.69,
        );
      }
      for (let i = 0; i < 56; i++) {
        let v = new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
        let o = place(v, new T.DodecahedronGeometry(1), 0xf5ffff, 1.065);
        o.scale.set(0.035 + rnd() * 0.13, 0.012, 0.036);
        o.quaternion.setFromUnitVectors(new V(0, 0, 1), v);
        o.scale.set(o.scale.x, 0.032, 0.014);
      }
    }
    if (id === 0) {
      const details = body.children.slice(1);
      for (const color of new Set(
        details.map((o) => o.material.color.getHex()),
      )) {
        const pieces = details.filter(
          (o) => o.material.color.getHex() === color,
        );
        const geo = mergeGeometries(
          pieces.map((o) => {
            o.updateMatrix();
            body.remove(o);
            return o.geometry.applyMatrix4(o.matrix);
          }),
        );
        const detail = mesh(body, geo, color);
        detail.material.onBeforeCompile = fadeNearby;
      }
    }
    if (id === 1 || id === 4) {
      body.rotation.z = 0.34;
      body.rotation.x = 0.16;
      let start = 1.22;
      for (let i = 0; i < 26; i++) {
        let width = 0.01 + rnd() * 0.065;
        let ring = mesh(
          body,
          new T.RingGeometry(start, start + width, 128),
          new T.MeshBasicMaterial({
            side: T.DoubleSide,
            color: [0xffd5a2, 0xffae78, 0xdf947a, 0xffecd0][i % 4],
            transparent: true,
            opacity: 0.32 + rnd() * 0.58,
          }),
        );
        ring.rotation.x = PI / 2;
        start += width + (i === 15 ? 0.09 : 0.004);
      }
    }
    const atmosphere = mesh(
      body,
      new T.SphereGeometry(1.018, 64, 32),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: { value: new T.Color(tint) } },
        vertexShader:
          "varying vec3 n,v; void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-p.xyz;gl_Position=projectionMatrix*p;}",
        fragmentShader:
          "varying vec3 n,v;uniform vec3 t;void main(){gl_FragColor=vec4(t,pow(1.-max(0.,dot(normalize(n),normalize(v))),2.)*.97);}",
      }),
    );
    glow(body, tint, 3.8, 0.65);
    return {
      body,
      name,
      r,
      tint,
      story,
      id,
      pos: body.position,
      atmosphere,
      gravity: [10, 15, 4, 9, 12, 8, 7, 11][id],
    };
  });
}
export function rocks(scene) {
  const g = new T.DodecahedronGeometry(1, 0);
  const field = new T.InstancedMesh(
    g,
    new T.MeshStandardMaterial({ flatShading: true, color: 0x847989 }),
    480,
  );
  const o = new T.Object3D();
  for (let i = 0; i < 480; i++) {
    let a = rnd() * PI * 2,
      d = 290 + rnd() * 570,
      s = 1 + rnd() ** 4 * 24;
    o.position.set(
      Math.sin(a) * d,
      (rnd() - 0.76) * 170 - 140 + Math.sin(a * 2) * 80,
      Math.cos(a) * d,
    );
    o.scale.set(s, s * (0.52 + rnd() * 0.6), s * 0.86);
    o.rotation.set(a, i, i * 3);
    o.updateMatrix();
    field.setMatrixAt(i, o.matrix);
  }
  scene.add(field);
}

// Keep the chase camera clear of nearby scenery.
export function fadeNearby(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <clipping_planes_fragment>",
    `#include <clipping_planes_fragment>
 if (length(vViewPosition)<15.0) discard;`,
  );
}
