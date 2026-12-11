import * as T from "three";
import { mesh, glow, PI } from "./world";
export function ship(parent) {
  const ship = new T.Group();
  parent.add(ship);
  const cream = 0xffedd1,
    red = 0xff5415,
    black = 0x20293a,
    grey = 0x485267;
  const blue = new T.MeshBasicMaterial({ color: 0x63faff }),
    white = new T.MeshBasicMaterial({ color: 0xeaffff });
  const box = (x, y, z, w, h, d, c) =>
    mesh(ship, new T.BoxGeometry(w, h, d), c, x, y, z);
  function cyl(x, y, z, r, t, d, c, n = 10) {
    const o = mesh(ship, new T.CylinderGeometry(r, t, d, n), c, x, y, z);
    o.rotation.x = PI / 2;
    return o;
  }
  cyl(0, 0, -0.48, 0.56, 0.22, 3.1, cream, 8);
  cyl(0, 0, 0.82, 0.45, 0.57, 0.7, red, 8);
  cyl(0, 0, 1.19, 0.38, 0.4, 0.12, black, 8);
  cyl(0, 0, 1.26, 0.24, 0.26, 0.04, grey, 8);
  box(0, 0.45, -0.34, 0.68, 0.17, 1.55, black);
  const glass = mesh(
    ship,
    new T.SphereGeometry(1, 10, 8),
    new T.MeshStandardMaterial({
      color: 0x193951,
      metalness: 0.48,
      roughness: 0.21,
      flatShading: true,
    }),
    0,
    0.48,
    -0.43,
  );
  glass.scale.set(0.36, 0.35, 0.86);
  box(0, 0.57, 0.38, 0.53, 0.19, 0.41, cream);
  for (let i = 0; i < 4; i++)
    box(0, 0.48 - i * 0.067, 0.73 + i * 0.1, 0.4, 0.034, 0.09, black);
  const jets = [];
  for (const side of [-1, 1]) {
    function panel(coords, depth, col) {
      let shape = new T.Shape(
        coords.map(([x, z]) => new T.Vector2(x * side, z)),
      );
      let o = mesh(
        ship,
        new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
        col,
        0,
        depth / 2,
        0,
      );
      o.rotation.x = PI / 2;
      return o;
    }
    panel(
      [
        [0.26, -1.25],
        [2.85, 1.05],
        [2.88, 1.55],
        [0.28, 0.67],
      ],
      0.16,
      cream,
    );
    panel(
      [
        [0.34, -0.8],
        [2.8, 1.17],
        [2.8, 1.31],
        [0.3, -0.11],
      ],
      0.18,
      red,
    );
    panel(
      [
        [0.4, 0.32],
        [2.79, 1.36],
        [2.79, 1.58],
        [0.4, 0.84],
      ],
      0.13,
      grey,
    );
    let x = side * 1.28;
    box(x, 0.06, 0.38, 0.68, 0.53, 1.78, black);
    cyl(x, 0.1, 0.12, 0.437, 0.33, 1.76, cream, 8);
    cyl(x, 0.1, 0.65, 0.45, 0.44, 0.52, red, 8);
    cyl(x, 0.1, 1, 0.42, 0.45, 0.19, grey);
    cyl(x, 0.1, 1.24, 0.39, 0.34, 0.38, black);
    cyl(x, 0.1, 1.43, 0.38, 0.4, 0.11, cream);
    cyl(x, 0.1, 1.5, 0.32, 0.32, 0.05, black);
    cyl(x, 0.1, 1.54, 0.27, 0.27, 0.03, blue);
    cyl(x, 0.1, 1.565, 0.208, 0.21, 0.04, white);
    let light = glow(ship, 0x00dcff, 1.94, 0.92);
    light.position.set(x, 0.1, 1.7);
    let flame = cyl(x, 0.1, 1.6, 0.012, 0.21, 1, blue);
    flame.material = new T.MeshBasicMaterial({
      color: 0x3bdcff,
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    jets.push({ light, flame });
    box(x, 0.49, 0.29, 0.24, 0.08, 1.16, red);
    for (let j = 0; j < 4; j++)
      box(x, 0.55, 0.16 + j * 0.15, 0.18, 0.06, 0.07, grey);
    box(side * 2.73, 0.03, 1.19, 0.22, 0.27, 1.01, red);
    box(side * 2.73, 0.04, 1.71, 0.14, 0.09, 0.04, blue);
    const fin = box(side * 1.71, 0.45, 0.84, 0.12, 1.12, 0.6, red);
    fin.rotation.z = -side * 0.39;
    fin.rotation.x = 0.52;
    const tip = box(side * 1.91, 0.91, 1.12, 0.13, 0.16, 0.62, cream);
    tip.rotation.copy(fin.rotation);
    box(side * 0.7, 0.2, 0.65, 0.22, 0.18, 0.65, grey);
    box(side * 0.7, 0.3, 0.7, 0.12, 0.02, 0.29, blue);
  }
  return { ship, jets };
}
