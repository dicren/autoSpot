#!/usr/bin/env node
// Round 9: C+L and F+C+L with tucked-in wheels.
// Usage: node store/icon-lab/generate-round9.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIR = join(ROOT, "round9");
const SVG_DIR = join(DIR, "svg");
const PNG_DIR = join(DIR, "png");
const PANEL_DIR = join(DIR, "panel");

const LIME = "#C6FF00";
const BG = { bg1: "#0E1116", bg2: "#242A33" };
const BLUE = { fill: "#4A5A72", glass: "#E6F0FF", roof: "#5B6D88", wheel: "#3A4658" };
const BLUE_LIGHT = { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD", wheel: "#576B85" };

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

// Top-view car with the wheels tucked inside the body. No protruding arches.
function carTopTucked(cx, cy, w, fill, glass, roof, wheel, { wheels = true } = {}) {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const wells = wheels
    ? `<rect x="4" y="40" width="14" height="30" rx="7" fill="${wheel}"/>
       <rect x="82" y="40" width="14" height="30" rx="7" fill="${wheel}"/>
       <rect x="4" y="114" width="14" height="30" rx="7" fill="${wheel}"/>
       <rect x="82" y="114" width="14" height="30" rx="7" fill="${wheel}"/>`
    : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"/>
    ${wells}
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

function singleBay(
  p,
  {
    top = 360,
    bottom = 720,
    topW = 360,
    bottomW = 440,
    stroke = 28,
    carW = 200,
    car = BLUE,
    pinW = 110,
    pinColor = LIME,
    line = LIME,
    gap = 40,
    pinX = 512,
    topLine = true,
    wheels = true,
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
  const pinY = carTopY - 10 - pinH / 2;
  const topLinePath = topLine
    ? `M${lt} ${top} L${pinX - gap} ${top} M${pinX + gap} ${top} L${rt} ${top}`
    : "";
  return `
    ${shadow ? `<ellipse cx="512" cy="${carBottom + 6}" rx="${carW * 0.62}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>` : ""}
    <path d="M${lt} ${top} L${lb} ${bottom} M${rt} ${top} L${rb} ${bottom} ${topLinePath}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    ${carTopTucked(512, carY, carW, car.fill, car.glass, car.roof, car.wheel, { wheels })}
    ${pin(pinX, pinY, pinW, pinColor, { hole: 22, holeFill: p.bg1 })}
  `;
}

// ---------------------------------------------------------------------------
// Variants A-J: C+L and F+C+L, tucked wheels
// ---------------------------------------------------------------------------

const VARIANTS = [
  {
    label: "A",
    name: "C+L ruedas metidas",
    desc: "La base C+L con las ruedas dentro de la carrocería; pin 110 y hueco 40.",
    art: (p) => singleBay(p, { car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "B",
    name: "C+L pin arriba",
    desc: "La base con el pin más separado: hueco 60 y pin 100.",
    art: (p) => singleBay(p, { gap: 60, pinW: 100, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "C",
    name: "C+L coche claro",
    desc: "Carrocería #6B7F9C, techo #7C90AD, ruedas metidas y ventanas blancas.",
    art: (p) => singleBay(p, { car: { ...BLUE_LIGHT, glass: "#FFFFFF" } }),
  },
  {
    label: "D",
    name: "C+L plaza corta",
    desc: "Plaza de 380 a 700, coche 160, pin 100 y ruedas metidas.",
    art: (p) => singleBay(p, { top: 380, bottom: 700, carW: 160, pinW: 100, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "E",
    name: "C+L sin ruedas",
    desc: "Control: carrocería lisa, sin manchas de rueda. ¿Hacen falta?",
    art: (p) => singleBay(p, { wheels: false, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "F",
    name: "F+C+L ruedas metidas",
    desc: "Perspectiva 320/500 con ruedas metidas y ventanas blancas.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "G",
    name: "F+C+L pin arriba",
    desc: "Perspectiva con pin 100 y hueco 60.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, gap: 60, pinW: 100, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "H",
    name: "F+C+L coche claro",
    desc: "Perspectiva con carrocería #6B7F9C y ruedas metidas.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, car: { ...BLUE_LIGHT, glass: "#FFFFFF" } }),
  },
  {
    label: "I",
    name: "F+C+L pin desplazado",
    desc: "Perspectiva con el pin a la derecha, fuera del eje del coche.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, pinX: 620, gap: 45, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "J",
    name: "F+C+L desplazado claro",
    desc: "La anterior con carrocería #6B7F9C y ruedas metidas.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, pinX: 620, gap: 45, car: { ...BLUE_LIGHT, glass: "#FFFFFF" } }),
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(DIR, { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });
mkdirSync(PANEL_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

for (const v of VARIANTS) {
  const p = { ...BG, fill: BLUE.fill, glass: BLUE.glass, roof: BLUE.roof, accent: LIME, line: LIME };
  const svg = svgDoc(`r9-${v.label}`, v.art(p), p);
  const svgPath = join(SVG_DIR, `${v.label}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${v.label}-${size}.png`)]);
  }
  execFileSync("magick", [join(PNG_DIR, `${v.label}-512.png`), "-colorspace", "gray", join(PNG_DIR, `${v.label}-gray.png`)]);
  console.log("rendered", v.label);
}

const labels = VARIANTS.map((v) => v.label);
try {
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "24",
    ...labels.flatMap((l) => ["-label", l, join(PNG_DIR, `${l}-192.png`)]),
    "-tile", "5x2", "-geometry", "192x192+18+18", join(PANEL_DIR, "panel-192.png"),
  ]);
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "18",
    ...labels.flatMap((l) => ["-label", l, join(PNG_DIR, `${l}-48.png`)]),
    "-tile", "10x1", "-geometry", "48x48+10+10", join(PANEL_DIR, "panel-48.png"),
  ]);
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "24",
    ...labels.flatMap((l) => ["-label", l, join(PNG_DIR, `${l}-gray.png`)]),
    "-tile", "5x2", "-geometry", "192x192+18+18", join(PANEL_DIR, "panel-mono.png"),
  ]);
  execFileSync("magick", [
    "montage", ...VARIANTS.map((v) => join(PNG_DIR, `${v.label}-192.png`)),
    "-tile", "5x2", "-geometry", "+12+12", "-background", "#0b0f17", join(DIR, "contact-sheet.png"),
  ]);
  console.log("panel sheets ready");
} catch (error) {
  console.warn("montage failed:", error.message);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const card = (v) => `
  <article class="card" id="v-${v.label}">
    <div class="card-top"><span class="chip">Variante ${v.label}</span></div>
    <div class="preview-wrap">
      <div class="preview"><img src="round9/png/${v.label}-512.png" alt="Variante ${v.label}"></div>
      <div class="sizes">
        <div><img src="round9/png/${v.label}-96.png" alt=""><span>96</span></div>
        <div><img src="round9/png/${v.label}-48.png" alt=""><span>48</span></div>
      </div>
    </div>
    <h3>${v.name}</h3>
    <p class="tagline">${v.desc}</p>
    <details>
      <summary>Ver ficha</summary>
      <p class="note"><strong>Cómo leerla</strong> El panel ciego solo ve A–J. Las ruedas ya no sobresalen: son manchas oscuras dentro de la carrocería.</p>
    </details>
  </article>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 9 · ruedas metidas</title>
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
  details { margin-top:auto; border-top:1px solid var(--line); padding-top:10px; }
  summary { cursor:pointer; color:var(--blue); font-size:13px; }
  details p { color:#c6d5ee; font-size:13px; margin:10px 0 0; }
  .note { border:1px solid var(--line); border-radius:10px; padding:8px 10px; background:#0d1626; }
  .note strong { display:block; font-size:10px; letter-spacing:.1em; text-transform:uppercase; color:#9fc1ff; margin-bottom:2px; }
  .panel { display:grid; grid-template-columns:1fr; gap:12px; }
  .panel img { max-width:100%; border-radius:16px; border:1px solid var(--line); }
  footer { border-top:1px solid var(--line); color:var(--muted); padding:24px 0 60px; font-size:13px; margin-top:30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="ronda-8.html">← Ronda 8: tres direcciones</a>
    <div class="kicker">AutoSpot · ronda 9</div>
    <h1>Ruedas <em>metidas</em>.</h1>
    <p class="lede">Solo C+L y F+C+L, las variantes que conservan la plaza. Las ruedas ya no sobresalen: son cuatro manchas oscuras dentro de la carrocería. El resto es afinar pin, contraste, proporción y el pin desplazado.</p>
    <div class="hero-actions">
      <span class="pill"><b>10</b> variantes</span>
      <span class="pill">Ruedas dentro</span>
      <span class="pill">Cuarto panel ciego</span>
      <a class="pill" href="ronda-10.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 10: plaza cerrada →</a>
    </div>
  </header>

  <section class="section">
    <h2>Hoja del panel</h2>
    <p class="section-note">Las tres imágenes que recibe el cuarto panel. Etiquetas A–J, sin nombres.</p>
    <div class="panel">
      <img src="round9/panel/panel-192.png" alt="Panel 192">
      <img src="round9/panel/panel-48.png" alt="Panel 48">
      <img src="round9/panel/panel-mono.png" alt="Panel monocromo">
    </div>
  </section>

  <section class="section">
    <h2>Variantes</h2>
    <div class="grid">${VARIANTS.map(card).join("")}</div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round9/svg/</code> y los PNG en <code>store/icon-lab/round9/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round9.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-9.html"), html);
console.log("ronda-9.html ready");
