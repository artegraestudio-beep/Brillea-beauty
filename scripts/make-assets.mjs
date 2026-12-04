// Dibuja iconos y marcadores. No hace falta ejecutarlo para cambiar textos.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

function crc32(buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixel(x, y, width, height);
      const index = row + 1 + x * 4;
      raw[index] = r;
      raw[index + 1] = g;
      raw[index + 2] = b;
      raw[index + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function blend(x, y, width, height) {
  const nx = x / width;
  const ny = y / height;
  const lilac = [180, 156, 196];
  const rose = [246, 232, 230];
  const cream = [251, 247, 244];
  const mix = nx * 0.55 + ny * 0.2;
  const base = cream.map((channel, index) => Math.round(channel * (1 - mix) + rose[index] * mix * 0.45 + lilac[index] * mix * 0.35));
  const cx = width * 0.72;
  const cy = height * 0.38;
  const radius = Math.min(width, height) * 0.22;
  const dist = Math.hypot(x - cx, y - cy);
  if (dist < radius) {
    const inner = dist / radius;
    return [
      Math.round(255 * (1 - inner) + lilac[0] * inner),
      Math.round(236 * (1 - inner) + lilac[1] * inner),
      Math.round(244 * (1 - inner) + lilac[2] * inner),
      255
    ];
  }
  return [...base, 255];
}

function write(path, data) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
}

write("assets/icons/icon.svg", `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="#fbf7f4"/>
  <circle cx="32" cy="28" r="14" fill="#e7d6ee"/>
  <circle cx="32" cy="24" r="4" fill="#fff"/>
  <path d="M18 46c6-8 22-8 28 0" fill="none" stroke="#8d719f" stroke-width="2"/>
</svg>
`);

write("assets/icons/icon-192.png", png(192, 192, blend));
write("assets/icons/icon-512.png", png(512, 512, blend));
write("assets/icons/og.png", png(1200, 630, blend));

const motifs = {
  BB001: "lips",
  BB002: "drop",
  BB003: "cheek",
  BB004: "palette",
  BB005: "line",
  BB006: "sponge",
  BB007: "bottle",
  BB008: "wipe"
};

for (const [id, motif] of Object.entries(motifs)) {
  write(`assets/products/${id}.svg`, `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-label="Marcador ${id}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6ebe8"/>
      <stop offset="1" stop-color="#efe6f4"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#g)"/>
  <circle cx="400" cy="390" r="150" fill="#ffffff" opacity="0.72"/>
  <text x="400" y="410" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#4d3d57">${motif}</text>
  <text x="400" y="860" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#8d719f">Marcador ${id}</text>
</svg>
`);
}

writeFileSync(join(root, ".nojekyll"), "");
console.log("Iconos y marcadores escritos.");
