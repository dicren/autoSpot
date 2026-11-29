#!/usr/bin/env node
// Round 8: the three directions from the round 7 panel.
// Usage: node store/icon-lab/generate-round8.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIR = join(ROOT, "round8");
const SVG_DIR = join(DIR, "svg");
const PNG_DIR = join(DIR, "png");
const PANEL_DIR = join(DIR, "panel");

const LIME = "#C6FF00";
const BG = { bg1: "#0E1116", bg2: "#242A33" };
const BLUE = { fill: "#4A5A72", glass: "#E6F0FF", roof: "#5B6D88" };
const BLUE_LIGHT = { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD" };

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

function carTopClean(cx, cy, w, fill, glass, roof = fill, { mirrors = false, arches = false } = {}) {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const arch = arches
    ? `<rect x="-9" y="36" width="18" height="32" rx="9" fill="${roof}"/>
       <rect x="91" y="36" width="18" height="32" rx="9" fill="${roof}"/>
       <rect x="-9" y="114" width="18" height="32" rx="9" fill="${roof}"/>
       <rect x="91" y="114" width="18" height="32" rx="9" fill="${roof}"/>`
    : "";
  const mirror = mirrors
    ? `<rect x="-15" y="52" width="18" height="22" rx="9" fill="${fill}"/>
       <rect x="97" y="52" width="18" height="22" rx="9" fill="${fill}"/>`
    : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"/>
    ${arch}
    ${mirror}
    <rect x="22" y="74" width="56" height="38" rx="12" fill="${roof}"/>
    <path d="M28 42L72 42L80 72L20 72Z" fill="${glass}"/>
    <path d="M22 112L78 112L74 144L26 144Z" fill="${glass}"/>
  </g>`;
}

function carSide(cx, cy, w, fill, glass = "#111418") {
  const s = w / 240;
  const h = 122 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx="64" cy="100" r="22" fill="${fill}"/>
    <circle cx="184" cy="100" r="22" fill="${fill}"/>
    <path d="M18 84 L26 56 Q32 38 52 36 L92 34 Q110 34 122 46 L146 68 L208 72 Q228 74 228 86 L228 90 Q228 96 220 96 L28 96 Q18 96 18 90 Z" fill="${fill}"/>
    <path d="M56 42 L90 40 L100 62 L48 64 Z" fill="${glass}"/>
    <path d="M108 40 L122 48 L134 64 L106 64 Z" fill="${glass}"/>
    <circle cx="64" cy="100" r="9" fill="${glass}"/>
    <circle cx="184" cy="100" r="9" fill="${glass}"/>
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

function pGlyph(cx, cy, size, stroke, color) {
  const s = size / 100;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-14 -44 L-14 44 M-14 -44 L8 -44 A28 28 0 0 1 8 12 L-14 12"/>
  </g>`;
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
    topLine = true,
    pinX = 512,
    arches = false,
    mirrors = false,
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
    ${carTopClean(512, carY, carW, car.fill, car.glass, car.roof, { mirrors, arches })}
    ${pin(pinX, pinY, pinW, pinColor, { hole: 22, holeFill: p.bg1 })}
  `;
}

function sideCar(cx, cy, w, fill, glass) {
  return `<ellipse cx="${cx}" cy="${cy + 150}" rx="${w * 0.36}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>
    ${carSide(cx, cy, w, fill, glass)}
    ${pin(cx, cy - 230, 110, LIME, { hole: 22, holeFill: BG.bg1 })}`;
}

const bracket = (y, color) => `<path d="M280 ${y - 70} L280 ${y + 60} L380 ${y + 60} M744 ${y - 70} L744 ${y + 60} L644 ${y + 60}" fill="none" stroke="${color}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`;
const ground = (y, color) => `<path d="M280 ${y} L744 ${y} M280 ${y - 40} L280 ${y + 40} M744 ${y - 40} L744 ${y + 40}" fill="none" stroke="${color}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`;
const backLine = (y, color) => `<path d="M280 ${y} L462 ${y} M562 ${y} L744 ${y}" fill="none" stroke="${color}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---------------------------------------------------------------------------
// Variants A-L
// ---------------------------------------------------------------------------

const VARIANTS = [
  {
    label: "A",
    name: "C+L base",
    desc: "J con pasos de rueda y ventanas blancas: la base que ningún panel hundió.",
    art: (p) => singleBay(p, { arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "B",
    name: "C+L + K",
    desc: "La base C+L con líneas 32, coche 210 y plaza de 350 a 730.",
    art: (p) => singleBay(p, { top: 350, bottom: 730, stroke: 32, carW: 210, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "C",
    name: "C+L corta",
    desc: "Plaza de 380 a 700, coche 160 y pin 100: el coche llena el hueco.",
    art: (p) => singleBay(p, { top: 380, bottom: 700, carW: 160, pinW: 100, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "D",
    name: "C+L pin arriba",
    desc: "La base C+L con el pin más separado: hueco 60 y pin 100.",
    art: (p) => singleBay(p, { gap: 60, pinW: 100, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "E",
    name: "F + C+L",
    desc: "Perspectiva 320/500 con pasos de rueda y ventanas blancas.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "F",
    name: "F + C+L grande",
    desc: "Perspectiva 300/520, líneas 32, coche 210 y plaza de 350 a 730.",
    art: (p) =>
      singleBay(p, {
        top: 350,
        bottom: 730,
        topW: 300,
        bottomW: 520,
        stroke: 32,
        carW: 210,
        arches: true,
        car: { ...BLUE, glass: "#FFFFFF" },
      }),
  },
  {
    label: "G",
    name: "F + pin desplazado",
    desc: "La perspectiva E con el pin a la derecha, fuera del eje del coche.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, pinX: 620, gap: 45, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "H",
    name: "F sin línea superior",
    desc: "La perspectiva E sin travesaño: solo las dos líneas convergentes.",
    art: (p) => singleBay(p, { topW: 320, bottomW: 500, topLine: false, arches: true, car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    label: "I",
    name: "Perfil + corchetes",
    desc: "Coche de perfil grande, pin arriba y dos corchetes de plaza abajo.",
    art: (p) => `${bracket(860, p.line)}${sideCar(512, 580, 680, BLUE_LIGHT.fill, BLUE_LIGHT.glass)}`,
  },
  {
    label: "J",
    name: "Perfil + suelo",
    desc: "Coche de perfil grande, pin arriba y una línea de suelo con dos topes.",
    art: (p) => `${ground(820, p.line)}${sideCar(512, 580, 680, BLUE_LIGHT.fill, BLUE_LIGHT.glass)}`,
  },
  {
    label: "K",
    name: "Cenital + corchetes",
    desc: "Coche cenital con arcos y ventanas blancas, pin y dos corchetes; sin U.",
    art: (p) => `${bracket(810, p.line)}${carTopClean(512, 560, 220, BLUE.fill, "#FFFFFF", BLUE.roof, { arches: true })}${pin(512, 340, 110, p.accent, { hole: 22, holeFill: p.bg1 })}`,
  },
  {
    label: "L",
    name: "Cenital + P",
    desc: "Coche cenital, pin y una P pintada en la entrada; sin U.",
    art: (p) => `${pGlyph(512, 840, 120, 24, p.line)}${carTopClean(512, 560, 220, BLUE.fill, "#FFFFFF", BLUE.roof, { arches: true })}${pin(512, 340, 110, p.accent, { hole: 22, holeFill: p.bg1 })}`,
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
  const svg = svgDoc(`r8-${v.label}`, v.art(p), p);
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
    "-tile", "4x3", "-geometry", "192x192+18+18", join(PANEL_DIR, "panel-192.png"),
  ]);
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "18",
    ...labels.flatMap((l) => ["-label", l, join(PNG_DIR, `${l}-48.png`)]),
    "-tile", "12x1", "-geometry", "48x48+10+10", join(PANEL_DIR, "panel-48.png"),
  ]);
  execFileSync("magick", [
    "montage", "-background", "#0b0f17", "-fill", "#e9f0ff", "-font", "DejaVu-Sans", "-pointsize", "24",
    ...labels.flatMap((l) => ["-label", l, join(PNG_DIR, `${l}-gray.png`)]),
    "-tile", "4x3", "-geometry", "192x192+18+18", join(PANEL_DIR, "panel-mono.png"),
  ]);
  execFileSync("magick", [
    "montage", ...VARIANTS.map((v) => join(PNG_DIR, `${v.label}-192.png`)),
    "-tile", "4x3", "-geometry", "+12+12", "-background", "#0b0f17", join(DIR, "contact-sheet.png"),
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
      <div class="preview"><img src="round8/png/${v.label}-512.png" alt="Variante ${v.label}"></div>
      <div class="sizes">
        <div><img src="round8/png/${v.label}-96.png" alt=""><span>96</span></div>
        <div><img src="round8/png/${v.label}-48.png" alt=""><span>48</span></div>
      </div>
    </div>
    <h3>${v.name}</h3>
    <p class="tagline">${v.desc}</p>
    <details>
      <summary>Ver ficha</summary>
      <p class="note"><strong>Cómo leerla</strong> El panel ciego solo ve A–L. Compara con A: ¿rompe la figura humana? ¿El coche se lee a 48 px? ¿La plaza sigue siendo plaza?</p>
    </details>
  </article>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 8 · tres direcciones</title>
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
    <a class="back" href="ronda-7.html">← Ronda 7: estructura</a>
    <div class="kicker">AutoSpot · ronda 8</div>
    <h1>Tres direcciones, <em>un panel</em>.</h1>
    <p class="lede">C+L (la base que nadie hundió), F+C+L (la perspectiva que rompe la figura) y sin U (perfil o cenital con corchetes, suelo o línea de fondo). Doce variantes ciegas y tercer panel.</p>
    <div class="hero-actions">
      <span class="pill"><b>4</b> C+L</span>
      <span class="pill"><b>4</b> F+C+L</span>
      <span class="pill"><b>4</b> sin U</span>
      <span class="pill">Tercer panel ciego</span>
      <a class="pill" href="ronda-9.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 9: ruedas metidas →</a>
    </div>
  </header>

  <section class="section">
    <h2>Hoja del panel</h2>
    <p class="section-note">Las tres imágenes que recibe el tercer panel. Etiquetas A–L, sin nombres.</p>
    <div class="panel">
      <img src="round8/panel/panel-192.png" alt="Panel 192">
      <img src="round8/panel/panel-48.png" alt="Panel 48">
      <img src="round8/panel/panel-mono.png" alt="Panel monocromo">
    </div>
  </section>

  <section class="section">
    <h2>Variantes</h2>
    <div class="grid">${VARIANTS.map(card).join("")}</div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round8/svg/</code> y los PNG en <code>store/icon-lab/round8/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round8.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-8.html"), html);
console.log("ronda-8.html ready");
