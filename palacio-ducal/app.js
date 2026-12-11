// Palacio Ducal de Fernán Núñez — maqueta 3D interactiva del palacio, la Plaza de Armas y el pueblo.
// Unidades: metros. Marco local: origen en el centro de la fachada del palacio, X a lo largo de la fachada
// (de la torre de poniente a la de levante), Y arriba y Z hacia la Plaza de Armas.
// El pueblo sale del Catastro (planta y número de plantas de cada edificio) y de OpenStreetMap: datos/pueblo.json,
// generado con herramientas/preparar_pueblo.py. El palacio, la casa consistorial y el jardín se modelan a mano
// sobre esas plantas y la ortofoto del PNOA. El plano de 1783 (img/plano-1783.jpg) se ajusta a la fachada real:
// sus 492 px de fachada son los 40,6 m que mide en el Catastro.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const REDUCIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vistaMovil = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 950px) and (max-height: 600px)');
const esMovil = () => vistaMovil.matches;
// La calidad se elige al crear el motor, también si se abre con el móvil en horizontal.
const calidadMovil = esMovil() || matchMedia('(pointer: coarse)').matches;
const ESC = 40.6 / 492;
const pxX = (px) => (px - 285) * ESC;
const pxZ = (py) => (py - 400) * ESC;

// ── Contenido ────────────────────────────────────────────────────────────
// rect: rectángulo de la estancia en píxeles del plano de 1783 [x0, y0, x1, y1].
const SECCIONES = [
  { id: 'plaza', titulo: 'La Plaza de Armas', modo: 'exterior',
    texto: ['Una plaza cerrada por sus cuatro lados: a un lado la fachada del palacio, en otro la casa consistorial y, alrededor, las antiguas dependencias de la casa ducal, todas con la misma almagra y la misma cal.',
            'En el grabado del siglo XVIII ya aparecen junto al palacio las caballerizas, las escuelas y el mesón. El suelo es empedrado, con un dibujo circular en el centro.'],
    pin: [-4.2, 2.5, 16.2], vista: { pos: [-6, 46, 86], obj: [-4, 2, 6] } },
  { id: 'fachada', titulo: 'La fachada del palacio', modo: 'exterior',
    texto: ['Dos plantas de almagra con recercados de cal y, en el centro, la portada de piedra con columnas, el balcón y un escudo que rompe la cornisa.',
            'Es la imagen más conocida del pueblo.'],
    pin: [0, 14, 0.8], vista: { pos: [0, 27, 55], obj: [0, 6.5, -2] } },
  { id: 'torres', titulo: 'Las dos torres', modo: 'exterior',
    texto: ['Cierran la fachada por los dos extremos y suben una planta más que el resto, con un óculo en lo alto y tejado a cuatro aguas rematado con pináculos.',
            'Ya aparecen en el grabado del palacio del siglo XVIII.'],
    pin: [16.6, 21, -3.6], vista: { pos: [42, 26, 34], obj: [8, 10, -4] } },
  { id: 'ayuntamiento', titulo: 'El Ayuntamiento', modo: 'exterior',
    texto: ['La casa consistorial ocupa otro de los lados de la plaza, en ángulo con el palacio y con sus mismos colores.',
            'Se entra por una escalinata; sobre la portada está el balcón de las banderas y, encima de la cornisa, el reloj.'],
    pin: [-27.4, 12.8, 18.8], vista: { pos: [12, 13, 26], obj: [-27, 5.5, 18.5] } },
  { id: 'zaguan', titulo: 'El zaguán', modo: 'plano', rect: [275, 300, 325, 400], plano: '1',
    texto: ['La entrada desde la plaza, bajo el balcón. Es un paso cubierto que lleva hacia el interior y la escalera principal.'] },
  { id: 'capilla', titulo: 'Capilla de Santa Escolástica', modo: 'plano', rect: [50, 300, 152, 400], plano: '5',
    texto: ['Se construyó entre 1783 y 1785 y fue lo primero que se terminó de la reforma neoclásica. El Ayuntamiento la destaca como la estancia de mayor interés del palacio.',
            'En el plano ocupa el extremo de la fachada, bajo la torre de poniente.'] },
  { id: 'administrador', titulo: 'La sala del administrador', modo: 'plano', rect: [172, 300, 266, 400], plano: '3',
    texto: ['Junto a la capilla, en la crujía que da a la plaza.',
            'Tras la muerte del VI conde, el palacio funcionó sobre todo como sede administrativa de la casa, hasta que se donó al Ayuntamiento en 1983.'] },
  { id: 'archivo', titulo: 'Archivo del palacio', modo: 'plano', rect: [330, 350, 438, 400], plano: '22',
    texto: ['El fondo reúne documentos del mayorazgo hasta 1983 y conserva parte de la memoria de Fernán Núñez.',
            'En el plano de 1783 está al otro lado del zaguán.'] },
  { id: 'escalera', titulo: 'La escalera palatina', modo: 'plano', rect: [282, 205, 352, 247], plano: '25 y 26',
    texto: ['La escalera principal sube desde el centro del palacio, justo detrás del zaguán.',
            'A su lado, el plano dibuja también una escalera de caracol.'] },
  { id: 'cocina', titulo: 'La cocina', modo: 'plano', rect: [110, 92, 152, 152], plano: '16',
    texto: ['En la parte trasera del palacio, con una escalera de servicio al lado y lejos de las salas de recibir.'] },
  { id: 'alcoba', titulo: 'La alcoba', modo: 'plano', rect: [415, 98, 485, 120], plano: '39',
    texto: ['En la crujía trasera, la que mira al jardín y queda lejos del ruido de la plaza.'] },
  { id: 'galeria', titulo: 'La galería', modo: 'plano', rect: [82, 40, 292, 82], plano: '44 a 50',
    texto: ['Una hilera de salas a lo largo de la fachada del jardín.'] },
  { id: 'jardin', titulo: 'El jardín', modo: 'exterior',
    texto: ['Está detrás del palacio y baja en terrazas: junto a la fachada, los parterres con una fuente y las palmeras; luego una baranda blanca con pilares, una escalera de ladrillo y, abajo, el jardín grande con naranjos y una fuente redonda en el centro.',
            'Es el jardín palatino nobiliario más antiguo de la provincia de Córdoba. El agua abastecía al palacio y a los molinos de pan. Desde 1679 se desvió para transformar el huerto en un jardín de recreo de inspiración cortesana. El VI conde incorporó influencias inglesas a finales del siglo XVIII.',
            'El jardín actual se recuperó en 1992 a partir del dibujo idealizado que hizo Vicente Mariani en 1786.'],
    pin: [13.5, 1.2, -68.8], vista: { pos: [17, 17, -104], obj: [9, -1, -50] } },
];
for (const s of SECCIONES) {
  if (!s.rect) continue;
  const [a, b, c, d] = s.rect;
  s.caja = { x0: pxX(a), x1: pxX(c), z0: pxZ(b), z1: pxZ(d) };
  s.centro = new THREE.Vector3((s.caja.x0 + s.caja.x1) / 2, 0, (s.caja.z0 + s.caja.z1) / 2);
}

// ── Motor ────────────────────────────────────────────────────────────────
const cont = document.getElementById('lienzo');
const renderer = new THREE.WebGLRenderer({ antialias: !calidadMovil, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, calidadMovil ? 1.5 : 2));
renderer.shadowMap.enabled = !calidadMovil;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
cont.appendChild(renderer.domElement);
const css = new CSS2DRenderer();
css.domElement.className = 'etiquetas';
cont.appendChild(css.domElement);

const scene = new THREE.Scene();
const NIEBLA = { exterior: 0xECE6D8, plano: 0xEFE8D8 };
scene.fog = new THREE.Fog(NIEBLA.exterior, 230, 620);
const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 10;
controls.maxDistance = 360;
controls.minPolarAngle = 0.12;
controls.maxPolarAngle = Math.PI * 0.475;
controls.screenSpacePanning = false;
controls.touches.ONE = null;
controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
// OrbitControls fija touch-action: none al conectarse.
renderer.domElement.style.touchAction = 'pan-y';
function reservarGestoDoble(e) {
  if (e.touches.length > 1 && e.cancelable) e.preventDefault();
}
for (const tipo of ['touchstart', 'touchmove']) {
  renderer.domElement.addEventListener(tipo, reservarGestoDoble, { passive: false });
}

scene.add(new THREE.HemisphereLight(0xdde8f2, 0xb49d80, 1.15));
const sol = new THREE.DirectionalLight(0xffe2c0, 2.7);
sol.position.set(-90, 110, 95);
sol.target.position.set(0, 0, -10);
sol.castShadow = !calidadMovil;
sol.shadow.mapSize.setScalar(4096);
Object.assign(sol.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 20, far: 420 });
sol.shadow.bias = -0.0005;
sol.shadow.normalBias = 0.08;
scene.add(sol, sol.target);

// ── Texturas dibujadas en canvas ─────────────────────────────────────────
function lienzo(w, h, pinta) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  pinta(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
function grano(g, w, h, n, a) { // motas para que la cal y la almagra no parezcan plástico
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${azar() < 0.5 ? '0,0,0' : '255,255,255'},${a * azar()})`; g.fillRect(azar() * w, azar() * h, 2, 2); }
}

const texTeja = lienzo(256, 256, (g, w, h) => {
  g.fillStyle = '#7d3c26'; g.fillRect(0, 0, w, h);
  const cols = 8, filas = 8, tonos = ['#c27650', '#b46a45', '#c98458', '#ad6240'];
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
    const x = c * w / cols, y = f * h / filas, cw = w / cols, ch = h / filas;
    const gr = g.createLinearGradient(x, 0, x + cw, 0);
    gr.addColorStop(0, '#7a3a25'); gr.addColorStop(0.5, tonos[(f * 5 + c * 3) % 4]); gr.addColorStop(1, '#7a3a25');
    g.fillStyle = gr; g.fillRect(x + 1, y, cw - 2, ch - 2);
    g.fillStyle = 'rgba(50,20,10,.5)'; g.fillRect(x, y + ch - 3, cw, 3);
  }
});
const texAdoquin = lienzo(512, 512, (g, w, h) => {
  g.fillStyle = '#7d7466'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -7 : 0; x < w; x += 14) {
    const v = (118 + azar() * 50) | 0;
    g.fillStyle = `rgb(${v + 18},${v + 10},${v - 4})`;
    g.beginPath(); g.ellipse(x + 7, y + 6, 6.2, 4.9, azar() * 0.6, 0, Math.PI * 2); g.fill();
  }
});
// Dibujo circular de canto rodado en el centro de la plaza
const texMosaico = lienzo(512, 512, (g, w) => {
  const c = w / 2;
  g.fillStyle = '#7d7466'; g.fillRect(0, 0, w, w);
  const piedra = (x, y, claro) => {
    const v = claro ? 205 + azar() * 35 : 70 + azar() * 30;
    g.fillStyle = `rgb(${v | 0},${(v - 6) | 0},${(v - 16) | 0})`;
    g.beginPath(); g.ellipse(x, y, 4.6, 3.6, azar() * 3, 0, Math.PI * 2); g.fill();
  };
  for (let y = 4; y < w; y += 9) for (let x = 4; x < w; x += 9) {
    const dx = x - c, dy = y - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (r > c - 2) continue;
    let claro = r > c - 26 || (r > c - 58 && r < c - 46);
    if (r < c - 70) { const k = Math.abs(Math.cos(a * 4)); claro = r < (c - 70) * (0.25 + 0.75 * Math.pow(k, 3)); }
    if (r < 22) claro = false;
    piedra(x + (azar() - 0.5) * 2, y + (azar() - 0.5) * 2, claro);
  }
});
const texSuelo = lienzo(256, 256, (g, w, h) => {
  g.fillStyle = '#c3bbac'; g.fillRect(0, 0, w, h);
  grano(g, w, h, 2600, 0.12);
});

// Fachadas del pueblo: dos vanos (7,2 m) de planta baja y de planta alta.
const CASA = { vano: 7.2, baja: 3.4, alta: 3.0 };
const texCasaBaja = lienzo(512, 242, (g, w, h) => {
  const m = w / 7.2, Y = (y) => h - y * m;
  g.fillStyle = '#f2eee5'; g.fillRect(0, 0, w, h); grano(g, w, h, 1500, 0.08);
  g.fillStyle = '#bdb3a2'; g.fillRect(0, Y(0.6), w, 0.6 * m);
  g.fillStyle = '#5b3a29'; g.fillRect(0.6 * m, Y(2.35), 1.05 * m, 2.35 * m);            // puerta
  g.fillStyle = '#4a2e20'; g.fillRect(1.1 * m, Y(2.35), 0.05 * m, 2.35 * m);
  const ventana = (x) => {
    g.fillStyle = '#2d2b2a'; g.fillRect(x * m, Y(2.35), 1.0 * m, 1.3 * m);
    g.fillStyle = '#6b6560'; for (let i = 1; i < 5; i++) g.fillRect((x + i * 0.2) * m - 1, Y(2.35), 2, 1.3 * m);
    g.fillRect(x * m, Y(1.7), 1.0 * m, 2);
    g.fillStyle = '#d9d2c4'; g.fillRect((x - 0.08) * m, Y(1.05), 1.16 * m, 0.08 * m);
  };
  ventana(2.25); ventana(4.9);
});
const texCasaAlta = lienzo(512, 213, (g, w, h) => {
  const m = w / 7.2, Y = (y) => h - y * m;
  g.fillStyle = '#f2eee5'; g.fillRect(0, 0, w, h); grano(g, w, h, 1300, 0.08);
  g.fillStyle = '#2d2b2a'; g.fillRect(1.3 * m, Y(2.55), 0.95 * m, 1.95 * m);               // balcón
  g.fillStyle = '#4f4a46'; g.fillRect(1.15 * m, Y(1.55), 1.25 * m, 3); for (let i = 0; i < 9; i++) g.fillRect((1.15 + i * 0.15) * m, Y(1.55), 2, 0.95 * m);
  g.fillStyle = '#2d2b2a'; g.fillRect(4.75 * m, Y(2.45), 0.9 * m, 1.2 * m);
  g.fillStyle = '#4e6b4f'; g.fillRect(4.45 * m, Y(2.45), 0.28 * m, 1.2 * m); g.fillRect(5.67 * m, Y(2.45), 0.28 * m, 1.2 * m);
  g.fillStyle = '#d9d2c4'; g.fillRect(4.68 * m, Y(1.25), 1.04 * m, 0.07 * m);
});
// Dependencias del palacio y casa consistorial: almagra con recercados de cal, vano de 3,6 m.
const ROJO = { vano: 3.6, baja: 5.0, alta: 4.4 };
const almagraFondo = (g, w, h) => { g.fillStyle = '#86281f'; g.fillRect(0, 0, w, h); grano(g, w, h, 900, 0.07); };
const texRojoBaja = lienzo(256, 356, (g, w, h) => {
  const m = w / 3.6, Y = (y) => h - y * m;
  almagraFondo(g, w, h);
  g.fillStyle = '#f1ede4'; g.fillRect(0, Y(1.0), w, 1.0 * m); g.fillRect(0, 0, w, 0.22 * m);
  g.fillRect(1.05 * m, Y(3.85), 1.5 * m, 2.45 * m);
  g.fillStyle = '#262322'; g.fillRect(1.23 * m, Y(3.67), 1.14 * m, 2.1 * m);
  g.fillStyle = '#5e5853'; for (let i = 1; i < 6; i++) g.fillRect((1.23 + i * 0.19) * m - 1, Y(3.67), 2, 2.1 * m);
  g.fillRect(1.23 * m, Y(2.6), 1.14 * m, 2); g.fillRect(1.23 * m, Y(3.1), 1.14 * m, 2);
  g.fillStyle = '#e9e4da'; g.beginPath(); g.ellipse(1.8 * m, Y(0.5), 0.28 * m, 0.2 * m, 0, 0, 7); g.fill();
  g.fillStyle = '#2a2726'; g.beginPath(); g.ellipse(1.8 * m, Y(0.5), 0.2 * m, 0.13 * m, 0, 0, 7); g.fill();
});
const texRojoAlta = lienzo(256, 313, (g, w, h) => {
  const m = w / 3.6, Y = (y) => h - y * m;
  almagraFondo(g, w, h);
  g.fillStyle = '#f1ede4'; g.fillRect(1.05 * m, Y(3.0), 1.5 * m, 2.45 * m);
  g.fillRect(0.9 * m, Y(3.22), 1.8 * m, 0.16 * m);
  g.beginPath(); g.moveTo(0.95 * m, Y(3.22)); g.lineTo(1.8 * m, Y(3.62)); g.lineTo(2.65 * m, Y(3.22)); g.fill();
  g.fillStyle = '#262322'; g.fillRect(1.23 * m, Y(2.82), 1.14 * m, 2.1 * m);
  g.fillStyle = '#3c2a22'; g.fillRect(1.79 * m, Y(2.82), 3, 2.1 * m); g.fillRect(1.23 * m, Y(2.0), 1.14 * m, 3);
});
const texPretil = lienzo(256, 92, (g, w, h) => {
  const m = w / 3.6, Y = (y) => h - y * m;
  almagraFondo(g, w, h);
  g.strokeStyle = '#f1ede4'; g.lineWidth = 0.09 * m;
  g.strokeRect(0.3 * m, Y(0.92), 1.6 * m, 0.55 * m);
  g.fillStyle = '#f1ede4'; g.beginPath();
  g.moveTo(2.7 * m, Y(0.92)); g.lineTo(2.95 * m, Y(0.65)); g.lineTo(2.7 * m, Y(0.38)); g.lineTo(2.45 * m, Y(0.65)); g.fill();
});
const texPlano = new THREE.TextureLoader().load('img/plano-1783.jpg', solicitarRender);
texPlano.colorSpace = THREE.SRGBColorSpace;
texPlano.anisotropy = 8;

// ── Materiales ───────────────────────────────────────────────────────────
const std = (color, rough = 0.9, metal = 0, flat = false) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: flat });
const conMapa = (map, color = 0xffffff, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ map, color, roughness: 0.93, side });
const MAT = {
  almagra: std(0x83291f, 0.94),
  cal: std(0xf2eee6, 0.88),
  piedra: std(0xd7c9ad, 0.9),
  vidrio: std(0x1c1d20, 0.32, 0.25),
  madera: std(0x4a2f21, 0.75),
  hierro: std(0x262221, 0.55, 0.5),
  teja: conMapa(texTeja),
  tejaVieja: conMapa(texTeja, 0xc9b4a2),
  tejaGris: conMapa(texTeja, 0xa89d93),
  tejaLisa: std(0xa35a3a, 0.95, 0, true),
  casaBaja: conMapa(texCasaBaja),
  casaAlta: conMapa(texCasaAlta),
  rojoBaja: conMapa(texRojoBaja),
  rojoAlta: conMapa(texRojoAlta),
  pretil: conMapa(texPretil, 0xffffff, THREE.DoubleSide),
  medianera: std(0xe6e0d4, 0.95),
  casa: std(0xf1ede4, 0.9),
  iglesia: std(0xece2cc, 0.9),
  azotea: std(0xd6d0c4, 0.97),
  azoteaClara: std(0xe8e3d9, 0.97),
  tejaPlana: conMapa(texTeja, 0xd9c2b0),
  seto: std(0x3a5531, 0.95),
  cesped: std(0x6b8743, 0.98),
  tierra: std(0x8a6a4c, 1),
  cipres: std(0x2c472b, 0.95, 0, true),
  palma: std(0x5d7a39, 0.9, 0, true),
  tronco: std(0x7b6650, 0.95),
  naranjo: std(0x3f6230, 0.95, 0, true),
  copa: std(0x58733a, 0.95, 0, true),
  ladrillo: std(0xa85f45, 0.92),
  agua: std(0x6d97a6, 0.18, 0.1),
  albero: std(0xdcc89c, 1),
  losa: std(0xd4ccbc, 0.95),
  adoquin: new THREE.MeshStandardMaterial({ map: texAdoquin, roughness: 0.96 }),
  mosaico: new THREE.MeshStandardMaterial({ map: texMosaico, roughness: 0.96 }),
  suelo: new THREE.MeshStandardMaterial({ map: texSuelo, roughness: 1 }),
  parque: std(0x8d9a62, 1),
  esfera: std(0xbdb29c, 0.85),
  bandera1: std(0xb8282c, 0.8), bandera2: std(0xe8b923, 0.8), bandera3: std(0x2f7d3b, 0.8), bandera4: std(0x22408f, 0.8),
  reloj: std(0xf7f4ec, 0.6),
};
texAdoquin.repeat.set(1 / 5, 1 / 5);
texSuelo.repeat.set(1 / 7, 1 / 7);

// ── Geometría agrupada por material (pocas llamadas de dibujo) ───────────
const CUBOS = { palacio: {}, pueblo: {} };
let destino = CUBOS.palacio;
function poner(k, g, m) {
  if (m) g.applyMatrix4(m);
  if (g.index) g = g.toNonIndexed();
  for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.clearGroups();
  (destino[k] ||= []).push(g);
}
const I = new THREE.Matrix4();
function caja(k, m, x, y, z, sx, sy, sz) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  g.translate(x, y, z);
  poner(k, g, m);
}
// Matriz de una fachada: en local, x corre a lo largo de la cara, y hacia arriba y z hacia fuera.
function cara(o, pos) {
  const m = new THREE.Matrix4().makeRotationY({ S: 0, N: Math.PI, E: Math.PI / 2, O: -Math.PI / 2 }[o]);
  if (o === 'S' || o === 'N') m.setPosition(0, 0, pos); else m.setPosition(pos, 0, 0);
  return m;
}
const loc = (o, w) => ({ S: w, N: -w, E: -w, O: w }[o]);
// Igual, para una fachada cualquiera: centro (cx, cz) y normal hacia fuera (nx, nz).
function caraLibre(cx, cz, nx, nz, y = 0) {
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(nz, 0, -nx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz)).setPosition(cx, y, cz);
}
function extruir(forma, prof, segs = 12) {
  return new THREE.ExtrudeGeometry(forma, { depth: prof, bevelEnabled: false, curveSegments: segs });
}

// Geometría que crece sin crear objetos: para miles de casas.
class Malla {
  constructor() { this.cap = 4096; this.p = new Float32Array(this.cap * 3); this.n = new Float32Array(this.cap * 3); this.u = new Float32Array(this.cap * 2); this.k = 0; }
  crece(m) {
    if (this.k + m <= this.cap) return;
    while (this.cap < this.k + m) this.cap *= 2;
    const p = new Float32Array(this.cap * 3), n = new Float32Array(this.cap * 3), u = new Float32Array(this.cap * 2);
    p.set(this.p); n.set(this.n); u.set(this.u); this.p = p; this.n = n; this.u = u;
  }
  tri(a, b, c, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    this.crece(3);
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const [v, t] of [[a, ua], [b, ub], [c, uc]]) {
      const i = this.k++;
      this.p[i * 3] = v[0]; this.p[i * 3 + 1] = v[1]; this.p[i * 3 + 2] = v[2];
      this.n[i * 3] = nx; this.n[i * 3 + 1] = ny; this.n[i * 3 + 2] = nz;
      this.u[i * 2] = t[0]; this.u[i * 2 + 1] = t[1];
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, this.k * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, this.k * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, this.k * 2), 2));
    return g;
  }
}
const MALLAS = { palacio: {}, pueblo: {} };
const malla = (grupo, k) => (MALLAS[grupo][k] ||= new Malla());

// Pared vertical de un lado de planta, de y0 a y1, mirando hacia (nx, nz). u: metros/vano; v: metros/planta.
function pared(M, x0, z0, x1, z1, y0, y1, nx, nz, vano = 0, alto = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const reps = vano ? Math.max(1, Math.round(L / vano)) : L;
  const v1 = (y1 - y0) / alto;
  const A = [x0, y0, z0], B = [x1, y0, z1], C = [x1, y1, z1], D = [x0, y1, z0];
  const uA = [0, 0], uB = [reps, 0], uC = [reps, v1], uD = [0, v1];
  if (-(z1 - z0) * nx + (x1 - x0) * nz > 0) M.quad(A, B, C, D, uA, uB, uC, uD);
  else M.quad(A, D, C, B, uA, uD, uC, uB);
}
// Tejado a cuatro aguas sobre un rectángulo girado: centro, largo, ancho, ángulo (rad), altura de alero, subida.
function tejadoGirado(M, cx, cz, L, W, ang, y, alza) {
  const ca = Math.cos(ang), sa = Math.sin(ang), T = 1.5;
  const h = W / 2, k2 = Math.hypot(h, alza) / h, a0 = -L / 2, a1 = L / 2, b0 = -W / 2, b1 = W / 2;
  const P = (a, yy, b) => [cx + a * ca - b * sa, yy, cz + a * sa + b * ca];
  const hh = Math.min(h, L / 2);
  const s0 = [a0, y, b1], s1 = [a1, y, b1], n0 = [a0, y, b0], n1 = [a1, y, b0];
  const ra = [a0 + hh, y + alza, 0], rb = [a1 - hh, y + alza, 0];
  const uS = (p) => [p[0] / T, ((b1 - p[2]) * k2) / T], uN = (p) => [-p[0] / T, ((p[2] - b0) * k2) / T];
  const uO = (p) => [p[2] / T, ((p[0] - a0) * k2) / T], uE = (p) => [-p[2] / T, ((a1 - p[0]) * k2) / T];
  const t = (p, q, r, f) => M.tri(P(...p), P(...q), P(...r), f(p), f(q), f(r));
  t(s0, s1, rb, uS); t(s0, rb, ra, uS);
  t(n1, n0, ra, uN); t(n1, ra, rb, uN);
  t(n0, s0, ra, uO); t(s1, n1, rb, uE);
}
function tejado(k, x0, x1, z0, z1, y, alza) {
  const largoX = x1 - x0 >= z1 - z0;
  tejadoGirado(malla(destino === CUBOS.palacio ? 'palacio' : 'pueblo', k), (x0 + x1) / 2, (z0 + z1) / 2,
    largoX ? x1 - x0 : z1 - z0, largoX ? z1 - z0 : x1 - x0, largoX ? 0 : Math.PI / 2, y, alza);
}
// Tapa plana (azotea) de un polígono con patios.
function tapa(M, anillos, y) {
  const cont = anillos[0].map(([x, z]) => new THREE.Vector2(x, z));
  const huecos = anillos.slice(1).map((r) => r.map(([x, z]) => new THREE.Vector2(x, z)));
  let caras;
  try { caras = THREE.ShapeUtils.triangulateShape(cont, huecos); } catch { return; }
  const pts = [...cont, ...huecos.flat()];
  for (const [a, b, c] of caras) {
    const A = [pts[a].x, y, pts[a].y], B = [pts[b].x, y, pts[b].y], C = [pts[c].x, y, pts[c].y];
    // que la normal mire hacia arriba
    const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
    const uv = (p) => [p[0], p[2]];
    if (ny > 0) M.tri(A, B, C, uv(A), uv(B), uv(C)); else M.tri(A, C, B, uv(A), uv(C), uv(B));
  }
}

// ── Piezas de fachada ────────────────────────────────────────────────────
function ventana(m, x, y0, w, h, op = {}) {
  const f = 0.2, d = 0.14;
  caja('vidrio', m, x, y0 + h / 2, 0.02, w, h, 0.04);
  caja('cal', m, x - w / 2 - f / 2, y0 + h / 2, d / 2, f, h + 2 * f, d);
  caja('cal', m, x + w / 2 + f / 2, y0 + h / 2, d / 2, f, h + 2 * f, d);
  caja('cal', m, x, y0 + h + f / 2, d / 2, w, f, d);
  caja('cal', m, x, y0 - 0.1, d / 2 + 0.05, w + 2 * f + 0.2, 0.2, d + 0.1);
  if (op.reja) {
    for (let i = 1; i < 6; i++) caja('hierro', m, x - w / 2 + (i * w) / 6, y0 + h / 2, 0.09, 0.04, h, 0.04);
    for (const t of [0.3, 0.68]) caja('hierro', m, x, y0 + h * t, 0.09, w, 0.04, 0.04);
  } else {
    caja('madera', m, x, y0 + h / 2, 0.05, 0.06, h, 0.04);
    caja('madera', m, x, y0 + h * 0.62, 0.05, w, 0.06, 0.04);
  }
  const a = w / 2 + f + 0.28, base = y0 + h + f;
  if (op.fronton === 'triangulo' || op.fronton === 'arco') {
    caja('cal', m, x, base + 0.06, 0.13, 2 * a + 0.1, 0.12, 0.26);
    const s = new THREE.Shape();
    s.moveTo(-a, 0); s.lineTo(a, 0);
    if (op.fronton === 'triangulo') s.lineTo(0, 0.62); else s.quadraticCurveTo(0, 1.05, -a, 0);
    s.closePath();
    const g = extruir(s, 0.2);
    g.translate(x, base + 0.12, 0);
    poner('cal', g, m);
  } else if (op.fronton === 'cornisa') {
    caja('cal', m, x, base + 0.08, 0.13, 2 * a, 0.16, 0.26);
  }
}
function oculo(m, x, y, r) {
  const t = new THREE.TorusGeometry(r, 0.22, 10, 40); t.translate(x, y, 0.1); poner('cal', t, m);
  const c = new THREE.CircleGeometry(r - 0.05, 32); c.translate(x, y, 0.03); poner('vidrio', c, m);
}
function ojoBuey(m, x, y, r = 0.42) { // ventanuco del zócalo
  const t = new THREE.TorusGeometry(r, 0.09, 8, 28); t.scale(1, 0.62, 1); t.translate(x, y, 0.16); poner('cal', t, m);
  const c = new THREE.CircleGeometry(r - 0.02, 24); c.scale(1, 0.6, 1); c.translate(x, y, 0.15); poner('vidrio', c, m);
}
function piramide(x, z, lado, y, alto) {
  const g = new THREE.ConeGeometry((lado / 2) * Math.SQRT2, alto, 4, 1);
  g.rotateY(Math.PI / 4); g.translate(x, y + alto / 2, z);
  poner('tejaLisa', g);
}
function pinaculo(x, y, z, k = 1) {
  caja('cal', I, x, y + 0.25 * k, z, 0.5 * k, 0.5 * k, 0.5 * k);
  const g = new THREE.ConeGeometry(0.2 * k, 1.0 * k, 8); g.translate(x, y + 1.0 * k, z); poner('cal', g);
  const b = new THREE.SphereGeometry(0.12 * k, 8, 6); b.translate(x, y + 1.55 * k, z); poner('cal', b);
}
// Cornisa, pretil y albardilla a lo largo de los lados indicados (S N E O) de un rectángulo.
function remate(x0, x1, z0, z1, y, lados, deco = '') {
  const sal = 0.38, hp = 0.95;
  for (const l of lados) {
    const horiz = l === 'S' || l === 'N';
    const borde = { S: z1, N: z0, E: x1, O: x0 }[l];
    const fuera = l === 'S' || l === 'E' ? 1 : -1;
    const largo = horiz ? x1 - x0 : z1 - z0, c = horiz ? (x0 + x1) / 2 : (z0 + z1) / 2;
    const put = (k, yy, off, sl, sy, sp) => {
      if (horiz) caja(k, I, c, yy, borde + fuera * off, sl, sy, sp);
      else caja(k, I, borde + fuera * off, yy, c, sp, sy, sl);
    };
    put('cal', y + 0.15, sal / 2 - 0.05, largo + 2 * sal, 0.3, sal + 0.1);
    put('almagra', y + 0.3 + hp / 2, -0.2, largo, hp, 0.4);
    put('cal', y + 0.3 + hp + 0.07, -0.18, largo + 0.12, 0.14, 0.56);
    if (deco.includes(l)) {
      const m = cara(l, borde), n = Math.max(2, Math.round(largo / 2.7)), paso = largo / n, yc = y + 0.3 + hp / 2;
      for (let i = 0; i < n; i++) {
        const lc = loc(l, (horiz ? x0 : z0) + paso * (i + 0.5));
        if (i % 2 === 0) {
          const g = new THREE.BoxGeometry(0.34, 0.34, 0.06); g.rotateZ(Math.PI / 4); g.translate(lc, yc, 0.03); poner('cal', g, m);
        } else {
          const ww = paso * 0.78, hh = hp * 0.56;
          caja('cal', m, lc, yc + hh / 2, 0.03, ww, 0.08, 0.06); caja('cal', m, lc, yc - hh / 2, 0.03, ww, 0.08, 0.06);
          caja('cal', m, lc - ww / 2, yc, 0.03, 0.08, hh, 0.06); caja('cal', m, lc + ww / 2, yc, 0.03, 0.08, hh, 0.06);
        }
      }
    }
  }
}
function cantonera(cx, cz, dx, dz, y0, y1) {
  let i = 0;
  for (let y = y0; y < y1 - 0.2; y += 0.56, i++) {
    const lx = i % 2 ? 0.55 : 1.0, lz = i % 2 ? 1.0 : 0.55, hh = Math.min(0.5, y1 - y - 0.06);
    caja('cal', I, cx - dx * (lx / 2 - 0.05), y + hh / 2, cz - dz * (lz / 2 - 0.05), lx, hh, lz);
  }
}
function esfera(k, x, y, z, r) { const s = new THREE.SphereGeometry(r, 16, 12); s.translate(x, y, z); poner(k, s); }

// ── El palacio (medidas del Catastro y la ortofoto) ──────────────────────
const MASAS = [
  { id: 'frente', x0: -12.9, x1: 12.9, z0: -7.4, z1: 0, h: 10.6 },
  { id: 'torreO', x0: -20.35, x1: -12.9, z0: -7.4, z1: 0.2, h: 15 },
  { id: 'torreE', x0: 12.9, x1: 20.35, z0: -7.4, z1: 0.2, h: 15 },
  { id: 'cuerpo', x0: -20.35, x1: 20.9, z0: -31, z1: -7.4, h: 10.6 },
  { id: 'alto', x0: -18.1, x1: -8.1, z0: -27, z1: -20.5, h: 12.6 },
];
const PISO = { bajo: 1.75, alto: 6.35 };
const TORRE = 16.625; // centro de cada torre (±)

function palacio() {
  destino = CUBOS.palacio;
  for (const m of MASAS) {
    const w = m.x1 - m.x0, d = m.z1 - m.z0, cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2;
    caja('almagra', I, cx, m.h / 2, cz, w, m.h, d);
    caja('cal', I, cx, 0.55, cz, w + 0.16, 1.1, d + 0.16);
  }
  // Imposta entre plantas
  caja('cal', I, 0, 5.3, 0.06, 25.8, 0.22, 0.14);
  for (const s of [-1, 1]) {
    caja('cal', I, s * TORRE, 5.3, 0.26, 7.45, 0.22, 0.14);
    caja('cal', I, s * 20.36, 5.3, -15.4, 0.14, 0.22, 31.2);
  }
  caja('cal', I, 0.27, 5.3, -31.06, 41.25, 0.22, 0.14);

  // Fachada principal
  const S0 = cara('S', 0), ST = cara('S', 0.2);
  for (const x of [-9.4, -5.0, 5.0, 9.4]) {
    ventana(S0, x, PISO.bajo, 1.3, 2.3, { reja: true });
    ventana(S0, x, PISO.alto, 1.3, 2.5, { fronton: 'triangulo' });
    ojoBuey(S0, x, 0.55);
  }
  for (const s of [-1, 1]) for (const d of [-1.75, 1.75]) {
    ventana(ST, s * TORRE + d, PISO.bajo, 1.2, 2.3, { reja: true });
    ventana(ST, s * TORRE + d, PISO.alto, 1.2, 2.5, { fronton: 'arco' });
  }
  for (const s of [-1, 1]) oculo(ST, s * TORRE, 12.8, 1.0);
  portada(S0);

  for (const s of [-1, 1]) {
    const xe = s * 20.35, xi = s * 12.9, o = s < 0 ? 'O' : 'E', m = cara(o, xe);
    ventana(m, loc(o, -3.6), PISO.bajo, 1.2, 2.3, { reja: true });
    ventana(m, loc(o, -3.6), PISO.alto, 1.2, 2.5, { fronton: 'arco' });
    oculo(m, loc(o, -3.6), 12.8, 1.0);
    cantonera(xe, 0.2, s, 1, 1.1, 15);
    cantonera(xi, 0.2, -s, 1, 1.1, 15);
    remate(Math.min(xe, xi), Math.max(xe, xi), -7.4, 0.2, 15, 'SNEO', 'S' + o);
    piramide(s * TORRE, -3.6, 7.2, 16.0, 3.4);
    for (const [px, pz] of [[xe - s * 0.35, 0], [xi + s * 0.35, 0], [xe - s * 0.35, -7.1], [xi + s * 0.35, -7.1]]) pinaculo(px, 16.25, pz);
    pinaculo(s * TORRE, 19.25, -3.6, 0.8);
    caja('hierro', I, s * TORRE, 21.5, -3.6, 0.05, 1.8, 0.05);
    caja('hierro', I, s * TORRE + 0.35, 22.0, -3.6, 0.7, 0.28, 0.03);
  }

  remate(-12.9, 12.9, -7.4, 0, 10.6, 'S', 'S');
  remate(-20.35, 20.9, -31, -7.4, 10.6, 'NO', 'NO');
  remate(-18.1, -8.1, -27, -20.5, 12.6, 'SNEO');
  const lado = (o, pos, desde, hasta, paso, sin = []) => {
    const m = cara(o, pos), n = Math.floor((hasta - desde) / paso);
    const ini = desde + (hasta - desde - (n - 1) * paso) / 2;
    for (let i = 0; i < n; i++) {
      const w = ini + i * paso;
      if (sin.some((q) => Math.abs(q - w) < paso / 2)) continue;
      ventana(m, loc(o, w), PISO.bajo, 1.2, 2.3, { reja: true });
      ventana(m, loc(o, w), PISO.alto - 0.1, 1.2, 2.4, { fronton: 'cornisa' });
    }
  };
  lado('O', -20.35, -30.5, -8.2, 3.7);
  lado('N', -31, -19.6, 20.4, 3.65, [0.27]);          // fachada del jardín
  // Puerta al jardín, en el eje
  const N0 = cara('N', -31);
  caja('cal', N0, loc('N', 0.27), 1.75, 0.12, 2.3, 3.5, 0.24);
  caja('madera', N0, loc('N', 0.27), 1.55, 0.26, 1.6, 3.0, 0.06);
  ventana(N0, loc('N', 0.27), PISO.alto - 0.1, 1.4, 2.6, { fronton: 'triangulo' });

  // Cubiertas de teja
  tejado('teja', -12.7, 12.7, -7.2, -0.2, 10.9, 2.0);
  tejado('teja', -20.15, 20.7, -30.8, -7.6, 10.9, 3.4);
  tejado('teja', -17.9, -8.3, -26.8, -20.7, 12.9, 2.2);
}

function portada(S0) {
  caja('piedra', S0, 0, 3.05, 0.17, 4.3, 4.3, 0.34);
  for (const sx of [-1.65, 1.65]) {
    caja('piedra', S0, sx, 1.25, 0.62, 0.78, 0.7, 0.78);
    const c = new THREE.CylinderGeometry(0.25, 0.28, 3.6, 18); c.translate(sx, 3.4, 0.62); poner('piedra', c, S0);
    caja('piedra', S0, sx, 5.33, 0.62, 0.78, 0.26, 0.78);
  }
  caja('piedra', S0, 0, 5.6, 0.62, 4.7, 0.34, 1.0);
  const p = new THREE.Shape();
  p.moveTo(-1, 0); p.lineTo(1, 0); p.lineTo(1, 2.55); p.absarc(0, 2.55, 1, 0, Math.PI, false); p.lineTo(-1, 0);
  const g = extruir(p, 0.08, 20); g.translate(0, 0.9, 0.34); poner('madera', g, S0);
  for (let i = 0; i < 3; i++) caja('piedra', S0, 0, 0.15 + i * 0.3, (3 - i) * 0.45, 6.6 - i * 0.8, 0.3, (3 - i) * 0.9);
  caja('piedra', S0, 0, 5.92, 0.85, 4.0, 0.24, 1.7);
  for (let i = 0; i < 11; i++) {
    const b = new THREE.CylinderGeometry(0.06, 0.1, 0.78, 8); b.translate(-1.75 + i * 0.35, 6.43, 1.55); poner('cal', b, S0);
  }
  for (const sx of [-1.9, 1.9]) caja('cal', S0, sx, 6.43, 0.9, 0.16, 0.78, 1.4);
  caja('cal', S0, 0, 6.88, 1.55, 4.0, 0.12, 0.22);
  ventana(S0, 0, 6.1, 1.45, 2.85, { fronton: 'triangulo' });
  const e = new THREE.Shape();
  e.moveTo(-1.25, 0); e.lineTo(1.25, 0); e.lineTo(1.25, 1.35);
  e.quadraticCurveTo(1.3, 2.25, 0, 2.7); e.quadraticCurveTo(-1.3, 2.25, -1.25, 1.35); e.closePath();
  const ge = extruir(e, 0.4, 14); ge.translate(0, 10.55, -0.12); poner('piedra', ge, S0);
  const o = new THREE.TorusGeometry(0.55, 0.1, 8, 28); o.scale(0.85, 1.05, 1); o.translate(0, 11.85, 0.32); poner('cal', o, S0);
  pinaculo(0, 13.15, 0.05, 0.7);
}

// ── Casa consistorial: fachada a la plaza (escalinata, portada, balcón con banderas y reloj) ──
function ayuntamiento(fr) {
  destino = CUBOS.pueblo;
  const L = Math.hypot(fr.x1 - fr.x0, fr.z1 - fr.z0);
  const m = caraLibre((fr.x0 + fr.x1) / 2, (fr.z0 + fr.z1) / 2, fr.nx, fr.nz);
  const H = fr.h, base = 1.55;
  caja('cal', m, 0, base / 2, 0.05, L + 0.1, base, 0.12);                     // zócalo alto encalado
  caja('cal', m, 0, 5.3, 0.07, L, 0.22, 0.14);                                 // imposta
  const paso = L / 7;
  for (let i = 0; i < 7; i++) {
    const x = -L / 2 + paso * (i + 0.5);
    if (i === 3) continue;
    ventana(m, x, 2.25, 1.05, 2.2, { reja: true });
    ventana(m, x, 6.35, 1.05, 2.2, { fronton: 'cornisa' });
    ojoBuey(m, x, 0.8, 0.34);
  }
  // Portada: pilastras de cal y puerta de medio punto
  for (const sx of [-1.35, 1.35]) caja('cal', m, sx, (base + 5.0) / 2, 0.2, 0.5, 5.0 - base, 0.4);
  caja('cal', m, 0, 5.05, 0.25, 3.4, 0.3, 0.5);
  const p = new THREE.Shape();
  p.moveTo(-0.85, 0); p.lineTo(0.85, 0); p.lineTo(0.85, 2.1); p.absarc(0, 2.1, 0.85, 0, Math.PI, false); p.lineTo(-0.85, 0);
  const g = extruir(p, 0.06, 18); g.translate(0, base, 0.04); poner('madera', g, m);
  // Escalinata con barandas
  for (let i = 0; i < 8; i++) caja('piedra', m, 0, 0.1 + i * 0.19, (8 - i) * 0.33 / 2 + 0.05, 4.6, 0.2, (8 - i) * 0.33);
  for (const sx of [-2.4, 2.4]) {
    const b = new THREE.BoxGeometry(0.05, 0.05, 3.1); b.rotateX(-Math.atan2(1.5, 2.7)); b.translate(sx, 2.0, 1.45); poner('hierro', b, m);
    for (let k = 0; k < 4; k++) caja('hierro', m, sx, 0.5 + k * 0.4, 2.6 - k * 0.75, 0.04, 1.0, 0.04);
  }
  // Balcón con banderas
  caja('piedra', m, 0, 5.75, 0.55, 3.2, 0.2, 1.1);
  for (let i = 0; i < 13; i++) caja('hierro', m, -1.5 + i * 0.25, 6.25, 1.05, 0.03, 0.8, 0.03);
  caja('hierro', m, 0, 6.66, 1.05, 3.1, 0.05, 0.05);
  ventana(m, 0, 5.9, 1.3, 2.7, { fronton: 'triangulo' });
  [['bandera1', 'bandera2'], ['bandera3', 'cal'], ['bandera4', 'bandera4']].forEach(([a, b], i) => {
    const x = -0.9 + i * 0.9;
    const asta = new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6); asta.rotateX(0.6); asta.translate(x, 7.4, 1.6); poner('hierro', asta, m);
    caja(a, m, x + 0.38, 8.0, 2.05, 0.75, 0.25, 0.02); caja(b, m, x + 0.38, 7.75, 2.05, 0.75, 0.25, 0.02); caja(a, m, x + 0.38, 7.5, 2.05, 0.75, 0.25, 0.02);
  });
  // Reloj sobre la cornisa
  const sh = new THREE.Shape();
  sh.moveTo(-1.5, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, 0.9); sh.quadraticCurveTo(1.45, 2.0, 0, 2.3); sh.quadraticCurveTo(-1.45, 2.0, -1.5, 0.9); sh.closePath();
  const gc = extruir(sh, 0.35, 14); gc.translate(0, H + 0.2, -0.15); poner('cal', gc, m);
  const esf = new THREE.CircleGeometry(0.72, 32); esf.translate(0, H + 1.35, 0.22); poner('reloj', esf, m);
  const aro = new THREE.TorusGeometry(0.74, 0.07, 8, 32); aro.translate(0, H + 1.35, 0.22); poner('hierro', aro, m);
  caja('hierro', m, 0, H + 1.55, 0.25, 0.05, 0.42, 0.02); caja('hierro', m, 0.16, H + 1.35, 0.25, 0.32, 0.05, 0.02);
  pinaculo(0, H + 2.45, 0.02, 0.6);
}

// ── El pueblo (Catastro) ─────────────────────────────────────────────────
const RED = []; // cajas de las dependencias en almagra (para esconder pines tapados)
function alturaDe(e, pisos) {
  if (e === 'r') return pisos <= 1 ? ROJO.baja : ROJO.baja + (pisos - 1) * ROJO.alta;
  if (e === 'i') return 11.5;
  return pisos <= 0 ? 0 : CASA.baja + (pisos - 1) * CASA.alta;
}
function hash(a) { let h = 2166136261; for (let i = 0; i < a.length; i += 3) h = Math.imul(h ^ a[i], 16777619); return (h >>> 0) / 4294967296; }
const enPlano = (x, z) => x > -23.6 && x < 39.2 && z > -33 && z < 0.5; // lo que tapa el plano de 1783

async function pueblo(datos) {
  const frentes = [];
  let limite = performance.now() + 8;
  for (const ed of datos.edificios) {
    if (performance.now() >= limite) {
      await new Promise((resolver) => setTimeout(resolver, 0));
      limite = performance.now() + 8;
    }
    const pisos = ed.p;
    if (pisos <= 0) continue;
    const planta = ed.a[0];
    let cx = 0, cz = 0;
    for (let i = 0; i < planta.length; i += 2) { cx += planta[i]; cz += planta[i + 1]; }
    cx /= planta.length * 5;
    cz /= planta.length * 5;
    const distancia = Math.hypot(cx, cz);
    const casaMovil = calidadMovil && !ed.ay && ed.e !== 'r' && ed.e !== 'i';
    if (casaMovil && distancia > 250) continue;
    const simplificada = casaMovil && distancia > 145;
    const anillos = ed.a.map((r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 10, r[i + 1] / 10]); return o; });
    const ext = anillos[0];
    const grupo = ed.e === 'r' && enPlano(cx, cz) ? 'palacio' : 'pueblo';
    const H = alturaDe(ed.e, pisos);
    const est = ed.e;
    const [vano, baja, alta, mb, ma] = est === 'r' ? [ROJO.vano, ROJO.baja, ROJO.alta, 'rojoBaja', 'rojoAlta'] : [CASA.vano, CASA.baja, CASA.alta, 'casaBaja', 'casaAlta'];
    let frente = null;
    if (ed.ay) {
      // la fachada a la plaza es la más larga de las que miran hacia ella (hacia +X)
      let mejor = 0;
      const r = ext, s = areaFirmada(r) > 0 ? 1 : -1;
      for (let i = 0; i < r.length; i++) {
        const [x0, z0] = r[i], [x1, z1] = r[(i + 1) % r.length], L = Math.hypot(x1 - x0, z1 - z0);
        const nx = ((z1 - z0) / L) * s, nz = (-(x1 - x0) / L) * s;
        if (ed.c[0][i] === 0 && nx > 0.85 && L > mejor) { mejor = L; frente = { i, x0, z0, x1, z1, nx, nz, h: H }; }
      }
      if (frente) frentes.push(frente);
    }
    anillos.forEach((r, k) => {
      const s = (areaFirmada(r) > 0 ? 1 : -1) * (k > 0 ? -1 : 1);
      for (let i = 0; i < r.length; i++) {
        const cod = ed.c[k][i];
        if (cod < 0) continue;
        const [x0, z0] = r[i], [x1, z1] = r[(i + 1) % r.length];
        const L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 0.05) continue;
        const nx = ((z1 - z0) / L) * s, nz = (-(x1 - x0) / L) * s;
        if (est === 'i') { pared(malla(grupo, 'iglesia'), x0, z0, x1, z1, 0, H, nx, nz); continue; }
        if (cod > 0) { pared(malla(grupo, 'medianera'), x0, z0, x1, z1, Math.min(cod / 10, H), H, nx, nz); continue; }
        if (frente && k === 0 && i === frente.i) { pared(malla(grupo, 'almagra'), x0, z0, x1, z1, 0, H, nx, nz); pretil(grupo, x0, z0, x1, z1, nx, nz, H); continue; }
        if (simplificada || L < 1.6) { pared(malla(grupo, est === 'r' ? 'almagra' : 'casa'), x0, z0, x1, z1, 0, H, nx, nz); continue; }
        pared(malla(grupo, mb), x0, z0, x1, z1, 0, Math.min(baja, H), nx, nz, vano, baja);
        if (H > baja + 0.01) pared(malla(grupo, ma), x0, z0, x1, z1, baja, H, nx, nz, vano, alta);
        if (est === 'r') pretil(grupo, x0, z0, x1, z1, nx, nz, H);
      }
    });
    const azar1 = hash(ed.a[0]);
    if (ed.t) {
      const [tx, tz, tL, tW, tang] = ed.t;
      const alza = est === 'r' ? Math.min(3.2, tW * 0.3) : Math.min(2.6, Math.max(0.9, tW * 0.27));
      const k = est === 'r' ? 'teja' : azar1 < 0.5 ? 'teja' : azar1 < 0.8 ? 'tejaVieja' : 'tejaGris';
      tapa(malla(grupo, 'azotea'), anillos, H);
      tejadoGirado(malla(grupo, k), tx, tz, tL + 0.5, tW + 0.5, (tang * Math.PI) / 180, est === 'r' ? H + 0.3 : H, alza);
    } else {
      const k = est === 'r' || est === 'i' ? 'tejaPlana' : azar1 < 0.45 ? 'tejaPlana' : azar1 < 0.75 ? 'azotea' : 'azoteaClara';
      tapa(malla(grupo, k), anillos, H + (est === 'r' ? 0.3 : 0));
    }
    if (est === 'r') {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of ext) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      RED.push(new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, H + 1.2, z1)));
    }
  }
  for (const fr of frentes) ayuntamiento(fr);
  // Iglesias: la de Santa Marina con su cúpula y su torre
  for (const ig of datos.iglesias || []) {
    if (!/Santa Marina/.test(ig.n)) continue;
    destino = CUBOS.pueblo;
    const [dx, dz] = [45.3, 123.7];
    const tambor = new THREE.CylinderGeometry(4.2, 4.2, 3.2, 8); tambor.translate(dx, 13.1, dz); poner('iglesia', tambor);
    const cupula = new THREE.SphereGeometry(4.3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2); cupula.translate(dx, 14.7, dz); poner('tejaLisa', cupula);
    pinaculo(dx, 18.8, dz, 1.2);
    const [tx, tz] = [17.8, 131.5];
    caja('iglesia', I, tx, 11, tz, 5.2, 22, 5.2);
    caja('piedra', I, tx, 22.3, tz, 5.6, 0.6, 5.6);
    caja('iglesia', I, tx, 24.6, tz, 4.2, 4, 4.2);
    for (const [ax, az] of [[0, 2.12], [0, -2.12], [2.12, 0], [-2.12, 0]]) caja('vidrio', I, tx + ax, 24.6, tz + az, Math.abs(ax) > 0 ? 0.05 : 1.2, 2.2, Math.abs(az) > 0 ? 0.05 : 1.2);
    piramide(tx, tz, 4.6, 26.6, 4.2);
    pinaculo(tx, 30.6, tz, 0.9);
  }
}
function areaFirmada(r) { let a = 0; for (let i = 0; i < r.length; i++) { const [x0, z0] = r[i], [x1, z1] = r[(i + 1) % r.length]; a += x0 * z1 - x1 * z0; } return a / 2; }
// Cornisa y pretil con su friso de cal sobre un lado de una dependencia en almagra
function pretil(grupo, x0, z0, x1, z1, nx, nz, H) {
  const M = malla(grupo, 'pretil');
  pared(M, x0 + nx * 0.02, z0 + nz * 0.02, x1 + nx * 0.02, z1 + nz * 0.02, H + 0.3, H + 1.3, nx, nz, ROJO.vano, 1.3);
  const L = Math.hypot(x1 - x0, z1 - z0);
  const m = caraLibre((x0 + x1) / 2, (z0 + z1) / 2, nx, nz);
  destino = CUBOS[grupo];
  caja('cal', m, 0, H + 0.15, 0.12, L + 0.5, 0.3, 0.5);
  caja('cal', m, 0, H + 1.37, -0.15, L + 0.1, 0.14, 0.5);
}

// ── Jardín: terrazas medidas sobre la ortofoto ───────────────────────────
const JARDIN = {
  muroNO: (z) => -10.4 + ((z + 42.7) / -37.8) * 5.7, // tapia de poniente, en diagonal con la calle
  y1: -1.1, y2: -2.5,
};
function poligonoSuelo(k, pts, y) { // pts [[x,z]...] → losa horizontal
  const M = malla('pueblo', k);
  tapa(M, [pts], y);
}
function jardin() {
  destino = CUBOS.pueblo;
  const { y1, y2 } = JARDIN, xo = JARDIN.muroNO;
  // Suelos de cada terraza
  poligonoSuelo('albero', [[xo(-31.5) + 0.2, -31.5], [33.6, -31.5], [33.6, -45.5], [xo(-45.5), -45.5]], 0.02);
  poligonoSuelo('albero', [[xo(-45.5), -45.5], [33.6, -45.5], [33.6, -53.5], [xo(-53.5), -53.5]], y1);
  poligonoSuelo('albero', [[xo(-53.5), -53.5], [33.6, -53.5], [33.6, -80.3], [xo(-80.3), -80.3]], y2);
  // Muros de contención (cal) y escalera de ladrillo
  caja('cal', I, 11.6, (y1 + 0) / 2, -45.6, 44, -y1, 0.3);
  caja('cal', I, (xo(-53.5) + 8) / 2, (y2 + y1) / 2, -53.6, 8 - xo(-53.5), y1 - y2, 0.3);
  caja('cal', I, (16 + 33.6) / 2, (y2 + y1) / 2, -53.6, 33.6 - 16, y1 - y2, 0.3);
  for (let i = 0; i < 7; i++) caja('ladrillo', I, 12, y2 + 0.1 * (i + 1), -57 + i * 0.5 + 0.25, 8, 0.2 * (i + 1), 0.5);
  // Baranda blanca: pilares con bola y reja entre ellos
  for (let x = -6; x <= 29.6; x += 3.0) {
    caja('cal', I, x, 0.55, -45.5, 0.45, 1.1, 0.45);
    esfera('cal', x, 1.32, -45.5, 0.24);
  }
  caja('hierro', I, 11.8, 0.95, -45.5, 35.6, 0.05, 0.05);
  for (let x = -5.8; x < 29.4; x += 0.22) caja('hierro', I, x, 0.5, -45.5, 0.025, 0.9, 0.025);
  // Tapias del jardín
  const tapia = (xa, za, xb, zb, y0) => {
    const L = Math.hypot(xb - xa, zb - za), g = new THREE.BoxGeometry(L, 1.8 - y0, 0.45);
    g.rotateY(-Math.atan2(zb - za, xb - xa)); g.translate((xa + xb) / 2, (1.8 + y0) / 2, (za + zb) / 2); poner('cal', g);
  };
  tapia(xo(-80.3), -80.5, 33.8, -80.5, y2);
  tapia(33.8, -80.5, 33.8, -53.5, y2); tapia(33.8, -53.5, 33.8, -45.5, y1); tapia(33.8, -45.5, 33.8, -31.4, 0);
  tapia(xo(-80.3) - 0.2, -80.3, xo(-53.5) - 0.2, -53.5, y2); tapia(xo(-53.5) - 0.2, -53.5, xo(-45.5) - 0.2, -45.5, y1); tapia(xo(-45.5) - 0.2, -45.5, xo(-31.5) - 0.2, -31.4, 0);

  // Jardín grande: cuatro cuadros con naranjos y la fuente redonda en el centro
  for (const [x0, x1] of [[-3.5, 10.2], [16.8, 31]]) for (const [z0, z1] of [[-79.3, -72.5], [-66.6, -60.3]]) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    caja('cesped', I, cx, y2 + 0.08, cz, w, 0.12, d);
    caja('seto', I, cx, y2 + 0.35, z0, w, 0.5, 0.4); caja('seto', I, cx, y2 + 0.35, z1, w, 0.5, 0.4);
    caja('seto', I, x0, y2 + 0.35, cz, 0.4, 0.5, d); caja('seto', I, x1, y2 + 0.35, cz, 0.4, 0.5, d);
    for (const [ax, az] of [[x0 + 2.2, z0 + 1.8], [x1 - 2.2, z0 + 1.8], [x0 + 2.2, z1 - 1.8], [x1 - 2.2, z1 - 1.8], [cx, cz]]) ARBOLES.push({ x: ax, y: y2, z: az, t: 'naranjo', s: 0.85 + azar() * 0.3 });
  }
  fuente(13.5, -68.8, y2, 3.0);
  // Terraza intermedia: dos arriates largos y dos hileras de árboles
  for (const [x0, x1] of [[-6, 9.2], [14.8, 31.2]]) {
    caja('tierra', I, (x0 + x1) / 2, y1 + 0.1, -53.9 + 2.25, x1 - x0, 0.16, 4.2);
    caja('seto', I, (x0 + x1) / 2, y1 + 0.3, -51.4, x1 - x0, 0.5, 0.45);
    for (let x = x0 + 2.6; x < x1 - 1; x += 4.7) ARBOLES.push({ x, y: y1, z: -48.6, t: 'copa', s: 0.62 });
  }
  // Parterres junto al palacio con la fuente de ladrillo y las palmeras
  for (const [x0, x1] of [[-10.2, 6.2], [14.4, 33]]) {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    for (const [za, zb] of [[-44.2, -38.6], [-37.8, -32.8]]) {
      const cz = (za + zb) / 2, d = zb - za;
      caja('cesped', I, cx, 0.08, cz, w, 0.1, d);
      caja('seto', I, cx, 0.32, za, w, 0.45, 0.35); caja('seto', I, cx, 0.32, zb, w, 0.45, 0.35);
      caja('seto', I, x0, 0.32, cz, 0.35, 0.45, d); caja('seto', I, x1, 0.32, cz, 0.35, 0.45, d);
      caja('seto', I, cx, 0.32, cz, w * 0.6, 0.45, 0.35); caja('seto', I, cx, 0.32, cz, 0.35, 0.45, d * 0.6);
    }
  }
  fuente(10.3, -37.4, 0, 3.0);
  palmera(-7.6, -38.4, 0); palmera(27.4, -37.0, 0); palmera(40, -36.3, 0);
}
function fuente(x, z, y, r) {
  const pil = new THREE.CylinderGeometry(r, r + 0.1, 0.6, 40); pil.translate(x, y + 0.3, z); poner('ladrillo', pil);
  const ag = new THREE.CylinderGeometry(r - 0.35, r - 0.35, 0.1, 40); ag.translate(x, y + 0.52, z); poner('agua', ag);
  const taza = new THREE.CylinderGeometry(r * 0.45, r * 0.5, 0.9, 32); taza.translate(x, y + 0.75, z); poner('cal', taza);
  const ag2 = new THREE.CylinderGeometry(r * 0.4, r * 0.4, 0.06, 32); ag2.translate(x, y + 1.21, z); poner('agua', ag2);
  const tubo = new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6); tubo.translate(x, y + 1.6, z); poner('hierro', tubo);
}
function palmera(x, z, y = 0) {
  const alto = 9 + azar() * 1.5;
  const t = new THREE.CylinderGeometry(0.2, 0.3, alto, 8); t.translate(x, y + alto / 2, z); poner('tronco', t);
  for (let i = 0; i < 9; i++) {
    const h = new THREE.ConeGeometry(0.32, 3.4, 4);
    h.scale(1, 1, 0.25); h.translate(0, 1.7, 0); h.rotateZ(-1.95); h.rotateY((i / 9) * Math.PI * 2); h.translate(x, y + alto, z);
    poner('palma', h);
  }
}

// ── Plaza de Armas y suelo ───────────────────────────────────────────────
const PLAZA = [[-27.6, -3], [-20.35, -3], [-20.35, 0.2], [21, 0.2], [21, 6.9], [19, 6.9], [19, 30.6], [3.9, 30.6], [3.0, 32.2], [-27.6, 32.2]];
function plaza() {
  destino = CUBOS.pueblo;
  poligonoSuelo('adoquin', PLAZA, 0.03);
  const mos = new THREE.CircleGeometry(4.6, 48); mos.rotateX(-Math.PI / 2); mos.translate(-4.2, 0.045, 16.2); poner('mosaico', mos);
  // Acera de losas al pie del palacio
  caja('losa', I, 0.3, 0.05, 1.3, 41.3, 0.1, 2.6);
  // Bolas de piedra sobre pedestal en las esquinas
  for (const [x, z] of [[-23.4, 3.2], [23.8, 3.2], [-24.6, 29.4], [16.2, 28.6]]) {
    caja('esfera', I, x, 0.45, z, 0.9, 0.9, 0.9);
    esfera('esfera', x, 1.45, z, 0.55);
  }
}

// Árboles (instanciados): parques de OSM, jardín y alrededores
const ARBOLES = [];
function puntoEn(pt, poly) {
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > pt[1]) !== (zj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - zi)) / (zj - zi) + xi) dentro = !dentro;
  }
  return dentro;
}
function parques(datos) {
  for (const p of datos.parques || []) {
    const poly = []; for (let i = 0; i < p.a.length; i += 2) poly.push([p.a[i] / 10, p.a[i + 1] / 10]);
    poligonoSuelo('parque', poly, 0.025);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const paso = /Rosalina/.test(p.n) ? 7 : 9;
    for (let x = x0 + 2; x < x1; x += paso) for (let z = z0 + 2; z < z1; z += paso) {
      const px = x + (azar() - 0.5) * paso * 0.7, pz = z + (azar() - 0.5) * paso * 0.7;
      if (puntoEn([px, pz], poly)) ARBOLES.push({ x: px, y: 0, z: pz, t: azar() < 0.15 ? 'cipres' : 'copa', s: 0.8 + azar() * 0.6 });
    }
  }
}
function arboles(grupo) {
  const tipos = {
    copa: { g: new THREE.IcosahedronGeometry(2.6, 1), m: MAT.copa, y: 4.6 },
    naranjo: { g: new THREE.IcosahedronGeometry(1.5, 1), m: MAT.naranjo, y: 2.0 },
    cipres: { g: new THREE.ConeGeometry(1.2, 9, 8), m: MAT.cipres, y: 5.2 },
  };
  const tronco = new THREE.CylinderGeometry(0.16, 0.22, 1, 6);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3();
  for (const [t, d] of Object.entries(tipos)) {
    const lista = ARBOLES.filter((a) => a.t === t);
    if (!lista.length) continue;
    const copas = new THREE.InstancedMesh(d.g, d.m, lista.length);
    const tr = new THREE.InstancedMesh(tronco, MAT.tronco, lista.length);
    lista.forEach((a, i) => {
      copas.setMatrixAt(i, mt.compose(new THREE.Vector3(a.x, a.y + d.y * a.s, a.z), q, e.set(a.s, a.s * (t === 'copa' ? 0.85 : 1), a.s)));
      tr.setMatrixAt(i, mt.compose(new THREE.Vector3(a.x, a.y + d.y * a.s * 0.45, a.z), q, e.set(a.s, d.y * a.s * 0.9, a.s)));
    });
    for (const m of [copas, tr]) { m.castShadow = true; m.receiveShadow = true; grupo.add(m); }
  }
}

// ── Construcción de mallas ───────────────────────────────────────────────
function mallas(nombre) {
  const grupo = new THREE.Group();
  const lista = { ...CUBOS[nombre] };
  for (const [k, M] of Object.entries(MALLAS[nombre])) (lista[k] ||= []).push(M.geometria());
  for (const [k, geos] of Object.entries(lista)) {
    const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    const mesh = new THREE.Mesh(g, MAT[k]);
    mesh.castShadow = !['agua', 'albero', 'cesped', 'vidrio', 'adoquin', 'mosaico', 'parque', 'suelo', 'losa', 'tierra'].includes(k);
    mesh.receiveShadow = true;
    grupo.add(mesh);
  }
  CUBOS[nombre] = {};
  MALLAS[nombre] = {};
  return grupo;
}

palacio();
jardin();
plaza();
const edificio = mallas('palacio');
const entornoG = mallas('pueblo');
arboles(entornoG);
ARBOLES.length = 0;
scene.add(edificio, entornoG);

async function cargarPueblo() {
  const datos = await fetch('datos/pueblo.json')
    .then((r) => r.ok ? r.json() : null)
    .catch(() => null);
  if (!datos) return;
  await pueblo(datos);
  parques(datos);
  edificio.add(mallas('palacio'));
  const entorno = mallas('pueblo');
  arboles(entorno);
  ARBOLES.length = 0;
  entornoG.add(entorno);
  CAJAS.push(...RED);
  solicitarRender();
}

// Suelo de calles, con el hueco del jardín (que va más bajo)
{
  const s = new THREE.Shape([new THREE.Vector2(-800, -800), new THREE.Vector2(800, -800), new THREE.Vector2(800, 800), new THREE.Vector2(-800, 800)]);
  const xo = JARDIN.muroNO;
  s.holes.push(new THREE.Path([[xo(-45.5), -45.5], [33.8, -45.5], [33.8, -80.5], [xo(-80.5), -80.5]].map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  const suelo = new THREE.Mesh(g, MAT.suelo);
  suelo.receiveShadow = true;
  scene.add(suelo);
}

// ── Vista «Plano de 1783»: palacio en tinta translúcida, plano en el suelo y estancias resaltadas ──
const fantasma = new THREE.Group();
fantasma.visible = false;
scene.add(fantasma);
{
  const relleno = new THREE.MeshStandardMaterial({ color: 0xf1e9d7, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const tinta = new THREE.LineBasicMaterial({ color: 0x4f3426, transparent: true, opacity: 0.55 });
  const masa = (x0, x1, z0, z1, h) => {
    const g = new THREE.BoxGeometry(x1 - x0, h, z1 - z0); g.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    fantasma.add(new THREE.Mesh(g, relleno), new THREE.LineSegments(new THREE.EdgesGeometry(g), tinta));
  };
  for (const m of MASAS) masa(m.x0, m.x1, m.z0, m.z1, m.h + 1.25);
  for (const m of MASAS) {
    const pts = [[m.x0, m.z0], [m.x1, m.z0], [m.x1, m.z1], [m.x0, m.z1], [m.x0, m.z0]].map(([x, z]) => new THREE.Vector3(x, 5.3, z));
    fantasma.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x4f3426, transparent: true, opacity: 0.25 })));
  }
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(759 * ESC, 427 * ESC), new THREE.MeshBasicMaterial({ map: texPlano, toneMapped: false }));
  plano.rotation.x = -Math.PI / 2;
  plano.position.set(pxX(759 / 2), 0.07, pxZ(427 / 2));
  fantasma.add(plano);
}
for (const s of SECCIONES) {
  if (!s.caja) continue;
  const { x0, x1, z0, z1 } = s.caja, alto = 4.4;
  const g = new THREE.BoxGeometry(x1 - x0, alto, z1 - z0); g.translate((x0 + x1) / 2, alto / 2 + 0.08, (z0 + z1) / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a3026, emissive: 0x8c2a22, emissiveIntensity: 0.25, transparent: true, opacity: 0.12, depthWrite: false });
  const lin = new THREE.LineBasicMaterial({ color: 0x8c2a22, transparent: true, opacity: 0.45 });
  s.volumen = new THREE.Group();
  s.volumen.add(new THREE.Mesh(g, mat), new THREE.LineSegments(new THREE.EdgesGeometry(g), lin));
  s.mat = mat; s.lin = lin;
  fantasma.add(s.volumen);
}

// ── Pines, índice y ficha ────────────────────────────────────────────────
const estado = { i: -1, modo: 'exterior' };
const indice = document.getElementById('indice');
const ficha = document.getElementById('ficha');
SECCIONES.forEach((s, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pin';
  b.innerHTML = `${i + 1}<span class="nombre">${s.titulo}</span>`;
  b.setAttribute('aria-label', `${i + 1}. ${s.titulo}`);
  b.addEventListener('click', (e) => { e.stopPropagation(); ir(i); });
  s.etiqueta = new CSS2DObject(b);
  s.boton = b;
  scene.add(s.etiqueta);
  const li = document.createElement('li');
  const bi = document.createElement('button');
  bi.type = 'button';
  bi.innerHTML = `<b>${i + 1}</b>${s.titulo.replace(/^(La|El|Las|Los) /, '').replace(/^./, (c) => c.toUpperCase())}`;
  bi.addEventListener('click', () => ir(i));
  s.item = bi;
  li.appendChild(bi); indice.appendChild(li);
});
function colocarPines() {
  for (const s of SECCIONES) {
    if (s.pin) s.etiqueta.position.set(...s.pin);
    else s.etiqueta.position.set(s.centro.x, estado.modo === 'plano' ? 5.4 : (s.id === 'capilla' ? 21.5 : 15.2), s.centro.z);
  }
}

function fichaInicio() {
  ficha.classList.remove('ficha-estancia', 'desplegada');
  ficha.innerHTML = `
    <h1>Palacio Ducal de Fernán Núñez</h1>
    <p>El VI conde de Fernán Núñez lo proyectó en 1783 haciendo él mismo de arquitecto. Gira la maqueta, acércate y toca los números para ver qué hay en cada parte.</p>
    <p class="solo-ancho">Alrededor está el pueblo tal como lo recoge el Catastro, cada casa con su planta y su altura. Con la vista <i>Plano de 1783</i> el palacio se vuelve transparente y aparece en el suelo el plano original.</p>
    <p class="ficha-cifras"><strong>2.713,52 m²</strong> · Conjunto Histórico-Artístico desde <strong>1983</strong></p>
    <div class="acciones"><button type="button" class="boton" data-ir="0">Empezar el recorrido</button><a class="boton sec" href="#reservas">Reservar visita</a></div>
    <p class="discreto">Propuesta de <a href="https://cgafinanz.es/">CGA Finanz</a> para el Ayuntamiento de Fernán Núñez.</p>`;
}
function fichaSeccion(i) {
  const s = SECCIONES[i];
  ficha.classList.add('ficha-estancia');
  ficha.innerHTML = `
    <div class="ficha-asa" aria-hidden="true"></div>
    <div class="ficha-cab">
      <div>
        <p class="paso">${i + 1} de ${SECCIONES.length}</p>
        <h2 class="ficha-titulo">${s.titulo}</h2>
        <h2 class="ficha-titulo-movil"><button type="button" class="ficha-pulsador" aria-expanded="false" aria-controls="ficha-cuerpo">${s.titulo}</button></h2>
      </div>
      <button type="button" class="ficha-cerrar" aria-label="Cerrar ficha y volver a la vista libre" data-cerrar>×</button>
    </div>
    <div class="ficha-cuerpo" id="ficha-cuerpo">
      ${s.texto.map((t) => `<p>${t}</p>`).join('')}
      ${s.plano ? `<p class="nota">En el plano de 1783 ${s.plano.includes(' ') ? 'son los números' : 'es el número'} ${s.plano}.</p>` : ''}
    </div>
    <div class="acciones">
      <button type="button" class="boton sec" data-paso="-1" data-ir="${i - 1}" aria-label="Anterior" ${i === 0 ? 'disabled' : ''}><span class="ficha-texto-nav">Anterior</span><span class="ficha-flecha" aria-hidden="true">‹</span></button>
      <button type="button" class="boton" data-paso="1" data-ir="${i + 1}" aria-label="Siguiente" ${i === SECCIONES.length - 1 ? 'disabled' : ''}><span class="ficha-texto-nav">Siguiente</span><span class="ficha-flecha" aria-hidden="true">›</span></button>
    </div>
    <p class="discreto ficha-volver"><button type="button" class="volver" data-inicio>Ver el palacio entero</button></p>`;
}

function desplegarFicha(abierta) {
  ficha.classList.toggle('desplegada', abierta);
  ficha.querySelector('.ficha-pulsador').setAttribute('aria-expanded', String(abierta));
  if (!abierta) ficha.querySelector('.ficha-cuerpo').scrollTop = 0;
}

ficha.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.matches('.ficha-pulsador')) desplegarFicha(!ficha.classList.contains('desplegada'));
  if (b.hasAttribute('data-inicio')) inicio();
  if (b.hasAttribute('data-cerrar')) {
    const salida = SECCIONES[estado.i].item;
    inicio(true);
    salida.focus({ preventScroll: true });
  }
  if (b.hasAttribute('data-ir')) {
    const abierta = ficha.classList.contains('desplegada');
    ir(+b.dataset.ir);
    desplegarFicha(abierta);
    const siguiente = ficha.querySelector(`[data-paso="${b.dataset.paso}"]:not(:disabled)`)
      || ficha.querySelector('.acciones [data-ir]:not(:disabled)');
    siguiente?.focus({ preventScroll: true });
  }
});

let arrastreFicha;
ficha.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || !e.target.matches('.ficha-asa')) return;
  arrastreFicha = { id: e.pointerId, y: e.clientY };
  e.target.setPointerCapture(e.pointerId);
});
ficha.addEventListener('pointermove', (e) => {
  if (arrastreFicha?.id !== e.pointerId || Math.abs(e.clientY - arrastreFicha.y) < 24) return;
  desplegarFicha(e.clientY < arrastreFicha.y);
  arrastreFicha = null;
});
ficha.addEventListener('lostpointercapture', (e) => {
  if (arrastreFicha?.id === e.pointerId) arrastreFicha = null;
});
document.querySelectorAll('.marca[data-inicio]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); inicio(); window.scrollTo(0, 0); }));

function ponerModo(m) {
  estado.modo = m;
  document.body.dataset.modo = m;
  edificio.visible = m === 'exterior';
  fantasma.visible = m === 'plano';
  scene.fog.color.set(NIEBLA[m]);
  document.querySelectorAll('.modo button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
  for (const s of SECCIONES) s.boton.classList.toggle('otro-modo', s.modo !== m);
  colocarPines();
  solicitarRender();
}
document.querySelectorAll('.modo button').forEach((b) => b.addEventListener('click', () => {
  ponerModo(b.dataset.modo);
  window.scrollTo(0, 0);
}));

function resaltar() {
  for (const [j, s] of SECCIONES.entries()) {
    const activa = j === estado.i;
    s.boton.setAttribute('aria-current', String(activa));
    s.item.setAttribute('aria-current', String(activa));
    if (s.mat) { s.mat.opacity = activa ? 0.5 : 0.1; s.mat.emissiveIntensity = activa ? 0.55 : 0.2; s.lin.opacity = activa ? 1 : 0.35; }
  }
  css.domElement.classList.toggle('atenuar', estado.i >= 0);
  if (estado.i >= 0 && esMovil()) {
    const tira = indice.getBoundingClientRect();
    const item = SECCIONES[estado.i].item.getBoundingClientRect();
    indice.scrollBy({ left: item.left - tira.left + (item.width - tira.width) / 2, behavior: REDUCIDO ? 'auto' : 'smooth' });
  }
}

function vistaInicial() {
  return esMovil()
    ? { pos: new THREE.Vector3(62, 120, 150), obj: new THREE.Vector3(-2, 0, -14) }
    : { pos: new THREE.Vector3(78, 78, 118), obj: new THREE.Vector3(-2, 0, -12) };
}
function vistaDe(s) {
  const movil = esMovil();
  if (s.vista) {
    const obj = new THREE.Vector3(...s.vista.obj);
    const lejos = new THREE.Vector3(...s.vista.pos).sub(obj).multiplyScalar(movil ? 1.6 : 1);
    return { pos: obj.clone().add(lejos), obj };
  }
  const obj = s.centro.clone().lerp(new THREE.Vector3(0, 0, -15), movil ? 0 : 0.45).setY(1.5);
  return { pos: obj.clone().add(new THREE.Vector3(10, 50, 40).multiplyScalar(movil ? 1.3 : 1)), obj };
}
function ir(i) {
  if (i < 0 || i >= SECCIONES.length) return;
  estado.i = i;
  const s = SECCIONES[i];
  if (s.modo !== estado.modo) ponerModo(s.modo);
  resaltar();
  ficha.classList.remove('desplegada');
  fichaSeccion(i);
  const v = vistaDe(s);
  volar(v.pos, v.obj);
  history.replaceState(null, '', '#' + s.id);
  ocultarAyuda();
}
function inicio(libre = false) {
  estado.i = -1;
  resaltar();
  if (libre) {
    ficha.classList.remove('ficha-estancia', 'desplegada');
    ficha.replaceChildren();
    ponerModo('exterior');
  } else fichaInicio();
  const v = vistaInicial();
  volar(v.pos, v.obj);
  history.replaceState(null, '', location.pathname + location.search);
}
addEventListener('keydown', (e) => {
  if (e.target instanceof Element && e.target.closest('main, footer')) return;
  if (e.key === 'ArrowRight' && estado.i < SECCIONES.length - 1) ir(estado.i + 1);
  if (e.key === 'ArrowLeft' && estado.i > 0) ir(estado.i - 1);
  if (e.key === 'Escape' && estado.i >= 0) inicio();
});

// ── Cámara: vuelos suaves ────────────────────────────────────────────────
let vuelo = null;
let fotograma = null;
let enPantalla = true;

function solicitarRender() {
  if (fotograma === null && enPantalla && !document.hidden) fotograma = requestAnimationFrame(dibujar);
}

function pausarOReanudar() {
  if (enPantalla && !document.hidden) solicitarRender();
  else if (fotograma !== null) {
    cancelAnimationFrame(fotograma);
    fotograma = null;
  }
}

function volar(pos, obj, dur = 1700) {
  solicitarRender();
  if (REDUCIDO) { camera.position.copy(pos); controls.target.copy(obj); vuelo = null; return; }
  const p0 = camera.position.clone(), o0 = controls.target.clone(), t0 = performance.now();
  vuelo = (t) => {
    let k = Math.min(1, (t - t0) / dur);
    k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(p0, pos, k);
    controls.target.lerpVectors(o0, obj, k);
    if (k >= 1) vuelo = null;
  };
}
controls.addEventListener('start', () => { vuelo = null; ocultarAyuda(); });
controls.addEventListener('change', () => {
  const t = controls.target;
  t.x = THREE.MathUtils.clamp(t.x, -180, 180); t.z = THREE.MathUtils.clamp(t.z, -180, 180); t.y = THREE.MathUtils.clamp(t.y, -3, 16);
  solicitarRender();
});
const ayuda = document.getElementById('ayuda');
const mensajeTactil = 'Usa dos dedos para mover la maqueta';
let aviso;
let inicioToque;
if (calidadMovil) ayuda.classList.add('oculta');

function ocultarAyuda() {
  clearTimeout(aviso);
  ayuda.classList.add('oculta');
}

cont.addEventListener('touchstart', (e) => {
  const dedo = e.touches[0];
  inicioToque = e.touches.length === 1 ? { x: dedo.clientX, y: dedo.clientY } : null;
}, { passive: true });
cont.addEventListener('touchmove', (e) => {
  if (!inicioToque || e.touches.length !== 1) return;
  const dedo = e.touches[0];
  if (Math.hypot(dedo.clientX - inicioToque.x, dedo.clientY - inicioToque.y) < 8) return;
  inicioToque = null;
  ayuda.textContent = mensajeTactil;
  ayuda.classList.add('ayuda-tactil');
  ayuda.classList.remove('oculta');
  clearTimeout(aviso);
  aviso = setTimeout(ocultarAyuda, 2200);
}, { passive: true });

// ── Tamaño: el centro de la vista se desplaza para que la ficha no tape el palacio ──
let anchoRender = 0, altoRender = 0;
function ajustar() {
  const w = cont.clientWidth, h = cont.clientHeight;
  if (!w || !h) return;
  if (anchoRender !== w || altoRender !== h) {
    anchoRender = w;
    altoRender = h;
    renderer.setSize(w, h);
    css.setSize(w, h);
  }
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 50 : 36;
  const r = ficha.getBoundingClientRect();
  if (esMovil()) camera.setViewOffset(w, h, 0, 36, w, h);
  else camera.setViewOffset(w, h, r.width ? Math.round((r.width + 24) / 2) : 0, 0, w, h);
  solicitarRender();
}
const tamano = new ResizeObserver(ajustar);
tamano.observe(cont);
tamano.observe(ficha);
new IntersectionObserver(([entrada]) => {
  enPantalla = entrada.isIntersecting;
  pausarOReanudar();
}).observe(cont);
document.addEventListener('visibilitychange', pausarOReanudar);

// ── Arranque ─────────────────────────────────────────────────────────────
fichaInicio();
ponerModo(new URLSearchParams(location.search).get('modo') === 'plano' ? 'plano' : 'exterior');
const v0 = vistaInicial();
camera.position.copy(v0.pos);
if (!calidadMovil) camera.position.sub(v0.obj).multiplyScalar(1.6).add(v0.obj);
controls.target.copy(v0.obj);
ajustar();
const desdeHash = SECCIONES.findIndex((s) => '#' + s.id === location.hash);
if (desdeHash >= 0) { camera.position.copy(v0.pos); ir(desdeHash); }
else if (!calidadMovil) volar(v0.pos, v0.obj, 2800);

// Los números que quedan detrás de un edificio se esconden (en la vista exterior).
const CAJAS = MASAS.map((m) => new THREE.Box3(new THREE.Vector3(m.x0, 0, m.z0), new THREE.Vector3(m.x1, m.h + 1.2, m.z1)));
const rayo = new THREE.Ray(), choque = new THREE.Vector3();
function tapados() {
  for (const s of SECCIONES) {
    let tapado = false;
    if (estado.modo === 'exterior') {
      const p = s.etiqueta.position;
      rayo.origin.copy(camera.position);
      rayo.direction.copy(p).sub(camera.position);
      const dist = rayo.direction.length();
      rayo.direction.normalize();
      for (const c of CAJAS) if (!c.containsPoint(p) && rayo.intersectBox(c, choque) && choque.distanceTo(camera.position) < dist - 0.5) { tapado = true; break; }
    }
    if (s.tapado !== tapado) { s.tapado = tapado; s.boton.classList.toggle('tapado', tapado); }
  }
}

let primera = true;
function dibujar(t) {
  fotograma = null;
  if (!enPantalla || document.hidden) return;
  if (vuelo) vuelo(t);
  controls.update();
  tapados();
  renderer.render(scene, camera);
  css.render(scene, camera);
  if (vuelo) solicitarRender();
  if (primera) {
    primera = false;
    document.getElementById('carga').classList.add('lista');
    // Deja que se presente la primera imagen antes de pedir el Catastro.
    requestAnimationFrame(() => setTimeout(cargarPueblo, 0));
  }
}
