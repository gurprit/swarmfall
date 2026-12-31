// One pointer owns the stick until release, cancellation or a screen change.
const radius = 36;
const deadZone = 8;
const tapTime = 350;

export class Joystick {
  x = 0;
  y = 0;
  private release?: () => void;

  reset() {
    this.release?.();
  }

  start(event: PointerEvent, stick: HTMLElement, tap?: () => void) {
    if (this.release) return;
    const { pointerId, clientX, clientY, timeStamp } = event;
    const owner = event.target as HTMLElement;
    const knob = stick.querySelector("i")!;
    const floating = stick.classList.contains("floating");
    let cx = clientX,
      cy = clientY;
    if (floating) {
      const bounds = stick.parentElement!.getBoundingClientRect();
      stick.style.left = clientX - bounds.left + "px";
      stick.style.top = clientY - bounds.top + "px";
      stick.hidden = false;
    } else {
      const bounds = stick.getBoundingClientRect();
      cx = bounds.left + bounds.width / 2;
      cy = bounds.top + bounds.height / 2;
    }

    // Capture on the original surface so crossing a button never triggers it.
    owner.setPointerCapture(pointerId);
    const controller = new AbortController();
    const { signal } = controller;
    this.release = () => {
      this.release = undefined;
      controller.abort();
      if (owner.hasPointerCapture(pointerId))
        owner.releasePointerCapture(pointerId);
      this.x = this.y = 0;
      knob.style.transform = "";
      stick.hidden = floating;
    };

    // Once the finger leaves the dead zone, even a return to center is a drag.
    let dragged = false;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const x = e.clientX - cx,
        y = e.clientY - cy;
      const distance = Math.hypot(x, y);
      if (distance > deadZone) dragged = true;
      // Ramp up from rest so crossing the dead zone doesn't jump to a jog.
      const speed = Math.min(1, (distance - deadZone) / (radius - deadZone));
      const scale = speed > 0 ? speed / distance : 0;
      this.x = x * scale;
      this.y = y * scale;
      knob.style.transform = `translate(${this.x * radius}px, ${this.y * radius}px)`;
    };
    const finish = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      this.reset();
      if (
        e.type === "pointerup" &&
        !dragged &&
        e.timeStamp - timeStamp < tapTime &&
        Math.hypot(e.clientX - cx, e.clientY - cy) <= deadZone
      )
        tap?.();
    };
    owner.addEventListener("pointermove", move, { signal });
    owner.addEventListener("pointerup", finish, { signal });
    owner.addEventListener("pointercancel", finish, { signal });
    owner.addEventListener("lostpointercapture", finish, { signal });
    if (!floating) move(event);
  }
}
