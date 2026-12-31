import type { Point, Tower } from "./game";

export type Projected = Point & { scale: number };

// North stays up. The player's feet are the reference point for perspective.
// "depth" is the distance south of the player at which the plane meets the eye.
export class Perspective {
  width = 0;
  height = 0;
  horizon = 0;
  center = 0;
  depth = 1;
  zoom = 1;
  x = 0;
  y = 0;
  readonly tilt = 0.62;

  follow(width: number, height: number, x: number, y: number, shake = 0) {
    this.width = width;
    this.height = height;
    this.x = x;
    this.y = y;
    this.center = width / 2 + shake;
    this.horizon = Math.round(height * 0.235);
    this.zoom = Math.max(0.74, Math.min(1.55, width / 540, height / 510));
    this.depth = (height * 0.59 - this.horizon) / (this.tilt * this.zoom);
  }

  scaleAt(y: number) {
    return (this.zoom * this.depth) / (this.depth + this.y - y);
  }

  project(x: number, y: number, lift = 0): Projected {
    const scale = this.scaleAt(y);
    return {
      x: this.center + (x - this.x) * scale,
      y: this.horizon + (this.depth * this.tilt - lift) * scale,
      scale,
    };
  }

  // On a horizontal line, world Y and scale are both constant.
  rowScale(sy: number) {
    return (sy - this.horizon) / (this.depth * this.tilt);
  }
  rowY(scale: number) {
    return this.y + this.depth * (1 - this.zoom / scale);
  }
  unproject(sx: number, sy: number) {
    if (sy <= this.horizon) return;
    const scale = this.rowScale(sy);
    return { x: this.x + (sx - this.center) / scale, y: this.rowY(scale) };
  }

  // No sprite beyond this near clipping plane is drawn or selectable.
  inFront(p: Projected) {
    return p.scale > 0 && p.scale < this.zoom * 5;
  }

  // Pick the foremost visible tower, including its elevated body and base.
  towerAt(towers: Tower[], sx: number, sy: number) {
    let found: Tower | undefined;
    for (const t of towers) {
      const p = this.project(t.x, t.y);
      if (!this.inFront(p) || (found && t.y < found.y)) continue;
      const pad = Math.max(12, 28 * p.scale);
      if (
        Math.abs(sx - p.x) <= pad &&
        sy >= p.y - Math.max(22, (52 + 4 * t.l) * p.scale) &&
        sy <= p.y + pad * 0.45
      )
        found = t;
    }
    return found;
  }

  get map() {
    // Fit the map beside the compact HUD and above the touch joystick.
    const besideHud =
      this.width >= 860 || (this.height <= 530 && this.width >= 540);
    const size = Math.min(
      122,
      this.width * 0.17,
      this.height * 0.24,
      besideHud ? this.width / 2 - 225 : Infinity,
    );
    return { size, x: this.width - size - 6, y: besideHud ? 8 : 75 };
  }
}
