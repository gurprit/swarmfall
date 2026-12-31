// Short, seekable strokes. All positions are local to the weapon or projectile.
// Keep the bright silhouette shorter than the fragments that show its direction.
const { cos, sin, round, PI } = Math;
type Pen = CanvasRenderingContext2D;

function pixel(c: Pen, x: number, y: number, size: number, ink: string) {
  c.fillStyle = ink;
  c.fillRect(
    round(x / 2) * 2 - size / 2,
    round(y / 2) * 2 - size / 2,
    size,
    size,
  );
}

function glint(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.fillRect(round(x) - 1, round(y) - r, 2, 2 * r);
  c.fillRect(round(x) - r, round(y) - 1, 2 * r, 2);
  pixel(c, x, y, 3, "#fffbe4");
}

// Negative time anticipates the next attack during its cooldown. Zero is the
// simulation hit, even for the first strike or a skipped animation frame.
export function sword(
  c: Pen,
  t: number,
  aim: number,
  reverse: boolean,
  detail: boolean,
) {
  const sign = reverse ? -1 : 1;
  const sweep =
    aim + sign * (t < 0 ? -1.04 + t * 0.35 : 1.28 * (1 - (1 - t) ** 4));
  if (detail && t >= 0 && t < 0.86) {
    const head = sweep - sign * Math.max(0, t - 0.52);
    c.globalAlpha *= Math.min(1, (0.86 - t) * 2);
    // Sweep around the grip. The bright leading edge narrows to a broken tail.
    for (let j = 42; j >= 0; j--) {
      const u = j / 42;
      if (t > 0.42 && j % 9 < (t - 0.42) * 12) continue;
      const a = head - sign * u * (1.26 + Math.min(t * 2, 0.95));
      const r = 45 + 4 * sin(u * PI);
      const w = round(1 + 5 * (1 - u));
      pixel(c, cos(a) * r, sin(a) * r, w * 2 + 2, "#3c61ad");
      pixel(c, cos(a) * (r + 1), sin(a) * (r + 1), w * 2, "#38ecd7");
      if (j < 32) pixel(c, cos(a) * (r + 3), sin(a) * (r + 3), w, "#fffee0");
    }
    for (let j = 0; j < 11; j++) {
      const a = aim + sign * (j * 0.22 - 1.15);
      const r = 48 + t * (9 + ((j * 17) % 25));
      if (t > 0.12 + (j % 4) * 0.04)
        glint(
          c,
          r * cos(a),
          r * sin(a) + t * t * 15,
          j % 2 ? 2 : 4,
          j % 3 ? "#94fff8" : "#ffca5a",
        );
    }
  }
  c.rotate(sweep);
  c.globalAlpha = t < 0 ? 1 : Math.min(1, (1 - t) * 4);
  const bar = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  bar(-7, -3, 25, 6, "#251b35");
  bar(-6, -2, 21, 4, "#b85a32");
  bar(-9, -3, 5, 6, "#ffd773");
  bar(9, -10, 6, 20, "#54324a");
  bar(10, -9, 4, 18, "#ffc352");
  bar(14, -5, 26, 10, "#243452");
  bar(14, -4, 28, 8, "#50c6d8");
  bar(14, -4, 28, 4, "#fffacf");
  bar(42, -3, 4, 6, "#c7fff2");
  bar(46, -1, 4, 2, "#fffbe5");
  pixel(c, 12, 0, 5, "#f48338");
  if (detail && t >= 0 && t < 0.28) glint(c, 48, 0, 7, "#ffed98");
}

export function cast(c: Pen, t: number, powered: boolean, detail: boolean) {
  const warm = powered ? "#ffb950" : "#c193ff";
  const r = t < 0 ? 9 - 16 * t : 10 + t * 21;
  c.globalAlpha *= t < 0 ? 0.88 : Math.max(0, 1 - t * t);
  if (detail) {
    for (let orbit = 0; orbit < 2; orbit++) {
      c.save();
      c.rotate((orbit ? 1 : -1) * (0.84 + t * 0.9));
      for (let j = 0; j < 30; j++) {
        const a = (j * PI) / 15 + t * 2.2;
        if (t > 0.3 && j % 4 < t * 3) continue;
        pixel(c, r * cos(a), r * 0.58 * sin(a), 2, orbit ? "#81fff1" : warm);
        if (j % 10 === 0)
          glint(c, r * cos(a), r * 0.58 * sin(a), 3, orbit ? warm : "#bcfff2");
      }
      c.restore();
    }
  }
  const size = t < 0 ? 4 + (1 + t) * 6 : 16 * (1 - t);
  glint(c, 0, 0, round(size), powered ? "#ffe698" : "#83fff5");
}

export function bolt(c: Pen, time: number, detail: boolean) {
  if (detail)
    for (let j = 8; j >= 0; j--) {
      const wave = sin(time * 33 - j * 0.65) * (2 + j * 0.55);
      pixel(c, -j * 4, wave, j < 5 ? 5 : 3, "#72e9ff");
      pixel(c, -j * 4, -wave, j < 5 ? 5 : 3, "#c587ff");
    }
  pixel(c, 0, 0, 14, "#473385");
  pixel(c, 1, 0, 12, "#45eac9");
  pixel(c, 1, 0, 8, "#ffffeb");
  if (detail) glint(c, -2, -3, 6, "#ffedbd");
}

// A jagged core, two short-lived forks, then a few disconnected sparks.
// This runs from the coil to the first enemy and from spine to spine thereafter.
export function discharge(
  c: Pen,
  dx: number,
  dy: number,
  age: number,
  seed: number,
  detail: boolean,
) {
  if (age >= 0.22) return;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  c.save();
  c.rotate(Math.atan2(dy, dx));
  c.globalAlpha *= Math.min(1, (0.22 - age) * 8);
  const frame = Math.floor(age * 24);
  c.beginPath();
  c.moveTo(0, 0);
  for (let j = 1; j <= 12; j++) {
    const x = (j * length) / 12;
    const y =
      !detail || j === 12
        ? 0
        : round(sin(j * 29 + seed + frame * 24) * Math.min(10, length * 0.11));
    if (age > 0.13 && j % 3 === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
    if (detail && age < 0.105 && (j === 3 || j === 8)) {
      const side = j === 3 ? 1 : -1;
      c.lineTo(x + 8, y + side * 12);
      c.lineTo(x + 13, y + side * 10);
      c.lineTo(x + 17, y + side * 18);
      c.moveTo(x, y);
    }
  }
  if (detail) {
    c.strokeStyle = "#7953e5";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = "#7bdeff";
    c.lineWidth = 3;
    c.stroke();
  }
  c.strokeStyle = "#f9ffff";
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
}
