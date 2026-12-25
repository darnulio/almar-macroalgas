# ALMAR · Del laboratorio al mar

Sitio web del semillero de investigación **ALMAR** (Algas: Metabolismo, Ambiente y Recursos), Pontificia Universidad Javeriana. Cuenta el recorrido desde el cultivo *in vitro* de macroalgas marinas nativas en Bogotá hasta un piloto de maricultura en Isla Fuerte (Bolívar), y presenta el proyecto a posibles aliados.

Prototipo de propuesta. No es una página oficial de la universidad.

## Páginas

- `index.html`: portada y story map del recorrido (el mapa se corre al lado libre de cada tarjeta).
- `laboratorio.html`: la profesora, el cultivo *in vitro*, la propuesta «Santuario Abisal» con su modelo 3D, las especies, las publicaciones y el semillero.
- `piloto.html`: mapa 3D interactivo del área marina, modelo conceptual del cultivo de cuerdas y hoja de ruta.
- `comunidad.html`: la comunidad de Isla Fuerte, lo que ya hace, qué puede traer el cultivo (empleo, ecoturismo, bioproductos, conocimiento) y cómo participar. Fotos de Wikimedia Commons con su licencia en el pie.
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

## Modelo 3D del laboratorio

`assets/js/laboratorio3d.js` arma el modelo con código, sin archivos de malla. Las medidas están en milímetros y salen del script de Revit de la propuesta (`Aplicar_Propuesta_Santuario_Abisal.cs`), así que un cambio en Revit se copia aquí con los mismos números. `assets/js/visor-laboratorio.js` lo carga cuando el visor se acerca a la pantalla y conecta los botones.

La imagen previa (`assets/img/santuario/modelo-3d.jpg`) es una captura del propio modelo. Si el modelo cambia mucho, conviene volver a tomarla.

## Stack

HTML y CSS estáticos, [MapLibre GL JS](https://maplibre.org/), GSAP con ScrollTrigger, Lenis para el desplazamiento suave, [Three.js](https://threejs.org/) 0.188 para el modelo del laboratorio (`assets/vendor/three/three.min.js` reúne la librería y `OrbitControls`, empaquetados con esbuild). Las ilustraciones de algas se generan en SVG (`assets/js/ilustraciones.js`). Todo está en el repositorio: no hay paso de compilación.

Para verlo en local: `python3 -m http.server` y abrir `http://localhost:8000`.

## Créditos

- Imágenes de portada y campus: documento «Visión ALMAR-PUJ» de Vanessa Urrea-Victoria.
- Propuesta «Santuario Abisal»: diseño, planos y renders de Santiago Salinas Cortés. Daniel Rozo Veloza la integró al sitio y armó el modelo 3D. Las imágenes de `assets/img/santuario/` (salvo `modelo-3d.jpg`) se hicieron con IA generativa.
- Base cartográfica: Natural Earth (dominio público).
- Imagen satelital: Sentinel-2 cloudless 2021 por EOX IT Services GmbH (datos modificados de Copernicus Sentinel), licencia CC BY-NC-SA 4.0, uso no comercial.
- Fuentes tipográficas: Bricolage Grotesque, Newsreader e IBM Plex Mono (SIL Open Font License).
