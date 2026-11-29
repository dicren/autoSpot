#!/usr/bin/env node
// Icon lab for AutoSpot. Everything is vector, deterministic and offline.
// Usage: node store/icon-lab/generate.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SVG_DIR = join(ROOT, "svg");
const PNG_DIR = join(ROOT, "png");

const BLUE_A = "#0057E7";
const BLUE_B = "#00A3FF";
const GLASS = "#0077FF";
const WHITE = "#FFFFFF";
const CORAL = "#FF6B81";

// ---------------------------------------------------------------------------
// Primitives (all coordinates in a 1024x1024 artboard)
// ---------------------------------------------------------------------------

function pin(cx, cy, w, fill, { hole = 0, holeFill = GLASS, rotate = 0 } = {}) {
  const s = w / 100;
  const h = 138 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  // `hole` is the final radius in px, not local units.
  const holeCircle = hole
    ? `<circle cx="50" cy="50" r="${hole / s}" fill="${holeFill}"/>`
    : "";
  const rot = rotate ? ` rotate(${rotate} 50 69)` : "";
  return `<g transform="translate(${x} ${y}) scale(${s})${rot}">
    <path d="M50 138C50 138 0 84 0 50A50 50 0 1 1 100 50C100 84 50 138 50 138Z" fill="${fill}"/>
    ${holeCircle}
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

function carSide(cx, cy, w, fill) {
  const s = w / 24;
  const x = cx - w / 2;
  const y = cy - (24 * s) / 2;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" fill="${fill}"/>
  </g>`;
}

function pGlyph(cx, cy, size, stroke, color) {
  const s = size / 100;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-14 -44 L-14 44 M-14 -44 L8 -44 A28 28 0 0 1 8 12 L-14 12"/>
  </g>`;
}

function check(cx, cy, size, stroke, color) {
  const s = size / 100;
  return `<path transform="translate(${cx} ${cy}) scale(${s})" d="M-38 2 L-10 30 L40 -28" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function bt(cx, cy, size, stroke, color) {
  const s = size / 100;
  return `<g transform="translate(${cx} ${cy}) scale(${s})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 -46 L0 46 M0 -46 L30 -22 L-30 22 M0 46 L30 22 L-30 -22"/>
  </g>`;
}

function steering(cx, cy, r, stroke, color) {
  return `<g fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round">
    <circle cx="${cx}" cy="${cy}" r="${r}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.28}" fill="${color}" stroke="none"/>
    <path d="M${cx} ${cy} L${cx} ${cy - r + stroke / 2} M${cx} ${cy} L${cx - r * 0.78} ${cy + r * 0.45} M${cx} ${cy} L${cx + r * 0.78} ${cy + r * 0.45}"/>
  </g>`;
}

function mapFold(cx, cy, w, h, fill, line) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<g>
    <path d="M${x} ${y + 40} L${x + w / 3} ${y} L${x + (2 * w) / 3} ${y + 40} L${x + w} ${y} L${x + w} ${y + h - 40} L${x + (2 * w) / 3} ${y + h} L${x + w / 3} ${y + h - 40} L${x} ${y + h} Z" fill="${fill}"/>
    <path d="M${x + w / 3} ${y} L${x + w / 3} ${y + h - 40} M${x + (2 * w) / 3} ${y + 40} L${x + (2 * w) / 3} ${y + h}" stroke="${line}" stroke-width="12" opacity=".35"/>
  </g>`;
}

function rings(cx, cy, rs, color, width) {
  return rs
    .map(
      (r, i) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${0.22 + 0.18 * i}"/>`,
    )
    .join("");
}

function grid(cx, cy, half, step, color, width, opacity) {
  const lines = [];
  for (let v = -half; v <= half; v += step) {
    lines.push(`<path d="M${cx + v} ${cy - half} L${cx + v} ${cy + half}" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`);
    lines.push(`<path d="M${cx - half} ${cy + v} L${cx + half} ${cy + v}" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`);
  }
  return lines.join("");
}

function arc(cx, cy, r, a1, a2, color, width, opacity) {
  const rad = (a) => (a * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(a1));
  const y1 = cy + r * Math.sin(rad(a1));
  const x2 = cx + r * Math.cos(rad(a2));
  const y2 = cy + r * Math.sin(rad(a2));
  return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
}

function svgDoc(id, art) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="${id}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${BLUE_A}"/>
      <stop offset="1" stop-color="${BLUE_B}"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${art}
</svg>`;
}

// ---------------------------------------------------------------------------
// Concepts
// ---------------------------------------------------------------------------

const CONCEPTS = [
  {
    id: "pin-car-negative",
    name: "Pin con coche en negativo",
    family: "pin",
    variant: "fuerte",
    tagline: "El pin es el símbolo; el coche, el hueco.",
    description:
      "Un pin sólido blanco con la silueta de un coche recortada dentro de la cabeza. El hueco deja ver el azul del fondo, así que el coche no compite con el pin: es parte de él.",
    why: "Un solo contorno exterior muy legible y un segundo símbolo dentro. A 48 px sigues viendo un pin; a 192, un coche.",
    risk: "Si el coche recortado es demasiado pequeño, a 48 px solo se ve una mancha. Hay que mantener el hueco grande y con bordes gruesos.",
    tags: ["pin", "coche", "negativo", "2 colores"],
    scores: { clarity: 5, originality: 4, fit: 5 },
    star: true,
    art: () => {
      const m = "m-pcn";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${carSide(512, 360, 350, "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "pin-hole-car",
    name: "Coche dentro del agujero",
    family: "pin",
    variant: "exploratorio",
    tagline: "El punto clásico del pin, convertido en coche.",
    description:
      "Pin blanco con el agujero circular clásico. Dentro del agujero, un coche pequeño visto desde arriba. El agujero sigue leyéndose como punto de mapa, pero el detalle cuenta qué se guarda.",
    why: "Mantiene la silueta universal del pin y añade una sorpresa al acercarte.",
    risk: "A 48 px el coche se convierte en un punto. Es un icono para 192+, no para el launcher.",
    tags: ["pin", "coche", "detalle"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => {
      const m = "m-phc";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/><circle cx="512" cy="364" r="108" fill="black"/></mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>
      ${carSide(512, 364, 150, WHITE)}`;
    },
  },
  {
    id: "pin-car-fusion",
    name: "Pin-coche",
    family: "pin",
    variant: "fuerte",
    tagline: "La punta del pin es el morro del coche.",
    description:
      "El pin y el coche comparten un único cuerpo. La punta inferior hace de morro, la cabeza del pin es el habitáculo, y dos ruedas recortadas y una luna completan la lectura de coche.",
    why: "Máxima economía: una sola forma que se puede leer como pin o como coche según el contexto.",
    risk: "Es el concepto más difícil de equilibrar. Si las ruedas o la luna son muy finas, se pierde la lectura de coche; si son muy grandes, se rompe el pin.",
    tags: ["pin", "coche", "fusión", "1 forma"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    star: false,
    art: () => {
      const m = "m-pcf";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>
        <path d="M410 300 L614 300 L650 380 L374 380 Z" fill="black"/>
        <path d="M398 548 L626 548 L600 620 L424 620 Z" fill="black"/>
        <circle cx="392" cy="672" r="46" fill="black"/>
        <circle cx="632" cy="672" r="46" fill="black"/>
      </mask></defs>
      <g mask="url(#${m})">${pin(512, 450, 470, WHITE)}</g>`;
    },
  },
  {
    id: "pin-parking",
    name: "Pin con P",
    family: "pin",
    variant: "fuerte",
    tagline: "La P de parking dentro del pin.",
    description:
      "Pin blanco con una P mayúscula recortada en la cabeza. Es la combinación más literal: aparcar + ubicación, sin coche y sin detalles.",
    why: "La P es un símbolo universal de aparcamiento y tiene una silueta muy estable a tamaño pequeño.",
    risk: "Puede confundirse con una app de pago de parking o de reserva de plazas. La P no dice 'tu coche'.",
    tags: ["pin", "parking", "P", "literal"],
    scores: { clarity: 5, originality: 3, fit: 4 },
    star: true,
    art: () => {
      const m = "m-pp";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${pGlyph(512, 360, 220, 34, "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "pin-check",
    name: "Pin guardado",
    family: "pin",
    variant: "medio",
    tagline: "La ubicación ya está a salvo.",
    description:
      "Pin blanco con un check recortado. Cuenta el resultado ('guardado') en lugar del mecanismo ('coche + GPS').",
    why: "Un check es inmediato y positivo. Funciona muy bien en la pantalla de confirmación, no tanto como icono de marca.",
    risk: "Demasiado genérico: podría ser una app de tareas, de hábitos o de favoritos. No dice coche ni parking.",
    tags: ["pin", "check", "resultado"],
    scores: { clarity: 5, originality: 2, fit: 3 },
    star: false,
    art: () => {
      const m = "m-pc";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${check(512, 360, 230, 46, "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "pin-bluetooth",
    name: "Pin Bluetooth",
    family: "pin",
    variant: "medio",
    tagline: "Se guarda solo cuando el Bluetooth se apaga.",
    description:
      "Pin blanco con la runa de Bluetooth recortada. Explica el mecanismo real de la app: la desconexión del coche dispara el guardado.",
    why: "Diferencia a AutoSpot de cualquier app de parking manual. La runa es reconocible.",
    risk: "Bluetooth es un símbolo técnico y frío. A 48 px la runa se puede leer como una X o una maraña.",
    tags: ["pin", "bluetooth", "automático"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => {
      const m = "m-pb";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${bt(512, 360, 210, 26, "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "pin-split",
    name: "Pin partido",
    family: "pin",
    variant: "exploratorio",
    tagline: "Dos mitades, dos ideas: coche y mapa.",
    description:
      "El pin se divide en dos mitades de color: blanca y coral. Un punto blanco en el centro mantiene la lectura de ubicación.",
    why: "Añade color y ritmo sin complicar la silueta. Es el concepto más 'de marca' y el más fácil de animar.",
    risk: "El corte vertical no significa nada por sí solo. Si no se explica, es decoración.",
    tags: ["pin", "color", "split", "marca"],
    scores: { clarity: 5, originality: 3, fit: 4 },
    star: false,
    art: () => {
      const left = "clip-l";
      const right = "clip-r";
      return `<defs><clipPath id="${left}"><rect x="0" y="0" width="512" height="1024"/></clipPath><clipPath id="${right}"><rect x="512" y="0" width="512" height="1024"/></clipPath></defs>
      <g clip-path="url(#${left})">${pin(512, 470, 560, WHITE)}</g>
      <g clip-path="url(#${right})">${pin(512, 470, 560, CORAL)}</g>
      <circle cx="512" cy="364" r="46" fill="${WHITE}"/>`;
    },
  },
  {
    id: "pin-keyhole",
    name: "Pin con bocallave",
    family: "pin",
    variant: "fuerte",
    tagline: "La ubicación que abre tu coche.",
    description:
      "Pin blanco con una cerradura recortada en la cabeza: un círculo y una ranura. La llave del coche y el punto del mapa se convierten en el mismo símbolo.",
    why: "La silueta del pin es inmediata y el bocallave añade una lectura de coche sin dibujar un coche. A 48 px se distinguen las dos formas.",
    risk: "Puede leerse como una app de cerraduras, de seguridad o de alquiler. La ranura tiene que ser ancha o desaparece.",
    tags: ["pin", "bocallave", "llave", "seguridad"],
    scores: { clarity: 5, originality: 5, fit: 4 },
    star: true,
    art: () => {
      const m = "m-pk";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>
        <circle cx="512" cy="330" r="62" fill="black"/>
        <path d="M486 350 L538 350 L558 448 L466 448 Z" fill="black"/>
      </mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "pin-steering",
    name: "Pin con volante",
    family: "pin",
    variant: "exploratorio",
    tagline: "El volante dentro del pin.",
    description:
      "Pin blanco con un volante recortado en la cabeza. Es la versión 'conducción' del pin-car-negative, sin coche.",
    why: "El volante es un símbolo de coche muy reconocible y cabe entero en la cabeza del pin.",
    risk: "Los radios del volante son finos y a 48 px se emborronan. Además, un volante solo puede leerse como 'conducir', no como 'aparcar'.",
    tags: ["pin", "volante", "coche", "recorte"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => {
      const m = "m-ps";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>${steering(512, 364, 112, 24, "black")}</mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>`;
    },
  },
  {
    id: "car-top-pin",
    name: "Coche con pin encima",
    family: "coche",
    variant: "fuerte",
    tagline: "El coche aparcado, señalado por el pin.",
    description:
      "Coche visto desde arriba, simplificado, con un pin coral apoyado en el techo. Es la evolución directa del icono actual, pero con menos piezas y más aire.",
    why: "Cuenta la historia completa: hay un coche y hay una ubicación. El coral separa el pin del coche blanco.",
    risk: "Dos símbolos apilados. A 48 px el pin y el coche pueden fusionarse en una sola mancha si no hay separación.",
    tags: ["coche", "pin", "evolución"],
    scores: { clarity: 4, originality: 3, fit: 5 },
    star: true,
    art: () => `${carTop(512, 620, 300, WHITE)}${pin(512, 320, 300, CORAL, { hole: 48, holeFill: BLUE_A })}`,
  },
  {
    id: "car-roof-pin",
    name: "Pin en el techo",
    family: "coche",
    variant: "medio",
    tagline: "El pin va dentro del coche, no encima.",
    description:
      "Coche blanco con un pin recortado en el techo. El pin es negativo: deja ver el azul del fondo.",
    why: "Una sola silueta exterior (el coche) con el símbolo de ubicación dentro. Muy compacto.",
    risk: "El pin recortado sobre el techo puede parecer una luneta o una mancha. A 48 px el coche manda y el pin casi desaparece.",
    tags: ["coche", "pin", "negativo"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => `${carTop(512, 560, 340, WHITE)}${pin(512, 540, 160, GLASS, { hole: 26, holeFill: WHITE })}`,
  },
  {
    id: "car-side-pin",
    name: "Coche de perfil con pin",
    family: "coche",
    variant: "fuerte",
    tagline: "El coche de siempre, el pin de siempre.",
    description:
      "Coche de perfil blanco con un pin coral flotando encima. Es la lectura más rápida de 'coche' + 'ubicación'.",
    why: "El perfil de coche es el símbolo más reconocible en cualquier tamaño; el pin añade la capa de mapa.",
    risk: "Muy visto. Podría ser cualquier app de coches, seguros, alquiler o taller. No dice 'aparcar'.",
    tags: ["coche", "perfil", "pin", "clásico"],
    scores: { clarity: 5, originality: 2, fit: 4 },
    star: true,
    art: () => `${carSide(512, 640, 520, WHITE)}${pin(512, 300, 260, CORAL, { hole: 42, holeFill: BLUE_A })}`,
  },
  {
    id: "car-key-pin",
    name: "Llave con cabeza de pin",
    family: "coche",
    variant: "medio",
    tagline: "La llave del coche es también el pin.",
    description:
      "Una llave horizontal cuya cabeza es un pin girado. El paletón y los dientes completan la lectura de llave.",
    why: "Une 'coche' (llave) y 'ubicación' (pin) en un solo objeto. Es un concepto con historia.",
    risk: "A 48 px los dientes se pierden y queda una barra con un círculo. Además, la llave puede leerse como 'seguridad' o 'cerradura'.",
    tags: ["llave", "pin", "objeto"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => {
      const head = pin(340, 512, 270, WHITE, { rotate: -90, hole: 46 });
      return `${head}
        <rect x="470" y="480" width="260" height="64" rx="32" fill="${WHITE}"/>
        <rect x="694" y="520" width="52" height="112" rx="16" fill="${WHITE}"/>
        <rect x="764" y="520" width="52" height="82" rx="16" fill="${WHITE}"/>`;
    },
  },
  {
    id: "steering-pin",
    name: "Volante con pin",
    family: "coche",
    variant: "medio",
    tagline: "El pin sustituye al radio superior.",
    description:
      "Volante blanco de tres radios con un pin coral en la parte superior, ocupando el lugar del radio central.",
    why: "El volante dice 'conducción' sin dibujar un coche; el pin dice 'dónde lo dejaste'.",
    risk: "El volante es un símbolo de 'conducir', no de 'aparcar'. A 48 px el pin tapa el radio y el volante puede parecer un círculo con puntos.",
    tags: ["volante", "pin", "conducción"],
    scores: { clarity: 3, originality: 4, fit: 3 },
    star: false,
    art: () => `${steering(512, 620, 220, 44, WHITE)}${pin(512, 300, 200, CORAL, { hole: 34, holeFill: BLUE_A })}`,
  },
  {
    id: "car-bay-pin",
    name: "Plaza de parking",
    family: "coche",
    variant: "exploratorio",
    tagline: "Las líneas de la plaza y el coche dentro.",
    description:
      "Una plaza de aparcamiento dibujada con tres trazos en U, un coche dentro y un pin coral arriba. Es la escena completa.",
    why: "No hay ambigüedad: es una plaza de parking con un coche. Cuenta el producto entero.",
    risk: "Demasiados elementos para 48 px. Las líneas de la plaza y el coche se ensucian entre sí.",
    tags: ["plaza", "coche", "pin", "escena"],
    scores: { clarity: 2, originality: 4, fit: 5 },
    star: false,
    art: () => `<path d="M340 440 L340 800 L684 800 L684 440" fill="none" stroke="${WHITE}" stroke-width="30" stroke-linecap="round"/>
      ${carTop(512, 640, 180, WHITE)}
      ${pin(512, 330, 200, CORAL, { hole: 34, holeFill: BLUE_A })}`,
  },
  {
    id: "route-pins",
    name: "Ruta hasta el coche",
    family: "mapa",
    variant: "fuerte",
    tagline: "El camino de vuelta, en una sola línea.",
    description:
      "Una ruta discontinua sale de un punto y termina en un pin coral. Es el gesto de 'volver al coche'.",
    why: "Cuenta la utilidad principal (volver) con movimiento. La diagonal da energía y evita el aspecto de pin genérico.",
    risk: "La ruta discontinua se pierde a 48 px. El pin y el punto pueden leerse como dos elementos sin relación.",
    tags: ["ruta", "pin", "volver", "diagonal"],
    scores: { clarity: 3, originality: 4, fit: 5 },
    star: true,
    art: () => `<path d="M340 760 C420 600 520 640 620 470" fill="none" stroke="${WHITE}" stroke-width="26" stroke-linecap="round" stroke-dasharray="2 40"/>
      <circle cx="340" cy="760" r="38" fill="${WHITE}"/>
      ${pin(690, 300, 230, CORAL, { hole: 38, holeFill: BLUE_A })}`,
  },
  {
    id: "map-pin",
    name: "Mapa con pin",
    family: "mapa",
    variant: "medio",
    tagline: "El mapa doblado y el punto marcado.",
    description:
      "Un mapa doblado en tres paneles, blanco, con un pin coral sobre el pliegue central.",
    why: "El mapa doblado es un objeto físico reconocible, más cálido que una cuadrícula.",
    risk: "A 48 px el mapa se convierte en una forma irregular y el pin queda flotando. Puede leerse como 'viajes' o 'GPS'.",
    tags: ["mapa", "pin", "objeto"],
    scores: { clarity: 3, originality: 3, fit: 3 },
    star: false,
    art: () => `${mapFold(512, 580, 520, 340, WHITE, GLASS)}${pin(512, 420, 240, CORAL, { hole: 40, holeFill: BLUE_A })}`,
  },
  {
    id: "radar-car",
    name: "Radar de coche",
    family: "mapa",
    variant: "fuerte",
    tagline: "La app detecta el coche y lo marca.",
    description:
      "Anillos concéntricos que representan la detección, un coche en el centro y un pin coral arriba. Es la versión 'sensor' de AutoSpot.",
    why: "Comunica el 'automático' mejor que un Bluetooth literal. Los anillos dan profundidad y un centro claro.",
    risk: "Los anillos finos desaparecen a 48 px. Además, un radar puede leerse como 'rastreador' o 'vigilancia', que no es el tono.",
    tags: ["radar", "coche", "automático", "anillos"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => `${rings(512, 570, [100, 180, 260], WHITE, 18)}
      ${carSide(512, 570, 200, WHITE)}
      ${pin(512, 300, 180, CORAL, { hole: 30, holeFill: BLUE_A })}`,
  },
  {
    id: "tracks-pin",
    name: "Huellas hasta el pin",
    family: "mapa",
    variant: "exploratorio",
    tagline: "Sigue el rastro del coche.",
    description:
      "Dos huellas de neumático curvadas que terminan en un pin coral. El rastro sugiere el movimiento del coche hasta la plaza.",
    why: "Es una metáfora física y distinta. Tiene narrativa: alguien llegó y aparcó.",
    risk: "Las huellas pueden parecer arañazos o cables. A 48 px se pierden con seguridad.",
    tags: ["huellas", "pin", "narrativa"],
    scores: { clarity: 2, originality: 4, fit: 4 },
    star: false,
    art: () => `<path d="M300 820 C380 700 500 660 600 470" fill="none" stroke="${WHITE}" stroke-width="26" stroke-linecap="round" opacity=".9"/>
      <path d="M380 850 C460 730 580 690 680 500" fill="none" stroke="${WHITE}" stroke-width="26" stroke-linecap="round" opacity=".55"/>
      ${pin(700, 320, 220, CORAL, { hole: 36, holeFill: BLUE_A })}`,
  },
  {
    id: "grid-pin",
    name: "Pin sobre cuadrícula",
    family: "mapa",
    variant: "medio",
    tagline: "El pin sobre el mapa, sin dibujar el mapa.",
    description:
      "Una cuadrícula tenue de mapa y un pin blanco grande en el centro. La cuadrícula se insinúa, no compite.",
    why: "Muy limpio y muy adaptable: la cuadrícula puede desaparecer en monocromo y el pin sigue funcionando.",
    risk: "Es un pin genérico con textura. No dice coche ni parking; podría ser cualquier app de mapas.",
    tags: ["mapa", "cuadrícula", "pin", "minimal"],
    scores: { clarity: 4, originality: 2, fit: 2 },
    star: false,
    art: () => `${grid(512, 512, 300, 120, WHITE, 12, 0.16)}${pin(512, 470, 420, WHITE, { hole: 76, holeFill: GLASS })}`,
  },
  {
    id: "a-road-pin",
    name: "A de AutoSpot",
    family: "abstracto",
    variant: "exploratorio",
    tagline: "La inicial dibujada como una carretera.",
    description:
      "Una A mayúscula construida con dos trazos gruesos, como una carretera, con un pin coral en el vértice. La marca y el símbolo se funden.",
    why: "Si funciona, es el icono más 'de marca': no necesita explicar el coche porque la A ya es AutoSpot.",
    risk: "Depende de que el usuario ya conozca el nombre. A 48 px la A y el pin pueden parecer una flecha.",
    tags: ["A", "marca", "carretera", "pin"],
    scores: { clarity: 3, originality: 5, fit: 3 },
    star: false,
    art: () => `<path d="M340 800 L512 330 L684 800" fill="none" stroke="${WHITE}" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M420 600 L604 600" fill="none" stroke="${WHITE}" stroke-width="58" stroke-linecap="round"/>
      ${pin(512, 300, 180, CORAL, { hole: 30, holeFill: BLUE_A })}`,
  },
  {
    id: "badge-car-pin",
    name: "Insignia coche + pin",
    family: "abstracto",
    variant: "medio",
    tagline: "Un icono dentro de otro icono.",
    description:
      "Un cuadrado redondeado blanco (la insignia) con un coche y un pin recortados en azul. Es un icono 'sticker', con mucho cuerpo.",
    why: "La forma blanca da una base muy sólida y protege el contenido de fondos distractores.",
    risk: "Es un icono con marco: pierde espacio útil y puede parecer una app dentro de otra app. A 48 px el coche y el pin se pelean.",
    tags: ["insignia", "badge", "coche", "pin"],
    scores: { clarity: 3, originality: 3, fit: 3 },
    star: false,
    art: () => {
      const m = "m-bcp";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/>
        <rect x="232" y="232" width="560" height="560" rx="140" fill="white"/>
        ${carSide(512, 620, 190, "black")}
        ${pin(512, 390, 140, "black")}
      </mask></defs>
      <g mask="url(#${m})"><rect x="232" y="232" width="560" height="560" rx="140" fill="${WHITE}"/></g>`;
    },
  },
  {
    id: "spot-pin",
    name: "Diana con pin",
    family: "abstracto",
    variant: "exploratorio",
    tagline: "El punto exacto, marcado.",
    description:
      "Tres anillos concéntricos y un pin coral en el centro. El pin es la diana.",
    why: "El centro está clarísimo. Los anillos añaden un punto de mira y un poco de movimiento.",
    risk: "Puede leerse como 'objetivo' o 'francotirador'. Además, el pin tapa el centro y los anillos quedan decorativos.",
    tags: ["diana", "pin", "centro"],
    scores: { clarity: 4, originality: 3, fit: 3 },
    star: false,
    art: () => `${rings(512, 512, [250, 170, 90], WHITE, 22)}${pin(512, 470, 200, CORAL, { hole: 34, holeFill: BLUE_A })}`,
  },
  {
    id: "spot-car",
    name: "Punto con coche",
    family: "abstracto",
    variant: "medio",
    tagline: "El spot es el coche.",
    description:
      "Un círculo blanco grande con la silueta de un coche recortada y un pin coral en el borde superior.",
    why: "El círculo es el 'spot' (plaza, punto) y el coche vive dentro. Muy compacto y con buen contraste.",
    risk: "A 48 px el coche recortado se convierte en una mancha y el pin parece un rabo.",
    tags: ["spot", "coche", "círculo"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    star: false,
    art: () => {
      const m = "m-sc";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/><circle cx="512" cy="560" r="240" fill="white"/>${carSide(512, 560, 250, "black")}</mask></defs>
      <g mask="url(#${m})"><circle cx="512" cy="560" r="240" fill="${WHITE}"/></g>
      ${pin(512, 300, 160, CORAL, { hole: 28, holeFill: BLUE_A })}`;
    },
  },
  {
    id: "bluetooth-waves-pin",
    name: "Pin que emite Bluetooth",
    family: "abstracto",
    variant: "exploratorio",
    tagline: "El pin se conecta solo.",
    description:
      "Pin blanco con tres arcos de señal a su derecha, como si emitiera o recibiera Bluetooth.",
    why: "Añade el 'automático' sin meter una runa dentro del pin. Los arcos dan movimiento.",
    risk: "Los arcos finos no sobreviven a 48 px y pueden leerse como wifi o como sonido.",
    tags: ["pin", "ondas", "bluetooth", "señal"],
    scores: { clarity: 2, originality: 3, fit: 4 },
    star: false,
    art: () => `${arc(450, 470, 230, -48, 48, WHITE, 24, 0.9)}
      ${arc(450, 470, 300, -44, 44, WHITE, 24, 0.55)}
      ${arc(450, 470, 370, -40, 40, WHITE, 24, 0.3)}
      ${pin(450, 470, 360, WHITE, { hole: 64, holeFill: GLASS })}`,
  },
  {
    id: "pin-dot-classic",
    name: "Pin clásico",
    family: "pin",
    variant: "baseline",
    tagline: "El punto de mapa de toda la vida.",
    description:
      "Pin blanco con agujero circular y un punto coral en el centro. Es la referencia mínima contra la que comparar todo lo demás.",
    why: "No hay nada que interpretar: es una ubicación. Funciona a cualquier tamaño.",
    risk: "No dice coche, ni parking, ni AutoSpot. Es el icono de mil apps.",
    tags: ["pin", "clásico", "baseline"],
    scores: { clarity: 5, originality: 1, fit: 2 },
    star: false,
    art: () => {
      const m = "m-pdc";
      return `<defs><mask id="${m}"><rect width="1024" height="1024" fill="white"/><circle cx="512" cy="364" r="104" fill="black"/></mask></defs>
      <g mask="url(#${m})">${pin(512, 470, 560, WHITE)}</g>
      <circle cx="512" cy="364" r="46" fill="${CORAL}"/>`;
    },
  },
  {
    id: "car-top-only",
    name: "Solo coche",
    family: "coche",
    variant: "baseline",
    tagline: "Sin pin. ¿Hace falta el mapa?",
    description:
      "Un coche visto desde arriba, sin ningún símbolo de ubicación. Es el control del experimento: ¿cuánto aporta el pin?",
    why: "A 48 px es una silueta limpia y muy reconocible. Si el producto se llamara 'My Car', funcionaría.",
    risk: "Sin pin no hay ubicación. Podría ser una app de coches, de mantenimiento o de alquiler.",
    tags: ["coche", "baseline", "sin pin"],
    scores: { clarity: 5, originality: 2, fit: 2 },
    star: false,
    art: () => `${carTop(512, 512, 340, WHITE)}`,
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(SVG_DIR, { recursive: true, force: true });
rmSync(PNG_DIR, { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

// The icon currently shipped, for the "before" comparison.
const CURRENT_ICON = join(ROOT, "../../app/src/main/ic_launcher-playstore.png");
if (existsSync(CURRENT_ICON)) {
  for (const size of SIZES) {
    execFileSync("magick", [
      CURRENT_ICON,
      "-resize",
      `${size}x${size}`,
      join(PNG_DIR, `icono-actual-${size}.png`),
    ]);
  }
}

for (const c of CONCEPTS) {
  const svg = svgDoc(c.id, c.art());
  const svgPath = join(SVG_DIR, `${c.id}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    const out = join(PNG_DIR, `${c.id}-${size}.png`);
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", out]);
  }
  console.log("rendered", c.id);
}

// Contact sheet for quick inspection.
try {
  const files = CONCEPTS.map((c) => join(PNG_DIR, `${c.id}-192.png`));
  execFileSync("magick", [
    "montage",
    ...files,
    "-tile",
    "6x",
    "-geometry",
    "+14+14",
    "-background",
    "#0b0f17",
    join(ROOT, "contact-sheet.png"),
  ]);
  console.log("contact sheet ready");
} catch (error) {
  console.warn("montage failed:", error.message);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const familyLabel = { pin: "Pin", coche: "Coche", mapa: "Mapa", abstracto: "Abstracto" };
const variantLabel = { fuerte: "Candidato fuerte", medio: "Explorar", exploratorio: "Exploratorio", baseline: "Referencia" };

const stars = CONCEPTS.filter((c) => c.star);

const card = (c) => `
  <article class="card" data-family="${c.family}" data-variant="${c.variant}">
    <div class="card-top">
      <span class="chip chip-${c.variant}">${variantLabel[c.variant]}</span>
      <span class="chip chip-family">${familyLabel[c.family]}</span>
    </div>
    <div class="preview-wrap">
      <div class="preview"><img src="png/${c.id}-512.png" alt="${c.name}" loading="lazy"></div>
      <div class="sizes">
        <div><img src="png/${c.id}-96.png" alt=""><span>96</span></div>
        <div><img src="png/${c.id}-48.png" alt=""><span>48</span></div>
      </div>
    </div>
    <h3>${c.name}</h3>
    <p class="tagline">${c.tagline}</p>
    <div class="tags">${c.tags.map((t) => `<span>${t}</span>`).join("")}</div>
    <div class="card-actions">
      <button class="ghost" data-open="${c.id}">Ver ficha</button>
    </div>
  </article>`;

const dialog = (c) => `
  <dialog id="d-${c.id}" class="detail">
    <div class="detail-head">
      <div>
        <span class="chip chip-${c.variant}">${variantLabel[c.variant]}</span>
        <span class="chip chip-family">${familyLabel[c.family]}</span>
        <h3>${c.name}</h3>
        <p class="tagline">${c.tagline}</p>
      </div>
      <button class="close" data-close="${c.id}" aria-label="Cerrar">×</button>
    </div>
    <div class="detail-body">
      <div class="detail-hero">
        <div class="detail-icon"><img src="png/${c.id}-512.png" alt="${c.name}"></div>
        <div class="masks">
          <div><span class="mask-label">Círculo</span><div class="mask mask-circle"><img src="png/${c.id}-512.png" alt=""></div></div>
          <div><span class="mask-label">Squircle</span><div class="mask mask-squircle"><img src="png/${c.id}-512.png" alt=""></div></div>
          <div><span class="mask-label">Redondeado</span><div class="mask mask-rounded"><img src="png/${c.id}-512.png" alt=""></div></div>
        </div>
      </div>
      <div class="detail-copy">
        <p>${c.description}</p>
        <div class="note"><strong>Por qué funciona</strong><span>${c.why}</span></div>
        <div class="note risk"><strong>Riesgo</strong><span>${c.risk}</span></div>
        <div class="score-row">
          ${score("Legibilidad 48", c.scores.clarity)}
          ${score("Originalidad", c.scores.originality)}
          ${score("Encaje", c.scores.fit)}
        </div>
        <div class="dock">
          <span class="fake-app"></span><span class="fake-app"></span><span class="fake-app"></span>
          <img src="png/${c.id}-96.png" alt="${c.name}">
          <span class="fake-app"></span>
        </div>
        <p class="fine">Vista aproximada en una fila de launcher. El icono real se recorta con la máscara del dispositivo.</p>
      </div>
    </div>
    <div class="detail-foot">
      <a class="ghost" href="svg/${c.id}.svg" target="_blank" rel="noreferrer">Abrir SVG</a>
      <button class="ghost" data-close="${c.id}">Cerrar</button>
    </div>
  </dialog>`;

function score(label, value) {
  const pct = (value / 5) * 100;
  return `<div class="score"><div class="score-head"><span>${label}</span><b>${value}/5</b></div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
}

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · laboratorio de iconos</title>
<style>
  :root {
    --bg: #080b12;
    --panel: #101725;
    --panel-2: #0c1320;
    --line: #1d2a40;
    --text: #e9f0ff;
    --muted: #94a4c2;
    --blue: #4da3ff;
    --coral: #ff6b81;
    --green: #47d7a0;
    --yellow: #ffd166;
    color-scheme: dark;
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background:
      radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%),
      radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%),
      var(--bg);
    color: var(--text);
    font: 15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  a { color: var(--blue); }
  .wrap { width: min(1360px, calc(100% - 40px)); margin: 0 auto; }
  header.hero { padding: 56px 0 24px; }
  .kicker { color: var(--blue); font-weight: 700; letter-spacing: .14em; text-transform: uppercase; font-size: 12px; }
  h1 { font-size: clamp(34px, 5vw, 62px); line-height: .98; letter-spacing: -.035em; margin: 14px 0 16px; max-width: 900px; }
  h1 em { font-style: normal; color: var(--coral); }
  .lede { color: var(--muted); font-size: 18px; max-width: 760px; }
  .hero-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
  .pill { border: 1px solid var(--line); background: rgba(16,23,37,.7); border-radius: 999px; padding: 8px 13px; font-size: 13px; color: var(--muted); }
  .pill b { color: var(--text); }
  .pill-link { color: var(--blue); border-color: #2d4a76; text-decoration: none; }
  .pill-link:hover { border-color: #4da3ff; }

  .top5 { padding: 22px 0 8px; }
  .top5 h2, .section-title { font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin: 0 0 14px; }
  .top5-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
  .top5-card { display: flex; gap: 12px; align-items: center; border: 1px solid var(--line); background: var(--panel); border-radius: 16px; padding: 10px; cursor: pointer; text-align: left; color: inherit; }
  .top5-card:hover { border-color: #2d4a76; }
  .top5-card img { width: 56px; height: 56px; border-radius: 14px; }
  .top5-card strong { display: block; font-size: 14px; }
  .top5-card span { color: var(--muted); font-size: 12px; }

  .current { padding: 10px 0 4px; }
  .current-card { display: flex; gap: 20px; align-items: center; border: 1px solid var(--line); background: var(--panel); border-radius: 18px; padding: 16px; }
  .current-icon { width: 104px; height: 104px; flex: none; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 26px rgba(0,0,0,.35); }
  .current-icon img { width: 100%; height: 100%; display: block; }
  .current-card h3 { margin: 6px 0 4px; font-size: 18px; }
  .current-card p { margin: 0; color: var(--muted); font-size: 14px; max-width: 900px; }
  @media (max-width: 640px) { .current-card { align-items: flex-start; } .current-icon { width: 72px; height: 72px; border-radius: 18px; } }

  .controls { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; padding: 26px 0 16px; position: sticky; top: 0; z-index: 10; background: linear-gradient(180deg, var(--bg) 70%, transparent); }
  .seg { display: flex; gap: 4px; padding: 4px; border: 1px solid var(--line); background: var(--panel-2); border-radius: 999px; }
  .seg button { border: 0; background: transparent; color: var(--muted); padding: 7px 12px; border-radius: 999px; font: inherit; font-size: 13px; cursor: pointer; }
  .seg button.active { background: #1b2b46; color: var(--text); }
  .toggle { border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); border-radius: 999px; padding: 8px 13px; font: inherit; font-size: 13px; cursor: pointer; }
  .toggle.on { color: var(--text); border-color: #2d4a76; background: #14233a; }

  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; padding-bottom: 40px; }
  .card { border: 1px solid var(--line); background: linear-gradient(180deg, var(--panel) 0%, var(--panel-2) 100%); border-radius: 20px; padding: 14px; display: flex; flex-direction: column; }
  .card:hover { border-color: #2d4a76; }
  .card-top { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
  .chip { font-size: 11px; letter-spacing: .03em; padding: 4px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); }
  .chip-fuerte { color: #062015; background: #47d7a0; border-color: #47d7a0; font-weight: 700; }
  .chip-medio { color: #2a1d00; background: #ffd166; border-color: #ffd166; font-weight: 700; }
  .chip-exploratorio { color: #2a0d14; background: #ff8fa0; border-color: #ff8fa0; font-weight: 700; }
  .chip-baseline { color: var(--muted); }
  .chip-family { color: #bcd2f5; }
  .preview-wrap { display: flex; gap: 10px; align-items: flex-end; margin-bottom: 12px; }
  .preview { width: 132px; height: 132px; border-radius: 28px; overflow: hidden; flex: none; background: #0a1220; position: relative; box-shadow: 0 12px 30px rgba(0,0,0,.35); }
  .preview img { width: 100%; height: 100%; display: block; }
  .sizes { display: flex; flex-direction: column; gap: 8px; align-items: center; }
  .sizes div { display: flex; flex-direction: column; align-items: center; gap: 2px; color: var(--muted); font-size: 11px; }
  .sizes img { display: block; image-rendering: auto; }
  .sizes div:first-child img { width: 96px; height: 96px; border-radius: 20px; }
  .sizes div:last-child img { width: 48px; height: 48px; border-radius: 11px; }
  h3 { margin: 2px 0 4px; font-size: 16px; letter-spacing: -.01em; }
  .tagline { color: var(--muted); margin: 0 0 10px; font-size: 13px; min-height: 38px; }
  .tags { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 12px; }
  .tags span { font-size: 11px; color: #8fb0e0; background: #12213a; border-radius: 6px; padding: 2px 6px; }
  .card-actions { margin-top: auto; }
  .ghost { border: 1px solid var(--line); background: transparent; color: var(--text); border-radius: 10px; padding: 8px 12px; font: inherit; font-size: 13px; cursor: pointer; text-decoration: none; display: inline-block; }
  .ghost:hover { border-color: #3a5f95; background: #14233a; }

  body.mask-circle .preview, body.mask-circle .top5-card img { border-radius: 50%; }
  body.mask-squircle .preview, body.mask-squircle .top5-card img { border-radius: 28%; }
  body.mask-rounded .preview, body.mask-rounded .top5-card img { border-radius: 18%; }
  body.safe .preview::after {
    content: ""; position: absolute; inset: 19.5%; border: 2px dashed rgba(255,255,255,.6); border-radius: 50%; pointer-events: none;
  }

  .detail { border: 1px solid var(--line); background: #0b1220; color: var(--text); border-radius: 22px; padding: 0; width: min(980px, calc(100% - 28px)); max-height: calc(100vh - 40px); overflow: auto; }
  .detail::backdrop { background: rgba(2,6,12,.78); backdrop-filter: blur(6px); }
  .detail-head { display: flex; justify-content: space-between; gap: 16px; padding: 22px 24px 0; }
  .detail-head h3 { font-size: 26px; margin: 8px 0 2px; }
  .close { border: 0; background: transparent; color: var(--muted); font-size: 32px; line-height: 1; cursor: pointer; }
  .detail-body { display: grid; grid-template-columns: 1.05fr .95fr; gap: 24px; padding: 20px 24px; }
  @media (max-width: 760px) { .detail-body { grid-template-columns: 1fr; } }
  .detail-hero { display: flex; flex-direction: column; gap: 16px; }
  .detail-icon { width: 100%; max-width: 360px; aspect-ratio: 1; border-radius: 64px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
  .detail-icon img { width: 100%; height: 100%; display: block; }
  .masks { display: flex; gap: 12px; flex-wrap: wrap; }
  .masks > div { display: flex; flex-direction: column; gap: 5px; }
  .mask-label { font-size: 11px; color: var(--muted); }
  .mask { width: 92px; height: 92px; overflow: hidden; background: #0a1220; }
  .mask img { width: 100%; height: 100%; display: block; }
  .mask-circle img { border-radius: 50%; }
  .mask-squircle img { border-radius: 28%; }
  .mask-rounded img { border-radius: 18%; }
  .detail-copy p { margin-top: 0; }
  .note { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; margin: 10px 0; background: #0d1626; }
  .note strong { display: block; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--green); margin-bottom: 3px; }
  .note.risk strong { color: var(--coral); }
  .note span { color: #c6d5ee; font-size: 14px; }
  .score-row { display: grid; gap: 8px; margin: 16px 0; }
  .score-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); }
  .score-head b { color: var(--text); }
  .bar { height: 7px; background: #14233a; border-radius: 999px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: linear-gradient(90deg, var(--blue), var(--coral)); border-radius: 999px; }
  .dock { margin-top: 18px; display: flex; gap: 14px; align-items: center; justify-content: center; padding: 16px; border-radius: 24px; background: rgba(10,18,32,.8); border: 1px solid var(--line); }
  .dock img { width: 54px; height: 54px; border-radius: 13px; }
  .fake-app { width: 54px; height: 54px; border-radius: 13px; background: #1a2740; opacity: .55; }
  .fine { color: var(--muted); font-size: 11px; text-align: center; margin: 8px 0 0; }
  .detail-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 0 24px 22px; }
  footer { border-top: 1px solid var(--line); color: var(--muted); padding: 24px 0 60px; font-size: 13px; }
  @media (prefers-reduced-motion: no-preference) { .card, .top5-card { transition: border-color .18s ease, transform .18s ease; } .card:hover { transform: translateY(-2px); } }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <div class="kicker">AutoSpot · exploración de marca</div>
    <h1>${CONCEPTS.length} iconos para <em>no volver a buscar</em> el coche.</h1>
    <p class="lede">Todo está dibujado en SVG, sin modelos de imagen. La pregunta no es cuál es más bonito a 512 px, sino cuál sigue contando la historia a 48 px, con máscara circular y en un launcher lleno de apps.</p>
    <div class="hero-actions">
      <span class="pill"><b>${CONCEPTS.length}</b> conceptos</span>
      <span class="pill"><b>${stars.length}</b> candidatos fuertes</span>
      <span class="pill">SVG + PNG 512/192/96/48</span>
      <span class="pill">Sin coste de IA</span>
      <a class="pill pill-link" href="ronda-2.html">Ronda 2: perfil, plaza y color →</a>
      <a class="pill pill-link" href="ronda-3.html">Ronda 3: perspectiva + grafito →</a>
      <a class="pill pill-link" href="ronda-4.html">Ronda 4: triple →</a>
      <a class="pill pill-link" href="ronda-5.html">Ronda 5: azul grafito →</a>
      <a class="pill pill-link" href="ronda-6.html">Ronda 6: panel ciego →</a>
      <a class="pill pill-link" href="ronda-7.html">Ronda 7: estructura →</a>
      <a class="pill pill-link" href="ronda-8.html">Ronda 8: tres direcciones →</a>
      <a class="pill pill-link" href="ronda-9.html">Ronda 9: ruedas metidas →</a>
      <a class="pill pill-link" href="ronda-10.html">Ronda 10: plaza cerrada →</a>
      <a class="pill pill-link" href="final.html">Finalistas: coche anterior →</a>
    </div>
  </header>

  <section class="top5">
    <h2>Mi preselección</h2>
    <div class="top5-grid">
      ${stars.map((c) => `<button class="top5-card" data-open="${c.id}"><img src="png/${c.id}-96.png" alt=""><span><strong>${c.name}</strong><span>${c.tagline}</span></span></button>`).join("")}
    </div>
  </section>

  <section class="current">
    <div class="current-card">
      <div class="current-icon"><img src="png/icono-actual-512.png" alt="Icono actual de AutoSpot"></div>
      <div>
        <span class="chip chip-baseline">Punto de partida</span>
        <h3>El icono que hay hoy</h3>
        <p>El coche blanco con el pin rosa sobre el degradado azul. La idea es buena, pero el foreground adaptativo es opaco (rompe los iconos temáticos), el coche se sale de la zona segura y el degradado está duplicado en las dos capas. Los 27 conceptos de abajo parten de esa misma historia, sin esos tres problemas.</p>
      </div>
    </div>
  </section>

  <div class="controls">
    <div class="seg" role="group" aria-label="Filtrar por familia">
      <button class="active" data-filter="all">Todos</button>
      <button data-filter="pin">Pin</button>
      <button data-filter="coche">Coche</button>
      <button data-filter="mapa">Mapa</button>
      <button data-filter="abstracto">Abstracto</button>
    </div>
    <div class="seg" role="group" aria-label="Máscara">
      <button class="active" data-mask="none">Cuadrado</button>
      <button data-mask="circle">Círculo</button>
      <button data-mask="squircle">Squircle</button>
      <button data-mask="rounded">Redondeado</button>
    </div>
    <button class="toggle" id="safe-toggle">Zona segura</button>
  </div>

  <section class="grid" id="grid">
    ${CONCEPTS.map(card).join("")}
  </section>

  <footer>
    <p><strong>Cómo leerlo.</strong> La vista grande es 512 px; al lado, 96 y 48 px. 48 px es el tamaño real de un icono en el launcher. Si a 48 no se entiende, no sirve, por bonito que sea el SVG.</p>
    <p><strong>Zona segura.</strong> El arte está dibujado al 100 % del lienzo para que se vea a 512 px. En el icono adaptativo final habrá que reducirlo a la zona segura de 66 dp (61 %); el botón «Zona segura» dibuja ese límite sobre cada icono.</p>
    <p>Los SVG están en <code>store/icon-lab/svg/</code> y los PNG en <code>store/icon-lab/png/</code>. Nada de esto toca todavía <code>res/</code> ni el icono publicado.</p>
  </footer>
</div>

${CONCEPTS.map(dialog).join("")}

<script>
  const grid = document.getElementById('grid');
  const cards = [...grid.querySelectorAll('.card')];

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('active', b === button));
      const filter = button.dataset.filter;
      cards.forEach((card) => {
        card.style.display = filter === 'all' || card.dataset.family === filter ? '' : 'none';
      });
    });
  });

  document.querySelectorAll('[data-mask]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-mask]').forEach((b) => b.classList.toggle('active', b === button));
      document.body.classList.remove('mask-circle', 'mask-squircle', 'mask-rounded');
      if (button.dataset.mask !== 'none') document.body.classList.add('mask-' + button.dataset.mask);
    });
  });

  const safe = document.getElementById('safe-toggle');
  safe.addEventListener('click', () => {
    safe.classList.toggle('on');
    document.body.classList.toggle('safe');
  });

  document.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const dialog = document.getElementById('d-' + button.dataset.open);
      if (dialog?.showModal) dialog.showModal();
    });
  });

  document.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => {
      document.getElementById('d-' + button.dataset.close)?.close();
    });
  });

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
</script>
</body>
</html>`;

writeFileSync(join(ROOT, "index.html"), html);
console.log("index.html ready");
