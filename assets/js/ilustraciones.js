// Ilustraciones generativas de macroalgas (SVG). Se dibujan con una semilla fija:
// el mismo bosque en cada visita. Las especies imitan la forma de crecimiento, no son láminas científicas.
window.Algas = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const COL = {
    hypnea: ['#B5523A', '#9A3E2C', '#C9704F'],
    gracilaria: ['#8E2E1F', '#A8403A', '#C4452F'],
    sargazo: ['#B08A2E', '#C9973A', '#8C6B22'],
    ulva: ['#7E9A2C', '#A3B845', '#C2CF5A'],
    catenella: ['#7A2238', '#9E3350', '#B4485E']
  };
  function azar(semilla) { let s = semilla >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const f = n => n.toFixed(1);

  // Rama recursiva: devuelve trazos <path> con grosor que baja en cada nivel
  function ramas(r, x, y, ang, largo, ancho, prof, tipo, color, out) {
    const curva = (r() - 0.5) * 0.6;
    const x2 = x + Math.cos(ang) * largo, y2 = y + Math.sin(ang) * largo;
    const cx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * largo * curva * 0.5;
    const cy = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * largo * curva * 0.5;
    out.push(`<path d="M${f(x)} ${f(y)} Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}" stroke="${color}" stroke-width="${f(ancho)}" fill="none" stroke-linecap="round"/>`);
    if (tipo === 'catenella') for (let k = 1; k < 4; k++) { const t = k / 4; out.push(`<circle cx="${f(x + (x2 - x) * t)}" cy="${f(y + (y2 - y) * t)}" r="${f(ancho * 0.75)}" fill="${color}"/>`); }
    if (tipo === 'sargazo' && prof < 3) {
      for (let k = 0; k < 2; k++) {
        const t = 0.35 + k * 0.4, px = x + (x2 - x) * t, py = y + (y2 - y) * t, lado = k ? 1 : -1;
        const la = ang + lado * (0.9 + r() * 0.4), L = largo * 0.42;
        const hx = px + Math.cos(la) * L, hy = py + Math.sin(la) * L;
        out.push(`<path d="M${f(px)} ${f(py)} Q${f((px + hx) / 2 + lado * 4)} ${f((py + hy) / 2 - 5)} ${f(hx)} ${f(hy)} Q${f((px + hx) / 2 - lado * 3)} ${f((py + hy) / 2 + 5)} ${f(px)} ${f(py)}Z" fill="${COL.sargazo[1]}"/>`);
        if (r() > 0.45) out.push(`<circle cx="${f(px - lado * 4)}" cy="${f(py + 3)}" r="${f(2.4 + r() * 1.6)}" fill="#E0B64F" stroke="${COL.sargazo[2]}" stroke-width=".8"/>`);
      }
    }
    if (prof <= 0) {
      if (tipo === 'hypnea') out.push(`<path d="M${f(x2)} ${f(y2)} q${f(Math.cos(ang) * 5)} ${f(Math.sin(ang) * 5 - 3)} ${f(5)} ${f(-1)}" stroke="${color}" stroke-width="${f(Math.max(1, ancho * 0.8))}" fill="none" stroke-linecap="round"/>`);
      return;
    }
    const hijos = tipo === 'hypnea' ? 3 : tipo === 'gracilaria' ? 2 : tipo === 'catenella' ? 2 : 2;
    for (let i = 0; i < hijos; i++) {
      const abre = (tipo === 'hypnea' ? 0.75 : 0.5) * (i - (hijos - 1) / 2) + (r() - 0.5) * 0.35;
      ramas(r, x2, y2, ang + abre, largo * (0.68 + r() * 0.18), Math.max(1, ancho * 0.72), prof - 1, tipo, color, out);
    }
  }
  function lamina(r, x, y, alto, color, out) {
    // Ulva: lámina ondulada
    const a = alto, w = a * (0.32 + r() * 0.15), inc = (r() - 0.5) * 0.5 * a;
    out.push(`<path d="M${f(x)} ${f(y)} C${f(x - w)} ${f(y - a * .3)} ${f(x - w * .6 + inc)} ${f(y - a * .8)} ${f(x + inc)} ${f(y - a)} C${f(x + w * .7 + inc)} ${f(y - a * .75)} ${f(x + w)} ${f(y - a * .35)} ${f(x)} ${f(y)}Z" fill="${color}" opacity=".92"/>`);
    out.push(`<path d="M${f(x)} ${f(y)} Q${f(x + inc * .4)} ${f(y - a * .5)} ${f(x + inc)} ${f(y - a * .95)}" stroke="#5E6B22" stroke-width="1" fill="none" opacity=".5"/>`);
  }
  function ejemplar(r, tipo, x, y, escala) {
    const out = [], c = COL[tipo][Math.floor(r() * 3)];
    if (tipo === 'ulva') { for (let i = 0; i < 3; i++) lamina(r, x + (i - 1) * 7 * escala, y, (60 + r() * 50) * escala, COL.ulva[(i + 1) % 3], out); }
    else {
      const tallos = tipo === 'sargazo' ? 1 : 2 + Math.floor(r() * 2);
      for (let i = 0; i < tallos; i++) {
        const prof = tipo === 'hypnea' ? 4 : tipo === 'catenella' ? 3 : 3;
        ramas(r, x + (i - tallos / 2) * 4 * escala, y, -Math.PI / 2 + (r() - 0.5) * 0.5, (tipo === 'sargazo' ? 46 : 30) * escala * (0.8 + r() * 0.4), (tipo === 'gracilaria' ? 4.5 : tipo === 'sargazo' ? 3.4 : 2.6) * escala, prof, tipo, c, out);
      }
    }
    if (tipo !== 'ulva') out.push(`<ellipse cx="${f(x)}" cy="${f(y + 1)}" rx="${f(6 * escala)}" ry="${f(2.2 * escala)}" fill="#5A4A3A"/>`);
    return `<g class="alga">${out.join('')}</g>`;
  }

  function bosque(el, opciones) {
    const op = Object.assign({ semilla: 7, densidad: 34, fondo: '#071C26', arena: '#1A2F33', alto: 260 }, opciones || {});
    const r = azar(op.semilla), W = 1440, H = op.alto, tipos = ['hypnea', 'gracilaria', 'sargazo', 'ulva', 'catenella'];
    let s = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">`;
    // Lecho y rocas
    let lecho = `M0 ${H}`; for (let x = 0; x <= W; x += 60) lecho += ` L${x} ${f(H - 26 - Math.sin(x / 140) * 8 - r() * 6)}`; lecho += ` L${W} ${H}Z`;
    const plantas = [];
    for (let i = 0; i < op.densidad; i++) {
      const x = (i + r() * 0.8) * W / op.densidad, prof = r();
      const y = H - 22 - Math.sin(x / 140) * 8 + prof * 10, esc = 0.7 + prof * 1.3 + (i % 5 === 0 ? 0.6 : 0);
      plantas.push({ x, y, esc, t: tipos[Math.floor(r() * tipos.length)], prof });
    }
    plantas.sort((a, b) => a.prof - b.prof);
    const atras = plantas.filter(p => p.prof < 0.45), adelante = plantas.filter(p => p.prof >= 0.45);
    s += `<g opacity=".55">${atras.map(p => ejemplar(r, p.t, p.x, p.y - 8, p.esc * 0.85)).join('')}</g>`;
    s += `<path d="${lecho}" fill="${op.arena}"/>`;
    for (let i = 0; i < 9; i++) { const x = r() * W, w = 30 + r() * 70; s += `<path d="M${f(x)} ${H} Q${f(x + w * .1)} ${f(H - 20 - r() * 20)} ${f(x + w / 2)} ${f(H - 26 - r() * 16)} T${f(x + w)} ${H}Z" fill="#24393B"/>`; }
    s += adelante.map(p => ejemplar(r, p.t, p.x, p.y, p.esc)).join('');
    s += `</svg>`;
    el.innerHTML = s;
  }
  function especie(el, tipo, semilla) {
    const r = azar(semilla || 3);
    el.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 240 220" role="img" aria-label="${el.dataset.etiqueta || 'Ilustración de un alga'}"><path d="M0 214 Q120 196 240 214 L240 220 L0 220Z" fill="#B9A98C"/>${ejemplar(r, tipo, 120, 206, 2.15)}</svg>`;
  }
  function iniciar() {
    document.querySelectorAll('[data-bosque]').forEach(el => bosque(el, { semilla: +el.dataset.bosque || 7, densidad: +(el.dataset.densidad || 34), arena: el.dataset.arena || '#1A2F33', alto: +(el.dataset.alto || 260) }));
    document.querySelectorAll('[data-especie]').forEach(el => especie(el, el.dataset.especie, +(el.dataset.semilla || 3)));
  }
  iniciar();
  return { bosque, especie };
})();
