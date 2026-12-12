import * as T from "three";
import {
  createIcons,
  Radio,
  Orbit,
  Pause,
  ChevronsUp,
  ChevronsDown,
  Zap,
  Mouse,
  Volume2,
  VolumeX,
} from "lucide";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import { sky, planets, rocks, V, PI } from "./world";
import { launchSite } from "./launch";
import { steering } from "./controls";
import { satellites, ocean, expedition } from "./exploration";
import { ship } from "./ship";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog");
const renderer = new T.WebGLRenderer({ antialias: true });
$("view").append(renderer.domElement);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1, 0.12, 10000);
scene.add(camera);
const flightFov = () => (camera.aspect < 1 ? 82 : 60);
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = flightFov();
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
resize();
onresize = resize;
const bg = sky(scene),
  worlds = planets(scene);
const moons = satellites(scene, worlds),
  bodies = worlds.flatMap((w) => [w, w.moon]),
  sea = ocean(worlds[5]);
let time = 0,
  near = null,
  guide = "";
const drift = new V();
rocks(scene);
const base = launchSite(scene);
scene.add(new T.HemisphereLight(0xfff6ee, 0x939ffc, 1.52));
const sun = new T.DirectionalLight(0xffdfaf, 2.45);
sun.position.set(4, 6, 2);
scene.add(sun);
const { ship: craft, jets } = ship(camera);
const lamp = new T.DirectionalLight(0xffeee2, 1.25);
camera.add(lamp);
lamp.position.set(-4, 6, 3);
camera.add(lamp.target);
const dust = new Float32Array(180 * 6);
for (let i = 0; i < dust.length; i += 6) {
  dust[i] = dust[i + 3] = (Math.random() - 0.5) * 100;
  dust[i + 1] = dust[i + 4] = (Math.random() - 0.5) * 70;
  dust[i + 2] = -Math.random() * 95;
}
const trails = new T.LineSegments(
  new T.BufferGeometry(),
  new T.LineBasicMaterial({ color: 0xb2eaff, transparent: true, opacity: 0 }),
);
trails.geometry.setAttribute("position", new T.BufferAttribute(dust, 3));
trails.frustumCulled = false;
camera.add(trails);
let yaw = 0,
  pitch = 0,
  speed = 0,
  throttle = 0,
  turbo = 1,
  locked = false,
  target = null,
  keys = {};
const surface = expedition(scene, camera, craft, notify, playSignal);
function depart() {
  const w = surface.world,
    n = surface.normal;
  camera.position.copy(w.pos).addScaledVector(n, w.r + 50);
  yaw = Math.atan2(-n.x, -n.z);
  pitch = Math.asin(n.y);
  surface.leave();
  speed = throttle = 65;
  drift.setScalar(0);
}
function land(w) {
  target = null;
  speed = throttle = 0;
  drift.setScalar(0);
  controls.reset();
  surface.land(w);
}
function toggleLanding() {
  if (document.body.dataset.phase !== "flight") return;
  if (surface.world) depart();
  else if (near && distance(near) < 140) land(near);
}
$("land").onclick = toggleLanding;
const controls = steering($("view"), $("hint"), () => (target = null));
function launch() {
  if (document.body.dataset.phase !== "pad") return;
  document.body.dataset.phase = "ascent";
  note(165, 0);
  note(330, 0.22);
  note(660, 0.44);
}
$("depart").onclick = () => {
  launch();
  $("depart").blur();
};
function returnToBase() {
  clearTimeout(timer);
  $("notice").textContent = "";
  yaw = pitch = speed = throttle = 0;
  locked = false;
  turbo = 1;
  target = null;
  surface.leave();
  drift.setScalar(0);
  base.restart();
  document.body.dataset.phase = "pad";
  dialog.close();
}
const found = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem("aurora") || "[]"))
    found.add(id);
} catch {}
function save() {
  try {
    localStorage.setItem("aurora", JSON.stringify([...found]));
  } catch {}
}
const melodies = [
  [330, 440, 554],
  [660, 554, 495, 440],
  [247, 330, 370, 495],
  [220, 330, 220, 440],
  [554, 495, 440, 330, 440],
  [220, 330, 494, 659],
  [294, 370, 440, 587],
  [392, 494, 587, 784, 587, 440],
];
function playSignal(id) {
  const notes = id === -1 ? melodies.flat() : melodies[id];
  notes.forEach((f, i) => note(f, i * 0.27));
}
const distance = (w) => camera.position.distanceTo(w.pos) - w.r;
const fmt = (d) =>
  d < 1000
    ? Math.round(d) + " m"
    : (d / 1000).toFixed(1).replace(".", ",") + " km";
const counter = () =>
  ($("count").textContent = found.size + " / " + worlds.length);
counter();
for (const w of bodies) {
  w.label = document.createElement("div");
  w.label.innerHTML =
    '<div class="diamond"></div><div>' + w.name + "<small></small></div>";
  $("labels").append(w.label);
}
for (let i = 0; i < 20; i++) $("meter").append(document.createElement("b"));
for (let i = 0; i < 8; i++) $("bars").append(document.createElement("b"));
let audio,
  motor,
  muted = true;
function note(f, delay) {
  if (muted) return;
  const t = audio.currentTime + delay,
    o = audio.createOscillator(),
    gain = audio.createGain();
  o.frequency.value = f;
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
  o.connect(gain).connect(audio.destination);
  o.start(t);
  o.stop(t + 2);
}
function soundIcon() {
  $("sound").innerHTML =
    '<i data-lucide="' + (muted ? "volume-x" : "volume-2") + '"></i>';
  createIcons({
    icons: {
      Radio,
      Orbit,
      Pause,
      ChevronsUp,
      ChevronsDown,
      Zap,
      Mouse,
      Volume2,
      VolumeX,
    },
  });
}
soundIcon();
$("sound").onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    motor = audio.createGain();
    motor.gain.value = 0;
    motor.connect(audio.destination);
    for (let f of [53, 55, 81]) {
      let o = audio.createOscillator();
      o.frequency.value = f;
      o.connect(motor);
      o.start();
    }
  }
  muted = !muted;
  soundIcon();
  note(330, 0);
  note(495, 0.2);
};
let timer;
function notify(msg) {
  clearTimeout(timer);
  $("notice").innerHTML = msg;
  timer = setTimeout(() => ($("notice").textContent = ""), 6000);
}
function reset() {
  keys = {};
  controls.release();
}
function menu(map) {
  reset();
  if (motor) motor.gain.value = 0;
  dialog.innerHTML = map
    ? "<h1>MAPA ESTELAR</h1><p>Sistema Aurora · " +
      found.size +
      ' de 8 sinais</p>Escolha um destino para ativar o piloto automático. A 140 m, use L para pousar. Cada destino tem três relíquias.<div id="list"></div>'
    : "<h1>JOGO PAUSADO</h1><p>Explore o sistema Aurora e colete os oito sinais. Aproxime-se a 100 m de cada planeta para ouvir sua história.</p><p>W decola e acelera. Clique na cena e mova o mouse para pilotar. Esc libera o cursor. No celular, deslize o dedo. As setas também giram a nave. Use S para frear, Espaço para parar e Shift para o turbo. Tab abre o mapa. L pousa ou decola. Na superfície, acelere e siga as setas até as relíquias.</p>";
  if (map)
    for (const w of bodies) {
      const b = document.createElement("button");
      b.innerHTML =
        '<b style="color:#' +
        w.tint.toString(16) +
        '">●</b>' +
        (w.parent ? "↳ Lua " + w.name : w.name) +
        "<span>" +
        surface.count(w) +
        "/3 ◇ · " +
        (found.has(w.id) ? "✓ " : "") +
        fmt(distance(w)) +
        "</span>";
      b.onclick = () => {
        if (surface.world) depart();
        target = w;
        launch();
        dialog.close();
      };
      $("list").append(b);
      if (found.has(w.id)) {
        let p = document.createElement("small");
        p.textContent = w.story;
        $("list").append(p);
      }
    }
  if (map && found.size === worlds.length) {
    const replay = document.createElement("button");
    replay.textContent = "♫ Ouvir a canção de Aurora";
    replay.onclick = () => {
      if (muted) $("sound").click();
      playSignal(-1);
    };
    dialog.append(replay);
  }
  if (!map) {
    controls.settings(dialog);
    if (document.body.dataset.phase !== "pad") {
      const restart = document.createElement("button");
      restart.textContent = "Voltar à plataforma";
      restart.onclick = returnToBase;
      dialog.append(restart);
    }
  }
  const close = document.createElement("button");
  close.textContent = "Continuar";
  close.onclick = () => dialog.close();
  dialog.append(close);
  dialog.showModal();
}
$("log").onclick = $("map").onclick = () => menu(true);
$("pause").onclick = () => menu(false);
onkeydown = (e) => {
  if (["Tab", "Space", "ArrowUp", "ArrowDown"].includes(e.code))
    e.preventDefault();
  if (e.repeat) return;
  if (e.code === "Tab" || e.code === "KeyT") {
    dialog.open ? dialog.close() : menu(true);
    return;
  }
  if (dialog.open) return;
  if (e.code === "Escape" || e.code === "KeyP") {
    e.preventDefault();
    menu(false);
    return;
  }
  if (
    document.body.dataset.phase === "pad" &&
    ["KeyW", "Space", "Enter"].includes(e.code)
  ) {
    e.preventDefault();
    launch();
    return;
  }
  if (e.code === "KeyL") toggleLanding();
  if (e.code === "KeyM") $("sound").click();
  keys[e.code] = true;
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  reset();
  if (!dialog.open) menu(false);
};
for (const [id, key] of [
  ["gas", "KeyW"],
  ["brake", "KeyS"],
  ["boost", "ShiftLeft"],
]) {
  $(id).onpointerdown = (e) => {
    $(id).setPointerCapture(e.pointerId);
    keys[key] = true;
  };
  $(id).onlostpointercapture = () => (keys[key] = false);
}
const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp;
const radar = $("radar").getContext("2d");
function hud() {
  camera.updateMatrixWorld();
  let c = radar;
  c.clearRect(0, 0, 320, 320);
  c.save();
  c.translate(160, 160);
  c.lineWidth = 2;
  c.strokeStyle = "#fff2cb65";
  for (const r of [137, 91, 46]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    if (r === 137) {
      c.fillStyle = "#0616309c";
      c.fill();
    }
    c.stroke();
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(PI / 24);
    c.fillStyle = "#fff6deaa";
    c.fillRect(-1, 140, 2, i % 6 ? 5 : 13);
  }
  c.fillStyle = "#ff9837";
  c.beginPath();
  c.moveTo(0, -18);
  c.lineTo(12, 14);
  c.lineTo(0, 8);
  c.lineTo(-12, 14);
  c.fill();
  for (const w of bodies) {
    const local = camera.worldToLocal(w.pos.clone()),
      a = Math.atan2(local.x, -local.z),
      d = distance(w);
    let r = clamp(d / 12, 30, 125);
    if (w.parent && d > 520 && target !== w) {
      w.label.style.display = "none";
      continue;
    }
    c.fillStyle = "#" + w.tint.toString(16);
    c.beginPath();
    c.arc(Math.sin(a) * r, -Math.cos(a) * r, w === target ? 11 : 7, 0, 7);
    c.fill();
    const pos = w.pos.clone().project(camera),
      el = w.label;
    let x = ((1 + pos.x) * innerWidth) / 2,
      y = ((1 - pos.y) * innerHeight) / 2;
    el.style.display =
      local.z < 0 &&
      x > 12 &&
      x < innerWidth - 60 &&
      y > 75 &&
      y < innerHeight * 0.84
        ? "flex"
        : "none";
    el.className =
      "label " + (target === w ? "selected" : found.has(w.id) ? "done" : "");
    el.style.left = x + "px";
    el.style.top =
      (Math.abs(x - innerWidth / 2) < 35 && Math.abs(y - innerHeight / 2) < 30
        ? y - 52
        : y) + "px";
    el.querySelector("small").textContent = fmt(d);
  }
  c.restore();
  $("value").textContent = String(Math.round(speed)).padStart(3, "0");
  Array.from($("meter").children).forEach(
    (b, i) => (b.style.background = i < speed / 13 ? "#87f4ee" : ""),
  );
  Array.from($("bars").children).forEach(
    (b, i) => (b.style.opacity = i < turbo * 8 ? 1 : 0.2),
  );
  const site = surface.world;
  const canLand = near && distance(near) < 140;
  $("land").hidden = !site && !canLand;
  $("land").textContent = site ? "Decolar · L" : "Pousar · L";
  $("local").textContent = site
    ? guide
    : near && distance(near) < 280
      ? near.name +
        " · " +
        Math.max(0, Math.round(distance(near))) +
        " m · " +
        gravity(near).toFixed(1) +
        " m/s²"
      : "";
  $("auto").textContent = target
    ? "Piloto automático · " +
      target.name +
      (matchMedia("(pointer:coarse)").matches
        ? " · Toque para cancelar"
        : "  [S] Cancelar")
    : "";
}
function collect(w) {
  if (found.has(w.id)) return;
  found.add(w.id);
  save();
  counter();
  notify(
    "<b>" +
      (found.size === worlds.length
        ? "Todos os sinais coletados!"
        : "Sinal de " + w.name + " · " + found.size + "/" + worlds.length) +
      "</b><br>" +
      w.story,
  );
  playSignal(found.size === worlds.length ? -1 : w.id);
}
function gravity(w) {
  const radius = Math.max(w.r, camera.position.distanceTo(w.pos));
  return (
    w.gravity *
    (w.r / radius) ** 2 *
    (1 - T.MathUtils.smoothstep(radius - w.r, 180, 450))
  );
}
function update(dt, t) {
  const mouse = controls.read(dt);
  let dx =
    Number(!!(keys.KeyD || keys.ArrowRight)) -
    Number(!!(keys.KeyA || keys.ArrowLeft));
  let dy = Number(!!keys.ArrowDown) - Number(!!keys.ArrowUp);
  if (surface.world) {
    if (!surface.world.parent) collect(surface.world);
    const boost = keys.ShiftLeft || keys.ShiftRight;
    speed = damp(
      speed,
      surface.ready && keys.KeyW ? (boost ? 36 : 17) : 0,
      keys.KeyS || keys.Space ? 12 : 5,
      dt,
    );
    guide = surface.update(
      dt,
      t,
      dx * dt * 1.7 + mouse.x,
      dy * dt + mouse.y,
      speed,
    );
    return;
  }
  if (dx || dy || keys.KeyW || keys.KeyS || keys.Space) target = null;
  if (target) {
    let direction = target.pos.clone().sub(camera.position).normalize();
    // Steer around any intervening planet along the approach.
    for (const w of bodies) {
      if (w === target) continue;
      const toward = w.pos.clone().sub(camera.position),
        along = toward.dot(direction);
      if (along <= 0 || along > distance(target)) continue;
      const away = direction.clone().multiplyScalar(along).sub(toward);
      const clearance = w.r * 1.16 + 22;
      if (away.length() < clearance) {
        if (away.length() < 0.01) away.set(0, 1, 0);
        direction
          .multiplyScalar(along)
          .add(away.setLength(clearance - away.length()))
          .normalize();
      }
    }
    let diff = Math.atan2(-direction.x, -direction.z) - yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    dx = -clamp(diff * 2, -1, 1);
    dy = clamp((pitch - Math.asin(direction.y)) * 2, -1, 1);
    throttle =
      Math.abs(diff) + Math.abs(dy) < 0.22
        ? clamp((distance(target) - 65) * 1.6, 0, 195)
        : 0;
    if (distance(target) < 72) {
      target = null;
      throttle = 0;
    }
  } else
    throttle = keys.Space
      ? 0
      : clamp(throttle + dt * (keys.KeyW ? 64 : keys.KeyS ? -110 : 0), 0, 110);
  yaw -= dx * dt * 1.52 + mouse.x;
  pitch = clamp(pitch - dy * dt * 1.28 - mouse.y, -1.56, 1.56);
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  let boost = (keys.ShiftLeft || keys.ShiftRight) && !locked && !target;
  turbo = clamp(turbo + dt * (boost ? -0.25 : 0.13), 0, 1);
  if (!turbo) locked = true;
  if (turbo > 0.3) locked = false;
  speed = damp(speed, boost ? 260 : throttle, keys.Space ? 10 : 4, dt);
  // Flight assist damps accumulated gravitational velocity. Braking holds position.
  drift.multiplyScalar(Math.exp(-dt * 0.65));
  if (target || keys.Space) drift.setScalar(0);
  else
    for (const w of bodies) {
      const g = gravity(w);
      if (g)
        drift.addScaledVector(
          w.pos.clone().sub(camera.position).normalize(),
          g * dt,
        );
    }
  camera.position.addScaledVector(drift, dt);
  camera.translateZ(-speed * dt);
  near = target || bodies.reduce((a, b) => (distance(a) < distance(b) ? a : b));
  for (const w of bodies) {
    let d = distance(w);
    if (!w.parent && d < 100 && !found.has(w.id)) {
      collect(w);
    }
    if (d < Math.max(17, w.r * 0.16 + 9)) {
      if (target && w !== target) {
        camera.position
          .sub(w.pos)
          .setLength(w.r + Math.max(18, w.r * 0.16 + 10))
          .add(w.pos);
      } else {
        land(w);
        return;
      }
    }
  }
  dx = clamp(dx + mouse.x / Math.max(0.001, dt * 2), -1, 1);
  dy = clamp(dy + mouse.y / Math.max(0.001, dt * 2), -1, 1);
  craft.position.set(
    0,
    camera.aspect < 1 ? -4 : -2.75 + 0.038 * Math.sin(t * 1.6),
    camera.aspect < 1 ? -13 : -11.2,
  );
  craft.rotation.set(
    damp(craft.rotation.x, 0.36 + dy * 0.13, 10, dt),
    damp(craft.rotation.y, -dx * 0.14, 10, dt),
    damp(craft.rotation.z, -dx * 0.52, 5, dt),
  );
}
function effects(dt, t, thrust) {
  trails.material.opacity = Math.min(0.64, speed / 400 + thrust * 0.32);
  for (let i = 2; i < dust.length; i += 6) {
    dust[i] += dt * speed * 0.6;
    if (dust[i] > 0) dust[i] -= 95;
    dust[i + 3] = dust[i] - 0.1 - speed ** 2 * 0.00008 - thrust * 3;
  }
  trails.geometry.attributes.position.needsUpdate = true;
  bg.position.copy(camera.position);
  for (const { flame, light } of jets) {
    let len =
      (document.body.dataset.phase === "pad" ? 0.08 : 0.68) +
      speed * 0.011 +
      thrust * (2.25 + 0.24 * Math.sin(t * 53));
    flame.scale.y = len;
    flame.position.z = 1.6 + len * 0.5;
    light.scale.setScalar(1.94 + thrust * 3);
    light.material.opacity = 0.8 + Math.sin(t * 27) * 0.08;
  }
  if (motor)
    motor.gain.value = muted ? 0 : 0.012 + speed * 0.00022 + thrust * 0.065;
  if (document.body.dataset.phase !== "pad") hud();
}
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.08, (now - last) * 0.001);
  last = now;
  if (!dialog.open) {
    time += dt;
    for (const moon of moons) moon.orbit(time);
    if (distance(worlds[5]) < 950 || surface.world === worlds[5] || time === dt)
      sea(time);
    let thrust = 0;
    if (document.body.dataset.phase === "flight") {
      update(dt, time);
    } else {
      const frame = base.update(
        dt,
        camera,
        craft,
        document.body.dataset.phase === "ascent",
        flightFov(),
      );
      speed = frame.speed;
      thrust = frame.thrust;
      if (frame.finished) {
        document.body.dataset.phase = "flight";
        throttle = speed;
        controls.reset();
      }
    }
    effects(dt, time, thrust);
    renderer.render(scene, camera);
  }
});
