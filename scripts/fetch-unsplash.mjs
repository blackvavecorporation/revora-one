// One-off helper: downloads the Unsplash photos used in the demo inventory
// and the homepage hero, with a main crop and two detail crops per vehicle.
// Usage: node scripts/fetch-unsplash.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const carsDir = path.resolve("public/images/cars");
const imgDir = path.resolve("public/images");
await mkdir(carsDir, { recursive: true });

const cars = [
  { slug: "porsche-panamera-4", id: "photo-1503376780353-7e6692767b70" },
  { slug: "bmw-4-series-430i", id: "photo-1502877338535-766e1452684a" },
  { slug: "audi-r8-v10-plus", id: "photo-1493238792000-8113da705763" },
  { slug: "hyundai-i20-sportz", id: "photo-1550355291-bbee04a92027" },
  { slug: "audi-a7-55-tfsi", id: "photo-1616422285623-13ff0162193c" },
  { slug: "bmw-5-series-530d", id: "photo-1523983388277-336a66bf9bcd" },
];

const base = "https://images.unsplash.com/";
const q = "q=80&fm=jpg&auto=format";

async function save(url, file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 10000) throw new Error(`tiny file (${buf.length} bytes)`);
      await writeFile(file, buf);
      console.log(`ok  ${path.relative(process.cwd(), file)} (${Math.round(buf.length / 1024)} KB)`);
      return;
    } catch (err) {
      console.log(`retry ${attempt} ${file}: ${err.message}`);
      if (attempt === 3) throw err;
    }
  }
}

for (const car of cars) {
  const metaRes = await fetch(`${base}${car.id}?fm=json`);
  const meta = await metaRes.json();
  const W = meta.PixelWidth;
  const H = meta.PixelHeight;

  await save(
    `${base}${car.id}?w=1600&h=1000&fit=crop&crop=entropy&${q}`,
    path.join(carsDir, `${car.slug}-1.jpg`),
  );

  const detail = (xPct) => {
    const w = Math.round(W * 0.56);
    const h = Math.round(w * 0.75);
    const x = Math.round(W * xPct);
    const y = Math.max(0, Math.min(H - h, Math.round(H * 0.12)));
    return `${base}${car.id}?rect=${x},${y},${w},${h}&w=880&h=660&fit=crop&${q}`;
  };

  await save(detailA(detail, W), path.join(carsDir, `${car.slug}-2.jpg`));
  await save(detailB(detail, W), path.join(carsDir, `${car.slug}-3.jpg`));

  function detailA(fn, width) {
    return fn(width > 3000 ? 0.06 : 0.0);
  }
  function detailB(fn, width) {
    return fn(width > 3000 ? 0.38 : 0.44);
  }
}

// Homepage hero + Open Graph cover from the Audi A7 photo.
await save(
  `${base}photo-1616422285623-13ff0162193c?w=2400&h=1300&fit=crop&crop=entropy&q=82&fm=jpg`,
  path.join(imgDir, "hero.jpg"),
);
await save(
  `${base}photo-1616422285623-13ff0162193c?w=1200&h=630&fit=crop&crop=entropy&q=80&fm=jpg`,
  path.join(imgDir, "og-cover.jpg"),
);
