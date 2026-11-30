// Story map de la portada: cada .paso[data-escena] mueve la cámara y enciende sus capas.
// El mapa se corre al lado libre de la tarjeta (padding), así el texto nunca tapa lo que se cuenta.
(async function () {
  const el = document.getElementById('mapa-recorrido');
  if (!el || !window.MapaALMAR) return;
  const quieto = window.ALMAR && window.ALMAR.quieto;
  const movil = () => window.innerWidth <= 760;
  const v = await MapaALMAR.crear(el, { interactivo: false });
  if (!v || !v.capas) return;

  const TODAS = ['puntos-colecta', 'dep-hl', 'dep-hl-borde', 'ruta', 'ruta-halo', 'arrecife', 'area', 'area-relleno', 'poligonos', 'poligonos-3d', 'lineas', 'anclajes'];
  const ESCENAS = {
    pais:    { t: 'Colombia, dos costas', cam: { center: [-75.6, 7.4], zoom: 4.7, pitch: 0, bearing: 0 }, zm: 3.9, capas: ['puntos-colecta'], mk: ['colecta', 'ref', 'lab', 'isla'] },
    lab:     { t: 'El laboratorio · Bogotá', cam: { center: [-74.07, 4.63], zoom: 7.6, pitch: 30, bearing: -12 }, zm: 6.6, capas: ['dep-hl', 'dep-hl-borde'], mk: ['lab'] },
    ruta:    { t: 'El recorrido · 578 km', cam: { center: [-75.1, 7.0], zoom: 5.8, pitch: 25, bearing: -8 }, zm: 4.9, capas: ['ruta', 'ruta-halo', 'dep-hl', 'dep-hl-borde'], mk: ['lab', 'isla'], ruta: true },
    isla:    { t: 'Isla Fuerte · Bolívar', cam: { center: [-76.176, 9.383], zoom: 13.4, pitch: 0, bearing: 0 }, zm: 12.4, capas: ['arrecife', 'area', 'area-relleno'], mk: ['isla'] },
    piloto:  { t: 'El piloto · vista panorámica', cam: { center: [-76.1612, 9.3718], zoom: 15.9, pitch: 62, bearing: -28 }, zm: 15.1, capas: ['arrecife', 'area', 'area-relleno', 'poligonos', 'poligonos-3d', 'lineas', 'anclajes'], mk: [] }
  };
  const etiqueta = document.getElementById('etiqueta-recorrido');
  const puntos = [...document.querySelectorAll('.progreso span')];
  const pasos = [...document.querySelectorAll('.paso[data-escena]')];
  let actual = null;

  function relleno(paso) {
    const W = window.innerWidth, H = window.innerHeight;
    if (movil()) return { top: 90, bottom: Math.round(H * 0.5), left: 20, right: 20 };
    const t = paso.querySelector('.tarjeta');
    const ancho = (t ? t.getBoundingClientRect().width : 440) + 60;
    const p = { top: 90, bottom: 40, left: 40, right: 40 };
    if (paso.classList.contains('der')) p.right = ancho; else p.left = ancho;
    return p;
  }
  function activar(paso, inmediato) {
    const id = paso.dataset.escena;
    if (id === actual && !inmediato) return;
    actual = id;
    const e = ESCENAS[id];
    pasos.forEach(p => p.classList.toggle('activo', p === paso));
    puntos.forEach((s, i) => s.classList.toggle('on', i === pasos.indexOf(paso)));
    if (etiqueta) etiqueta.innerHTML = '<b>' + String(pasos.indexOf(paso) + 1).padStart(2, '0') + '</b> · ' + e.t;
    v.capas(e.capas, TODAS);
    v.etiquetas(e.mk);
    const cam = Object.assign({}, e.cam, { padding: relleno(paso) });
    if (movil()) cam.zoom = e.zm;
    if (inmediato || quieto) v.mapa.jumpTo(cam); else v.mapa.flyTo(Object.assign(cam, { duration: 2600, essential: true, curve: 1.5 }));
    if (e.ruta) v.animarRuta(quieto);
  }
  activar(pasos[0], true);
  if (window.ScrollTrigger) {
    pasos.forEach(p => ScrollTrigger.create({ trigger: p, start: 'top 55%', end: 'bottom 45%', onEnter: () => activar(p), onEnterBack: () => activar(p) }));
  } else {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) activar(x.target); }), { rootMargin: '-45% 0px -45% 0px' });
    pasos.forEach(p => io.observe(p));
  }
  let r; window.addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { const p = pasos.find(x => x.dataset.escena === actual); if (p) activar(p, true); }, 200); });
})();
