#!/usr/bin/env node
// Final comparison: the round 9 car on the round 10 bays.
// Usage: node store/icon-lab/generate-final.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIR = join(ROOT, "final");
const SVG_DIR = join(DIR, "svg");
const PNG_DIR = join(DIR, "png");

const LIME = "#C6FF00";
const BG = { bg1: "#0E1116", bg2: "#242A33" };
const LIGHT = { fill: "#6B7F9C", glass: "#FFFFFF", roof: "#7C90AD", wheel: "#576B85" };

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

function pin(cx, cy, w, fill, { hole = 0, holeFill = "#111418" } = {}) {
  const s = w / 100;
  const h = 138 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const holeCircle = hole ? `<circle cx="50" cy="50" r="${hole / s}" fill="${holeFill}"/>` : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 138C50 138 0 84 0 50A50 50 0 1 1 100 50C100 84 50 138 50 138Z" fill="${fill}"/>
    ${holeCircle}
  </g>`;
}

// The round 9 car: tapered front, wider rear, tucked wheels.
function carTopPrevious(cx, cy, w, fill, glass, roof, wheel) {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"/>
    <rect x="4" y="40" width="14" height="30" rx="7" fill="${wheel}"/>
    <rect x="82" y="40" width="14" height="30" rx="7" fill="${wheel}"/>
    <rect x="4" y="114" width="14" height="30" rx="7" fill="${wheel}"/>
    <rect x="82" y="114" width="14" height="30" rx="7" fill="${wheel}"/>
    <rect x="22" y="74" width="56" height="38" rx="12" fill="${roof}"/>
    <path d="M28 42L72 42L80 72L20 72Z" fill="${glass}"/>
    <path d="M22 112L78 112L74 144L26 144Z" fill="${glass}"/>
  </g>`;
}

function svgDoc(id, art, p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="${id}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg1}"/>
      <stop offset="1" stop-color="${p.bg2}"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="14"/>
    </filter>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${art}
</svg>`;
}

function bay(
  p,
  {
    top = 340,
    bottom = 760,
    topW = 320,
    bottomW = 500,
    stroke = 28,
    carW = 200,
    car = LIGHT,
    pinW = 100,
    pinColor = LIME,
    line = LIME,
    gap = 60,
    pinLift = 20,
    closure = "full",
    pinX = 512,
    shadow = true,
  } = {},
) {
  const lt = 512 - topW / 2;
  const rt = 512 + topW / 2;
  const lb = 512 - bottomW / 2;
  const rb = 512 + bottomW / 2;
  const carH = 180 * (carW / 100);
  const carY = top + (bottom - top) / 2;
  const carTopY = carY - carH / 2;
  const carBottom = carY + carH / 2;
  const pinH = 138 * (pinW / 100);
  const pinY = carTopY - pinLift - pinH / 2;
  const topLine = `M${lt} ${top} L${pinX - gap} ${top} M${pinX + gap} ${top} L${rt} ${top}`;
  const floor =
    closure === "full"
      ? `M${lb} ${bottom} L${rb} ${bottom}`
      : closure === "partial"
        ? `M${lb} ${bottom} L${lb + 90} ${bottom} M${rb - 90} ${bottom} L${rb} ${bottom}`
        : "";
  return `
    ${shadow ? `<ellipse cx="512" cy="${Math.min(carBottom + 6, bottom - 24)}" rx="${carW * 0.62}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>` : ""}
    <path d="M${lt} ${top} L${lb} ${bottom} M${rt} ${top} L${rb} ${bottom} ${topLine} ${floor}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    ${carTopPrevious(512, carY, carW, car.fill, car.glass, car.roof, car.wheel)}
    ${pin(pinX, pinY, pinW, pinColor, { hole: 22, holeFill: p.bg1 })}
  `;
}

// ---------------------------------------------------------------------------
// Finalists A-E
// ---------------------------------------------------------------------------

const VARIANTS = [
  {
    label: "A",
    name: "E + coche anterior",
    desc: "Plaza cerrada, pin 100 con 20 px de aire y el coche de la ronda 9. La apuesta de consenso.",
    art: (p) => bay(p, { closure: "full", pinW: 100, gap: 60, pinLift: 20 }),
  },
  {
    label: "B",
    name: "H + coche anterior",
    desc: "Plaza cerrada, pin 110 más pegado y el coche anterior.",
    art: (p) => bay(p, { closure: "full", pinW: 110, gap: 40, pinLift: 10 }),
  },
  {
    label: "C",
    name: "E + cierre parcial",
    desc: "Cierre solo en las esquinas: sugiere fondo de plaza sin dibujar la bolsa.",
    art: (p) => bay(p, { closure: "partial", pinW: 100, gap: 60, pinLift: 20 }),
  },
  {
    label: "D",
    name: "E + coche ancho",
    desc: "El coche anterior un 10 % más ancho, para que no parezca cápsula.",
    art: (p) => bay(p, { closure: "full", carW: 220, pinW: 100, gap: 60, pinLift: 20 }),
  },
  {
    label: "E",
    name: "H + cierre parcial + coche ancho",
    desc: "Cierre de esquinas, coche 220 y pin 110.",
    art: (p) => bay(p, { closure: "partial", carW: 220, pinW: 110, gap: 40, pinLift: 10 }),
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(DIR, { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

for (const v of VARIANTS) {
  const p = { ...BG, fill: LIGHT.fill, glass: LIGHT.glass, roof: LIGHT.roof, accent: LIME, line: LIME };
  const svg = svgDoc(`final-${v.label}`, v.art(p), p);
  const svgPath = join(SVG_DIR, `${v.label}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${v.label}-${size}.png`)]);
  }
  execFileSync("magick", [join(PNG_DIR, `${v.label}-512.png`), "-colorspace", "gray", join(PNG_DIR, `${v.label}-gray.png`)]);
  console.log("rendered", v.label);
}

try {
  execFileSync("magick", [
    "montage",
    ...VARIANTS.map((v) => join(PNG_DIR, `${v.label}-192.png`)),
    "-tile", "5x1", "-geometry", "+12+12", "-background", "#0b0f17", join(DIR, "contact-sheet.png"),
  ]);
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "18",
    ...VARIANTS.flatMap((v) => ["-label", v.label, join(PNG_DIR, `${v.label}-48.png`)]),
    "-tile", "5x1", "-geometry", "48x48+12+12", join(DIR, "strip-48.png"),
  ]);
  console.log("sheets ready");
} catch (error) {
  console.warn("montage failed:", error.message);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const card = (v) => `
  <article class="card" id="v-${v.label}">
    <div class="card-top"><span class="chip">Finalista ${v.label}</span></div>
    <div class="preview-wrap">
      <div class="preview"><img src="final/png/${v.label}-512.png" alt="Finalista ${v.label}"></div>
      <div class="sizes">
        <div><img src="final/png/${v.label}-96.png" alt=""><span>96</span></div>
        <div><img src="final/png/${v.label}-48.png" alt=""><span>48</span></div>
      </div>
    </div>
    <h3>${v.name}</h3>
    <p class="tagline">${v.desc}</p>
  </article>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · finalistas · coche anterior</title>
<style>
  :root { --bg:#080b12; --panel:#101725; --panel-2:#0c1320; --line:#1d2a40; --text:#e9f0ff; --muted:#94a4c2; --blue:#4da3ff; --coral:#ff6b81; --lime:#c6ff00; }
  * { box-sizing:border-box; }
  body { margin:0; background:radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%), radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%), var(--bg); color:var(--text); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing:antialiased; }
  a { color:var(--blue); }
  .wrap { width:min(1360px, calc(100% - 40px)); margin:0 auto; }
  header.hero { padding:46px 0 10px; }
  .back { display:inline-flex; gap:8px; align-items:center; color:var(--muted); text-decoration:none; font-size:13px; margin-bottom:24px; }
  .kicker { color:#9fc1ff; font-weight:700; letter-spacing:.14em; text-transform:uppercase; font-size:12px; }
  h1 { font-size:clamp(34px,5vw,62px); line-height:.98; letter-spacing:-.035em; margin:14px 0 16px; max-width:1000px; }
  h1 em { font-style:normal; color:#9fc1ff; }
  .lede { color:var(--muted); font-size:18px; max-width:900px; }
  .hero-actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:22px; }
  .pill { border:1px solid var(--line); background:rgba(16,23,37,.7); border-radius:999px; padding:8px 13px; font-size:13px; color:var(--muted); }
  .section { padding:30px 0 8px; }
  .section h2 { font-size:13px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0 0 14px; }
  .section-note { color:var(--muted); max-width:900px; margin:-4px 0 16px; font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; padding-bottom:12px; }
  .card { border:1px solid var(--line); background:linear-gradient(180deg,var(--panel) 0%,var(--panel-2) 100%); border-radius:20px; padding:14px; display:flex; flex-direction:column; }
  .card:hover { border-color:#2d4a76; }
  .card-top { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
  .chip { font-size:11px; letter-spacing:.08em; padding:4px 8px; border-radius:999px; border:1px solid #2d4a76; color:#9fc1ff; font-weight:700; }
  .preview-wrap { display:flex; gap:10px; align-items:flex-end; margin-bottom:12px; }
  .preview { width:132px; height:132px; border-radius:28px; overflow:hidden; flex:none; background:#0a1220; box-shadow:0 12px 30px rgba(0,0,0,.35); }
  .preview img { width:100%; height:100%; display:block; }
  .sizes { display:flex; flex-direction:column; gap:8px; align-items:center; }
  .sizes div { display:flex; flex-direction:column; align-items:center; gap:2px; color:var(--muted); font-size:11px; }
  .sizes div:first-child img { width:96px; height:96px; border-radius:20px; }
  .sizes div:last-child img { width:48px; height:48px; border-radius:11px; }
  h3 { margin:2px 0 4px; font-size:16px; letter-spacing:-.01em; }
  .tagline { color:var(--muted); margin:0 0 10px; font-size:13px; }
  .strip { display:flex; gap:18px; align-items:flex-end; flex-wrap:wrap; border:1px solid var(--line); border-radius:20px; padding:18px; background:var(--panel-2); }
  .strip figure { margin:0; display:flex; flex-direction:column; align-items:center; gap:6px; }
  .strip img { width:48px; height:48px; border-radius:11px; }
  .strip figcaption { font-size:11px; color:var(--muted); }
  footer { border-top:1px solid var(--line); color:var(--muted); padding:24px 0 60px; font-size:13px; margin-top:30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="ronda-10.html">← Ronda 10: plaza cerrada</a>
    <div class="kicker">AutoSpot · finalistas</div>
    <h1>Vuelve el coche <em>anterior</em>.</h1>
    <p class="lede">Cinco combinaciones de las plazas que ya te sirven con el coche de la ronda 9: morro estrecho, culata ancha y ruedas metidas. Sin el sedán simétrico.</p>
    <div class="hero-actions">
      <span class="pill"><b>5</b> finalistas</span>
      <span class="pill">Coche ronda 9</span>
      <span class="pill">512 · 192 · 48</span>
      <a class="pill" href="produccion.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Producción: C →</a>
    </div>
  </header>

  <section class="section">
    <h2>Finalistas</h2>
    <div class="grid">${VARIANTS.map(card).join("")}</div>
  </section>

  <section class="section">
    <h2>A 48 px</h2>
    <div class="strip">
      ${VARIANTS.map((v) => `<figure><img src="final/png/${v.label}-48.png" alt=""><figcaption>${v.label} — ${v.name}</figcaption></figure>`).join("")}
    </div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/final/svg/</code> y los PNG en <code>store/icon-lab/final/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-final.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "final.html"), html);
console.log("final.html ready");
