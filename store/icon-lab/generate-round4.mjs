#!/usr/bin/env node
// Round 4: symmetric triple parking bay, car in the centre, pin in the car's bay.
// Usage: node store/icon-lab/generate-round4.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SVG_DIR = join(ROOT, "round4", "svg");
const PNG_DIR = join(ROOT, "round4", "png");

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

function carTop(cx, cy, w, fill, glass, roof = fill) {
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
// Graphite palette + car colours
// ---------------------------------------------------------------------------

const P = {
  bg1: "#0E1116",
  bg2: "#242A33",
  line: "#C6FF00",
  accent: "#C6FF00",
  mark: "#FFFFFF",
};

const ACCENTS = [
  { id: "lima", name: "Lima", color: "#C6FF00" },
  { id: "blanco", name: "Blanco", color: "#FFFFFF" },
  { id: "cian", name: "Cian", color: "#00E5FF" },
  { id: "ambar", name: "Ámbar", color: "#FFC857" },
];

const CARS = [
  { id: "blanco", name: "Blanco", fill: "#FFFFFF", glass: "#0E1116", roof: "#FFFFFF", note: "El clásico. Las ventanas oscuras dibujan el coche." },
  { id: "carbon", name: "Carbón", fill: "#3A414B", glass: "#C7D0DD", roof: "#4A5563", note: "Oscuro con ventanas claras: las partes del coche se leen mejor y se funde con el asfalto." },
  { id: "grafito-medio", name: "Grafito medio", fill: "#6B7686", glass: "#F3F7FF", roof: "#7C8898", note: "Más visible que el carbón, sin llegar al blanco. El equilibrio." },
  { id: "azul-grafito", name: "Azul grafito", fill: "#4A5A72", glass: "#CFE0FF", roof: "#5B6D88", note: "Frío y técnico; el azul grisáceo conecta con el azul de marca." },
  { id: "calido", name: "Gris cálido", fill: "#4A4038", glass: "#F4E8D0", roof: "#5C5046", note: "Marrón grisáceo; funciona con ámbar, no con lima." },
  { id: "blanco-lima", name: "Blanco con ventanas lima", fill: "#FFFFFF", glass: "#C6FF00", roof: "#FFFFFF", note: "Las ventanas son el acento. Muy gráfico, pero compite con el pin." },
  { id: "bicolor", name: "Bicolor", fill: "#2F353D", glass: "#D7E0EE", roof: "#4A5563", note: "Carrocería oscura y techo más claro: el volumen del coche se lee mejor." },
];

// ---------------------------------------------------------------------------
// Triple bay
// ---------------------------------------------------------------------------

// Three bays, symmetric. Four guide lines and a top line. The car sits in the
// centre bay; the pin marks that same bay.
function tripleBay(
  p,
  {
    top = 360,
    bottom = 720,
    stroke = 22,
    carW = 160,
    car = CARS[0],
    pinPlacement = "above",
    pinW = 90,
    pinColor = p.accent,
    line = p.line,
    shadow = true,
  } = {},
) {
  const topX = [242, 422, 602, 782];
  const bottomX = [182, 402, 622, 842];
  const lines = topX.map((x, i) => `M${x} ${top} L${bottomX[i]} ${bottom}`);
  const carH = 180 * (carW / 100);
  const carY = top + (bottom - top) / 2;
  const carTopY = carY - carH / 2;
  const carBottom = carY + carH / 2;

  const pinH = 138 * (pinW / 100);
  let pinY = 0;
  let holeFill = p.bg1;
  if (pinPlacement === "above") {
    pinY = carTopY - 8 - pinH / 2;
  } else if (pinPlacement === "roof") {
    pinY = carTopY + 96 - pinH / 2;
    holeFill = car.fill;
  } else {
    pinY = carBottom + 18 + pinH / 2;
  }

  return `
    ${shadow ? `<ellipse cx="512" cy="${carBottom + 6}" rx="${carW * 0.62}" ry="18" fill="#000" opacity=".5" filter="url(#soft)"/>` : ""}
    <path d="${lines.join(" ")} M${topX[0]} ${top} L${topX[3]} ${top}" fill="none" stroke="${line}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
    ${carTop(512, carY, carW, car.fill, car.glass, car.roof)}
    ${pin(512, pinY, pinW, pinColor, { hole: 18, holeFill })}
  `;
}

// ---------------------------------------------------------------------------
// Concepts
// ---------------------------------------------------------------------------

const CONCEPTS = [
  {
    id: "r4-triple-compact",
    name: "Triple compacta",
    tagline: "La plaza justa: el coche llena el hueco.",
    description:
      "Tres plazas simétricas, coche en la central y pin en esa misma plaza. La profundidad es de 320 px y el coche mide 288: ocupa el 90 %.",
    why: "Al acortar la plaza, el coche llena el hueco y la escena deja de parecer un pasillo. Es la versión más 'aparcada'.",
    risk: "El coche casi toca la línea de fondo. A 48 px el conjunto se aprieta y las líneas se pegan al coche.",
    tags: ["triple", "compacta", "coche 90%"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => tripleBay(p, { top: 380, bottom: 700, carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-media",
    name: "Triple media",
    tagline: "El equilibrio entre coche y plaza.",
    description:
      "La misma triple con 360 px de profundidad. El coche ocupa el 80 % y quedan 36 px de aire arriba y abajo.",
    why: "Es la proporción más natural: el coche está dentro, pero no encajado. La plaza respira sin alargarse.",
    risk: "Si el coche es más pequeño, la plaza vuelve a parecer larga. La proporción depende del tamaño del coche.",
    tags: ["triple", "media", "coche 80%"],
    scores: { clarity: 5, originality: 5, fit: 5 },
    art: (p) => tripleBay(p, { top: 360, bottom: 720, carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-airy",
    name: "Triple aireada",
    tagline: "Más plaza que coche.",
    description:
      "Profundidad de 400 px: el coche ocupa el 72 % y la plaza gana aire. Es la versión que el usuario quería evitar si se pasa de larga.",
    why: "Sirve para comparar: aquí se ve cuándo la plaza empieza a ganarle terreno al coche.",
    risk: "El coche se empequeñece y la plaza vuelve a leerse como un pasillo. Es el límite superior.",
    tags: ["triple", "aireada", "coche 72%"],
    scores: { clarity: 3, originality: 4, fit: 4 },
    art: (p) => tripleBay(p, { top: 340, bottom: 740, carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-carbon",
    name: "Coche carbón",
    tagline: "Oscuro con ventanas claras.",
    description:
      "El coche del centro es carbón (#3A414B) con ventanas gris claro. Las líneas y el pin son lima.",
    why: "Las ventanas claras dibujan la cabina y las ruedas; el coche se integra en el asfalto sin desaparecer.",
    risk: "El contraste coche/fondo es bajo. A 48 px el coche puede leerse como un hueco.",
    tags: ["triple", "carbón", "ventanas claras"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => tripleBay(p, { car: CARS[1], carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-medio",
    name: "Coche grafito medio",
    tagline: "El punto entre el blanco y el carbón.",
    description:
      "Carrocería gris media (#6B7686) y ventanas casi blancas. Es el coche oscuro que no se pierde.",
    why: "Tiene suficiente contraste con el fondo para leerse a 48 px, y suficiente oscuridad para no romper el grafito.",
    risk: "Pierde un poco de la fuerza del carbón. Es el más 'seguro' de los oscuros.",
    tags: ["triple", "grafito medio", "equilibrio"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => tripleBay(p, { car: CARS[2], carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-bicolor",
    name: "Coche bicolor",
    tagline: "Carrocería oscura, techo claro.",
    description:
      "Coche con carrocería #2F353D y techo #4A5563; las ventanas son gris claro. El techo más claro separa la cabina del resto.",
    why: "Es la versión más 'volumétrica': el techo claro hace que el coche se lea como un objeto, no como una silueta.",
    risk: "Dos tonos más el acento. A 48 px el techo claro puede parecer una ventana más.",
    tags: ["triple", "bicolor", "volumen"],
    scores: { clarity: 4, originality: 5, fit: 5 },
    art: (p) => tripleBay(p, { car: CARS[6], carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-azul",
    name: "Coche azul grafito",
    tagline: "El puente con el azul de marca.",
    description:
      "Coche azul grisáceo (#4A5A72) con ventanas azul claro. Las líneas siguen en lima.",
    why: "Mantiene el grafito, pero el coche tiene un tinte azul que conecta con la identidad actual.",
    risk: "El azul y el lima pueden pelearse. Es el menos 'monocromo' de la familia.",
    tags: ["triple", "azul", "puente"],
    scores: { clarity: 4, originality: 4, fit: 4 },
    art: (p) => tripleBay(p, { car: CARS[3], carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-calido",
    name: "Coche cálido",
    tagline: "Gris marrón para un grafito menos frío.",
    description:
      "Carrocería #4A4038 y ventanas crema. Pensado para convivir con un acento ámbar.",
    why: "El grafito deja de ser azulado y se vuelve más cálido, casi de garaje antiguo.",
    risk: "Con lima puede quedar sucio. Funciona mejor con ámbar o coral.",
    tags: ["triple", "cálido", "ámbar"],
    scores: { clarity: 3, originality: 5, fit: 4 },
    art: (p) => tripleBay(p, { car: CARS[4], carW: 160, pinW: 90, pinColor: "#FFC857", line: "#FFC857" }),
  },
  {
    id: "r4-triple-blanco-lima",
    name: "Blanco con ventanas lima",
    tagline: "El acento dentro del coche.",
    description:
      "Coche blanco con ventanas lima. El color no está en las líneas ni en el pin, sino en la cabina.",
    why: "Es una forma distinta de meter el lima: el coche se convierte en la fuente de color.",
    risk: "El pin lima sobre el coche blanco compite con las ventanas. Demasiados acentos.",
    tags: ["triple", "blanco", "ventanas lima"],
    scores: { clarity: 4, originality: 5, fit: 4 },
    art: (p) => tripleBay(p, { car: CARS[5], carW: 160, pinW: 90 }),
  },
  {
    id: "r4-triple-pin-above",
    name: "Pin sobre el coche",
    tagline: "La marca flota justo encima.",
    description:
      "El pin se coloca centrado sobre el coche, con la punta a 8 px del techo. Es la colocación de referencia: el pin y el coche comparten el eje de la plaza central.",
    why: "Es la lectura más directa: la plaza, el coche y la marca en el mismo eje. La simetría de la triple hace el resto.",
    risk: "El pin añade altura y deja la plaza más vacía por abajo. A 48 px el pin es un punto sobre el coche.",
    tags: ["triple", "pin arriba", "eje"],
    scores: { clarity: 4, originality: 4, fit: 5 },
    art: (p) => tripleBay(p, { car: CARS[1], carW: 160, pinPlacement: "above", pinW: 90 }),
  },
  {
    id: "r4-triple-pin-roof",
    name: "Pin en el techo",
    tagline: "La marca va dentro del coche.",
    description:
      "El pin se apoya en el techo del coche, dentro de la plaza central. Ya no flota por encima de la escena.",
    why: "El pin pertenece al coche y a la plaza al mismo tiempo. Es la versión más integrada.",
    risk: "El pin tapa parte del coche. A 48 px se convierte en un punto sobre la carrocería.",
    tags: ["triple", "pin techo", "integrado"],
    scores: { clarity: 3, originality: 5, fit: 5 },
    art: (p) => tripleBay(p, { car: CARS[1], carW: 160, pinPlacement: "roof", pinW: 70 }),
  },
  {
    id: "r4-triple-pin-front",
    name: "Pin en la entrada",
    tagline: "La marca está delante del coche.",
    description:
      "El pin se coloca en la entrada de la plaza, delante del parachoques. Marca la plaza desde el acceso.",
    why: "La lectura es 'esta plaza, este coche'. El pin no tapa la carrocería.",
    risk: "El pin tapa la entrada de la plaza y puede confundirse con una barrera.",
    tags: ["triple", "pin entrada", "acceso"],
    scores: { clarity: 4, originality: 4, fit: 4 },
    art: (p) => tripleBay(p, { car: CARS[1], carW: 160, pinPlacement: "front", pinW: 80 }),
  },
];

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

rmSync(join(ROOT, "round4"), { recursive: true, force: true });
mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

const SIZES = [512, 192, 96, 48];

for (const c of CONCEPTS) {
  const svg = svgDoc(c.id, c.art(P), P);
  const svgPath = join(SVG_DIR, `${c.id}.svg`);
  writeFileSync(svgPath, svg);
  for (const size of SIZES) {
    execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", join(PNG_DIR, `${c.id}-${size}.png`)]);
  }
  console.log("rendered", c.id);
}

// Matrix: car colour x accent.
for (const car of CARS) {
  for (const acc of ACCENTS) {
    const id = `r4-matrix-${car.id}-${acc.id}`;
    const p = { ...P, line: acc.color, accent: acc.color };
    const svg = svgDoc(id, tripleBay(p, { car, carW: 160, pinW: 90 }), p);
    const svgPath = join(SVG_DIR, `${id}.svg`);
    writeFileSync(svgPath, svg);
    execFileSync("rsvg-convert", ["-w", "192", "-h", "192", svgPath, "-o", join(PNG_DIR, `${id}-192.png`)]);
    execFileSync("rsvg-convert", ["-w", "64", "-h", "64", svgPath, "-o", join(PNG_DIR, `${id}-64.png`)]);
  }
  console.log("matrix", car.id);
}

// Contact sheet
try {
  const files = CONCEPTS.map((c) => join(PNG_DIR, `${c.id}-192.png`));
  execFileSync("magick", ["montage", ...files, "-tile", "4x", "-geometry", "+14+14", "-background", "#0b0f17", join(ROOT, "round4", "contact-sheet.png")]);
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
    <div class="card-top"><span class="chip chip-triple">Triple</span></div>
    <div class="preview-wrap">
      <div class="preview"><img src="round4/png/${c.id}-512.png" alt="${c.name}" loading="lazy"></div>
      <div class="sizes">
        <div><img src="round4/png/${c.id}-96.png" alt=""><span>96</span></div>
        <div><img src="round4/png/${c.id}-48.png" alt=""><span>48</span></div>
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

const matrixRow = (car) => `
  <div class="matrix-row">
    <div class="matrix-label">${car.name}</div>
    ${ACCENTS.map((acc) => `<div class="matrix-cell"><img src="round4/png/r4-matrix-${car.id}-${acc.id}-192.png" alt="${car.name} ${acc.name}"><span>${acc.name}</span></div>`).join("")}
  </div>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoSpot · ronda 4 · triple</title>
<style>
  :root { --bg:#080b12; --panel:#101725; --panel-2:#0c1320; --line:#1d2a40; --text:#e9f0ff; --muted:#94a4c2; --blue:#4da3ff; --coral:#ff6b81; --lime:#c6ff00; --green:#47d7a0; }
  * { box-sizing:border-box; }
  body { margin:0; background:radial-gradient(900px 500px at 15% -10%, #12326b 0%, transparent 60%), radial-gradient(700px 400px at 90% 0%, #0a2a4d 0%, transparent 55%), var(--bg); color:var(--text); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing:antialiased; }
  a { color:var(--blue); }
  .wrap { width:min(1360px, calc(100% - 40px)); margin:0 auto; }
  header.hero { padding:46px 0 10px; }
  .back { display:inline-flex; gap:8px; align-items:center; color:var(--muted); text-decoration:none; font-size:13px; margin-bottom:24px; }
  .back:hover { color:var(--text); }
  .kicker { color:var(--lime); font-weight:700; letter-spacing:.14em; text-transform:uppercase; font-size:12px; }
  h1 { font-size:clamp(34px,5vw,62px); line-height:.98; letter-spacing:-.035em; margin:14px 0 16px; max-width:1000px; }
  h1 em { font-style:normal; color:var(--lime); }
  .lede { color:var(--muted); font-size:18px; max-width:860px; }
  .hero-actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:22px; }
  .pill { border:1px solid var(--line); background:rgba(16,23,37,.7); border-radius:999px; padding:8px 13px; font-size:13px; color:var(--muted); }
  .pill b { color:var(--text); }
  .section { padding:30px 0 8px; }
  .section h2 { font-size:13px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0 0 14px; }
  .section-note { color:var(--muted); max-width:860px; margin:-4px 0 16px; font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:16px; padding-bottom:12px; }
  .card { border:1px solid var(--line); background:linear-gradient(180deg,var(--panel) 0%,var(--panel-2) 100%); border-radius:20px; padding:14px; display:flex; flex-direction:column; }
  .card:hover { border-color:#2d4a76; }
  .card-top { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
  .chip { font-size:11px; letter-spacing:.03em; padding:4px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  .chip-triple { color:#0b1400; background:var(--lime); border-color:var(--lime); font-weight:700; }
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
  .bar i { display:block; height:100%; background:linear-gradient(90deg,var(--lime),var(--coral)); border-radius:999px; }
  .matrix { border:1px solid var(--line); border-radius:20px; padding:18px; background:var(--panel-2); overflow-x:auto; }
  .matrix-row { display:grid; grid-template-columns:130px repeat(4, minmax(140px, 1fr)); gap:10px; align-items:center; margin-bottom:10px; }
  .matrix-label { color:var(--muted); font-size:13px; }
  .matrix-cell { display:flex; flex-direction:column; align-items:center; gap:6px; }
  .matrix-cell img { width:96px; height:96px; border-radius:20px; }
  .matrix-cell span { font-size:11px; color:var(--muted); }
  .contrast { display:flex; gap:14px; flex-wrap:wrap; color:var(--muted); font-size:12px; border-top:1px solid var(--line); padding-top:10px; margin-top:10px; }
  .contrast b { color:var(--text); }
  footer { border-top:1px solid var(--line); color:var(--muted); padding:24px 0 60px; font-size:13px; margin-top:30px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <a class="back" href="ronda-3.html">← Ronda 3: perspectiva + grafito</a>
    <div class="kicker">AutoSpot · ronda 4</div>
    <h1>Triple, simétrica, <em>centrada</em>.</h1>
    <p class="lede">Tres plazas, coche en la central y pin en esa misma plaza. He ajustado la profundidad para que la plaza no se coma al coche y he probado el coche oscuro con ventanas claras.</p>
    <div class="hero-actions">
      <span class="pill"><b>12</b> variantes</span>
      <span class="pill"><b>7</b> coches</span>
      <span class="pill"><b>4</b> acentos</span>
      <span class="pill">Matriz 7 × 4</span>
      <a class="pill" href="index.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Laboratorio completo →</a>
      <a class="pill" href="ronda-5.html" style="text-decoration:none;color:var(--blue);border-color:#2d4a76">Ronda 5: azul grafito →</a>
    </div>
  </header>

  <section class="section">
    <h2>Proporción plaza / coche</h2>
    <p class="section-note">El coche mide 288 px de largo. La plaza compacta mide 320 (90 % ocupado), la media 360 (80 %) y la aireada 400 (72 %). La media es la que mejor equilibra coche y plaza.</p>
    <div class="grid">
      ${CONCEPTS.slice(0, 3).map(card).join("")}
    </div>
  </section>

  <section class="section">
    <h2>Coche oscuro</h2>
    <p class="section-note">El coche carbón con ventanas claras se integra en el asfalto, pero las partes se leen. El grafito medio y el bicolor son las alternativas con más volumen; el azul y el blanco con ventanas lima son los extremos.</p>
    <div class="grid">
      ${CONCEPTS.slice(3, 9).map(card).join("")}
    </div>
  </section>

  <section class="section">
    <h2>Dónde va el pin</h2>
    <p class="section-note">Tres formas de marcar la misma plaza: por encima del coche, sobre el techo o en la entrada. La primera es la más clara; la segunda, la más integrada; la tercera, la más literal.</p>
    <div class="grid">
      ${CONCEPTS.slice(9).map(card).join("")}
    </div>
  </section>

  <section class="section">
    <h2>Matriz: coche × acento</h2>
    <p class="section-note">Siete carrocerías y cuatro acentos. Sirve para ver qué combinación mantiene el coche legible sin perder el grafito.</p>
    <div class="matrix">
      ${CARS.map(matrixRow).join("")}
    </div>
  </section>

  <section class="section">
    <h2>Contraste</h2>
    <div class="contrast">
      ${CARS.map((c) => `<span>${c.name}: coche/fondo <b>${contrast(c.fill, "#1A1F26")}:1</b> · ventanas/coche <b>${contrast(c.glass, c.fill)}:1</b></span>`).join("")}
    </div>
  </section>

  <footer>
    <p>Los SVG están en <code>store/icon-lab/round4/svg/</code> y los PNG en <code>store/icon-lab/round4/png/</code>. Nada de esto toca <code>res/</code> ni el icono publicado.</p>
    <p>Para regenerar: <code>node store/icon-lab/generate-round4.mjs</code>.</p>
  </footer>
</div>
</body>
</html>`;

writeFileSync(join(ROOT, "ronda-4.html"), html);
console.log("ronda-4.html ready");
