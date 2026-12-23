// Fábrica de mapas del sitio. Todas las capas viven en data/*.geojson (EPSG:4326).
// Para cambiar una capa basta con reemplazar su archivo; los nombres de archivo son el contrato.
window.MapaALMAR = (function () {
  const C = { abismo: '#071C26', mar: '#0F3D50', laguna: '#3F8F8A', oliva: '#5E6B22', lima: '#C2CF5A', ocre: '#C9973A', carmin: '#C4452F', papel: '#F1F2E8', tierra: '#22382C', tierra2: '#16261F' };
  const ARCHIVOS = ['base_paises', 'base_departamentos', 'islas', 'ph_arrecife', 'ph_area_marina', 'ph_poligonos_cultivo', 'ph_lineas_cultivo', 'ph_anclajes', 'puntos', 'ruta'];
  // Imagen satelital Sentinel-2 cloudless (EOX). Licencia CC BY-NC-SA 4.0: uso académico y no comercial.
  const SATELITE = {
    type: 'raster', tileSize: 256, maxzoom: 15,
    tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg'],
    attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX IT Services GmbH (datos modificados de Copernicus Sentinel 2021)'
  };
  let cache = null;
  function datos() {
    if (!cache) cache = Promise.all(ARCHIVOS.map(n => fetch('data/' + n + '.geojson?v=3').then(r => { if (!r.ok) throw new Error(n); return r.json(); }).then(j => [n, j]))).then(Object.fromEntries);
    return cache;
  }

  async function crear(el, opciones) {
    const op = Object.assign({ satelite: true, interactivo: true, centro: [-75.5, 7.2], zoom: 4.6, pitch: 0, bearing: 0 }, opciones || {});
    if (!window.maplibregl) { el.innerHTML = '<p class="nota" style="padding:2rem;color:#9DB8B1">El mapa no pudo cargar en este navegador.</p>'; return null; }
    const mapa = new maplibregl.Map({
      container: el, attributionControl: false, cooperativeGestures: op.interactivo,
      interactive: op.interactivo, center: op.centro, zoom: op.zoom, pitch: op.pitch, bearing: op.bearing, maxPitch: 75,
      style: { version: 8, sources: {}, layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': C.abismo } }] }
    });
    mapa.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution: 'Base: Natural Earth · Capas del piloto: ilustrativas' }), 'bottom-right');
    if (op.interactivo) mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    await new Promise(res => mapa.on('load', res));
    let D;
    try { D = await datos(); } catch (e) { console.warn('Capa faltante', e); return { mapa }; }

    for (const n of ARCHIVOS) if (n !== 'ruta') mapa.addSource(n, { type: 'geojson', data: D[n] });
    const ruta = D.ruta.features[0].geometry.coordinates;
    mapa.addSource('ruta', { type: 'geojson', data: linea(ruta.slice(0, 2)) });

    // Base vectorial (siempre debajo; se ve si la imagen satelital no carga)
    mapa.addLayer({ id: 'paises', type: 'fill', source: 'base_paises', paint: { 'fill-color': ['case', ['==', ['get', 'col'], 1], C.tierra, C.tierra2] } });
    mapa.addLayer({ id: 'dep-lineas', type: 'line', source: 'base_departamentos', paint: { 'line-color': '#3B5446', 'line-width': .6 } });
    if (op.satelite) {
      mapa.addSource('satelite', SATELITE);
      mapa.addLayer({ id: 'satelite', type: 'raster', source: 'satelite', paint: { 'raster-opacity': 0.92, 'raster-saturation': -0.15, 'raster-contrast': 0.05, 'raster-fade-duration': 300 } });
      mapa.addLayer({ id: 'velo', type: 'background', paint: { 'background-color': C.abismo, 'background-opacity': 0.22 } });
    }
    mapa.addLayer({ id: 'dep-hl', type: 'fill', source: 'base_departamentos', filter: ['==', ['get', 'hl'], 1], paint: { 'fill-color': C.lima, 'fill-opacity': .16 } });
    mapa.addLayer({ id: 'dep-hl-borde', type: 'line', source: 'base_departamentos', filter: ['==', ['get', 'hl'], 1], paint: { 'line-color': C.lima, 'line-width': 1.2, 'line-opacity': .8 } });
    mapa.addLayer({ id: 'paises-borde', type: 'line', source: 'base_paises', paint: { 'line-color': ['case', ['==', ['get', 'col'], 1], C.lima, '#2F4A3E'], 'line-width': ['case', ['==', ['get', 'col'], 1], 1.1, .6], 'line-opacity': .7 } });

    // Isla y piloto
    mapa.addLayer({ id: 'arrecife', type: 'fill', source: 'ph_arrecife', paint: { 'fill-color': '#7CC6BC', 'fill-opacity': .32 } });
    mapa.addLayer({ id: 'isla', type: 'fill', source: 'islas', paint: { 'fill-color': '#4F6B3A', 'fill-opacity': op.satelite ? 0 : 1 } });
    mapa.addLayer({ id: 'isla-borde', type: 'line', source: 'islas', paint: { 'line-color': C.lima, 'line-width': 1.4, 'line-dasharray': op.satelite ? [2, 2] : [1, 0] } });
    mapa.addLayer({ id: 'area', type: 'line', source: 'ph_area_marina', paint: { 'line-color': C.lima, 'line-width': 2.2, 'line-dasharray': [2, 1.5] } });
    mapa.addLayer({ id: 'area-relleno', type: 'fill', source: 'ph_area_marina', paint: { 'fill-color': C.lima, 'fill-opacity': .06 } });
    mapa.addLayer({ id: 'poligonos', type: 'fill', source: 'ph_poligonos_cultivo', paint: { 'fill-color': C.ocre, 'fill-opacity': .3 } });
    mapa.addLayer({ id: 'poligonos-3d', type: 'fill-extrusion', source: 'ph_poligonos_cultivo', paint: { 'fill-extrusion-color': ['match', ['get', 'especie'], 'Gracilaria sp.', C.carmin, C.oliva], 'fill-extrusion-height': 5, 'fill-extrusion-opacity': .6 } });
    mapa.addLayer({ id: 'lineas', type: 'line', source: 'ph_lineas_cultivo', paint: { 'line-color': C.papel, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, .5, 17, 2.4] } });
    mapa.addLayer({ id: 'anclajes', type: 'circle', source: 'ph_anclajes', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 1, 17, 5], 'circle-color': ['match', ['get', 'tipo'], 'anclaje', '#12241F', C.carmin], 'circle-stroke-color': C.papel, 'circle-stroke-width': ['match', ['get', 'tipo'], 'anclaje', 1.2, 0] } });
    mapa.addLayer({ id: 'ruta-halo', type: 'line', source: 'ruta', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.abismo, 'line-width': 7, 'line-opacity': .5 } });
    mapa.addLayer({ id: 'ruta', type: 'line', source: 'ruta', layout: { 'line-cap': 'round' }, paint: { 'line-color': C.lima, 'line-width': 3.2 } });
    mapa.addLayer({ id: 'puntos-colecta', type: 'circle', source: 'puntos', filter: ['in', ['get', 't'], ['literal', ['colecta', 'ref']]], paint: { 'circle-radius': 5.5, 'circle-color': C.ocre, 'circle-stroke-color': C.abismo, 'circle-stroke-width': 1.5 } });
    mapa.addLayer({ id: 'puntos-clave', type: 'circle', source: 'puntos', filter: ['in', ['get', 't'], ['literal', ['lab', 'isla']]], paint: { 'circle-radius': 7.5, 'circle-color': C.carmin, 'circle-stroke-color': C.papel, 'circle-stroke-width': 2 } });

    // Etiquetas como HTML: no dependen de un servidor de fuentes
    const marcas = D.puntos.features.map(f => {
      const p = f.properties, izq = p.lado === 'izq';
      const el = document.createElement('div');
      el.className = 'mk ' + p.t + (izq ? ' izq' : '');
      el.innerHTML = '<b></b><span></span>';
      el.querySelector('b').textContent = p.name;
      el.querySelector('span').textContent = p.sub || '';
      new maplibregl.Marker({ element: el, anchor: izq ? 'right' : 'left', offset: [izq ? -11 : 11, 0] }).setLngLat(f.geometry.coordinates).addTo(mapa);
      return { t: p.t, el };
    });

    let anim = null;
    function animarRuta(quieto) {
      cancelAnimationFrame(anim);
      const src = mapa.getSource('ruta'), n = ruta.length;
      if (quieto) { src.setData(linea(ruta)); return; }
      const t0 = performance.now();
      const paso = t => { const k = Math.min(1, (t - t0) / 2400); const e = 1 - Math.pow(1 - k, 3); src.setData(linea(ruta.slice(0, Math.max(2, Math.round(e * n))))); if (k < 1) anim = requestAnimationFrame(paso); };
      anim = requestAnimationFrame(paso);
    }
    function capas(visibles, todas) {
      todas.forEach(l => mapa.getLayer(l) && mapa.setLayoutProperty(l, 'visibility', visibles.includes(l) ? 'visible' : 'none'));
    }
    function etiquetas(tipos) { marcas.forEach(m => { m.el.hidden = !tipos.includes(m.t); }); }
    return { mapa, datos: D, animarRuta, capas, etiquetas, colores: C };
  }
  function linea(c) { return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c } }; }
  return { crear };
})();
