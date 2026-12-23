// Mapa interactivo del piloto: capas, satélite, vista 2D/3D y ficha de cada polígono.
(async function () {
  const el = document.getElementById('mapa-piloto');
  if (el && window.MapaALMAR) {
    const v = await MapaALMAR.crear(el, { interactivo: true, centro: [-76.179, 9.3866], zoom: 14.2, pitch: 55, bearing: -25 });
    if (v && v.capas) {
      const m = v.mapa;
      v.capas(['arrecife', 'area', 'area-relleno', 'poligonos', 'poligonos-3d', 'lineas', 'anclajes'], ['puntos-colecta', 'dep-hl', 'dep-hl-borde', 'ruta', 'ruta-halo', 'arrecife', 'area', 'area-relleno', 'poligonos', 'poligonos-3d', 'lineas', 'anclajes']);
      v.etiquetas(['isla']);
      const grupos = { 'c-arrecife': ['arrecife'], 'c-area': ['area', 'area-relleno'], 'c-poligonos': ['poligonos', 'poligonos-3d'], 'c-lineas': ['lineas'], 'c-anclajes': ['anclajes'], 'c-satelite': ['satelite', 'velo'] };
      Object.entries(grupos).forEach(([id, capas]) => {
        const c = document.getElementById(id);
        if (c) c.addEventListener('change', () => capas.forEach(l => m.getLayer(l) && m.setLayoutProperty(l, 'visibility', c.checked ? 'visible' : 'none')));
      });
      const b2 = document.getElementById('v-2d'), b3 = document.getElementById('v-3d'), bi = document.getElementById('v-isla');
      const vista = (pitch, bearing, extra) => m.easeTo(Object.assign({ pitch, bearing, duration: 1400 }, extra || {}));
      b2 && b2.addEventListener('click', () => { vista(0, 0, { center: [-76.1719, 9.3803], zoom: 15.6 }); b2.setAttribute('aria-pressed', 'true'); b3.setAttribute('aria-pressed', 'false'); });
      b3 && b3.addEventListener('click', () => { vista(62, -28, { center: [-76.1719, 9.3803], zoom: 15.9 }); b3.setAttribute('aria-pressed', 'true'); b2.setAttribute('aria-pressed', 'false'); });
      bi && bi.addEventListener('click', () => vista(40, -20, { center: [-76.172, 9.38], zoom: 13.6 }));

      // Ficha de un polígono al tocarlo
      const info = document.getElementById('info-poligono');
      m.on('click', 'poligonos', e => {
        const p = e.features[0].properties;
        info.hidden = false;
        info.innerHTML = '';
        const add = (tag, txt) => { const x = document.createElement(tag); x.textContent = txt; info.appendChild(x); };
        add('b', 'Polígono ' + p.id);
        add('span', 'Especie: ' + p.especie);
        add('span', 'Área: ' + String(p.area_ha).replace('.', ',') + ' ha');
        add('span', 'Estado: ' + p.estado + ' (ilustrativo)');
      });
      m.on('mouseenter', 'poligonos', () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', 'poligonos', () => { m.getCanvas().style.cursor = ''; });
    }
  }

  // Corte del cultivo: boyas que flotan y algas que crecen al bajar
  if (!window.gsap || (window.ALMAR && window.ALMAR.quieto)) return;
  gsap.utils.toArray('.corte .boya').forEach((b, i) => gsap.to(b, { y: -4, rotation: i % 2 ? 4 : -4, duration: 1.8 + i * 0.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  gsap.to('.corte .ola', { x: -100, duration: 6, ease: 'none', repeat: -1 });
  if (window.ScrollTrigger) {
    gsap.fromTo('.corte .crece', { scaleY: 0.25, transformOrigin: '50% 0%' }, { scaleY: 1, ease: 'none', stagger: 0.04, scrollTrigger: { trigger: '.corte', start: 'top 80%', end: 'bottom 45%', scrub: true } });
    gsap.from('.corte .etq', { opacity: 0, y: 8, stagger: 0.15, duration: 0.6, scrollTrigger: { trigger: '.corte', start: 'top 65%', once: true } });
  }
})();
