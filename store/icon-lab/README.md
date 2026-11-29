# AutoSpot · laboratorio de iconos

Exploración de marca para el icono de AutoSpot. Todo es SVG: no se ha usado
ningún modelo de imagen.

## Ver la galería

```bash
python3 -m http.server 8040 --directory store/icon-lab
```

Abre <http://localhost:8040>.

La página incluye:

- 27 conceptos agrupados en pin, coche, mapa y abstracto.
- Cada ficha: 512 px, 96 px, 48 px, explicación, por qué funciona y riesgo.
- Filtros por familia, máscaras de launcher (círculo, squircle, redondeado) y
  superposición de la zona segura de 66 dp.
- Vista aproximada en una fila de launcher dentro de cada ficha.

## Ronda 2

`ronda-2.html` explora en profundidad el coche de perfil, la plaza de parking y
doce paletas alternativas. Se genera con:

```bash
node store/icon-lab/generate-round2.mjs
```

## Ronda 3

`ronda-3.html` explora la plaza en perspectiva y el tema grafito: doce
variantes de profundidad, doce paletas y una matriz de tres plazas × cuatro
acentos.

```bash
node store/icon-lab/generate-round3.mjs
```

## Ronda 4

`ronda-4.html` prueba la plaza triple simétrica: coche en la plaza central,
pin en esa misma plaza, proporciones plaza/coche y variantes de coche oscuro.

```bash
node store/icon-lab/generate-round4.mjs
```

## Ronda 5

`ronda-5.html` afina el azul grafito tras la crítica del panel: contraste del
coche, pin separado, coche limpio, plaza única y monocromo.

```bash
node store/icon-lab/generate-round5.mjs
```

## Ronda 6

`ronda-6.html` es el panel ciego alrededor de la plaza única oscura: 12
variantes A–L, hojas de 192/48/monocromo y crítica de un panel de modelos con
visión.

```bash
node store/icon-lab/generate-round6.mjs
```

## Ronda 7

`ronda-7.html` ataca la silueta: retrovisores, pasos de rueda, tope,
perspectiva, coche de perfil, sin U y la combinación J+K. Segundo panel ciego.

```bash
node store/icon-lab/generate-round7.mjs
```

## Ronda 8

`ronda-8.html` mide las tres direcciones del panel: C+L, F+C+L y sin U
(perfil o cenital con corchetes, suelo o P). Tercer panel ciego.

```bash
node store/icon-lab/generate-round8.mjs
```

## Ronda 9

`ronda-9.html` afina C+L y F+C+L con las ruedas metidas dentro de la
carrocería. Cuarto panel ciego.

```bash
node store/icon-lab/generate-round9.mjs
```

## Ronda 10

`ronda-10.html` cierra la plaza con una línea de suelo y prueba un coche sedán,
retrovisores y tope. Quinto panel ciego.

```bash
node store/icon-lab/generate-round10.mjs
```

## Finalistas

`final.html` combina las plazas de la ronda 10 con el coche de la ronda 9
(morro estrecho, culata ancha, ruedas metidas), sin el sedán simétrico.

```bash
node store/icon-lab/generate-final.mjs
```

## Producción

El icono elegido es **C** (plaza cerrada en las esquinas, coche de la ronda 9,
ruedas metidas). El maestro y el script de exportación están en `store/brand/`.
La página de producción es `produccion.html`.

```bash
./store/brand/export-icons.sh
```

## Regenerar

```bash
node store/icon-lab/generate.mjs
```

Escribe `svg/`, `png/` (512, 192, 96 y 48 px), `contact-sheet.png` e
`index.html`. Solo necesita Node y `rsvg-convert`; el contact sheet usa
ImageMagick.

## Importante

- Esto es exploración: **no toca `app/src/main/res/` ni el icono publicado**.
- El arte está dibujado al 100 % del lienzo para que se lea a 512 px. El icono
  adaptativo final tendrá que reducirse a la zona segura de 66 dp (61 %).
- Las capturas de la galería son PNGs de 1024×1024 rasterizados desde SVG, no
  assets de producción.
