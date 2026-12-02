/* ─────────────────────────────────────────────────────────────────────────
   TARIFAS DE APLOMO — todo lo que usa el presupuestador sale de aquí.
   ⚠ PRECIOS Y DATOS DE EJEMPLO (orientativos, mercado de Córdoba 2026).
   Para cambiarlos: entra en panel.html → «Tarifas», ajusta y pulsa
   «Descargar tarifas.js»; sustituye este archivo por el descargado.
   Precios SIN IVA. Unidades: m2 (metro cuadrado), ml (metro lineal), ud.
   ───────────────────────────────────────────────────────────────────────── */
window.APLOMO_TARIFAS = {
  version: '2026-12-01',

  negocio: {
    marca: 'APLOMO',
    descriptor: 'Pladur · Techos · Aislamiento',
    titular: 'Nombre Apellido',          // EJEMPLO
    nif: '00000000X',                    // EJEMPLO
    telefono: '600 000 000',             // EJEMPLO
    whatsapp: '34600000000',             // EJEMPLO (con prefijo 34, sin +)
    email: 'hola@aplomopladur.es',       // EJEMPLO
    base: 'Fernán Núñez',                // EJEMPLO: pueblo desde el que se sale
    zona: 'Fernán Núñez y toda la Campiña de Córdoba',
    horario: 'Lunes a viernes, 8:00 a 18:00',
    pin: '1234'                          // PIN de demo del panel
  },

  /* placas: número de placas por m² de superficie (tabique simple = 1 por cara × 2 caras)
     caras: superficie que se pinta por m² medido.  rend: m² (o ml/ud) que se hacen en un día. */
  trabajos: [
    { id: 'tabique', nombre: 'Tabique', titulo: 'Tabique divisorio', unidad: 'm2', medida: 'pared',
      precio: 34, placas: 2, caras: 2, placa: true, lana: true, pintura: true, altura: true, rend: 18,
      desc: 'Separar una habitación, hacer un vestidor o cerrar un hueco.',
      tecnica: 'Tabique de placa de yeso laminado: canales y montantes de acero galvanizado de 48 mm cada 60 cm y una placa de 12,5 mm {placa} por cara' },
    { id: 'tabique2', nombre: 'Tabique reforzado', titulo: 'Tabique reforzado (doble placa)', unidad: 'm2', medida: 'pared',
      precio: 46, placas: 4, caras: 2, placa: true, lana: true, pintura: true, altura: true, rend: 13,
      desc: 'Más firme y más aislante. Para colgar muebles o separar dormitorios.',
      tecnica: 'Tabique reforzado de placa de yeso laminado: estructura de 48 mm cada 40 cm y dos placas de 12,5 mm {placa} por cara, juntas contrapeadas' },
    { id: 'trasdosado', nombre: 'Trasdosado', titulo: 'Trasdosado de pared', unidad: 'm2', medida: 'pared',
      precio: 25, placas: 1, caras: 1, placa: true, lana: true, pintura: true, altura: true, rend: 22,
      desc: 'Forrar una pared vieja, con grietas o desplomada, y dejarla nueva.',
      tecnica: 'Trasdosado autoportante: canales y montantes de 48 mm separados de la pared existente y una placa de 12,5 mm {placa}' },
    { id: 'acustico', nombre: 'Aislar del vecino', titulo: 'Trasdosado acústico (pared con el vecino)', unidad: 'm2', medida: 'pared',
      precio: 41, placas: 2, caras: 1, placa: false, lana: false, pintura: true, altura: true, rend: 14,
      desc: '¿Oyes la tele del vecino? Pared aislada sobre la que ya tienes.',
      tecnica: 'Trasdosado acústico: banda elástica perimetral, estructura independiente de 48 mm, lana mineral de 45 mm y dos placas de 12,5 mm (una de ellas acústica)' },
    { id: 'techo', nombre: 'Techo', titulo: 'Techo continuo', unidad: 'm2', medida: 'techo',
      precio: 29, placas: 1, caras: 1, placa: true, lana: true, pintura: true, altura: true, rend: 20,
      desc: 'Bajar el techo, esconder tubos o cables, o tapar uno en mal estado.',
      tecnica: 'Falso techo continuo: maestras de acero galvanizado suspendidas con varilla y anclaje cada 1 m, y placa de 12,5 mm {placa}' },
    { id: 'registrable', nombre: 'Techo registrable', titulo: 'Techo registrable 60×60', unidad: 'm2', medida: 'techo',
      precio: 24, placas: 0, caras: 0, placa: false, lana: true, pintura: false, altura: true, rend: 30,
      desc: 'Placas que se levantan. Locales, oficinas y baños con registros.',
      tecnica: 'Techo registrable con perfilería vista blanca de 24 mm y placas desmontables de 60×60 cm' },
    { id: 'foseado', nombre: 'Foseado LED', titulo: 'Foseado o cortinero para luz LED', unidad: 'ml', medida: 'lineal',
      precio: 38, placas: 0, caras: 0.6, placa: false, lana: false, pintura: true, altura: false, rend: 10,
      desc: 'El hueco en el techo para la tira LED o para esconder la cortina.',
      tecnica: 'Foseado perimetral de placa de yeso laminado con perfil angular, preparado para tira LED, cantos con guardavivos' },
    { id: 'cajeado', nombre: 'Cajeado', titulo: 'Cajeado de bajantes, vigas o pilares', unidad: 'ml', medida: 'lineal',
      precio: 32, placas: 0, caras: 0.8, placa: false, lana: true, pintura: true, altura: false, rend: 10,
      desc: 'Tapar tuberías, bajantes, vigas o pilares que se ven feos.',
      tecnica: 'Cajeado en placa de yeso laminado sobre perfilería de acero galvanizado, esquinas con guardavivos' },
    { id: 'hornacina', nombre: 'Hornacina', titulo: 'Hornacina o estantería empotrada', unidad: 'ud', medida: 'unidades',
      precio: 170, placas: 0, caras: 0, placa: false, lana: false, pintura: false, altura: false, rend: 2,
      desc: 'Un hueco en la pared para baldas, el baño o la entrada.',
      tecnica: 'Hornacina empotrada en tabique de placa de yeso laminado, con refuerzo interior y cantos con guardavivos (hasta 1 m de ancho)' },
    { id: 'mueble', nombre: 'Mueble de TV', titulo: 'Mueble de TV de pladur', unidad: 'ud', medida: 'unidades',
      precio: 520, placas: 0, caras: 0, placa: false, lana: false, pintura: false, altura: false, rend: 0.4,
      desc: 'Con huecos, luz LED y los cables escondidos. Hasta 3 m de ancho.',
      tecnica: 'Mueble de TV en placa de yeso laminado (hasta 3 m) con estructura reforzada para soporte, huecos, foseado para LED y pasos de cable' },
    { id: 'corredera', nombre: 'Puerta corredera', titulo: 'Armazón de puerta corredera empotrada', unidad: 'ud', medida: 'unidades',
      precio: 240, placas: 0, caras: 0, placa: false, lana: false, pintura: false, altura: false, rend: 2,
      desc: 'La puerta se mete dentro de la pared. La hoja de la puerta va aparte.',
      tecnica: 'Colocación de armazón metálico para puerta corredera empotrada (casoneto) integrado en tabique de placa de yeso laminado' },
    { id: 'reparacion', nombre: 'Reparación', titulo: 'Reparación de golpe, agujero o grieta', unidad: 'ud', medida: 'unidades',
      precio: 85, placas: 0, caras: 0, placa: false, lana: false, pintura: false, altura: false, rend: 4,
      desc: 'Por cada zona dañada (hasta 1 m²). Queda lista para pintar.',
      tecnica: 'Reparación de zona dañada en placa de yeso laminado (hasta 1 m²): saneado, parche, cinta y pasta, lijado' }
  ],

  /* suplemento en €/m² por cada placa que no sea normal */
  placas: [
    { id: 'normal', nombre: 'Normal', texto: 'normal', extra: 0, color: '#F4F1EA', uso: 'Salón, dormitorios, pasillos' },
    { id: 'hidro', nombre: 'Hidrófuga', texto: 'hidrófuga', extra: 3.5, color: '#7FA77B', uso: 'Baños, cocinas, zonas húmedas' },
    { id: 'igni', nombre: 'Ignífuga', texto: 'ignífuga', extra: 4.5, color: '#E39C97', uso: 'Garajes, calderas, locales' },
    { id: 'acus', nombre: 'Acústica', texto: 'acústica', extra: 6, color: '#86A2C8', uso: 'Dormitorios, vecinos ruidosos' }
  ],

  extras: {
    lana: 7.5,          // €/m² lana mineral de 45 mm
    pintura: 7,         // €/m² de cara pintada (2 manos, blanco)
    altura: 0.15        // +15 % si pasa de 3 m de altura (andamio)
  },

  /* desplazamiento según km desde la base */
  desplazamiento: [
    { hasta: 15, precio: 0 },
    { hasta: 35, precio: 20 },
    { hasta: 60, precio: 45 }
  ],
  municipios: [
    ['Fernán Núñez', 0], ['Montemayor', 5], ['La Rambla', 13], ['Montilla', 20],
    ['Santaella', 24], ['Espejo', 24], ['La Carlota', 30], ['Córdoba', 30],
    ['Castro del Río', 33], ['Aguilar de la Frontera', 33], ['La Victoria', 22],
    ['Écija', 40], ['Puente Genil', 45], ['Cabra', 48], ['Lucena', 55], ['Palma del Río', 60]
  ],

  plazos: [
    { id: 'flexible', nombre: 'Sin prisa', detalle: 'Cuando tengas hueco', factor: -0.05 },
    { id: 'normal', nombre: 'En unas semanas', detalle: 'En el próximo mes', factor: 0 },
    { id: 'urgente', nombre: 'Urgente', detalle: 'Esta semana o la que viene', factor: 0.12 }
  ],

  iva: [
    { id: 'vivienda', nombre: 'Mi casa', detalle: 'Vivienda con más de 2 años', tipo: 10 },
    { id: 'general', nombre: 'Otro', detalle: 'Casa nueva, local, negocio', tipo: 21 }
  ],

  ajustes: {
    minimoObra: 250,     // € sin IVA: si sale menos, se ajusta a esto
    horquilla: 0.08,     // ± para la horquilla de precio
    validezDias: 30
  },

  condiciones: [
    'Precio calculado con las medidas que nos has dado. Se confirma en la visita de medición, que es gratuita y sin compromiso.',
    'Incluye materiales, mano de obra, protección de suelos y muebles, limpieza diaria y retirada de restos.',
    'No incluye trabajos de albañilería, electricidad ni fontanería salvo que se indique.',
    'Forma de pago: 30 % al empezar y el resto al terminar.',
    'Garantía de 2 años sobre la mano de obra.'
  ]
};
