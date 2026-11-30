# ALMAR · Del laboratorio al mar

Sitio web del semillero de investigación **ALMAR** (Algas: Metabolismo, Ambiente y Recursos), Pontificia Universidad Javeriana. Cuenta el recorrido desde el cultivo *in vitro* de macroalgas marinas nativas en Bogotá hasta un piloto de maricultura en Isla Fuerte (Bolívar), y presenta el proyecto a posibles aliados.

Prototipo de propuesta. No es una página oficial de la universidad.

## Páginas

- `index.html`: portada y story map del recorrido (el mapa se corre al lado libre de cada tarjeta).
- `laboratorio.html`: la profesora, el cultivo *in vitro*, las especies, las publicaciones y el semillero.
- `piloto.html`: mapa 3D interactivo del área marina, modelo conceptual del cultivo de cuerdas y hoja de ruta.
- `aliados.html`: por qué apostar, cadena de valor, necesidades, formas de aportar, preguntas y contacto.

## Capas (carpeta `data/`)

Todas en GeoJSON, EPSG:4326. Para actualizar una capa se reemplaza el archivo con el mismo nombre; el mapa la toma sin tocar código.

| Archivo | Contenido | Estado |
| --- | --- | --- |
| `base_paises`, `base_departamentos` | Contexto (Natural Earth 1:10m) | Listo |
| `puntos` | Javeriana, Isla Fuerte, ciudades, sitios de colecta (`name`, `sub`, `t`, `lado`) | Revisar |
| `ruta` | Recorrido Bogotá → Isla Fuerte | Línea recta, reemplazar |
| `islas` | Contorno de Isla Fuerte | Esquemático, reemplazar |
| `ph_arrecife` | Franja arrecifal | Placeholder |
| `ph_area_marina` | Área marina seleccionada | Placeholder |
| `ph_poligonos_cultivo` | Polígonos (`id`, `especie`, `estado`, `area_ha`) | Placeholder |
| `ph_lineas_cultivo` | Cuerdas (`poligono`, `tipo`, `largo_m`) | Placeholder |
| `ph_anclajes` | Anclajes y boyas (`poligono`, `tipo`) | Placeholder |

Las cámaras de cada escena del story map están en `assets/js/recorrido.js` (`ESCENAS`).

## Stack

HTML y CSS estáticos, [MapLibre GL JS](https://maplibre.org/), GSAP con ScrollTrigger, Lenis para el desplazamiento suave. Las ilustraciones de algas se generan en SVG (`assets/js/ilustraciones.js`). Todo está en el repositorio: no hay paso de compilación.

Para verlo en local: `python3 -m http.server` y abrir `http://localhost:8000`.

## Créditos

- Imágenes de portada y campus: documento «Visión ALMAR-PUJ» de Vanessa Urrea-Victoria.
- Base cartográfica: Natural Earth (dominio público).
- Imagen satelital: Sentinel-2 cloudless 2021 por EOX IT Services GmbH (datos modificados de Copernicus Sentinel), licencia CC BY-NC-SA 4.0, uso no comercial.
- Fuentes tipográficas: Bricolage Grotesque, Newsreader e IBM Plex Mono (SIL Open Font License).
