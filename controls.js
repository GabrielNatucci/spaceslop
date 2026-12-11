import { MathUtils } from "three";

export function steering(view, hint, onSteer) {
  let pointer = null,
    pendingX = 0,
    pendingY = 0;
  let sensitivity = 100;
  try {
    sensitivity = MathUtils.clamp(
      Number(localStorage.getItem("sensitivity")) || 100,
      25,
      200,
    );
  } catch {}
  const locked = () => document.pointerLockElement === view;
  function reset() {
    pointer = null;
    pendingX = pendingY = 0;
  }
  function release() {
    reset();
    if (locked()) document.exitPointerLock();
  }
  function capture() {
    if (!locked() && view.requestPointerLock) {
      // Embeds may deny pointer lock. Dragging still works in that case.
      view.requestPointerLock()?.catch(() => {});
    }
  }
  document.addEventListener("pointerlockchange", () => {
    reset();
    hint.textContent = locked() ? "Esc libera o mouse" : "Clique para pilotar";
  });
  document.addEventListener("pointerlockerror", () => {
    hint.textContent = "Arraste para pilotar";
  });
  view.onpointerdown = (e) => {
    if (e.button !== 0 || document.querySelector("dialog").open) return;
    if (document.body.dataset.phase === "pad") {
      document.getElementById("depart").click();
      return;
    }
    if (document.body.dataset.phase !== "flight") return;
    onSteer();
    if (locked()) return;
    view.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType === "mouse") capture();
  };
  view.onlostpointercapture = (e) => {
    if (pointer?.id === e.pointerId) pointer = null;
  };
  function move(x, y, scale) {
    if (document.body.dataset.phase !== "flight" || !(x || y)) return;
    onSteer();
    pendingX += (x * scale * sensitivity) / 100;
    pendingY += (y * scale * sensitivity) / 100;
  }
  view.onmousemove = (e) => {
    if (locked()) move(e.movementX, e.movementY, 0.0026);
  };
  view.onpointermove = (e) => {
    if (!locked() && pointer?.id === e.pointerId) {
      move(
        e.clientX - pointer.x,
        e.clientY - pointer.y,
        e.pointerType === "mouse"
          ? 0.0026
          : 2.4 / Math.min(innerWidth, innerHeight),
      );
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }
  };
  return {
    release,
    reset,
    // Consume a fraction of the remaining angle, independent of frame rate.
    read(dt) {
      const fraction = 1 - Math.exp(-42 * dt);
      const x = pendingX * fraction,
        y = pendingY * fraction;
      pendingX -= x;
      pendingY -= y;
      return { x, y };
    },
    settings(dialog) {
      const label = document.createElement("label");
      label.innerHTML =
        'Sensibilidade <input type="range" min="25" max="200" step="5"><output></output>';
      const slider = label.querySelector("input"),
        value = label.querySelector("output");
      slider.value = sensitivity;
      value.textContent = sensitivity + "%";
      slider.oninput = () => {
        sensitivity = Number(slider.value);
        value.textContent = sensitivity + "%";
        try {
          localStorage.setItem("sensitivity", sensitivity);
        } catch {}
      };
      dialog.append(label);
    },
  };
}
