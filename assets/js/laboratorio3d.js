// Modelo 3D de la propuesta «Santuario Abisal».
// Las medidas (en milímetros, con el mismo origen) vienen del script de Revit del equipo,
// «Aplicar_Propuesta_Santuario_Abisal.cs»: X crece hacia el este, Y hacia el norte y Z hacia arriba.
// Lo que ese script no trae (mobiliario de apoyo, puerta, luminarias) se ubicó según la planta y el corte
// del levantamiento, así que es aproximado. Matraces y algas son esquemáticos.
import * as THREE from '../vendor/three/three.min.js';

const O = -4093.28, E = -193.28, S = 5679.04, N = 10979.04; // caras internas de los muros
const DIV = 7950;                                            // cortina entre apoyo y cultivo
const XM = (O + E) / 2, YM = (S + N) / 2;
const FONDO = 495, LARGO = 1255, PERFIL = 50;                // estantería
const COLS = [O + 15 + FONDO / 2, XM - FONDO / 2, XM + FONDO / 2, E - 15 - FONDO / 2];
const FILAS = [N - 15 - LARGO / 2, N - 15 - LARGO * 1.5];
const ESTANTES = COLS.flatMap(cx => FILAS.map(cy => ({ cx, cy, x1: cx - FONDO / 2, x2: cx + FONDO / 2, y1: cy - LARGO / 2, y2: cy + LARGO / 2 })));

const punto = (x, y, z) => new THREE.Vector3((x - XM) / 1000, z / 1000, -(y - YM) / 1000);

// Azar con semilla: el modelo sale igual en cada visita
let semilla = 7;
const azar = (a, b) => { semilla = (semilla * 16807) % 2147483647; return a + (b - a) * (semilla / 2147483647); };

// Lente larga y cámara lejos: se ve casi como una axonometría y las medidas no se deforman
const VISTAS = {
  general: { ojo: [11.2, 12.2, -15], mira: [0, 1.05, 0] },
  cultivo: { ojo: [5.6, 5.2, -13], mira: [0, 1.2, -1.2] },
  estanteria: { ojo: [11, 2.4, -3.4], mira: [1.68, 1.25, -1.38] },
  apoyo: { ojo: [-12, 6.6, 0.9], mira: [0, 1.15, 1.55] },
  planta: { ojo: [0, 21, 0.02], mira: [0, 0, 0] }
};

const PUNTOS = {
  cortina: [XM - 300, DIV, 2000],
  oscuro: [E - 15, FILAS[0], 330],
  pecera: [E - 15, FILAS[0], 900],
  azul: [E - 15, FILAS[0], 1600],
  blanca: [E - 15, FILAS[0], 2130],
  redes: [XM, N - 40, 2700],
  apoyo: [O + 1700, S + 400, 1150]
};

export function montar(caja, { quieto = false } = {}) {
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.15;
  render.shadowMap.enabled = true;
  render.shadowMap.autoUpdate = false;
  caja.prepend(lienzo);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(18, 1, 0.5, 90);

  // ---------- Materiales ----------
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
  const claro = (color, opacity, extra = {}) => mat(color, { transparent: true, opacity, depthWrite: false, roughness: 0.15, ...extra });
  const M = {
    muro: mat('#2E4760'), blanco: mat('#EEF0EC'), negro: mat('#15181C', { roughness: 0.95 }), mostaza: mat('#C9A43D'),
    acero: mat('#A9B1B7', { metalness: 0.35, roughness: 0.42 }), gris: mat('#7D868C'), mueble: mat('#E6E1D5'), oscuro: mat('#23272D'),
    puerta: mat('#C9D0D3'), acordeon: mat('#30353D', { roughness: 0.6 }), silla: mat('#20242A'), persona: mat('#C4452F'),
    ahumado: claro('#1C2127', 0.62, { side: THREE.DoubleSide }), pvc: claro('#BFE0EA', 0.32, { side: THREE.DoubleSide }),
    vidrio: claro('#D8F2F0', 0.2), vidrioMueble: claro('#8FBFCB', 0.45), agua: claro('#4FB0B8', 0.26), arena: mat('#CDBB92'), corcho: mat('#D2B488'),
    electrica: mat('#F07D14', { emissive: '#F07D14', emissiveIntensity: 0.45 }),
    oxigeno: mat('#00B97D', { emissive: '#00B97D', emissiveIntensity: 0.45 }),
    aguaRed: mat('#1F78F0', { emissive: '#1F78F0', emissiveIntensity: 0.5 }),
    techo: mat('#F4F4E8', { emissive: '#FFFBE8', emissiveIntensity: 1.2 })
  };

  // ---------- Piezas: todas las cajas de un material van en una sola malla instanciada ----------
  const cubo = new THREE.BoxGeometry(1, 1, 1);
  const aux = new THREE.Object3D();
  const cajas = (grupo, material, lista, sombra = true) => {
    const malla = new THREE.InstancedMesh(cubo, material, lista.length);
    lista.forEach(([x1, y1, z1, x2, y2, z2, giro = 0], i) => {
      aux.position.copy(punto((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
      aux.scale.set(Math.abs(x2 - x1) / 1000, Math.abs(z2 - z1) / 1000, Math.abs(y2 - y1) / 1000);
      aux.rotation.set(giro, 0, 0);
      aux.updateMatrix();
      malla.setMatrixAt(i, aux.matrix);
    });
    malla.castShadow = sombra && !material.transparent;
    malla.receiveShadow = !material.transparent;
    if (material.transparent) malla.renderOrder = 2;
    grupo.add(malla);
    return malla;
  };
  const copias = (grupo, geo, material, lista, orden = 0) => {
    const malla = new THREE.InstancedMesh(geo, material, lista.length);
    lista.forEach(({ p, e = 1, ry = 0, rx = 0 }, i) => {
      aux.position.copy(p);
      if (Array.isArray(e)) aux.scale.set(...e); else aux.scale.setScalar(e);
      aux.rotation.set(rx, ry, 0);
      aux.updateMatrix();
      malla.setMatrixAt(i, aux.matrix);
    });
    malla.frustumCulled = false;
    malla.renderOrder = orden;
    grupo.add(malla);
    return malla;
  };
  const nuevo = (...padres) => { const g = new THREE.Group(); (padres[0] || escena).add(g); return g; };

  const base = nuevo(), hoy = nuevo(), propuesta = nuevo();
  const redes = { electrica: nuevo(propuesta), oxigeno: nuevo(propuesta), agua: nuevo(propuesta) };

  // ---------- Recinto ----------
  const G = 60; // muros: 4,02 × 5,42 m por fuera
  cajas(base, M.muro, [[O - G, S - G, -120, E + G, N + G, -6]]);
  cajas(base, M.mostaza, [[O, S, -6, E, N, 0]]);
  cajas(propuesta, M.negro, [[O, DIV, 0, E, N, 8]]);
  const pu1 = S + 750, pu2 = pu1 + 1200, puH = 2100;
  const muros = {
    norte: { fuera: c => c.z < -(N - YM) / 1000, est: [[O - G, N, 0, E + G, N + G, 3000]], bl: [[O, N - 4, 0, E, N, 3000]], ne: [[O, N - 12, 0, E, N - 4, 3000]] },
    sur: { fuera: c => c.z > -(S - YM) / 1000, est: [[O - G, S - G, 0, E + G, S, 3000]], bl: [[O, S, 0, E, S + 4, 3000]] },
    oeste: { fuera: c => c.x < (O - XM) / 1000, est: [[O - G, S, 0, O, N, 3000]], bl: [[O, S, 0, O + 4, N, 3000]], ne: [[O + 4, DIV, 0, O + 12, N, 3000]] },
    este: {
      fuera: c => c.x > (E - XM) / 1000,
      est: [[E, S, 0, E + G, pu1, 3000], [E, pu2, 0, E + G, N, 3000], [E, pu1, puH, E + G, pu2, 3000]],
      bl: [[E - 4, S, 0, E, pu1, 3000], [E - 4, pu2, 0, E, N, 3000], [E - 4, pu1, puH, E, pu2, 3000]],
      ne: [[E - 12, DIV, 0, E - 4, N, 3000]], pu: [[E + 10, pu1, 0, E + 50, pu2, puH]]
    }
  };
  Object.values(muros).forEach(m => {
    m.g = nuevo(base);
    cajas(m.g, M.muro, m.est, false);
    cajas(m.g, M.blanco, m.bl, false);
    if (m.pu) cajas(m.g, M.puerta, m.pu, false);
    if (m.ne) { m.negro = nuevo(m.g); cajas(m.negro, M.negro, m.ne, false); }
  });

  // ---------- Zona de apoyo: igual hoy y en la propuesta ----------
  const f = 560; // fondo de los armarios
  const armarios = [[2240, 2790], [2790, 3345], [3345, 3900]]; // aseo, HyS y gases, tablero eléctrico
  cajas(base, M.mueble, [
    ...armarios.map(([a, b]) => [O + a + 4, S + 6, 90, O + b - 4, S + f, 2100]),
    [O + 1195, S + 6, 90, O + 1712, S + f, 850], [O + 1720, S + 6, 90, O + 2236, S + f, 850],
    [O + 90, S + 6, 1500, O + 1180, S + 30, 2250], [O + 90, S + 6, 1500, O + 1180, S + 350, 1525], [O + 90, S + 6, 2225, O + 1180, S + 350, 2250],
    [O + 90, S + 6, 1500, O + 112, S + 350, 2250], [O + 1158, S + 6, 1500, O + 1180, S + 350, 2250], [O + 112, S + 30, 1860, O + 1158, S + 330, 1876],
    [O + 1480, S + 6, 1250, O + 1900, S + 40, 1780]
  ]);
  cajas(base, M.gris, [
    [O + 1195, S + 6, 0, O + 3896, S + f - 40, 90], [O + 10, S + 6, 0, O + 60, S + 620, 860], [O + 1130, S + 6, 0, O + 1180, S + 620, 860],
    ...armarios.map(([, b]) => [O + b - 60, S + f, 950, O + b - 35, S + f + 22, 1200]),
    [O + 1300, S + f, 770, O + 1600, S + f + 14, 800], [O + 1830, S + f, 770, O + 2130, S + f + 14, 800]
  ]);
  cajas(base, M.acero, [[O + 4, S + 6, 862, O + 1190, S + 650, 900], [O + 1190, S + 6, 850, O + 2240, S + 600, 900],
    [O + 1700, S + 90, 900, O + 1725, S + 115, 1190], [O + 1700, S + 90, 1165, O + 1725, S + 280, 1190]]);
  cajas(base, M.oscuro, [[O + 1450, S + 170, 898, O + 1980, S + 510, 903]]);
  cajas(base, M.vidrioMueble, [[O + 112, S + 344, 1525, O + 1158, S + 350, 2225]]);
  const silla = nuevo(base);
  silla.position.copy(punto(O + 620, S + 900, 0));
  const pieza = (geo, y, z = 0) => { const m = new THREE.Mesh(geo, M.silla); m.position.set(0, y, z); m.castShadow = true; silla.add(m); };
  pieza(new THREE.CylinderGeometry(0.21, 0.21, 0.07, 20), 0.6);
  pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), 0.3);
  pieza(new THREE.CylinderGeometry(0.05, 0.27, 0.05, 5), 0.04);
  pieza(new THREE.BoxGeometry(0.4, 0.42, 0.05), 0.9, -0.2);

  // Luminarias de techo (+2,94 m)
  const p1 = (COLS[0] + COLS[1]) / 2, p2 = (COLS[2] + COLS[3]) / 2;
  cajas(base, M.techo, [[XM - 600, S + 1150, 2900, XM + 600, S + 1270, 2940], [p1 - 60, 8900, 2900, p1 + 60, 10100, 2940], [p2 - 60, 8900, 2900, p2 + 60, 10100, 2940]], false);

  // Personas de 1,70 m para dar escala
  const persona = (x, y) => {
    const g = nuevo(base);
    const perfil = [[0.001, 0], [0.1, 0], [0.11, 0.4], [0.15, 0.85], [0.17, 1.05], [0.21, 1.34], [0.14, 1.42], [0.055, 1.45], [0.055, 1.48]].map(a => new THREE.Vector2(...a));
    const cuerpo = new THREE.Mesh(new THREE.LatheGeometry(perfil, 20), M.persona);
    cuerpo.scale.z = 0.62;
    const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), M.persona);
    cabeza.position.y = 1.58; cabeza.scale.set(0.85, 1.1, 0.95);
    [cuerpo, cabeza].forEach(m => { m.castShadow = true; g.add(m); });
    g.position.copy(punto(x, y, 0));
  };
  persona(p1, 8700); persona(O + 1750, S + 1250);

  // ---------- Cortina de tiras ----------
  const tiras = [];
  for (let x = O + 45, i = 0; x < E - 65; x += 150, i++) {
    const d = i % 2 ? 3 : -3;
    tiras.push([x, DIV + d - 2, 15, Math.min(x + 200, E - 45), DIV + d + 2, 2400]);
  }
  cajas(base, M.acero, [[O, DIV - 25, 2400, E, DIV + 25, 2470], [O, DIV - 25, 0, O + 45, DIV + 25, 2400], [E - 45, DIV - 25, 0, E, DIV + 25, 2400]]);
  cajas(hoy, M.pvc, tiras);
  cajas(propuesta, M.ahumado, tiras);

  // ---------- Estanterías ----------
  const parales = ESTANTES.flatMap(({ x1, x2, y1, y2 }) => [[x1, y1], [x2 - PERFIL, y1], [x1, y2 - PERFIL], [x2 - PERFIL, y2 - PERFIL]].map(([x, y]) => [x, y, 0, x + PERFIL, y + PERFIL, 2400]));
  const marco = ({ x1, x2, y1, y2 }, z, travesanos) => {
    const l = [[x1, y1 + PERFIL, z, x1 + PERFIL, y2 - PERFIL, z + PERFIL], [x2 - PERFIL, y1 + PERFIL, z, x2, y2 - PERFIL, z + PERFIL],
      [x1 + PERFIL, y1, z, x2 - PERFIL, y1 + PERFIL, z + PERFIL], [x1 + PERFIL, y2 - PERFIL, z, x2 - PERFIL, y2, z + PERFIL]];
    for (let i = 1; i <= travesanos; i++) { const y = y1 + (y2 - y1) * i / (travesanos + 1); l.push([x1 + PERFIL, y - 25, z + 5, x2 - PERFIL, y + 25, z + PERFIL - 5]); }
    return l;
  };
  const riostras = ({ x1, x2, y1, y2 }, z) => [x1 + 10, x2 - 40].flatMap(x => [[y1 + 125, 1], [y2 - 125, -1]].map(([y, s]) => [x, y - 125, z - 145, x + 30, y + 125, z - 105, s * Math.PI / 4]));
  cajas(base, M.acero, [...parales, ...ESTANTES.flatMap(r => [...marco(r, 2350, 0), ...riostras(r, 2350)])]);
  // Hoy: tres niveles abiertos. Alturas aproximadas según la lámina de medidas.
  cajas(hoy, M.acero, ESTANTES.flatMap(r => [130, 670, 1520].flatMap(z => marco(r, z, 3))));
  // Propuesta: cuatro niveles
  cajas(propuesta, M.acero, ESTANTES.flatMap(r => [
    ...[50, 560, 1380, 1870].map(z => [r.x1 + 4, r.y1 + 4, z, r.x2 - 4, r.y2 - 4, z + PERFIL]), ...riostras(r, 1380),
    [r.x1 + 50, r.y1 + 4, 100, r.x2 - 50, r.y1 + 12, 560], [r.x1 + 50, r.y2 - 12, 100, r.x2 - 50, r.y2 - 4, 560]]));
  // Nivel 1: cuarto oscuro con puertas acordeón
  cajas(propuesta, M.negro, ESTANTES.map(r => [r.x1 + 22, r.y1 + 14, 100, r.x2 - 22, r.y2 - 14, 560]));
  cajas(propuesta, M.acordeon, ESTANTES.flatMap(r => {
    const l = [];
    for (let y = r.y1 + 55, i = 0; y < r.y2 - 60; y += 48, i++) { const d = i % 2 ? 0 : 9; l.push([r.x1 + 4 + d, y, 104, r.x1 + 22, y + 46, 556], [r.x2 - 22, y, 104, r.x2 - 4 - d, y + 46, 556]); }
    return l;
  }));

  // Nivel 2: peceras
  cajas(propuesta, M.arena, ESTANTES.map(r => [r.x1 + 62, r.y1 + 87, 616, r.x2 - 62, r.y2 - 87, 655]), false);
  cajas(propuesta, M.agua, ESTANTES.map(r => [r.x1 + 62, r.y1 + 87, 656, r.x2 - 62, r.y2 - 87, 1110]));
  cajas(propuesta, M.vidrio, ESTANTES.map(r => [r.x1 + 55, r.y1 + 80, 610, r.x2 - 55, r.y2 - 80, 1180])).renderOrder = 3;
  const aristas = [];
  ESTANTES.forEach(r => {
    const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.385, 0.57, 1.095));
    const c = punto(r.cx, r.cy, 895), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) aristas.push(a.getX(i) + c.x, a.getY(i) + c.y, a.getZ(i) + c.z);
  });
  propuesta.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(aristas, 3)), new THREE.LineBasicMaterial({ color: '#A8DAD6', transparent: true, opacity: 0.65 })));

  // Algas que se mecen: cintas verdes y matas rojas
  const tiempo = { value: 0 };
  const alga = (color, emissive) => {
    const m = mat(color, { side: THREE.DoubleSide, emissive, emissiveIntensity: 0.5 });
    m.onBeforeCompile = s => {
      s.uniforms.uT = tiempo;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float fase = instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 7.0;
        transformed.z += sin(uT * 1.3 + fase + position.y * 3.0) * position.y * position.y * 0.09;`);
    };
    return m;
  };
  M.algaVerde = alga('#5C9A34', '#2C5A18');
  M.algaRoja = alga('#A33A3E', '#5A1820');
  const cinta = ancho => {
    const g = new THREE.PlaneGeometry(ancho, 1, 2, 9).translate(0, 0.5, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (0.25 + Math.sin(Math.PI * Math.min(y * 0.9 + 0.1, 1)) * (1 + 0.25 * Math.sin(y * 26)))); p.setZ(i, Math.sin(y * 5) * 0.03); }
    g.computeVertexNormals();
    return g;
  };
  const verdes = [], rojas = [];
  ESTANTES.forEach(r => {
    for (let i = 0; i < 20; i++) verdes.push({ p: punto(azar(r.x1 + 130, r.x2 - 130), azar(r.y1 + 160, r.y2 - 160), 650), e: [1, azar(0.2, 0.42), 1], ry: azar(0, 6.3), rx: azar(-0.2, 0.2) });
    for (let m = 0; m < 3; m++) {
      const x = azar(r.x1 + 150, r.x2 - 150), y = azar(r.y1 + 200, r.y2 - 200);
      for (let i = 0; i < 9; i++) rojas.push({ p: punto(x, y, 650), e: [1, azar(0.12, 0.2), 1], ry: i * 0.7, rx: azar(0.25, 0.75) });
    }
  });
  copias(propuesta, cinta(0.05), M.algaVerde, verdes);
  copias(propuesta, cinta(0.022), M.algaRoja, rojas);

  // Burbujas de aireación en cada pecera
  const nb = 14, burbujas = new Float32Array(ESTANTES.length * nb * 3), faseB = [];
  ESTANTES.forEach((r, k) => { for (let i = 0; i < nb; i++) { const c = punto(r.cx + azar(-25, 25), r.y1 + 170 + azar(-25, 25), 0), j = (k * nb + i) * 3; burbujas[j] = c.x; burbujas[j + 2] = c.z; faseB.push(i / nb); } });
  const geoB = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(burbujas, 3));
  const nubeB = new THREE.Points(geoB, new THREE.PointsMaterial({ color: '#DFF7F5', size: 0.014, transparent: true, opacity: 0.8, depthWrite: false }));
  nubeB.frustumCulled = false; nubeB.renderOrder = 2;
  propuesta.add(nubeB);
  const moverBurbujas = t => { for (let i = 0; i < faseB.length; i++) burbujas[i * 3 + 1] = 0.66 + ((faseB[i] + t * 0.22) % 1) * 0.45; geoB.attributes.position.needsUpdate = true; };
  moverBurbujas(0);

  // Niveles 3 y 4: matraces Erlenmeyer (los grandes, de 5 litros: 22 cm de base y 38 cm de alto)
  const torno = (pts, n) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), n);
  const matraz = torno([[0.001, 0], [0.105, 0], [0.11, 0.015], [0.106, 0.04], [0.034, 0.27], [0.029, 0.3], [0.029, 0.365], [0.036, 0.38]], 18);
  const liquido = torno([[0.001, 0.006], [0.1, 0.006], [0.103, 0.04], [0.071, 0.145], [0.001, 0.146]], 18);
  const tapon = new THREE.CylinderGeometry(0.03, 0.026, 0.045, 12).translate(0, 0.385, 0);
  const nivel = (z, filas, columnas, e) => ESTANTES.flatMap(r => {
    const l = [];
    for (let i = 0; i < filas; i++) for (let j = 0; j < columnas; j++) l.push({ p: punto(r.x1 + FONDO * (i + 0.5) / filas, r.y1 + 70 + (LARGO - 140) * (j + 0.5) / columnas, z), e });
    return l;
  });
  M.cultivoAzul = mat('#1C6B38', { emissive: '#0E5E5A' });
  M.cultivoBlanca = mat('#2C741F', { emissive: '#235E12' });
  [[nivel(1430, 3, 8, 0.6), M.cultivoAzul], [nivel(1920, 2, 5, 1), M.cultivoBlanca]].forEach(([l, m]) => {
    copias(propuesta, liquido, m, l); copias(propuesta, tapon, M.corcho, l); copias(propuesta, matraz, M.vidrio, l, 3);
  });

  // ---------- Tres circuitos de luz ----------
  const degradado = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d'), im = x.createImageData(64, 64);
    for (let i = 0; i < 64 * 64; i++) { const u = (i % 64) / 63, v = Math.floor(i / 64) / 63, a = Math.pow(1 - v, 1.6) * Math.pow(Math.sin(Math.PI * u), 0.5); im.data.set([255 * a, 255 * a, 255 * a, 255], i * 4); }
    x.putImageData(im, 0, 0);
    return new THREE.CanvasTexture(c);
  })();
  const circuito = (color, z, alto, fuerza, fondo) => {
    const g = nuevo(propuesta);
    const barra = mat('#D9DDE0', { emissive: color, emissiveIntensity: 3 });
    cajas(propuesta, barra, ESTANTES.map(r => [r.cx - 25, r.y1 + 120, z - 35, r.cx + 25, r.y2 - 120, z]), false);
    const halo = new THREE.MeshBasicMaterial({ color, map: degradado, transparent: true, opacity: fondo, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const plano = new THREE.PlaneGeometry(1.1, alto / 1000).rotateY(Math.PI / 2);
    copias(g, plano, halo, ESTANTES.flatMap(r => [-150, 0, 150].map(d => ({ p: punto(r.cx + d, r.cy, z - 35 - alto / 2) }))), 4);
    [p1, p2].forEach(x => { const l = new THREE.PointLight(color, fuerza, 2.6, 1.6); l.position.copy(punto(x, 9700, z - 150)); g.add(l); });
    return { g, barra };
  };
  const luces = {
    uv: { ...circuito('#A546FF', 1380, 560, 1.5, 0.26), cultivos: [M.algaVerde, M.algaRoja] },
    azul: { ...circuito('#2DA5FF', 1870, 380, 1.5, 0.24), cultivos: [M.cultivoAzul] },
    blanca: { ...circuito('#FFF6DC', 2350, 380, 0.9, 0.13), cultivos: [M.cultivoBlanca] }
  };

  // ---------- Redes proyectadas ----------
  const s30 = S + 30;
  cajas(redes.electrica, M.electrica, [[-540, s30, 300, -500, S + 70, 2860], [-1180, s30, 2820, -500, S + 70, 2860], [-1180, s30, 2820, -1140, 9720, 2860], [O + 260, 9680, 2820, E - 260, 9720, 2860],
    ...COLS.map(c => [c - 18, 9680, 1150, c + 18, 9716, 2820])], false);
  cajas(redes.oxigeno, M.oxigeno, [[-1160, s30, 2100, -1125, S + 65, 2675], [O + 20, s30, 2640, -1125, S + 65, 2675], [O + 20, s30, 2640, O + 55, N - 20, 2675], [O + 20, N - 55, 2640, E - 20, N - 20, 2675],
    [E - 55, DIV + 50, 2640, E - 20, N - 20, 2675], [O + 20, DIV + 50, 2640, E - 20, DIV + 85, 2675], [XM - 18, DIV + 50, 2640, XM + 18, N - 20, 2675]], false);
  cajas(redes.agua, M.aguaRed, [[-2020, S + 20, 720, -1985, S + 55, 3000], [-2550, S + 20, 720, -1985, S + 55, 755], [-2020, S + 20, 2500, -1985, N - 150, 2535], [O + 260, N - 180, 2500, E - 260, N - 145, 2535],
    ...COLS.map(c => [c - 15, N - 180, 1200, c + 15, N - 150, 2500])], false);

  // ---------- Luz general ----------
  const cielo = new THREE.HemisphereLight('#EAF4F6', '#8A7A55', 1);
  const sol = new THREE.DirectionalLight('#FFF6E6', 1);
  sol.position.set(3.2, 8, -3.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 16 });
  sol.shadow.normalBias = 0.02;
  escena.add(cielo, sol);

  // ---------- Estado ----------
  const estado = { modo: 'propuesta', blanca: true, azul: true, uv: true, trabajo: true, electrica: true, oxigeno: true, agua: false };
  const aplicar = () => {
    const esP = estado.modo === 'propuesta';
    hoy.visible = !esP; propuesta.visible = esP;
    Object.values(muros).forEach(m => { if (m.negro) m.negro.visible = esP; });
    Object.entries(redes).forEach(([k, g]) => { g.visible = estado[k]; });
    Object.entries(luces).forEach(([k, l]) => {
      l.g.visible = estado[k];
      l.barra.emissiveIntensity = estado[k] ? 3 : 0;
      l.cultivos.forEach(m => { m.emissiveIntensity = estado[k] ? 0.6 : 0.04; });
    });
    cielo.intensity = estado.trabajo ? 1.25 : 0.22;
    sol.intensity = estado.trabajo ? 1.9 : 0.12;
    M.techo.emissiveIntensity = estado.trabajo ? 1.2 : 0;
    render.shadowMap.needsUpdate = true;
    pedir();
  };

  // ---------- Cámara ----------
  // La rueda sola baja la página; con Ctrl (o el gesto de pellizco) acerca el modelo. Va antes de OrbitControls para ganarle el evento.
  lienzo.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); });
  const control = new THREE.OrbitControls(camara, lienzo);
  Object.assign(control, { enableDamping: !quieto, dampingFactor: 0.08, enablePan: false, minDistance: 4, maxDistance: 55, maxPolarAngle: Math.PI * 0.495 });
  // Un dedo en vertical sigue bajando la página; en horizontal gira el modelo.
  lienzo.style.touchAction = 'pan-y';
  let vuelo = null;
  const destino = v => {
    const mira = new THREE.Vector3(...v.mira), ojo = new THREE.Vector3(...v.ojo);
    const angosto = Math.max(1, 1.12 / camara.aspect);
    return { mira, ojo: ojo.sub(mira).multiplyScalar(angosto).add(mira) };
  };
  const irA = (v, ya = false) => {
    const d = destino(v);
    if (ya || quieto) { vuelo = null; camara.position.copy(d.ojo); control.target.copy(d.mira); control.update(); pedir(); return; }
    // Interpola en esféricas para rodear el modelo en vez de atravesarlo
    const a = new THREE.Spherical().setFromVector3(camara.position.clone().sub(control.target)), b = new THREE.Spherical().setFromVector3(d.ojo.clone().sub(d.mira));
    if (b.phi < 0.05) b.theta = a.theta > Math.PI / 2 ? Math.PI * 2 * Math.round(a.theta / (Math.PI * 2)) : 0;
    while (b.theta - a.theta > Math.PI) b.theta -= Math.PI * 2;
    while (b.theta - a.theta < -Math.PI) b.theta += Math.PI * 2;
    vuelo = { a, b, m0: control.target.clone(), m1: d.mira, t: 0 };
    pedir();
  };
  const acercar = k => { const v = camara.position.clone().sub(control.target); v.setLength(THREE.MathUtils.clamp(v.length() * k, control.minDistance, control.maxDistance)); vuelo = null; camara.position.copy(control.target).add(v); pedir(); };
  control.addEventListener('start', () => { vuelo = null; });
  control.addEventListener('change', () => pedir());

  // ---------- Puntos numerados sobre el modelo ----------
  const marcas = [...caja.querySelectorAll('[data-punto]')].map(el => ({ el, p: punto(...PUNTOS[el.dataset.punto]) }));
  const v = new THREE.Vector3();
  let ancho = 1, alto = 1;
  // Desde arriba los cuatro niveles caen en el mismo punto, así que ahí se esconden
  const NIVELES = ['oscuro', 'pecera', 'azul', 'blanca'];
  const ubicar = () => marcas.forEach(({ el, p }) => {
    v.copy(p).project(camara);
    const dentro = !(NIVELES.includes(el.dataset.punto) && control.getPolarAngle() < 0.35) && estado.modo === 'propuesta' && v.z < 1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97;
    el.style.visibility = dentro ? 'visible' : 'hidden';
    if (dentro) el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2 * ancho).toFixed(1)}px, ${((1 - v.y) / 2 * alto).toFixed(1)}px)`;
  });

  // ---------- Bucle: solo corre con el visor en pantalla; con movimiento reducido, solo si algo cambia ----------
  let cuadro = 0, visible = true, antes = 0;
  const pintar = t => {
    cuadro = 0;
    const dt = Math.min((t - antes) / 1000, 0.05); antes = t;
    if (vuelo) {
      vuelo.t = Math.min(1, vuelo.t + dt / 1.1);
      const k = vuelo.t < 0.5 ? 4 * vuelo.t ** 3 : 1 - (-2 * vuelo.t + 2) ** 3 / 2, { a, b, m0, m1 } = vuelo, L = THREE.MathUtils.lerp;
      control.target.lerpVectors(m0, m1, k);
      camara.position.setFromSpherical(new THREE.Spherical(L(a.radius, b.radius, k), L(a.phi, b.phi, k), L(a.theta, b.theta, k))).add(control.target);
      if (vuelo.t === 1) vuelo = null;
    }
    control.update();
    if (!quieto) { tiempo.value += dt; moverBurbujas(tiempo.value); }
    Object.values(muros).forEach(m => { m.g.visible = !m.fuera(camara.position); });
    render.render(escena, camara);
    ubicar();
    if (!quieto) pedir();
  };
  function pedir() { if (!cuadro && visible) cuadro = requestAnimationFrame(pintar); }

  const medir = () => {
    ancho = caja.clientWidth; alto = caja.clientHeight;
    if (!ancho || !alto) return;
    render.setPixelRatio(Math.min(window.devicePixelRatio || 1, ancho < 700 ? 1.75 : 2));
    render.setSize(ancho, alto, false);
    camara.aspect = ancho / alto; camara.updateProjectionMatrix();
    pedir();
  };
  medir();
  new ResizeObserver(medir).observe(caja);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir(); }).observe(caja);
  irA(VISTAS.general, true);
  aplicar();

  return {
    estado,
    cambiar(k, valor) { estado[k] = valor; aplicar(); },
    ver: k => irA(VISTAS[k]),
    acercar
  };
}
