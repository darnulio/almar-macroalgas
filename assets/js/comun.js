// Comportamiento común a todas las páginas: menú, cabecera, desplazamiento suave y animaciones de entrada.
(function () {
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.ALMAR = { quieto };

  // Menú en celular
  const boton = document.querySelector('.boton-menu');
  const menu = document.getElementById('menu');
  if (boton && menu) {
    const cerrar = () => { menu.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); boton.textContent = 'Menú'; };
    boton.addEventListener('click', () => {
      const abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', String(abierto));
      boton.textContent = abierto ? 'Cerrar' : 'Menú';
    });
    menu.addEventListener('click', e => { if (e.target.closest('a')) cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('abierto')) { cerrar(); boton.focus(); } });
  }

  // La cabecera se vuelve sólida al bajar
  const cab = document.querySelector('.cabecera');
  const pintarCab = () => cab && cab.classList.toggle('solida', window.scrollY > 40);
  window.addEventListener('scroll', pintarCab, { passive: true });
  pintarCab();

  // Desplazamiento suave (Lenis) sincronizado con GSAP
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (!quieto && window.Lenis) {
    const lenis = new Lenis({ autoRaf: false, anchors: { offset: -70 }, lerp: 0.1 });
    window.lenis = lenis;
    if (window.gsap) {
      if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const bucle = t => { lenis.raf(t); requestAnimationFrame(bucle); };
      requestAnimationFrame(bucle);
    }
  }

  // Burbujas de la portada
  document.querySelectorAll('.burbujas').forEach(cont => {
    if (quieto) return;
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('span');
      s.style.setProperty('--x', (Math.random() * 100).toFixed(1) + '%');
      s.style.setProperty('--s', (4 + Math.random() * 10).toFixed(1) + 'px');
      s.style.setProperty('--d', (9 + Math.random() * 12).toFixed(1) + 's');
      s.style.setProperty('--r', (-Math.random() * 20).toFixed(1) + 's');
      s.style.setProperty('--w', ((Math.random() - 0.5) * 80).toFixed(0) + 'px');
      cont.appendChild(s);
    }
  });

  if (!window.gsap || quieto) return;

  // Algas que se mecen con la corriente
  gsap.utils.toArray('.alga').forEach((a, i) => {
    gsap.to(a, { rotation: gsap.utils.random(-7, 7), skewX: gsap.utils.random(-5, 5), duration: gsap.utils.random(2.6, 4.6), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.13 % 2 });
  });

  if (!window.ScrollTrigger) return;

  // Entradas en orden de lectura: se agrupan los elementos que entran juntos y se escalonan.
  // El contenido es visible sin JS; GSAP solo anima la llegada (≈0,6 s, ease-out).
  const entrar = els => gsap.from(els, { y: 28, opacity: 0, duration: 0.6, ease: 'power2.out', stagger: 0.08, overwrite: true });
  ScrollTrigger.batch('.revela', { start: 'top 85%', once: true, onEnter: entrar });
  gsap.utils.toArray('[data-escalonar]').forEach(grupo => {
    ScrollTrigger.create({ trigger: grupo, start: 'top 85%', once: true, onEnter: () => entrar(grupo.children) });
  });

  // Barra de lectura bajo la cabecera, ligada 1:1 al scroll
  const barra = document.createElement('div');
  barra.className = 'barra-lectura';
  document.body.appendChild(barra);
  gsap.to(barra, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  // Línea del proceso de cultivo que se dibuja al bajar
  document.querySelectorAll('.proceso-linea span').forEach(l => {
    gsap.fromTo(l, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: l.closest('section'), start: 'top 70%', end: 'bottom 70%', scrub: 0.5 } });
  });

  // Cifras que cuentan hasta su valor
  gsap.utils.toArray('[data-hasta]').forEach(el => {
    const hasta = parseFloat(el.dataset.hasta);
    const dec = (el.dataset.hasta.split(/[.,]/)[1] || '').length;
    const pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const fmt = v => pre + v.toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    const o = { v: 0 };
    el.textContent = fmt(hasta);
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => {
      gsap.fromTo(o, { v: 0 }, { v: hasta, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(o.v); } });
    } });
  });

  // Parallax leve de la foto de portada
  const foto = document.querySelector('.portada-foto img');
  if (foto) gsap.to(foto, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.portada', start: 'top top', end: 'bottom top', scrub: true } });
})();
