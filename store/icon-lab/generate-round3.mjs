#!/usr/bin/env node
// Round 3: perspective parking bay + graphite palette.
// Usage: node store/icon-lab/generate-round3.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SVG_DIR = join(ROOT, "round3", "svg");
const PNG_DIR = join(ROOT, "round3", "png");

const WHITE = "#FFFFFF";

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

function carTop(cx, cy, w, fill, glass = "#111418") {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-8" y="32" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="94" y="32" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="-8" y="118" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="94" y="118" width="14" height="30" rx="7" fill="${glass}"/>
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"/>
    <path d="M28 42L72 42L80 72L20 72Z" fill="${glass}"/>
    <path d="M22 112L78 112L74 144L26 144Z" fill="${glass}"/>
  </g>`;
}

function pGlyph(cx, cy, size, stroke, color) {
  const s = size / 100;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-14 -44 L-14 44 M-14 -44 L8 -44 A28 28 0 0 1 8 12 L-14 12"/>
  </g>`;
}

function bayPerspective(cx, top, bottom, topW, bottomW, stroke, color) {
  const lt = cx - topW / 2;
  const rt = cx + topW / 2;
  const lb = cx - bottomW / 2;
  const rb = cx + bottomW / 2;
  return `<path d="M${lt} ${top} L${lb} ${bottom} M${rt} ${top} L${rb} ${bottom} M${lt} ${top} L${rt} ${top}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function svgDoc(id, art, p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="${id}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg1}"/>
      <stop offset="1" stop-color="${p.bg2}"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="16"/>
    </filter>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${art}
</svg>`;
}

// ---------------------------------------------------------------------------
// Graphite palettes
// ---------------------------------------------------------------------------

const GRAPHITE = [
  { id: "lima", name: "Grafito + lima", bg1: "#0E1116", bg2: "#242A33", mark: "#FFFFFF", accent: "#C6FF00", line: "#C6FF00", mood: "Asfalto de noche y líneas de neón. La opción más técnica y la que más se separa del azul." },
  { id: "blanco", name: "Grafito + blanco", bg1: "#0E1116", bg2: "#242A33", mark: "#FFFFFF", accent: "#FFFFFF", line: "#FFFFFF", mood: "Monocromo total. Sobrio, casi de herramienta profesional." },
  { id: "ambar", name: "Grafito + ámbar", bg1: "#0E1116", bg2: "#242A33", mark: "#FFFFFF", accent: "#FFC857", line: "#FFFFFF", mood: "Asfalto y luz de faro. Cálido y premium." },
  { id: "cian", name: "Grafito + cian", bg1: "#0B1116", bg2: "#12303A", mark: "#FFFFFF", accent: "#00E5FF", line: "#00E5FF", mood: "Tecnología y sensor. El cian sobre grafito es muy limpio." },
  { id: "coral", name: "Grafito + coral", bg1: "#120E12", bg2: "#2A2028", mark: "#FFFFFF", accent: "#FF6B81", line: "#FFFFFF", mood: "Menos frío. El coral aporta humanidad al grafito." },
  { id: "verde", name: "Grafito + verde", bg1: "#0B1310", bg2: "#1D2B24", mark: "#FFFFFF", accent: "#47D7A0", line: "#47D7A0", mood: "Verde de señalización. Suave, casi menta." },
  { id: "violeta", name: "Grafito + violeta", bg1: "#100D1A", bg2: "#241C36", mark: "#FFFFFF", accent: "#B388FF", line: "#B388FF", mood: "Nocturno y creativo. Menos 'automoción', más app premium." },
  { id: "azul", name: "Grafito + azul", bg1: "#0A101C", bg2: "#16263F", mark: "#FFFFFF", accent: "#4DA3FF", line: "#4DA3FF", mood: "El puente entre el grafito y el azul de marca actual." },
  { id: "lima-suave", name: "Grafito claro + lima", bg1: "#1A1F26", bg2: "#2E3540", mark: "#FFFFFF", accent: "#C6FF00", line: "#C6FF00", mood: "Menos negro, más pizarra. El lima sigue mandando." },
  { id: "lima-blanco", name: "Lima en líneas, pin blanco", bg1: "#0E1116", bg2: "#242A33", mark: "#FFFFFF", accent: "#FFFFFF", line: "#C6FF00", mood: "El color se queda en el suelo; el pin vuelve a ser blanco. Más calmado." },
  { id: "lima-oscuro", name: "Lima + coche oscuro", bg1: "#0E1116", bg2: "#242A33", mark: "#3A414B", accent: "#C6FF00", line: "#C6FF00", mood: "El coche desaparece en el asfalto y solo quedan las líneas y el pin. Muy gráfico, pero menos 'coche'." },
  { id: "lima-p", name: "Lima + P en el suelo", bg1: "#0E1116", bg2: "#242A33", mark: "#FFFFFF", accent: "#C6FF00", line: "#C6FF00", mood: "La P pinta la plaza; el pin la reclama. La lectura más literal en grafito." },
];

const G = GRAPHITE[0];

// ---------------------------------------------------------------------------
// Perspective concepts
// ---------------------------------------------------------------------------

const perp = (p, opts = {}) => {
  const {
    topW = 400,
    botW = 520,
    yTop = 360,
    yBottom = 840,
    carW = 240,
    pinW = 150,
    pinY = 300,
    stop = false,
    pMark = false,
    arrow = false,
    car = true,
    pinMark = true,
    shadow = true,
    darkCar = false,
  } = opts;
  const carFill = darkCar ? "#3A414B" : p.mark;
  const carGlass = darkCar ? "#9AA3B2" : p.bg1;
  return `
    ${shadow ? `<ellipse cx="512" cy="${yBottom - 55}" rx="190" ry="34" fill="#000" opacity=".45" filter="url(#soft)"/>` : ""}
    ${bayPerspective(512, yTop, yBottom, topW, botW, 30, p.line)}
    ${stop ? `<rect x="422" y="${yTop + 44}" width="180" height="24" rx="12" fill="${p.line}"/>` : ""}
    ${arrow ? `<path d="M470 ${yBottom + 54} L512 ${yBottom + 6} L554 ${yBottom + 54}" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    ${pMark ? pGlyph(512, 610, 250, 44, p.line) : ""}
    ${car ? carTop(512, 630, carW, carFill, carGlass) : ""}
    ${pinMark ? pin(512, pinY, pinW, p.accent, { hole: 24, holeFill: p.bg1 }) : ""}
  `;
};

const CONCEPTS = [
  {
    id: "r3-persp-base",
    name: "Perspectiva base",
    tagline: "La plaza, el coche y el pin en su sitio.",
    description:
      "Trapecio sutil, sombra bajo el coche, pin pequeño apoyado en la línea de fondo. Es la versión ordenada de la plaza en perspectiva.",
    why: "La sombra da suelo y el pin ya no flota: su punta toca la línea de fondo. El coche sigue siendo el centro.",
    risk: "Sin un detalle de parking (tope, P) puede seguir leyéndose como un embudo.",
    tags: ["perspectiva", "sombra", "pin"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => perp(p),
  },
  {
    id: "r3-persp-stop",
    name: "Perspectiva con tope",
    tagline: "El detalle que la convierte en plaza.",
    description:
      "La misma plaza con un tope de ruedas en el fondo. El coche se detiene contra el tope y el pin marca la plaza desde arriba.",
    why: "El tope es el detalle que dice 'plaza de aparcamiento' sin texto. La perspectiva ya no tiene que cargar con toda la explicación.",
    risk: "El tope y la línea de fondo pueden leerse como dos líneas. Hay que separarlos lo suficiente.",
    tags: ["perspectiva", "tope", "plaza"],
    scores: { clarity: 5, originality: 4, fit: 5 },
    art: (p) => perp(p, { stop: true }),
  },
  {
    id: "r3-persp-p",
    name: "Perspectiva con P",
    tagline: "La P pintada en el asfalto.",
    description:
      "Plaza en perspectiva con una P enorme en el suelo, sin coche, y un pin pequeño en el fondo. Es la plaza más literal.",
    why: "La P no deja dudas: es una plaza de parking. La perspectiva le da profundidad y el pin la reclama.",
    risk: "Sin coche, no dice 'tu coche'. Puede parecer una app de reserva o de garaje.",
    tags: ["perspectiva", "P", "suelo"],
    scores: { clarity: 5, originality: 4, fit: 4 },
    art: (p) => perp(p, { pMark: true, car: false, pinW: 150 }),
  },
  {
    id: "r3-persp-arrow",
    name: "Perspectiva con flecha",
    tagline: "Entra por aquí.",
    description:
      "La plaza, el coche y una flecha en la entrada. La perspectiva y la flecha cuentan el movimiento de entrar.",
    why: "La flecha refuerza la lectura de plaza y de acción. Es la versión más explícita.",
    risk: "Cuatro elementos. A 48 px la flecha se convierte en un punto y ensucia.",
    tags: ["perspectiva", "flecha", "entrada"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    art: (p) => perp(p, { arrow: true, yBottom: 800 }),
  },
  {
    id: "r3-persp-floor",
    name: "Pin pintado en el suelo",
    tagline: "El pin ya no flota: está en el asfalto.",
    description:
      "Un pin grande pintado en el suelo de la plaza, con el coche detrás. El pin es parte de la plaza, no una etiqueta externa.",
    why: "Resuelve el problema del pin flotante: lo convierte en señalización del suelo, como la P.",
    risk: "Un pin tumbado en el suelo puede parecer una mancha. A 48 px se pierde la forma.",
    tags: ["perspectiva", "pin", "suelo"],
    scores: { clarity: 3, originality: 5, fit: 4 },
    art: (p) => `
      <ellipse cx="512" cy="760" rx="210" ry="40" fill="#000" opacity=".35" filter="url(#soft)"/>
      ${bayPerspective(512, 360, 840, 400, 520, 30, p.line)}
      ${pin(512, 640, 300, p.accent, { hole: 42, holeFill: p.bg1 })}
      ${carTop(512, 520, 150, p.mark, p.bg1)}`,
  },
  {
    id: "r3-persp-deep",
    name: "Perspectiva profunda",
    tagline: "Más fuga, más profundidad.",
    description:
      "Una perspectiva más agresiva: la línea de fondo es mucho más estrecha que la entrada. La plaza se hunde hacia el fondo.",
    why: "La fuga exagera la profundidad y hace la escena más cinematográfica.",
    risk: "Es la que más se acerca al embudo. Solo funciona si el coche y la sombra anclan la escala.",
    tags: ["perspectiva", "fuga", "profundidad"],
    scores: { clarity: 3, originality: 4, fit: 3 },
    art: (p) => perp(p, { topW: 300, botW: 580, carW: 200 }),
  },
  {
    id: "r3-persp-dark",
    name: "Coche oscuro",
    tagline: "El coche se funde con el asfalto.",
    description:
      "El coche es gris oscuro, casi del color del fondo; las líneas y el pin son lima. La plaza se lee por la señalización, no por el coche.",
    why: "Es la versión más gráfica y la que mejor funciona en grafito: el coche es una sombra dentro de una plaza de neón.",
    risk: "El coche pierde presencia. A 48 px puede parecer un hueco vacío.",
    tags: ["perspectiva", "coche oscuro", "neón"],
    scores: { clarity: 3, originality: 5, fit: 4 },
    art: (p) => perp(p, { darkCar: true, stop: true, carW: 215 }),
  },
  {
    id: "r3-persp-minimal",
    name: "Perspectiva mínima",
    tagline: "Solo líneas, coche y pin.",
    description:
      "Sin sombra, sin tope y sin flecha: la geometría de la plaza, el coche y el pin. Es el mínimo de la familia.",
    why: "Menos elementos, más claridad. La perspectiva sutil y el pin pequeño bastan.",
    risk: "Al quitar la sombra y el tope, la plaza vuelve a parecer un embudo.",
    tags: ["perspectiva", "mínimo", "geometría"],
    scores: { clarity: 4, originality: 3, fit: 4 },
    art: (p) => perp(p, { shadow: false }),
  },
  {
    id: "r3-persp-double",
    name: "Plaza doble",
    tagline: "Dos plazas: una llena, una marcada.",
    description:
      "Dos plazas contiguas en perspectiva. El coche ocupa la izquierda y el pin marca la derecha. Es la lectura de parking más literal sin usar una P.",
    why: "Dos plazas seguidas convierten el trapecio en una fila de aparcamiento. Ya no hay duda de que es un parking.",
    risk: "Más elementos y menos espacio por plaza. A 48 px el coche y el pin se empequeñecen.",
    tags: ["perspectiva", "dos plazas", "fila"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => `
      <ellipse cx="420" cy="785" rx="110" ry="24" fill="#000" opacity=".45" filter="url(#soft)"/>
      <path d="M340 360 L300 840 M512 360 L512 840 M684 360 L724 840 M340 360 L684 360" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
      ${carTop(420, 630, 150, p.mark, p.bg1)}
      ${pin(598, 300, 120, p.accent, { hole: 20, holeFill: p.bg1 })}`,
  },
  {
    id: "r3-persp-double-stop",
    name: "Doble con topes",
    tagline: "Dos plazas, dos topes, un coche.",
    description:
      "Dos plazas contiguas con su tope de ruedas. El coche ocupa la izquierda y el pin marca la derecha. Es la versión más completa de la fila de aparcamiento.",
    why: "Los topes individuales rematan cada plaza y refuerzan la lectura de parking. El pin ya no tiene que explicar la geometría.",
    risk: "Muchos elementos para 48 px: dos topes, tres líneas, coche y pin. Es un icono para 96+.",
    tags: ["perspectiva", "dos plazas", "topes"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => `
      <ellipse cx="420" cy="785" rx="110" ry="24" fill="#000" opacity=".45" filter="url(#soft)"/>
      <path d="M340 360 L300 840 M512 360 L512 840 M684 360 L724 840 M340 360 L684 360" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="342" y="404" width="148" height="18" rx="9" fill="${p.line}"/>
      <rect x="534" y="404" width="148" height="18" rx="9" fill="${p.line}"/>
      ${carTop(420, 640, 145, p.mark, p.bg1)}
      ${pin(598, 300, 120, p.accent, { hole: 20, holeFill: p.bg1 })}`,
  },
  {
    id: "r3-persp-double-p",
    name: "Doble con P",
    tagline: "Una plaza con coche, otra con P.",
    description:
      "Dos plazas: el coche en la izquierda y una P pintada en la derecha, con el pin encima. La P y el pin comparten la plaza vacía.",
    why: "La P explica el parking y el pin reclama la plaza. El coche explica el uso.",
    risk: "La P y el pin compiten en la misma plaza. A 48 px la P se convierte en una mancha.",
    tags: ["perspectiva", "dos plazas", "P"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => `
      <ellipse cx="420" cy="785" rx="110" ry="24" fill="#000" opacity=".45" filter="url(#soft)"/>
      <path d="M340 360 L300 840 M512 360 L512 840 M684 360 L724 840 M340 360 L684 360" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
      ${carTop(420, 630, 150, p.mark, p.bg1)}
      ${pGlyph(598, 640, 150, 28, p.line)}
      ${pin(598, 300, 120, p.accent, { hole: 20, holeFill: p.bg1 })}`,
  },
  {
    id: "r3-persp-double-dark",
    name: "Doble con coche oscuro",
    tagline: "Un coche fantasma en una plaza de neón.",
    description:
      "Dos plazas en grafito, coche oscuro con ventanas claras en la izquierda y pin lima en la derecha. El coche se funde con el asfalto.",
    why: "Es la variante más atmosférica: el coche es una silueta y la plaza la dibujan las líneas y el pin.",
    risk: "El coche casi desaparece. A 48 px solo quedan las líneas y dos manchas.",
    tags: ["perspectiva", "dos plazas", "coche oscuro"],
    scores: { clarity: 2, originality: 5, fit: 4 },
    art: (p) => `
      <ellipse cx="420" cy="785" rx="110" ry="24" fill="#000" opacity=".45" filter="url(#soft)"/>
      <path d="M340 360 L300 840 M512 360 L512 840 M684 360 L724 840 M340 360 L684 360" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
      ${carTop(420, 630, 150, "#3A414B", "#9AA3B2")}
      ${pin(598, 300, 120, p.accent, { hole: 20, holeFill: p.bg1 })}`,
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(join(ROOT, "round3"), { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

for (const c of CONCEPTS) {
  const svg = svgDoc(c.id, c.art(G), G);
  const svgPath = join(SVG_DIR, `${c.id}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${c.id}-${size}.png`)]);
  }
  console.log("rendered", c.id);
}

// Palette cards: perspective bay + negative pin per palette.
for (const p of GRAPHITE) {
  for (const kind of ["bay", "pin"]) {
    const id = `r3-${p.id}-${kind}`;
    const art =
      kind === "bay"
        ? perp(p, { stop: true })
        : (() => {
            const m = `m-${p.id}`;
            return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${carSide(512, 360, 350, "black", "black")}</mask></defs>
              <g mask="url(#${m})">${pin(512, 470, 560, p.accent)}</g>`;
          })();
    const svg = svgDoc(id, art, p);
    const svgPath = join(SVG_DIR, `${id}.svg`);
    writeFileSync(svgPath, svg);
    for (const size of SIZES) {
      execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${id}-${size}.png`)]);
    }
  }
  console.log("palette", p.id);
}

// Matrix: 3 bay variants x 4 accents.
const ACCENTS = ["lima", "blanco", "ambar", "cian"];
const VARIANTS = ["base", "stop", "p"];
for (const variant of VARIANTS) {
  for (const acc of ACCENTS) {
    const p = GRAPHITE.find((x) => x.id === acc);
    const opts = variant === "stop" ? { stop: true } : variant === "p" ? { pMark: true, car: false, pinW: 150 } : {};
    const id = `r3-matrix-${variant}-${acc}`;
    const svg = svgDoc(id, perp(p, opts), p);
    const svgPath = join(SVG_DIR, `${id}.svg`);
    writeFileSync(svgPath, svg);
    execFileSync("rsvg-convert", ["-w", "192", "-h", "192", svgPath, "-o", join(PNG_DIR, `${id}-192.png`)]);
    execFileSync("rsvg-convert", ["-w", "64", "-h", "64", svgPath, "-o", join(PNG_DIR, `${id}-64.png`)]);
  }
}

// Contact sheet
try {
  const files = CONCEPTS.map((c) => join(PNG_DIR, `${c.id}-192.png`));
  execFileSync("magick", ["montage", ...files, "-tile", "4x", "-geometry", "+14+14", "-background", "#0b0f17", join(ROOT, "round3", "contact-sheet.png")]);
} catch (error) {
  console.warn("montage failed:", error.message);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const hexLum = (hex) => {
  const h = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = rgb.map(f);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const la = hexLum(a);
  const lb = hexLum(b);
  return ((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2);
};

const mix = (a, b) => {
  const pa = a.replace("#", "");
  const pb = b.replace("#", "");
  const ch = (i) => Math.round((parseInt(pa.slice(i, i + 2), 16) + parseInt(pb.slice(i, i + 2), 16)) / 2);
  return `#${[0, 2, 4].map((i) => ch(i).toString(16).padStart(2, "0")).join("")}`;
};

const card = (c) => `
  <article class="card">
    <div class="card-top"><span class="chip chip-persp">Perspectiva</span></div>
    <div class="preview-wrap">
      <div class="preview"><img src="round3/png/${c.id}-512.png" alt="${c.name}" loading="lazy"></div>
      <div class="sizes">
        <div><img src="round3/png/${c.id}-96.png" alt=""><span>96</span></div>
        <div><img src="round3/png/${c.id}-48.png" alt=""><span>48</span></div>
      </div>
    </div>
    <h3>${c.name}</h3>
    <p class="tagline">${c.tagline}</p>
    <div class="tags">${c.tags.map((t) => `<span>${t}</span>`).join("")}</div>
    <details>
      <summary>Por qué funciona / riesgo</summary>
      <p>${c.description}</p>
      <p class="note"><strong>Por qué</strong> ${c.why}</p>
      <p class="note risk"><strong>Riesgo</strong> ${c.risk}</p>
      <div class="score-row">
        ${score("Legibilidad 48", c.scores.clarity)}
        ${score("Originalidad", c.scores.originality)}
        ${score("Encaje", c.scores.fit)}
      </div>
    </details>
  </article>`;

function score(label, value) {
  return `<div class="score"><div class="score-head"><span>${label}</span><b>${value}/5</b></div><div class="bar"><i style="width:${(value / 5) * 100}%"></i></div></div>`;
}

const paletteCard = (p) => `
  <article class="palette-card">
    <div class="palette-head">
      <h3>${p.name}</h3>
      <div class="swatches">
        ${[p.bg1, p.bg2, p.mark, p.accent].map((c) => `<span style="background:${c}" title="${c}"></span>`).join("")}
      </div>
    </div>
    <p class="tagline">${p.mood}</p>
    <div class="palette-icons">
      <div class="palette-icon">
        <div class="preview small"><img src="round3/png/r3-${p.id}-bay-512.png" alt="Plaza ${p.name}"></div>
        <div class="sizes"><div><img src="round3/png/r3-${p.id}-bay-96.png" alt=""><span>96</span></div><div><img src="round3/png/r3-${p.id}-bay-48.png" alt=""><span>48</span></div></div>
      </div>
      <div class="palette-icon">
        <div class="preview small"><img src="round3/png/r3-${p.id}-pin-512.png" alt="Pin ${p.name}"></div>
        <div class="sizes"><div><img src="round3/png/r3-${p.id}-pin-96.png" alt=""><span>96</span></div><div><img src="round3/png/r3-${p.id}-pin-48.png" alt=""><span>48</span></div></div>
      </div>
    </div>
    <div class="contrast">
      <span>Marca/fondo <b>${contrast(p.mark, mix(p.bg1, p.bg2))}:1</b></span>
      <span>Línea/fondo <b>${contrast(p.line, mix(p.bg1, p.bg2))}:1</b></span>
      <span>Acento/fondo <b>${contrast(p.accent, mix(p.bg1, p.bg2))}:1</b></span>
    </div>
  </article>`;

const matrix = (variant, label) => `
  <div class="matrix-row">
    <div class="matrix-label">${label}</div>
    ${ACCENTS.map((acc) => {
      const p = GRAPHITE.find((x) => x.id === acc);
      return `<div class="matrix-cell"><img src="round3/png/r3-matrix-${variant}-${acc}-192.png" alt="${label} ${p.name}"><span>${p.name.replace("Grafito + ", "")}</span></div>`;
    }).join("")}
  </div>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 3 · perspectiva + grafito</title>
<style>
  :root { --bg:#080b12; --panel:#101725; --panel-2:#0c1320; --line:#1d2a40; --text:#e9f0ff; --muted:#94a4c2; --blue:#4da3ff; --coral:#ff6b81; --lime:#c6ff00; --green:#47d7a0; }
  * { box-sizing: border-box; }
  body { margin:0; background: radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%), radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%), var(--bg); color:var(--text); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing:antialiased; }
  a { color:var(--blue); }
  .wrap { width:min(1360px, calc(100% - 40px)); margin:0 auto; }
  header.hero { padding:46px 0 10px; }
  .back { display:inline-flex; gap:8px; align-items:center; color:var(--muted); text-decoration:none; font-size:13px; margin-bottom:24px; }
  .back:hover { color:var(--text); }
  .kicker { color:var(--lime); font-weight:700; letter-spacing:.14em; text-transform:uppercase; font-size:12px; }
  h1 { font-size:clamp(34px,5vw,62px); line-height:.98; letter-spacing:-.035em; margin:14px 0 16px; max-width:980px; }
  h1 em { font-style:normal; color:var(--lime); }
  .lede { color:var(--muted); font-size:18px; max-width:840px; }
  .hero-actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:22px; }
  .pill { border:1px solid var(--line); background:rgba(16,23,37,.7); border-radius:999px; padding:8px 13px; font-size:13px; color:var(--muted); }
  .pill b { color:var(--text); }
  .section { padding:30px 0 8px; }
  .section h2 { font-size:13px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0 0 14px; }
  .section-note { color:var(--muted); max-width:840px; margin:-4px 0 16px; font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; padding-bottom:12px; }
  .card { border:1px solid var(--line); background:linear-gradient(180deg,var(--panel) 0%,var(--panel-2) 100%); border-radius:20px; padding:14px; display:flex; flex-direction:column; }
  .card:hover { border-color:#2d4a76; }
  .card-top { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
  .chip { font-size:11px; letter-spacing:.03em; padding:4px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  .chip-persp { color:#0b1400; background:var(--lime); border-color:var(--lime); font-weight:700; }
  .preview-wrap { display:flex; gap:10px; align-items:flex-end; margin-bottom:12px; }
  .preview { width:132px; height:132px; border-radius:28px; overflow:hidden; flex:none; background:#0a1220; box-shadow:0 12px 30px rgba(0,0,0,.35); }
  .preview.small { width:110px; height:110px; border-radius:24px; }
  .preview img { width:100%; height:100%; display:block; }
  .sizes { display:flex; flex-direction:column; gap:8px; align-items:center; }
  .sizes div { display:flex; flex-direction:column; align-items:center; gap:2px; color:var(--muted); font-size:11px; }
  .sizes div:first-child img { width:96px; height:96px; border-radius:20px; }
  .sizes div:last-child img { width:48px; height:48px; border-radius:11px; }
  h3 { margin:2px 0 4px; font-size:16px; letter-spacing:-.01em; }
  .tagline { color:var(--muted); margin:0 0 10px; font-size:13px; }
  .tags { display:flex; gap:5px; flex-wrap:wrap; margin-bottom:12px; }
  .tags span { font-size:11px; color:#8fb0e0; background:#12213a; border-radius:6px; padding:2px 6px; }
  details { margin-top:auto; border-top:1px solid var(--line); padding-top:10px; }
  summary { cursor:pointer; color:var(--blue); font-size:13px; }
  details p { color:#c6d5ee; font-size:13px; margin:10px 0 0; }
  .note { border:1px solid var(--line); border-radius:10px; padding:8px 10px; background:#0d1626; }
  .note strong { display:block; font-size:10px; letter-spacing:.1em; text-transform:uppercase; color:var(--green); margin-bottom:2px; }
  .note.risk strong { color:var(--coral); }
  .score-row { display:grid; gap:6px; margin-top:10px; }
  .score-head { display:flex; justify-content:space-between; font-size:11px; color:var(--muted); }
  .score-head b { color:var(--text); }
  .bar { height:6px; background:#14233a; border-radius:999px; overflow:hidden; }
  .bar i { display:block; height:100%; background:linear-gradient(90deg,var(--lime),var(--coral)); border-radius:999px; }

  .palette-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(340px,1fr)); gap:16px; }
  .palette-card { border:1px solid var(--line); background:linear-gradient(180deg,var(--panel) 0%,var(--panel-2) 100%); border-radius:20px; padding:16px; }
  .palette-head { display:flex; justify-content:space-between; align-items:center; gap:12px; }
  .palette-head h3 { margin:0; }
  .swatches { display:flex; gap:4px; }
  .swatches span { width:18px; height:18px; border-radius:5px; border:1px solid rgba(255,255,255,.15); }
  .palette-icons { display:flex; gap:18px; flex-wrap:wrap; margin:12px 0; }
  .palette-icon { display:flex; gap:8px; align-items:flex-end; }
  .contrast { display:flex; gap:14px; flex-wrap:wrap; color:var(--muted); font-size:12px; border-top:1px solid var(--line); padding-top:10px; }
  .contrast b { color:var(--text); }

  .matrix { border:1px solid var(--line); border-radius:20px; padding:18px; background:var(--panel-2); overflow-x:auto; }
  .matrix-row { display:grid; grid-template-columns:120px repeat(4, minmax(140px, 1fr)); gap:10px; align-items:center; margin-bottom:10px; }
  .matrix-label { color:var(--muted); font-size:13px; }
  .matrix-cell { display:flex; flex-direction:column; align-items:center; gap:6px; }
  .matrix-cell img { width:96px; height:96px; border-radius:20px; }
  .matrix-cell span { font-size:11px; color:var(--muted); }
  footer { border-top:1px solid var(--line); color:var(--muted); padding:24px 0 60px; font-size:13px; margin-top:30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="index.html">← Laboratorio completo</a>
    <div class="kicker">AutoSpot · ronda 3</div>
    <h1>Perspectiva y <em>grafito</em>.</h1>
    <p class="lede">Doce formas de dar profundidad a la plaza y doce variantes del tema grafito. La idea: asfalto oscuro, líneas de señalización y un pin que ya no flota.</p>
    <div class="hero-actions">
      <span class="pill"><b>12</b> perspectivas</span>
      <span class="pill"><b>12</b> paletas grafito</span>
      <span class="pill">Matriz de 3 × 4</span>
      <span class="pill">Mismo lenguaje SVG</span>
      <a class="pill" href="ronda-2.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 2: perfil, plaza y color →</a>
      <a class="pill" href="ronda-4.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 4: triple →</a>
    </div>
  </header>

  <section class="section" id="persp">
    <h2>Plaza en perspectiva</h2>
    <p class="section-note">La clave es que el pin deje de flotar y que haya una pista de suelo: sombra, tope, P o flecha. Sin una de esas anclas, el trapecio vuelve a leerse como un embudo.</p>
    <div class="grid">${CONCEPTS.map(card).join("")}</div>
  </section>

  <section class="section" id="grafito">
    <h2>Grafito</h2>
    <p class="section-note">El tema se prueba con la plaza con tope y con el pin negativo. En la plaza el pin va sobre el fondo, así que el acento tiene que contrastar con el grafito; en el pin negativo, el acento es el propio pin.</p>
    <div class="palette-grid">${GRAPHITE.map(paletteCard).join("")}</div>
  </section>

  <section class="section" id="matrix">
    <h2>Matriz: tres plazas × cuatro acentos</h2>
    <p class="section-note">La misma geometría con lima, blanco, ámbar y cian. Sirve para comparar el peso del color sin distraerse con el texto.</p>
    <div class="matrix">
      ${matrix("base", "Base")}
      ${matrix("stop", "Con tope")}
      ${matrix("p", "Con P")}
    </div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round3/svg/</code> y los PNG en <code>store/icon-lab/round3/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round3.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-3.html"), html);
console.log("ronda-3.html ready");
