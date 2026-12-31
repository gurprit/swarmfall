// Bake at half world resolution. Working in palette RGB until the final copy
// keeps the tiny cut-stone and plant motifs aligned to whole texels.
export function ground() {
  const size = 1536,
    half = size / 2;
  const image = new ImageData(size, size);
  const map = new Uint32Array(image.data.buffer);
  let seed = 0x977884;
  const roll = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  };
  function dot(x: number, y: number, col: number) {
    x = Math.round(x) + half;
    y = Math.round(y) + half;
    if (x >= 0 && x < size && y >= 0 && y < size) map[x + y * size] = col;
  }
  function patch(x: number, y: number, w: number, h: number, col: number) {
    const x0 = Math.max(0, Math.round(x) + half),
      x1 = Math.min(size, Math.round(x + w) + half);
    if (x0 >= x1) return;
    const top = Math.max(0, Math.round(y) + half),
      bottom = Math.min(size, Math.round(y + h) + half);
    for (let i = top; i < bottom; i++)
      map.fill(col, i * size + x0, i * size + x1);
  }
  const shade = (rgb: number, step: number) => rgb + 0x010101 * step;

  // Layer broken clumps of grass over a darker field. No frame-time noise.
  map.fill(0x183838);
  const turf = [
    0x173536, 0x193a3a, 0x1c413c, 0x153435, 0x153137, 0x20433c, 0x20443f,
  ];
  for (let i = 0; i < 3100; i++) {
    const x = roll(size) - half,
      y = roll(size) - half,
      base = turf[roll(turf.length)];
    for (let k = 0; k < 14; k++) {
      const u = x + roll(36),
        v = y + roll(24);
      patch(u, v, 7 + roll(23), 3 + roll(7), shade(base, roll(6) - 3));
    }
  }
  function sprig(x: number, y: number, flower = 0) {
    patch(x - 2, y + 1, 5, 1, 0x102a31);
    dot(x - 2, y - 1, 0x407354);
    dot(x - 1, y, 0x2c6249);
    dot(x, y, 0x225348);
    dot(x + 1, y - 1, 0x4e7d54);
    dot(x, y - 2, flower || 0x31634b);
    if (flower) {
      dot(x - 1, y - 2, flower);
      dot(x, y - 3, 0xebcb8c);
    }
  }
  for (let i = 0; i < 27000; i++) {
    const x = roll(size) - half,
      y = roll(size) - half;
    if (roll(4) === 0) sprig(x, y);
    else {
      patch(x, y, roll(5) + 1, 1, 0x122e34);
      patch(x - 1, y - 1, 2, 1, 0x34594a);
    }
  }
  const flowers = [0xd57c45, 0x72afaa, 0xa987c5, 0xe5ad57];
  for (let i = 0; i < 1500; i++) {
    const x = roll(size) - half,
      y = roll(size) - half,
      flower = flowers[roll(flowers.length)];
    for (let j = 0; j < 13; j++)
      sprig(x + roll(22), y + roll(13), roll(4) === 0 ? flower : 0);
  }

  // Each flagstone has a bevel facing the sunset, worn corners, chips
  // and inset cracks. All bevels share the same light direction.
  const slabs = [
    0x455369, 0x3c4c62, 0x3c4b5e, 0x36495a, 0x3a485d, 0x405368, 0x414c60,
  ];
  function slab(x: number, y: number, w: number, h: number, moss: boolean) {
    const face = slabs[roll(slabs.length)],
      shadow = 0x1e2b40;
    patch(x, y, w, h, 0x152237);
    patch(x + 1, y + 1, w - 2, h - 1, shadow);
    patch(x + 1, y, w - 3, h - 3, shade(face, 16));
    patch(x, y + 1, w - 2, h - 4, shade(face, 7));
    patch(x + 1, y + 1, w - 3, h - 4, face);
    patch(x + 2, y + h - 3, w - 5, 1, shade(face, -9));
    patch(x + 2, y, roll(w - 5), 1, shade(face, 29));
    for (let j = 0; j < 8; j++) {
      const u = x + 1 + roll(w - 6),
        v = y + 1 + roll(h - 5);
      patch(u, v, 1 + roll(5), 1 + roll(2), shade(face, roll(12) - 6));
    }
    if (roll(3) === 0) {
      let u = x + 4 + roll(w - 8);
      const dir = roll(2) ? 1 : -1,
        length = 3 + roll(h - 5);
      for (let k = 0; k < length; k++) {
        if (u < x + 1 || u >= x + w - 2) break;
        dot(u, y + k, shadow);
        dot(u - 1, y + k, shade(face, 14));
        u += roll(3) - 1 + (k % 3 === 0 ? dir : 0);
      }
    }
    for (let j = 0; j < 3; j++) {
      const u = x + roll(w - 3),
        v = roll(2) ? y : y + h - 3;
      patch(u, v, roll(3) + 1, 1, shadow);
    }
    if (moss) {
      for (let k = 0; k < 7; k++) {
        const u = x + roll(w - 5),
          v = y + h - 2 - roll(4);
        patch(u, v, 2 + roll(4), 2, 0x21483d);
        patch(u, v, 2, 1, 0x3d6649);
        if (roll(2)) sprig(u, v);
      }
    }
  }
  // Stagger the cuts, retaining long converging seams along the north road.
  for (let i = -21; i <= 20; i++)
    for (let j = -21; j <= 20; j++) {
      const x = i * 20,
        y = j * 20;
      const dx = Math.abs(x + 10),
        dy = Math.abs(y + 10),
        r2 = dx * dx + dy * dy;
      if (r2 > 420 * 420) continue;
      const edge = Math.min(dx, dy);
      const plaza = r2 < 94 * 94;
      const mainRoad = edge < 40,
        brokenRoad = Math.abs(dx - dy) < 22;
      if (!plaza && !mainRoad && !brokenRoad && roll(20) !== 0) continue;
      if (
        !plaza &&
        (brokenRoad || edge > 20 || r2 > 335 * 335) &&
        roll(4) === 0
      )
        continue;
      const moss = !plaza && (!mainRoad || edge > 20 || roll(6) === 0);
      if (!plaza && roll(6) === 0) {
        slab(x, y, 20, 10, false);
        slab(x, y + 10, 20, 10, moss);
      } else slab(x, y, 20, 20, moss);
    }

  // Circular masonry surrounding the keep. A pair of concentric treads,
  // thin bronze inlay and the radial joints are evaluated at texel centres.
  const bronze = 0x9d8156,
    dark = 0x1c2838,
    jade = 0x65ad9d;
  const turn = Math.PI * 2;
  for (let y = -98; y <= 98; y++)
    for (let x = -98; x <= 98; x++) {
      const r = Math.sqrt(x * x + y * y);
      if (r > 98 || r < 32) continue;
      const band = r > 72,
        angle = Math.atan2(y, x) + Math.PI;
      if (!band && r >= 46) continue;
      const position = (angle * (band ? 32 : 16)) / turn;
      const joint = position - Math.floor(position);
      const step = Math.floor(r);
      let color = slabs[(Math.floor(position) * 3) % slabs.length];
      if (band && r < 92) color = 0x27394d;
      if (joint < 0.055) color = dark;
      if (joint > 0.945) color = shade(color, 12);
      if (
        step === 32 ||
        step === 45 ||
        step === 72 ||
        step === 97 ||
        step === 91
      )
        color = dark;
      if (step === 35 || step === 43 || step === 75 || step === 89)
        color = bronze;
      if (step === 33 || step === 73 || step === 92) color = 0x66758a;
      if (step === 39 && joint > 0.24 && joint < 0.74) color = jade;
      dot(x, y, shade(color, roll(5) - 2));
    }
  // Compass points and glyphs in local radial coordinates.
  for (let n = 0; n < 32; n++) {
    const a = (n * turn) / 32,
      c = Math.cos(a),
      s = Math.sin(a);
    function mark(d: number, u: number, col: number) {
      dot(c * d - s * u, s * d + c * u, col);
    }
    if (n % 4 === 0) {
      // Inverse rotate the diamond so the diagonals have no missing pixels.
      const cx = Math.round(82 * c),
        cy = Math.round(82 * s);
      for (let x = -22; x <= 22; x++) {
        for (let y = -22; y <= 22; y++) {
          const d = Math.abs(Math.round(c * x + s * y));
          const u = Math.round(c * y - s * x);
          const w = Math.floor((22 - d) * 0.39);
          if (d > 22 || Math.abs(u) > w + 1) continue;
          let color =
            Math.abs(u) > w
              ? dark
              : Math.abs(u) === w
                ? bronze
                : u < 0
                  ? 0x374e60
                  : 0x546779;
          const gem = 4 - Math.floor(d * 0.7);
          if (d <= 6 && Math.abs(u) <= gem)
            color = Math.abs(u) === gem ? dark : u < 0 ? jade : 0x308881;
          dot(cx + x, cy + y, color);
        }
      }
    } else {
      for (let k = -4; k <= 4; k++) {
        mark(82 + k, 0, bronze);
        if (n % 2 === 0) {
          mark(82 + k, 4 - Math.abs(k), bronze);
          mark(82 + k, Math.abs(k) - 4, bronze);
        } else if (k >= 0) {
          mark(85 - k, -k, bronze);
          mark(85 - k, k, bronze);
        }
      }
    }
  }
  // Fade the unplayable perimeter into the distant trees, keeping a soft
  // boundary even if the camera is following the player right at an edge.
  for (let y = -half, index = 0; y < half; y++)
    for (let x = -half; x < half; x++, index++) {
      const d = Math.max(Math.abs(x), Math.abs(y));
      const gain = 1 - 0.5 * Math.min(1, Math.max(0, (d - 343) / 108));
      const rgb = map[index],
        p = index * 4;
      image.data[p] = (rgb >>> 16) * gain;
      image.data[p + 1] = ((rgb >>> 8) & 255) * gain;
      image.data[p + 2] = (rgb & 255) * gain;
      image.data[p + 3] = 255;
    }
  return { size, pixels: map };
}
