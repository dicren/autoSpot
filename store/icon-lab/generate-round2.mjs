#!/usr/bin/env node
// Round 2: side-view car, parking bay and colour exploration.
// Usage: node store/icon-lab/generate-round2.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SVG_DIR = join(ROOT, "round2", "svg");
const PNG_DIR = join(ROOT, "round2", "png");

const WHITE = "#FFFFFF";
const CORAL = "#FF6B81";
const GLASS = "#0077FF";

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

function pin(cx, cy, w, fill, { hole = 0, holeFill = GLASS, rotate = 0 } = {}) {
  const s = w / 100;
  const h = 138 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const holeCircle = hole
    ? `<circle cx="50" cy="50" r="${hole / s}" fill="${holeFill}"/>`
    : "";
  const rot = rotate ? ` rotate(${rotate} 50 69)` : "";
  return `<g transform="translate(${x} ${y}) scale(${s})${rot}">
    <path d="M50 138C50 138 0 84 0 50A50 50 0 1 1 100 50C100 84 50 138 50 138Z" fill="${fill}"/>
    ${holeCircle}
  </g>`;
}

// Side view, facing right. The wheels are drawn first so the body covers their
// upper half; the hubs are drawn on top so they stay visible.
function carSide(cx, cy, w, fill, glass = GLASS) {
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

function carTop(cx, cy, w, fill, glass = GLASS) {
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

function bay(cx, top, bottom, width, stroke, color, back = true) {
  const left = cx - width / 2;
  const right = cx + width / 2;
  return `<path d="M${left} ${top} L${left} ${bottom} M${right} ${top} L${right} ${bottom}${back ? ` M${left} ${top} L${right} ${top}` : ""}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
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
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${art}
</svg>`;
}

// ---------------------------------------------------------------------------
// Palettes
// ---------------------------------------------------------------------------

const PALETTES = [
  { id: "azul", name: "Azul AutoSpot", bg1: "#0057E7", bg2: "#00A3FF", mark: "#FFFFFF", accent: "#FF6B81", mood: "El actual. Tecnológico, seguro y ya asociado a la app." },
  { id: "noche", name: "Azul noche", bg1: "#071A3A", bg2: "#123C8C", mark: "#FFFFFF", accent: "#FFC857", mood: "Más premium y nocturno; el ámbar aporta calidez." },
  { id: "teal", name: "Teal", bg1: "#003B36", bg2: "#00A896", mark: "#FFFFFF", accent: "#FF7A59", mood: "Fresco y menos genérico que el azul; buen contraste." },
  { id: "verde", name: "Verde", bg1: "#0B3D2E", bg2: "#1DB954", mark: "#FFFFFF", accent: "#E9FF70", mood: "Energía y sostenibilidad; el lima es muy visible." },
  { id: "naranja", name: "Naranja", bg1: "#7A2E00", bg2: "#FF7A00", mark: "#FFFFFF", accent: "#062E6F", mood: "Cálido y urgente; el azul marino equilibra." },
  { id: "coral", name: "Coral", bg1: "#7A0C1E", bg2: "#FF4D5E", mark: "#FFFFFF", accent: "#FFF3E0", mood: "Pasión y movimiento; el crema suaviza." },
  { id: "morado", name: "Morado", bg1: "#2B0B5E", bg2: "#7B2CBF", mark: "#FFFFFF", accent: "#C6FF00", mood: "Creativo y nocturno; el lima es eléctrico." },
  { id: "grafito", name: "Grafito", bg1: "#111418", bg2: "#2B2F36", mark: "#FFFFFF", accent: "#C6FF00", mood: "Sobrio y técnico; el lima es el único color." },
  { id: "crema", name: "Crema", bg1: "#F4F1E8", bg2: "#E6E0D2", mark: "#0B3D2E", accent: "#FF6B81", mood: "Editorial y cálido; el verde profundo da seriedad." },
  { id: "amarillo", name: "Amarillo", bg1: "#FFC300", bg2: "#FFD60A", mark: "#111418", accent: "#062E6F", mood: "Muy visible y optimista; el azul marino del pin evita el blanco sobre amarillo." },
  { id: "rosa", name: "Rosa", bg1: "#FF4D8D", bg2: "#FF7AA8", mark: "#101B3B", accent: "#FFFFFF", mood: "Atrevido y memorable; el navy ancla." },
  { id: "cian", name: "Cian", bg1: "#00C2FF", bg2: "#5CE1FF", mark: "#062E6F", accent: "#FFFFFF", mood: "Fresco y digital; el navy da contraste." },
];

const DEFAULT = PALETTES[0];

// ---------------------------------------------------------------------------
// Art: side car
// ---------------------------------------------------------------------------

const SIDE = [
  {
    id: "r2-side-roof",
    name: "Pin sobre el techo",
    tagline: "La versión ordenada del concepto actual.",
    description:
      "Coche de perfil grande y pin pequeño justo encima del techo, con la punta tocándolo. El coche manda y el pin marca.",
    why: "Es la lectura más directa: hay un coche y hay una ubicación. La punta que toca el techo conecta los dos símbolos.",
    risk: "El pin puede parecer un taxi o una antena. Si es muy pequeño, desaparece a 48 px.",
    tags: ["perfil", "techo", "pin pequeño"],
    scores: { clarity: 5, originality: 3, fit: 5 },
    art: (p) => `${carSide(512, 650, 570, p.mark, p.bg2)}${pin(512, 360, 210, p.accent, { hole: 36, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-roof-big",
    name: "Pin protagonista",
    tagline: "El pin manda; el coche lo acompaña.",
    description:
      "Coche más pequeño y pin grande y sólido sobre el techo. Es el equilibrio contrario: primero la ubicación, después el coche.",
    why: "Si el icono tiene que leerse como 'ubicación' antes que como 'coche', este reparto de pesos funciona mejor.",
    risk: "El coche pierde detalle y a 48 px puede parecer una base cualquiera.",
    tags: ["perfil", "pin grande", "ubicación"],
    scores: { clarity: 4, originality: 3, fit: 5 },
    art: (p) => `${carSide(512, 690, 470, p.mark, p.bg2)}${pin(512, 330, 300, p.accent, { hole: 48, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-front",
    name: "Pin delante del morro",
    tagline: "El destino está justo delante.",
    description:
      "El pin flota sobre el capó, hacia la derecha, como una señal de destino. El coche mira hacia el pin.",
    why: "La composición tiene dirección: el coche va hacia la ubicación. Es más narrativo que el pin centrado.",
    risk: "Rompe la simetría y a 48 px el pin puede salirse del centro óptico del icono.",
    tags: ["perfil", "morro", "dirección"],
    scores: { clarity: 4, originality: 4, fit: 4 },
    art: (p) => `${carSide(470, 660, 540, p.mark, p.bg2)}${pin(750, 380, 190, p.accent, { hole: 32, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-back",
    name: "Pin detrás del maletero",
    tagline: "El coche ya está aparcado; el pin lo recuerda.",
    description:
      "El pin queda detrás del coche, a la izquierda, como el punto que se deja atrás al aparcar.",
    why: "Cuenta el momento posterior: el coche está quieto y la ubicación queda guardada detrás.",
    risk: "La lectura es más lenta y el pin parece un globo pegado al maletero.",
    tags: ["perfil", "maletero", "después"],
    scores: { clarity: 4, originality: 3, fit: 4 },
    art: (p) => `${carSide(552, 660, 540, p.mark, p.bg2)}${pin(270, 380, 190, p.accent, { hole: 32, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-halo",
    name: "Pin de fondo",
    tagline: "El coche vive dentro del pin.",
    description:
      "Un pin grande y coral detrás del coche blanco. El coche tapa el centro y el pin asoma por arriba y por abajo.",
    why: "Las dos siluetas se funden y el resultado tiene más cuerpo que un pin flotante.",
    risk: "El pin de fondo puede leerse como una mancha. A 48 px el coche y el pin se convierten en una sola forma.",
    tags: ["perfil", "fondo", "capas"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    art: (p) => `${pin(512, 520, 620, p.accent, { hole: 90, holeFill: p.bg2 })}${carSide(512, 700, 540, p.mark, p.bg2)}`,
  },
  {
    id: "r2-side-door",
    name: "Pin en la puerta",
    tagline: "Una insignia de ubicación sobre la chapa.",
    description:
      "Pin coral pequeño sobre la puerta del coche, como una pegatina. El coche sigue siendo el protagonista y el pin añade la capa de ubicación.",
    why: "El pin pertenece al coche, no flota. Es un detalle de producto y no una señal exterior.",
    risk: "A 48 px el pin se convierte en un punto; el coche manda y el mensaje de ubicación se pierde.",
    tags: ["perfil", "puerta", "pegatina"],
    scores: { clarity: 3, originality: 3, fit: 4 },
    art: (p) => `${carSide(512, 650, 570, p.mark, p.bg2)}${pin(560, 680, 120, p.accent, { hole: 24, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-route",
    name: "Coche con ruta",
    tagline: "El camino de vuelta termina en el coche.",
    description:
      "Una ruta discontinua entra desde la izquierda y termina en el coche; el pin marca el techo. Es la versión 'volver' del coche de perfil.",
    why: "Añade la utilidad principal (volver al coche) sin renunciar al coche de perfil.",
    risk: "La ruta y el pin compiten. A 48 px la ruta se pierde y solo queda el coche con un punto.",
    tags: ["perfil", "ruta", "volver"],
    scores: { clarity: 3, originality: 4, fit: 5 },
    art: (p) => `<path d="M240 790 C340 760 380 700 430 690" fill="none" stroke="${p.mark}" stroke-width="24" stroke-linecap="round" stroke-dasharray="2 34"/>
      ${carSide(590, 660, 520, p.mark, p.bg2)}
      ${pin(590, 350, 190, p.accent, { hole: 32, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-side-minimal",
    name: "Coche mínimo",
    tagline: "Sin ventanas ni ruedas: solo la silueta.",
    description:
      "Un coche de perfil reducido a una silueta plana, sin ventanillas ni ruedas, con el pin encima. Es el más limpio de la familia.",
    why: "A 48 px no hay detalle que se pierda: la silueta y el pin bastan.",
    risk: "Sin ruedas ni ventanas el coche puede parecer una lanzadera o un mando. Se pierde el 'coche' a cambio de limpieza.",
    tags: ["perfil", "mínimo", "silueta"],
    scores: { clarity: 5, originality: 3, fit: 4 },
    art: (p) => `${carSide(512, 650, 570, p.mark, p.mark)}${pin(512, 350, 220, p.accent, { hole: 38, holeFill: p.bg2 })}`,
  },
];

// ---------------------------------------------------------------------------
// Art: parking bay
// ---------------------------------------------------------------------------

const BAY = [
  {
    id: "r2-bay-open",
    name: "Plaza abierta",
    tagline: "Dos líneas, un coche y una pin.",
    description:
      "Plaza vista desde arriba: dos líneas laterales gruesas, línea de fondo, coche dentro y pin sobre la línea de fondo. La entrada queda abajo, libre.",
    why: "La U abierta por abajo se lee como plaza; el coche está dentro y el pin marca el fondo. Es la versión más literal y clara.",
    risk: "Sigue siendo una escena con tres elementos. A 48 px el coche y las líneas pueden fundirse.",
    tags: ["plaza", "U", "coche", "pin"],
    scores: { clarity: 4, originality: 3, fit: 5 },
    art: (p) => `${bay(512, 380, 820, 420, 34, p.mark)}
      ${carTop(512, 640, 210, p.mark, p.bg2)}
      ${pin(512, 280, 170, p.accent, { hole: 30, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-wheelstop",
    name: "Plaza con tope",
    tagline: "El detalle que la convierte en plaza.",
    description:
      "Igual que la plaza abierta, pero con un tope de ruedas en el fondo. El coche toca el tope y el pin marca la plaza.",
    why: "El tope es el detalle que dice 'esto es una plaza de aparcamiento' sin necesidad de texto.",
    risk: "Un elemento más. Si el tope es muy fino, no se ve; si es muy grueso, tapa al coche.",
    tags: ["plaza", "tope", "coche", "pin"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => `${bay(512, 380, 820, 420, 34, p.mark)}
      <rect x="432" y="412" width="160" height="26" rx="13" fill="${p.mark}"/>
      ${carTop(512, 650, 205, p.mark, p.bg2)}
      ${pin(512, 280, 170, p.accent, { hole: 30, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-perspective",
    name: "Plaza en perspectiva",
    tagline: "Una plaza con profundidad.",
    description:
      "Trapecio abierto por abajo, más ancho en la entrada, con el coche dentro y el pin en el fondo. La perspectiva da volumen.",
    why: "El trapecio es la forma que dibuja una plaza en un plano y en una foto. Se reconoce antes que una U plana.",
    risk: "La perspectiva y el coche de arriba no siempre encajan; puede parecer un embudo.",
    tags: ["plaza", "perspectiva", "trapecio"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => `${bayPerspective(512, 380, 840, 400, 500, 34, p.mark)}
      ${carTop(512, 660, 195, p.mark, p.bg2)}
      ${pin(512, 280, 170, p.accent, { hole: 30, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-p",
    name: "Plaza con P",
    tagline: "La P pintada en el suelo.",
    description:
      "Una plaza con una P enorme pintada en el suelo, sin coche, y un pin pequeño arriba. Es la plaza más literal.",
    why: "La P es el símbolo universal de aparcamiento. Al estar dentro de la plaza, no hay duda.",
    risk: "Sin coche, no dice 'tu coche'. Puede parecer una app de reserva de plazas.",
    tags: ["plaza", "P", "suelo", "pin"],
    scores: { clarity: 5, originality: 3, fit: 4 },
    art: (p) => `${bay(512, 380, 820, 420, 34, p.mark)}
      ${pGlyph(512, 590, 280, 46, p.mark)}
      ${pin(512, 270, 160, p.accent, { hole: 28, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-pin-only",
    name: "Plaza con pin dentro",
    tagline: "La plaza es el pin.",
    description:
      "Una plaza vacía con un pin grande plantado en el centro. El pin ocupa el sitio del coche.",
    why: "Es el mínimo de la familia: plaza + ubicación, sin coche. A 48 px se lee como una U con un pin.",
    risk: "El pin tapa la plaza y el coche desaparece. Puede leerse como 'plaza libre', no 'tu coche aparcado'.",
    tags: ["plaza", "pin", "vacía"],
    scores: { clarity: 4, originality: 4, fit: 3 },
    art: (p) => `${bay(512, 380, 820, 420, 34, p.mark)}
      ${pin(512, 560, 300, p.accent, { hole: 50, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-car-only",
    name: "Plaza con coche",
    tagline: "Sin pin: ¿basta la escena?",
    description:
      "La plaza y el coche, sin ningún símbolo de ubicación. Es el control para saber cuánto aporta el pin.",
    why: "La plaza y el coche ya cuentan 'aparcado'. El pin añade 'guardado'.",
    risk: "Sin pin, no hay ubicación. Podría ser una app de reserva o de garaje.",
    tags: ["plaza", "coche", "control"],
    scores: { clarity: 5, originality: 2, fit: 3 },
    art: (p) => `${bay(512, 380, 820, 420, 34, p.mark)}
      ${carTop(512, 620, 220, p.mark, p.bg2)}`,
  },
  {
    id: "r2-bay-arrow",
    name: "Plaza con flecha",
    tagline: "Entra aquí.",
    description:
      "La plaza, el coche y una flecha en la entrada que indica el sentido de entrada. El pin marca el fondo.",
    why: "La flecha refuerza la lectura de plaza y de acción. Es muy explícita.",
    risk: "Ya son cuatro elementos; a 48 px la flecha se convierte en un punto y ensucia.",
    tags: ["plaza", "flecha", "entrada"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    art: (p) => `${bay(512, 380, 800, 420, 34, p.mark)}
      ${carTop(512, 620, 205, p.mark, p.bg2)}
      <path d="M466 890 L512 836 L558 890" fill="none" stroke="${p.mark}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
      ${pin(512, 280, 165, p.accent, { hole: 28, holeFill: p.bg2 })}`,
  },
  {
    id: "r2-bay-wide",
    name: "Plaza de dos líneas",
    tagline: "Sin fondo: solo los límites.",
    description:
      "Dos líneas laterales largas, sin línea de fondo, con el coche dentro y el pin arriba. Es la versión más limpia.",
    why: "Menos líneas, menos ruido. El coche y las dos líneas bastan para leer 'aparcado'.",
    risk: "Sin línea de fondo puede parecer una carretera o un carril. La plaza pierde el 'fondo'.",
    tags: ["plaza", "dos líneas", "mínimo"],
    scores: { clarity: 4, originality: 3, fit: 4 },
    art: (p) => `${bay(512, 360, 850, 420, 34, p.mark, false)}
      ${carTop(512, 620, 220, p.mark, p.bg2)}
      ${pin(512, 270, 165, p.accent, { hole: 28, holeFill: p.bg2 })}`,
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(join(ROOT, "round2"), { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

const ALL = [
  ...SIDE.map((c) => ({ ...c, family: "side", round: 2 })),
  ...BAY.map((c) => ({ ...c, family: "bay", round: 2 })),
];

for (const c of ALL) {
  const svg = svgDoc(c.id, c.art(DEFAULT), DEFAULT);
  const svgPath = join(SVG_DIR, `${c.id}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${c.id}-${size}.png`)]);
  }
  console.log("rendered", c.id);
}

// Colour matrix: two marks per palette.
const COLOR_MARKS = [
  {
    key: "pin",
    name: "Pin + coche en negativo",
    art: (p) => {
      const m = `m-pin-${p.id}`;
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${carSide(512, 360, 350, "black", "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, p.mark)}</g>`;
    },
  },
  {
    key: "car",
    name: "Coche de perfil + pin",
    art: (p) => `${carSide(512, 650, 570, p.mark, p.bg2)}${pin(512, 340, 220, p.accent, { hole: 38, holeFill: p.bg2 })}`,
  },
];

for (const p of PALETTES) {
  for (const mark of COLOR_MARKS) {
    const id = `color-${p.id}-${mark.key}`;
    const svg = svgDoc(id, mark.art(p), p);
    const svgPath = join(SVG_DIR, `${id}.svg`);
    writeFileSync(svgPath, svg);
    for (const size of SIZES) {
      execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${id}-${size}.png`)]);
    }
  }
  console.log("palette", p.id);
}

// Contact sheet
try {
  const files = ALL.map((c) => join(PNG_DIR, `${c.id}-192.png`));
  execFileSync("magick", ["montage", ...files, "-tile", "4x", "-geometry", "+14+14", "-background", "#0b0f17", join(ROOT, "round2", "contact-sheet.png")]);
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
  <article class="card" data-family="${c.family}">
    <div class="card-top">
      <span class="chip chip-${c.family}">${c.family === "side" ? "Coche de perfil" : "Plaza de parking"}</span>
    </div>
    <div class="preview-wrap">
      <div class="preview"><img src="round2/png/${c.id}-512.png" alt="${c.name}" loading="lazy"></div>
      <div class="sizes">
        <div><img src="round2/png/${c.id}-96.png" alt=""><span>96</span></div>
        <div><img src="round2/png/${c.id}-48.png" alt=""><span>48</span></div>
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
      ${COLOR_MARKS.map((m) => `<div class="palette-icon">
        <div class="preview small"><img src="round2/png/color-${p.id}-${m.key}-512.png" alt="${m.name}"></div>
        <div class="sizes">
          <div><img src="round2/png/color-${p.id}-${m.key}-96.png" alt=""><span>96</span></div>
          <div><img src="round2/png/color-${p.id}-${m.key}-48.png" alt=""><span>48</span></div>
        </div>
      </div>`).join("")}
    </div>
    <div class="contrast">
      <span>Marca/fondo <b>${contrast(p.mark, mix(p.bg1, p.bg2))}:1</b></span>
      <span>Acento/coche <b>${contrast(p.accent, p.mark)}:1</b></span>
    </div>
  </article>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 2 · perfil, plaza y color</title>
<style>
  :root {
    --bg: #080b12; --panel: #101725; --panel-2: #0c1320; --line: #1d2a40;
    --text: #e9f0ff; --muted: #94a4c2; --blue: #4da3ff; --coral: #ff6b81;
    --green: #47d7a0; --yellow: #ffd166; color-scheme: dark;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%), radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%), var(--bg); color: var(--text); font: 15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
  a { color: var(--blue); }
  .wrap { width: min(1360px, calc(100% - 40px)); margin: 0 auto; }
  header.hero { padding: 46px 0 10px; }
  .back { display: inline-flex; gap: 8px; align-items: center; color: var(--muted); text-decoration: none; font-size: 13px; margin-bottom: 24px; }
  .back:hover { color: var(--text); }
  .kicker { color: var(--blue); font-weight: 700; letter-spacing: .14em; text-transform: uppercase; font-size: 12px; }
  h1 { font-size: clamp(34px, 5vw, 62px); line-height: .98; letter-spacing: -.035em; margin: 14px 0 16px; max-width: 980px; }
  h1 em { font-style: normal; color: var(--coral); }
  .lede { color: var(--muted); font-size: 18px; max-width: 820px; }
  .hero-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
  .pill { border: 1px solid var(--line); background: rgba(16,23,37,.7); border-radius: 999px; padding: 8px 13px; font-size: 13px; color: var(--muted); }
  .pill b { color: var(--text); }
  .section { padding: 30px 0 8px; }
  .section h2 { font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin: 0 0 14px; }
  .section-note { color: var(--muted); max-width: 820px; margin: -4px 0 16px; font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; padding-bottom: 12px; }
  .card { border: 1px solid var(--line); background: linear-gradient(180deg, var(--panel) 0%, var(--panel-2) 100%); border-radius: 20px; padding: 14px; display: flex; flex-direction: column; }
  .card:hover { border-color: #2d4a76; }
  .card-top { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
  .chip { font-size: 11px; letter-spacing: .03em; padding: 4px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); }
  .chip-side { color: #062015; background: #47d7a0; border-color: #47d7a0; font-weight: 700; }
  .chip-bay { color: #2a1d00; background: #ffd166; border-color: #ffd166; font-weight: 700; }
  .preview-wrap { display: flex; gap: 10px; align-items: flex-end; margin-bottom: 12px; }
  .preview { width: 132px; height: 132px; border-radius: 28px; overflow: hidden; flex: none; background: #0a1220; box-shadow: 0 12px 30px rgba(0,0,0,.35); }
  .preview.small { width: 110px; height: 110px; border-radius: 24px; }
  .preview img { width: 100%; height: 100%; display: block; }
  .sizes { display: flex; flex-direction: column; gap: 8px; align-items: center; }
  .sizes div { display: flex; flex-direction: column; align-items: center; gap: 2px; color: var(--muted); font-size: 11px; }
  .sizes img { display: block; }
  .sizes div:first-child img { width: 96px; height: 96px; border-radius: 20px; }
  .sizes div:last-child img { width: 48px; height: 48px; border-radius: 11px; }
  h3 { margin: 2px 0 4px; font-size: 16px; letter-spacing: -.01em; }
  .tagline { color: var(--muted); margin: 0 0 10px; font-size: 13px; }
  .tags { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 12px; }
  .tags span { font-size: 11px; color: #8fb0e0; background: #12213a; border-radius: 6px; padding: 2px 6px; }
  details { margin-top: auto; border-top: 1px solid var(--line); padding-top: 10px; }
  summary { cursor: pointer; color: var(--blue); font-size: 13px; }
  details p { color: #c6d5ee; font-size: 13px; margin: 10px 0 0; }
  .note { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: #0d1626; }
  .note strong { display: block; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--green); margin-bottom: 2px; }
  .note.risk strong { color: var(--coral); }
  .score-row { display: grid; gap: 6px; margin-top: 10px; }
  .score-head { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .score-head b { color: var(--text); }
  .bar { height: 6px; background: #14233a; border-radius: 999px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--blue), var(--coral)); border-radius: 999px; }

  .palette-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 16px; }
  .palette-card { border: 1px solid var(--line); background: linear-gradient(180deg, var(--panel) 0%, var(--panel-2) 100%); border-radius: 20px; padding: 16px; }
  .palette-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .palette-head h3 { margin: 0; }
  .swatches { display: flex; gap: 4px; }
  .swatches span { width: 18px; height: 18px; border-radius: 5px; border: 1px solid rgba(255,255,255,.15); }
  .palette-icons { display: flex; gap: 18px; flex-wrap: wrap; margin: 12px 0; }
  .palette-icon { display: flex; gap: 8px; align-items: flex-end; }
  .contrast { display: flex; gap: 16px; flex-wrap: wrap; color: var(--muted); font-size: 12px; border-top: 1px solid var(--line); padding-top: 10px; }
  .contrast b { color: var(--text); }
  footer { border-top: 1px solid var(--line); color: var(--muted); padding: 24px 0 60px; font-size: 13px; margin-top: 30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="index.html">← Volver al laboratorio completo</a>
    <div class="kicker">AutoSpot · ronda 2</div>
    <h1>Coche de perfil, <em>plaza</em> y color.</h1>
    <p class="lede">Ocho variantes del coche de perfil, ocho formas de que una plaza de parking se lea como plaza, y doce paletas aplicadas a los dos símbolos que mejor funcionan.</p>
    <div class="hero-actions">
      <span class="pill"><b>16</b> variantes</span>
      <span class="pill"><b>12</b> paletas</span>
      <span class="pill">Mismo lenguaje SVG</span>
      <span class="pill">Sin coste de IA</span>
      <a class="pill" href="ronda-3.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 3: perspectiva + grafito →</a>
    </div>
  </header>

  <section class="section" id="side">
    <h2>Coche de perfil + pin</h2>
    <p class="section-note">El coche de perfil es el símbolo más reconocible. La pregunta es dónde poner el pin y cuánto peso darle. Las variantes van de la más literal a la más de marca.</p>
    <div class="grid">
      ${SIDE.map((c) => card({ ...c, family: "side" })).join("")}
    </div>
  </section>

  <section class="section" id="bay">
    <h2>Plaza de parking</h2>
    <p class="section-note">La plaza funciona cuando hay una U o un trapecio con la entrada libre, un coche dentro y un detalle que diga «esto es una plaza»: el fondo, el tope de ruedas o la P. El pin debe marcar, no tapar.</p>
    <div class="grid">
      ${BAY.map((c) => card({ ...c, family: "bay" })).join("")}
    </div>
  </section>

  <section class="section" id="color">
    <h2>Color</h2>
    <p class="section-note">La misma pareja de símbolos en doce paletas. «Marca/fondo» mide el pin negativo contra el centro del degradado; «acento/coche» mide el pin que va encima del coche. No es una regla de accesibilidad estricta, pero sí una señal de legibilidad a tamaño pequeño.</p>
    <div class="palette-grid">
      ${PALETTES.map(paletteCard).join("")}
    </div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round2/svg/</code> y los PNG en <code>store/icon-lab/round2/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round2.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-2.html"), html);
console.log("ronda-2.html ready");
