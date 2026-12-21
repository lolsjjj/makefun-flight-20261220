// AURORA POST — built in-window 2026-12-20 by builder C (screens, input, audio & main loop).
// Unified flight input: keyboard axes, one-shot key presses, pointer-drag
// steering and wheel throttle, all normalised to the physics control shape.

const SCROLL_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown',
]);

function clampAxis(v) {
  return Math.max(-1, Math.min(1, v));
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set(); // codes currently held down
    this.pressQueue = new Set(); // codes pressed since last consumed
    this.wheelImpulse = 0; // accumulated wheel throttle, drained by axis()
    this.drag = null; // { id, startX, startY, dx, dy } while pointer is down
    this.destroyed = false;

    this.onKeyDown = (event) => {
      if (SCROLL_KEYS.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressQueue.add(event.code);
      this.keys.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };
    this.onBlur = () => {
      this.keys.clear();
      this.drag = null;
    };
    this.onPointerDown = (event) => {
      this.canvas.focus?.();
      this.canvas.setPointerCapture?.(event.pointerId);
      this.drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 };
    };
    this.onPointerMove = (event) => {
      if (!this.drag || event.pointerId !== this.drag.id) return;
      // ~180 px of drag is full deflection; pulling down pitches the nose up,
      // like hauling back on a stick.
      this.drag.dx = clampAxis((event.clientX - this.drag.startX) / 180);
      this.drag.dy = clampAxis((event.clientY - this.drag.startY) / 180);
    };
    this.onPointerUp = (event) => {
      if (this.drag && event.pointerId === this.drag.id) this.drag = null;
    };
    this.onWheel = (event) => {
      event.preventDefault();
      // Wheel up = more throttle. Normalise line/page deltas to pixels first.
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      this.wheelImpulse = clampAxis(this.wheelImpulse - (event.deltaY * scale) / 240);
    };
    this.onContextMenu = (event) => event.preventDefault();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  /** True exactly once per physical press of `code` (KeyboardEvent.code). */
  pressed(code) {
    if (!this.pressQueue.has(code)) return false;
    this.pressQueue.delete(code);
    return true;
  }

  /** Drop any queued presses, e.g. after a screen transition. */
  clearPresses() {
    this.pressQueue.clear();
  }

  /**
   * Current control axes for stepFlight:
   * pitch +1 = climb, bank +1 = roll right, throttleDelta is a rate
   * (per second) and brake is a held boolean.
   */
  axis() {
    const k = this.keys;
    let pitch = 0;
    let bank = 0;
    if (k.has('ArrowUp') || k.has('KeyW')) pitch += 1;
    if (k.has('ArrowDown') || k.has('KeyS')) pitch -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) bank += 1;
    if (k.has('ArrowLeft') || k.has('KeyA')) bank -= 1;

    if (this.drag) {
      bank += this.drag.dx;
      pitch += this.drag.dy; // drag down = pull back = climb
    }

    let throttleDelta = 0;
    if (k.has('KeyR')) throttleDelta += 0.55;
    if (k.has('KeyF')) throttleDelta -= 0.55;
    if (this.wheelImpulse !== 0) {
      // Drain the wheel as a brisk rate so a flick nudges the lever.
      throttleDelta += this.wheelImpulse * 2.2;
      this.wheelImpulse *= 0.55;
      if (Math.abs(this.wheelImpulse) < 0.01) this.wheelImpulse = 0;
    }

    // Gamepad, when present: left stick flies (pull back to climb), triggers
    // work the throttle, and either bumper brakes. Fully optional — any
    // failure here must never cost the keyboard pilot their axes.
    let padBrake = false;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = [...pads].find((p) => p && p.connected);
      if (pad) {
        const dead = (v) => (Math.abs(v) < 0.14 ? 0 : v);
        bank += dead(pad.axes[0] || 0);
        pitch += dead(pad.axes[1] || 0); // stick down (+y) = pull back = climb
        throttleDelta += ((pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0)) * 0.7;
        padBrake = Boolean(pad.buttons[4]?.pressed || pad.buttons[5]?.pressed);
      }
    } catch {
      /* no gamepad API in this browser; keyboard and pointer carry on */
    }

    return {
      pitch: clampAxis(pitch),
      bank: clampAxis(bank),
      throttleDelta,
      brake: k.has('Space') || padBrake,
    };
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.keys.clear();
    this.pressQueue.clear();
    this.drag = null;
  }
}
