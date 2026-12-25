// Carga el modelo 3D del laboratorio cuando hace falta y conecta sus botones.
// Sin JavaScript o sin WebGL quedan la imagen previa y la lista de textos.
const seccion = document.getElementById('santuario');
const visor = seccion.querySelector('.visor3d');
const abrir = seccion.querySelector('.visor3d-abrir');
const aviso = seccion.querySelector('.visor3d-aviso');
const ficha = seccion.querySelector('.visor3d-ficha');
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const avisar = texto => { aviso.textContent = texto; aviso.hidden = !texto; };

let modelo = null, cargando = false;

async function cargar() {
  if (modelo || cargando) return;
  cargando = true;
  abrir.hidden = true;
  avisar('Cargando el modelo 3D…');
  try {
    const { montar } = await import('./laboratorio3d.js');
    modelo = montar(visor, { quieto });
    conectar();
    avisar('');
  } catch (error) {
    console.error(error);
    visor.querySelector('canvas')?.remove();
    avisar('No se pudo abrir el modelo 3D en este dispositivo.');
  }
}

function conectar() {
  visor.classList.add('listo');
  seccion.classList.add('lab3d-activo');
  seccion.querySelectorAll('.visor3d-marcas, .visor3d-zoom, .controles3d, .ayuda3d').forEach(el => { el.hidden = false; });
  const todos = s => [...seccion.querySelectorAll(s)];
  const marcas = todos('.marca3d'), modos = todos('[data-modo]'), capas = todos('[data-capa]');

  const cerrar = () => { ficha.hidden = true; marcas.forEach(m => m.removeAttribute('aria-current')); };
  const mostrar = k => {
    const li = document.getElementById('punto-' + k);
    ficha.querySelector('b').textContent = li.querySelector('button').lastChild.textContent;
    ficha.querySelector('p').textContent = li.querySelector('p').textContent;
    ficha.hidden = false;
    marcas.forEach(m => { if (m.dataset.punto === k) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); });
  };
  const ponerModo = modo => {
    modelo.cambiar('modo', modo);
    modos.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)));
    // Hoy solo existe la luz del techo: los demás circuitos y redes son de la propuesta
    capas.forEach(b => { b.disabled = modo === 'hoy' && b.dataset.capa !== 'trabajo'; });
    if (modo === 'hoy') cerrar();
  };

  modos.forEach(b => b.addEventListener('click', () => ponerModo(b.dataset.modo)));
  todos('[data-vista]').forEach(b => b.addEventListener('click', () => modelo.ver(b.dataset.vista)));
  todos('[data-zoom]').forEach(b => b.addEventListener('click', () => modelo.acercar(Number(b.dataset.zoom))));
  capas.forEach(b => b.addEventListener('click', () => {
    const activa = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(activa));
    modelo.cambiar(b.dataset.capa, activa);
  }));
  marcas.forEach(m => m.addEventListener('click', () => mostrar(m.dataset.punto)));
  ficha.querySelector('button').addEventListener('click', cerrar);

  const vistaDe = { apoyo: 'apoyo', cortina: 'general', redes: 'general' };
  todos('[data-ir]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.ir;
    ponerModo('propuesta');
    modelo.ver(vistaDe[k] || 'estanteria');
    mostrar(k);
    if (window.lenis) window.lenis.scrollTo(visor, { offset: -90 });
    else visor.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
  }));
}

abrir.addEventListener('click', cargar);
// Con ahorro de datos el modelo espera un clic; si no, carga al acercarse
if (navigator.connection?.saveData) abrir.hidden = false;
else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); cargar(); } }, { rootMargin: '400px' }).observe(visor);
