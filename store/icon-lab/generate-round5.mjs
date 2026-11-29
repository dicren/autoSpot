#!/usr/bin/env node
// Round 5: blue-graphite triple, focused on the critique fixes.
// Usage: node store/icon-lab/generate-round5.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SVG_DIR = join(ROOT, "round5", "svg");
const PNG_DIR = join(ROOT, "round5", "png");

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

function carTop(cx, cy, w, fill, glass, roof = fill, { stroke = null, strokeWidth = 0 } = {}) {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const outline = stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-8" y="32" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="94" y="32" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="-8" y="118" width="14" height="30" rx="7" fill="${glass}"/>
    <rect x="94" y="118" width="14" height="30" rx="7" fill="${glass}"/>
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"${outline}/>
    <rect x="22" y="74" width="56" height="38" rx="12" fill="${roof}"/>
    <path d="M28 42L72 42L80 72L20 72Z" fill="${glass}"/>
    <path d="M22 112L78 112L74 144L26 144Z" fill="${glass}"/>
  </g>`;
}

function carTopClean(cx, cy, w, fill, glass, roof = fill) {
  const s = w / 100;
  const h = 180 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M50 2C66 2 78 10 82 26L88 50C92 64 94 80 94 98L94 154C94 168 86 176 74 176L26 176C14 176 6 168 6 154L6 98C6 80 8 64 12 50L18 26C22 10 34 2 50 2Z" fill="${fill}"/>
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

// ---------------------------------------------------------------------------
// Base
// ---------------------------------------------------------------------------

const BASE_BG = { bg1: "#0E1116", bg2: "#242A33" };
const LIME = "#C6FF00";

const BLUE = {
  fill: "#4A5A72",
  glass: "#CFE0FF",
  roof: "#5B6D88",
};

function triple(
  p,
  {
    top = 360,
    bottom = 720,
    stroke = 22,
    carW = 160,
    car = BLUE,
    pinPlacement = "above",
    pinW = 90,
    pinColor = LIME,
    line = LIME,
    showPin = true,
    shadow = true,
    gap = 0,
    clean = false,
  } = {},
) {
  const topX = [242, 422, 602, 782];
  const bottomX = [182, 402, 622, 842];
  const lines = topX.map((x, i) => `M${x} ${top} L${bottomX[i]} ${bottom}`);
  const topLine = gap
    ? `M${topX[0]} ${top} L${512 - gap} ${top} M${512 + gap} ${top} L${topX[3]} ${top}`
    : `M${topX[0]} ${top} L${topX[3]} ${top}`;
  const carH = 180 * (carW / 100);
  const carY = top + (bottom - top) / 2;
  const carTopY = carY - carH / 2;
  const carBottom = carY + carH / 2;
  const pinH = 138 * (pinW / 100);
  let pinY = 0;
  let holeFill = p.bg1;
  if (pinPlacement === "above") pinY = carTopY - 8 - pinH / 2;
  else if (pinPlacement === "roof") {
    pinY = carTopY + 96 - pinH / 2;
    holeFill = car.fill;
  } else pinY = carBottom + 18 + pinH / 2;

  return `
    ${shadow ? `<ellipse cx="512" cy="${carBottom + 6}" rx="${carW * 0.62}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>` : ""}
    <path d="${lines.join(" ")} ${topLine}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    ${clean
      ? carTopClean(512, carY, carW, car.fill, car.glass, car.roof)
      : carTop(512, carY, carW, car.fill, car.glass, car.roof, { stroke: car.stroke, strokeWidth: car.strokeWidth })}
    ${showPin ? pin(512, pinY, pinW, pinColor, { hole: 18, holeFill }) : ""}
  `;
}

// A single, wider bay. More square than the triple and much easier at 48 px.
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
    pinW = 100,
    pinColor = LIME,
    line = LIME,
    clean = true,
    gap = 50,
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
  const topLine = `M${lt} ${top} L${512 - gap} ${top} M${512 + gap} ${top} L${rt} ${top}`;
  return `
    ${shadow ? `<ellipse cx="512" cy="${carBottom + 6}" rx="${carW * 0.62}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>` : ""}
    <path d="M${lt} ${top} L${lb} ${bottom} M${rt} ${top} L${rb} ${bottom} ${topLine}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    ${clean
      ? carTopClean(512, carY, carW, car.fill, car.glass, car.roof)
      : carTop(512, carY, carW, car.fill, car.glass, car.roof)}
    ${pin(512, pinY, pinW, pinColor, { hole: 22, holeFill: p.bg1 })}
  `;
}

// ---------------------------------------------------------------------------
// Concepts
// ---------------------------------------------------------------------------

const CONCEPTS = [
  {
    id: "r5-base",
    name: "Base actual",
    tagline: "El azul grafito que elegiste.",
    description: "Triple media, coche #4A5A72 con ventanas #CFE0FF, líneas y pin lima. Es el punto de partida.",
    why: "La referencia para comparar. No se toca nada.",
    risk: "El coche se separa poco del fondo; a 48 px es una mancha.",
    tags: ["base", "azul grafito", "160"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => triple(p),
  },
  {
    id: "r5-light",
    name: "Coche más claro",
    tagline: "El mismo azul, un paso hacia la luz.",
    description: "Carrocería #6B7F9C, ventanas #E6F0FF, techo #7C90AD. El coche gana contraste sin dejar de ser azul grafito.",
    why: "Sube el contraste coche/fondo de 2,36 a ~3,6. A 48 px el coche deja de ser un hueco.",
    risk: "Pierde parte del misterio del grafito; se acerca al gris medio.",
    tags: ["más claro", "contraste", "6B7F9C"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => triple(p, { car: { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD" } }),
  },
  {
    id: "r5-lighter",
    name: "Coche mucho más claro",
    tagline: "Casi un azul acero.",
    description: "Carrocería #8194AE, ventanas #F3F7FF, techo #92A5BF. El coche es claramente visible sobre el grafito.",
    why: "Es la versión más legible del azul; el coche se lee a 48 px.",
    risk: "Ya no es 'grafito': es un azul grisáceo claro. Puede perder la atmósfera de asfalto.",
    tags: ["claro", "legible", "8194AE"],
    scores: { clarity: 5, originality: 4, fit: 5 },
    art: (p) => triple(p, { car: { fill: "#8194AE", glass: "#F3F7FF", roof: "#92A5BF" } }),
  },
  {
    id: "r5-dark-bg",
    name: "Fondo más oscuro",
    tagline: "Más noche, mismo coche.",
    description: "El coche base sobre un fondo casi negro (#07090D → #151A21). El contraste sube sin tocar la carrocería.",
    why: "Es la forma más conservadora de separar el coche: oscurecer el asfalto, no aclarar el coche.",
    risk: "El icono se vuelve muy oscuro; en un launcher claro puede parecer un agujero.",
    tags: ["fondo oscuro", "contraste", "noche"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => triple({ ...p, bg1: "#07090D", bg2: "#151A21" }, { car: BLUE }),
  },
  {
    id: "r5-rim",
    name: "Coche con rim light",
    tagline: "Un borde claro separa la silueta.",
    description: "Coche base con un contorno de 10 px en #9FB4D0 y ventanas #E6F0FF. La silueta se separa del fondo sin cambiar el cuerpo.",
    why: "El rim light conserva el azul grafito y añade un borde que aguanta a 192 y 96.",
    risk: "A 48 px el contorno mide medio píxel: casi no ayuda. Y puede parecer un coche de neón.",
    tags: ["rim light", "borde", "silueta"],
    scores: { clarity: 3, originality: 5, fit: 4 },
    art: (p) => triple(p, { car: { ...BLUE, glass: "#E6F0FF", stroke: "#9FB4D0", strokeWidth: 10 } }),
  },
  {
    id: "r5-white-windows",
    name: "Ventanas blancas",
    tagline: "La cabina, en blanco puro.",
    description: "Carrocería #4A5A72 y ventanas #FFFFFF. El contraste ventanas/coche sube a ~6,5.",
    why: "Las ventanas son las que dibujan el coche; en blanco puro se leen mejor que en azul claro.",
    risk: "El blanco es muy brillante y puede robarle protagonismo al pin lima.",
    tags: ["ventanas blancas", "contraste", "cabina"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => triple(p, { car: { ...BLUE, glass: "#FFFFFF" } }),
  },
  {
    id: "r5-light-roof",
    name: "Techo claro",
    tagline: "El techo separa la cabina.",
    description: "Carrocería #3F4E63, techo #6B7F9C y ventanas #E6F0FF. El techo más claro da volumen.",
    why: "Es la versión bicolor del azul: el techo claro hace que el coche se lea como objeto, no como silueta.",
    risk: "Tres tonos de azul más el lima. A 48 px el techo se convierte en una ventana más.",
    tags: ["bicolor", "techo", "volumen"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => triple(p, { car: { fill: "#3F4E63", roof: "#6B7F9C", glass: "#E6F0FF" } }),
  },
  {
    id: "r5-thick-lines",
    name: "Líneas más gruesas",
    tagline: "Menos dibujo, más señal.",
    description: "Líneas de 28 px en lugar de 22, coche de 170 y pin de 80. La plaza pesa más y el pin menos.",
    why: "Engordar las líneas y reducir el pin corrige el reparto de protagonismo que criticó el panel.",
    risk: "Las líneas gruesas pueden comerse el espacio del coche; hay que vigilar los márgenes.",
    tags: ["líneas gruesas", "pin pequeño", "170"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => triple(p, { stroke: 28, carW: 170, pinW: 80 }),
  },
  {
    id: "r5-big-car",
    name: "Coche grande",
    tagline: "El coche ocupa la plaza.",
    description: "Coche de 180, plaza compacta de 340, líneas de 26 y pin de 80. El coche llena el hueco y el pin deja de mandar.",
    why: "Es la corrección más directa a la legibilidad a 48: más coche, menos pin, plaza más corta.",
    risk: "El coche casi toca las líneas. En la plaza central puede parecer encajado.",
    tags: ["coche grande", "compacta", "180"],
    scores: { clarity: 5, originality: 5, fit: 5 },
    art: (p) => triple(p, { top: 380, bottom: 720, stroke: 26, carW: 180, pinW: 80 }),
  },
  {
    id: "r5-big-car-light",
    name: "Coche grande y claro",
    tagline: "La suma de las dos correcciones.",
    description: "Coche de 180 en #6B7F9C, ventanas #E6F0FF, plaza compacta, líneas de 26 y pin de 80.",
    why: "Combina el coche más grande con el cuerpo más claro: la variante con más opciones de leerse a 48.",
    risk: "Es la menos 'grafito' de las grandes; el coche pesa mucho visualmente.",
    tags: ["grande", "claro", "compacta"],
    scores: { clarity: 5, originality: 5, fit: 5 },
    art: (p) =>
      triple(p, {
        top: 380,
        bottom: 720,
        stroke: 26,
        carW: 180,
        pinW: 80,
        car: { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD" },
      }),
  },
  {
    id: "r5-gap",
    name: "Pin separado",
    tagline: "El hueco en la línea despega el pin.",
    description: "Coche #6B7F9C, plaza compacta, líneas de 26 y un hueco de 140 px en la línea superior para que el pin no se suelde a ella.",
    why: "Responde a la crítica más repetida: el pin se confundía con el rail. El hueco lo separa sin moverlo de la plaza.",
    risk: "La línea partida puede leerse como dos plazas distintas. Hay que mantener el hueco limpio.",
    tags: ["hueco", "pin separado", "compacta"],
    scores: { clarity: 5, originality: 5, fit: 5 },
    art: (p) =>
      triple(p, {
        top: 380,
        bottom: 720,
        stroke: 26,
        carW: 180,
        pinW: 90,
        gap: 70,
        clean: true,
        car: { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD" },
      }),
  },
  {
    id: "r5-clean",
    name: "Coche limpio",
    tagline: "Sin ruedas fuera ni retrovisores.",
    description: "Coche simplificado: cuerpo, techo y dos lunas. Sin ruedas salientes ni espejos. Plaza compacta y pin separado por el hueco.",
    why: "Elimina el ruido que los críticos llamaron 'coche de juguete' y deja una silueta que aguanta mejor a 48 px.",
    risk: "Sin ruedas, el coche puede parecer una cápsula o un mando. Las lunas tienen que hacer todo el trabajo.",
    tags: ["limpio", "sin ruedas", "silueta"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) =>
      triple(p, {
        top: 380,
        bottom: 720,
        stroke: 26,
        carW: 180,
        pinW: 90,
        gap: 70,
        clean: true,
        car: { ...BLUE, glass: "#E6F0FF" },
      }),
  },
  {
    id: "r5-single",
    name: "Plaza única",
    tagline: "La corrección radical: una sola plaza.",
    description: "Una plaza ancha, coche de 200, pin de 100 y líneas de 28. Sin plazas vacías laterales.",
    why: "Es la recomendación de uno de los críticos: quitar las dos plazas vacías permite agrandar coche y pin y eliminar el efecto portería.",
    risk: "Pierde la simetría triple que te gustaba. El icono se vuelve más convencional, pero mucho más legible.",
    tags: ["una plaza", "grande", "legible"],
    scores: { clarity: 5, originality: 4, fit: 5 },
    art: (p) =>
      singleBay(p, {
        carW: 200,
        pinW: 100,
        stroke: 28,
        clean: true,
        car: { fill: "#6B7F9C", glass: "#E6F0FF", roof: "#7C90AD" },
      }),
  },
  {
    id: "r5-single-dark",
    name: "Plaza única oscura",
    tagline: "Una plaza, el azul de siempre.",
    description: "La plaza única con el coche base #4A5A72, ventanas #E6F0FF y pin de 100.",
    why: "Mantiene el azul grafito original y gana el espacio de la plaza única.",
    risk: "El coche sigue bajo de contraste; la plaza única ayuda, pero no lo arregla del todo.",
    tags: ["una plaza", "azul base", "oscura"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => singleBay(p, { carW: 200, pinW: 100, stroke: 28, clean: true, car: { ...BLUE, glass: "#E6F0FF" } }),
  },
  {
    id: "r5-mono",
    name: "Monocromo",
    tagline: "La prueba del icono temático.",
    description: "Plaza única, coche y pin en blanco puro sobre grafito, sin color. Es un proxy de cómo se vería el asset monocromo.",
    why: "Los críticos coinciden: el icono a color no sobrevive al modo temático. Esta versión obliga a que la forma funcione sola.",
    risk: "Sin el lima, el pin y la plaza compiten en el mismo tono. Hay que separarlos por forma, no por color.",
    tags: ["monocromo", "temático", "forma"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => {
      const white = "#FFFFFF";
      return singleBay(
        { ...p, line: white, accent: white },
        {
          carW: 200,
          pinW: 100,
          stroke: 28,
          clean: true,
          line: white,
          pinColor: white,
          car: { fill: white, glass: p.bg1, roof: white },
        },
      );
    },
  },
  {
    id: "r5-no-pin",
    name: "Sin pin",
    tagline: "El control: ¿cuánto aporta la marca?",
    description: "Coche grande en la plaza central, sin pin. Solo la plaza y el coche.",
    why: "Sirve para medir si el pin es imprescindible o si la plaza ya cuenta la historia.",
    risk: "Sin pin, la app parece de reserva de plazas, no de recordar dónde aparcaste.",
    tags: ["sin pin", "control", "plaza"],
    scores: { clarity: 5, originality: 4, fit: 3 },
    art: (p) => triple(p, { top: 380, bottom: 720, stroke: 26, carW: 180, pinW: 80, showPin: false }),
  },
  {
    id: "r5-pin-roof",
    name: "Pin en el techo",
    tagline: "La marca integrada en el coche.",
    description: "Coche grande, plaza compacta y pin de 70 sobre el techo. El pin pertenece al coche.",
    why: "Reduce el pin flotante y lo integra en la carrocería; la plaza queda más limpia.",
    risk: "A 48 px el pin es un punto sobre el coche; se pierde la lectura de 'ubicación'.",
    tags: ["pin techo", "integrado", "compacta"],
    scores: { clarity: 3, originality: 5, fit: 4 },
    art: (p) =>
      triple(p, { top: 380, bottom: 720, stroke: 26, carW: 180, pinW: 70, pinPlacement: "roof", car: { ...BLUE, glass: "#E6F0FF" } }),
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(join(ROOT, "round5"), { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

for (const c of CONCEPTS) {
  const p = { ...BASE_BG };
  const svg = svgDoc(c.id, c.art(p), p);
  const svgPath = join(SVG_DIR, `${c.id}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${c.id}-${size}.png`)]);
  }
  // Grayscale for the themed-icon test.
  execFileSync("magick", [join(PNG_DIR, `${c.id}-512.png`), "-colorspace", "gray", join(PNG_DIR, `${c.id}-gray.png`)]);
  console.log("rendered", c.id);
}

try {
  const files = CONCEPTS.map((c) => join(PNG_DIR, `${c.id}-192.png`));
  execFileSync("magick", ["montage", ...files, "-tile", "4x", "-geometry", "+14+14", "-background", "#0b0f17", join(ROOT, "round5", "contact-sheet.png")]);
  const small = CONCEPTS.map((c) => join(PNG_DIR, `${c.id}-48.png`));
  execFileSync("magick", ["montage", ...small, "-tile", "12x", "-geometry", "+6+6", "-background", "#0b0f17", join(ROOT, "round5", "strip-48.png")]);
} catch (error) {
  console.warn("montage failed:", error.message);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const contrast = (a, b) => {
  const lum = (hex) => {
    const h = hex.replace("#", "");
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const la = lum(a);
  const lb = lum(b);
  return ((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2);
};

const card = (c) => `
  <article class="card" id="${c.id}">
    <div class="card-top"><span class="chip chip-blue">Azul grafito</span></div>
    <div class="preview-wrap">
      <div class="preview"><img src="round5/png/${c.id}-512.png" alt="${c.name}" loading="lazy"></div>
      <div class="sizes">
        <div><img src="round5/png/${c.id}-96.png" alt=""><span>96</span></div>
        <div><img src="round5/png/${c.id}-48.png" alt=""><span>48</span></div>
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

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 5 · azul grafito</title>
<style>
  :root { --bg:#080b12; --panel:#101725; --panel-2:#0c1320; --line:#1d2a40; --text:#e9f0ff; --muted:#94a4c2; --blue:#4da3ff; --coral:#ff6b81; --lime:#c6ff00; --green:#47d7a0; }
  * { box-sizing:border-box; }
  body { margin:0; background:radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%), radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%), var(--bg); color:var(--text); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing:antialiased; }
  a { color:var(--blue); }
  .wrap { width:min(1360px, calc(100% - 40px)); margin:0 auto; }
  header.hero { padding:46px 0 10px; }
  .back { display:inline-flex; gap:8px; align-items:center; color:var(--muted); text-decoration:none; font-size:13px; margin-bottom:24px; }
  .back:hover { color:var(--text); }
  .kicker { color:#9fc1ff; font-weight:700; letter-spacing:.14em; text-transform:uppercase; font-size:12px; }
  h1 { font-size:clamp(34px,5vw,62px); line-height:.98; letter-spacing:-.035em; margin:14px 0 16px; max-width:1000px; }
  h1 em { font-style:normal; color:#9fc1ff; }
  .lede { color:var(--muted); font-size:18px; max-width:860px; }
  .hero-actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:22px; }
  .pill { border:1px solid var(--line); background:rgba(16,23,37,.7); border-radius:999px; padding:8px 13px; font-size:13px; color:var(--muted); }
  .pill b { color:var(--text); }
  .section { padding:30px 0 8px; }
  .section h2 { font-size:13px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0 0 14px; }
  .section-note { color:var(--muted); max-width:880px; margin:-4px 0 16px; font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; padding-bottom:12px; }
  .card { border:1px solid var(--line); background:linear-gradient(180deg,var(--panel) 0%,var(--panel-2) 100%); border-radius:20px; padding:14px; display:flex; flex-direction:column; }
  .card:hover { border-color:#2d4a76; }
  .card-top { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
  .chip { font-size:11px; letter-spacing:.03em; padding:4px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  .chip-blue { color:#061526; background:#9fc1ff; border-color:#9fc1ff; font-weight:700; }
  .preview-wrap { display:flex; gap:10px; align-items:flex-end; margin-bottom:12px; }
  .preview { width:132px; height:132px; border-radius:28px; overflow:hidden; flex:none; background:#0a1220; box-shadow:0 12px 30px rgba(0,0,0,.35); }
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
  .bar i { display:block; height:100%; background:linear-gradient(90deg,#9fc1ff,var(--coral)); border-radius:999px; }
  .strip { display:flex; gap:16px; flex-wrap:wrap; align-items:flex-end; border:1px solid var(--line); border-radius:20px; padding:18px; background:var(--panel-2); }
  .strip figure { margin:0; display:flex; flex-direction:column; align-items:center; gap:6px; }
  .strip img { width:48px; height:48px; border-radius:11px; }
  .strip figcaption { font-size:10px; color:var(--muted); max-width:80px; text-align:center; }
  .contrast { display:grid; gap:8px; border:1px solid var(--line); border-radius:20px; padding:18px; background:var(--panel-2); }
  .contrast div { display:flex; justify-content:space-between; gap:12px; font-size:13px; color:var(--muted); border-bottom:1px solid var(--line); padding-bottom:6px; }
  .contrast div:last-child { border-bottom:0; }
  .contrast b { color:var(--text); }
  .mono .preview img, .mono .sizes img, .mono .strip img { filter:grayscale(1); }
  .toggle { border:1px solid var(--line); background:var(--panel-2); color:var(--muted); border-radius:999px; padding:8px 13px; font:inherit; font-size:13px; cursor:pointer; }
  .toggle.on { color:var(--text); border-color:#2d4a76; background:#14233a; }
  .critique-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:12px; margin-bottom:14px; }
  .crit-card { border:1px solid var(--line); background:var(--panel); border-radius:16px; padding:14px; }
  .crit-card h3 { margin:0 0 6px; font-size:14px; }
  .crit-card p { margin:0; color:var(--muted); font-size:13px; }
  .crit-card .score { color:var(--lime); font-weight:700; }
  .crit-fixes { border:1px solid var(--line); background:var(--panel-2); border-radius:16px; padding:14px 18px; }
  .crit-fixes h3 { margin:0; font-size:14px; }
  .crit-fixes ol { margin:8px 0 0; padding-left:20px; color:#c6d5ee; font-size:14px; }
  .crit-fixes li { margin:4px 0; }
  footer { border-top:1px solid var(--line); color:var(--muted); padding:24px 0 60px; font-size:13px; margin-top:30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="ronda-4.html">← Ronda 4: triple</a>
    <div class="kicker">AutoSpot · ronda 5</div>
    <h1>Azul grafito, <em>afinado</em>.</h1>
    <p class="lede">Diecisiete variantes alrededor del coche azul grafito. Las correcciones vienen de la crítica: más coche y más contraste, menos pin y una plaza más corta (o una sola).</p>
    <div class="hero-actions">
      <span class="pill"><b>17</b> variantes</span>
      <span class="pill"><b>48 px</b> como juez</span>
      <span class="pill">Monocromo</span>
      <button class="toggle" id="mono">Ver en gris</button>
      <a class="pill" href="index.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Laboratorio completo →</a>
      <a class="pill" href="ronda-7.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 7: estructura →</a>
      <a class="pill" href="ronda-6.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 6: panel ciego →</a>
    </div>
  </header>

  <section class="section" id="critica">
    <h2>Lo que dijo el panel</h2>
    <p class="section-note">Tres modelos con visión evaluaron el azul grafito con la misma rúbrica: legibilidad a 48, silueta, contraste, semántica, distinción, color, escalabilidad, monocromo y originalidad.</p>
    <div class="critique-grid">
      <div class="crit-card">
        <h3>GPT-6 Luna · <span class="score">5/10</span></h3>
        <p>«Buen pictograma funcional, todavía no un icono de marca: el coche se pierde en pequeño y el pin se lleva demasiado protagonismo». Legibilidad 2/5, escalabilidad 2/5, originalidad 2/5.</p>
      </div>
      <div class="crit-card">
        <h3>Claude Haiku 5.5 · <span class="score">5/10</span></h3>
        <p>«Concepto sólido y semánticamente correcto, pero el pin y el coche se pierden a 48 px y en monocromo». Pide líneas más gruesas, coche más claro, pin separado y un asset monocromo propio.</p>
      </div>
      <div class="crit-card">
        <h3>Gemini 4 Argon · <span class="score">4,5/10</span></h3>
        <p>«A 512 px es una ilustración ingeniosa de un parking, pero a 48 px es una portería de fútbol verde fosforito». Pide una sola plaza, pin separado y coche sin ruedas salientes.</p>
      </div>
    </div>
    <div class="crit-fixes">
      <h3>Los arreglos en los que coinciden</h3>
      <ol>
        <li><strong>El coche se pierde.</strong> El azul grafito está demasiado cerca del fondo; hay que aclararlo, oscurecer el fondo o añadir un borde.</li>
        <li><strong>El pin se suelda a la línea superior.</strong> Hay que separarlo con un hueco, con aire o integrado en el coche.</li>
        <li><strong>Sobra detalle para 48 px.</strong> Ruedas salientes, espejos, sombra y tres plazas compiten; una sola plaza o un coche limpio ayudan.</li>
        <li><strong>El monocromo no funciona.</strong> Hace falta un asset específico, no convertir el color a gris.</li>
      </ol>
    </div>
  </section>

  <section class="section">
    <h2>Variantes</h2>
    <p class="section-note">Las primeras variantes mantienen la triple simétrica; las últimas prueban la plaza única, el coche limpio y el monocromo como correcciones radicales.</p>
    <div class="grid" id="grid">
      ${CONCEPTS.map(card).join("")}
    </div>
  </section>

  <section class="section">
    <h2>A 48 px</h2>
    <p class="section-note">El tamaño real del launcher. Si el coche no se distingue aquí, no sirve.</p>
    <div class="strip">
      ${CONCEPTS.map((c) => `<figure><img src="round5/png/${c.id}-48.png" alt=""><figcaption>${c.name}</figcaption></figure>`).join("")}
    </div>
  </section>

  <section class="section">
    <h2>Contraste</h2>
    <div class="contrast">
      <div><span>Base: coche/fondo · ventanas/coche</span><b>${contrast("#4A5A72", "#1A1F26")}:1 · ${contrast("#CFE0FF", "#4A5A72")}:1</b></div>
      <div><span>Coche claro: coche/fondo · ventanas/coche</span><b>${contrast("#6B7F9C", "#1A1F26")}:1 · ${contrast("#E6F0FF", "#6B7F9C")}:1</b></div>
      <div><span>Coche mucho más claro: coche/fondo · ventanas/coche</span><b>${contrast("#8194AE", "#1A1F26")}:1 · ${contrast("#F3F7FF", "#8194AE")}:1</b></div>
      <div><span>Ventanas blancas: ventanas/coche</span><b>${contrast("#FFFFFF", "#4A5A72")}:1</b></div>
      <div><span>Lima sobre grafito</span><b>${contrast("#C6FF00", "#1A1F26")}:1</b></div>
    </div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round5/svg/</code> y los PNG en <code>store/icon-lab/round5/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round5.mjs</code>.</p>
  </footer>
</div>
<script>
  const toggle = document.getElementById('mono');
  toggle.addEventListener('click', () => {
    document.body.classList.toggle('mono');
    toggle.classList.toggle('on');
  });
</script>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-5.html"), html);
console.log("ronda-5.html ready");
