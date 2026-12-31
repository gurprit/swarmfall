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

// A compact four-point core stays visible even with the optional sparks off.
export function moonMote(c: Pen, t: number, detail: boolean) {
  const pulse = round(2 * sin(t * 9));
  if (detail) {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + t * (i % 2 ? 3 : -2);
      const r = 10 + 4 * sin(i + t * 5);
      const x = r * cos(a),
        y = r * sin(a);
      if (i % 4 === 0) glint(c, x, y, 3, "#b0fbff");
      else pixel(c, x, y, i % 3 ? 3 : 4, i % 2 ? "#48fff1" : "#b496ff");
    }
  }
  for (const [r, color] of [
    [12, "#352482"],
    [10, "#426dff"],
    [8, "#2fe6ff"],
    [5, "#bafffa"],
  ] as const) {
    const reach = r + (r > 8 ? pulse : 0);
    c.fillStyle = color;
    c.fillRect(-reach, -2, reach * 2, 4);
    c.fillRect(-2, -reach, 4, reach * 2);
    pixel(c, 0, 0, r + 2, color);
  }
  glint(c, 0, 0, 6, "#ffffff");
}

// Each segment joins exact projected endpoints, including the common fork.
// Snap the interior bends to a two-pixel grid and shed sparks as the arc fades.
export function discharge(
  c: Pen,
  dx: number,
  dy: number,
  age: number,
  seed: number,
  detail: boolean,
) {
  const length = Math.hypot(dx, dy);
  if (age >= 0.32 || length < 1) return;
  const n = Math.min(32, Math.max(4, Math.ceil(length / 11)));
  const frame = detail ? Math.min(4, Math.floor(age * 22)) : 0;
  const nx = -dy / length,
    ny = dx / length;
  const strength = Math.min(14, length * 0.12);
  c.save();
  c.globalAlpha *= Math.min(1, (0.32 - age) * 6);
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 1; i < n; i++) {
    const d = i / n,
      noise = seed + i * 27;
    const bend =
      strength * (0.7 * sin(noise) + 0.38 * cos(noise * 0.5 + frame * 2));
    const x = round((dx * d + nx * bend) * 0.5) * 2;
    const y = round((dy * d + ny * bend) * 0.5) * 2;
    c.lineTo(x, y);
    if (detail && i % 6 === 2) {
      const side = i % 12 === 2 ? 1 : -1;
      const u = x + side * nx * strength,
        v = y + side * ny * strength;
      if (age < 0.16) {
        c.lineTo(round(u - ny * 5), round(v + nx * 5));
        c.lineTo(round(u - ny * 11), round(v + nx * 11));
        c.lineTo(
          round(u + side * nx * 10 - ny * 14),
          round(v + side * ny * 10 + nx * 14),
        );
        c.moveTo(x, y);
      } else
        glint(
          c,
          u + nx * side * age * 50,
          v + ny * side * age * 50,
          3,
          "#82edff",
        );
    }
  }
  c.lineTo(dx, dy);
  c.lineJoin = "round";
  c.lineCap = "round";
  if (detail) {
    c.strokeStyle = "#673fff59";
    c.lineWidth = 13;
    c.stroke();
  }
  c.strokeStyle = "#5530d2";
  c.lineWidth = age < 0.12 ? 7 : 5;
  c.stroke();
  c.strokeStyle = "#40caff";
  c.lineWidth = age < 0.12 ? 4.5 : 3;
  c.stroke();
  c.strokeStyle = "#f7ffff";
  c.lineWidth = age < 0.12 ? 2.5 : 1.5;
  c.stroke();
  if (detail) {
    glint(c, 0, 0, round(9 - age * 20), "#a3ffff");
    glint(c, dx, dy, round(11 - age * 26), "#e2feff");
  }
  c.restore();
}
