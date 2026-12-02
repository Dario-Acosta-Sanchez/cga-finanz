/* Núcleo del presupuestador de APLOMO: tarifas, cálculo y documento.
   Lo usan la web (app.js) y el panel (panel.js). Sin dependencias. */
(function (global) {
  'use strict';
  var LS_TARIFAS = 'aplomo.tarifas';
  var LS_SOLICITUDES = 'aplomo.solicitudes';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function safeDel(k) { try { localStorage.removeItem(k); } catch (e) { /* nada */ } }

  /* Tarifas: las del archivo, o las que el dueño haya guardado en el panel (demo, en este navegador). */
  function tarifas() {
    var base = clone(global.APLOMO_TARIFAS);
    var raw = safeGet(LS_TARIFAS);
    if (!raw) return base;
    try {
      var o = JSON.parse(raw);
      if (o && o.trabajos && o.placas) return o;
    } catch (e) { /* tarifas guardadas rotas: se ignoran */ }
    return base;
  }
  function guardarTarifas(t) { return safeSet(LS_TARIFAS, JSON.stringify(t)); }
  function borrarTarifas() { safeDel(LS_TARIFAS); }
  function tarifasPropias() { return !!safeGet(LS_TARIFAS); }

  function solicitudes() {
    try { return JSON.parse(safeGet(LS_SOLICITUDES) || '[]'); } catch (e) { return []; }
  }
  function guardarSolicitudes(arr) { return safeSet(LS_SOLICITUDES, JSON.stringify(arr)); }

  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function r2(n) { return Math.round(n * 100) / 100; }

  var UNIDAD = { m2: 'm²', ml: 'm', ud: 'ud.' };
  var UNIDAD_LARGA = { m2: 'metros cuadrados', ml: 'metros', ud: 'unidades' };

  function eur(n, dec) {
    dec = dec === undefined ? 2 : dec;
    return n.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: true }) + ' €';
  }
  function eur0(n) { return eur(Math.round(n), 0); }
  function num(n) {
    return n.toLocaleString('es-ES', { maximumFractionDigits: 2, useGrouping: true });
  }

  function desplazamiento(T, km) {
    if (km === null || km === undefined || km === '') return { precio: 0, consultar: true };
    for (var i = 0; i < T.desplazamiento.length; i++) {
      if (km <= T.desplazamiento[i].hasta) return { precio: T.desplazamiento[i].precio, consultar: false };
    }
    return { precio: T.desplazamiento[T.desplazamiento.length - 1].precio, consultar: true };
  }

  /* Precio unitario y texto técnico de una partida.
     p = { trabajo, cantidad, placa, lana, pintura, altura, nota } */
  function partida(T, p) {
    var t = byId(T.trabajos, p.trabajo);
    if (!t) return null;
    var placa = t.placa ? (byId(T.placas, p.placa) || T.placas[0]) : null;
    var unit = t.precio;
    var extras = [];
    if (placa && placa.extra) { unit += placa.extra * t.placas; extras.push('placa ' + placa.texto); }
    var lana = !!(t.lana && p.lana);
    if (lana) { unit += T.extras.lana; extras.push('lana mineral'); }
    var pint = !!(t.pintura && p.pintura);
    if (pint) { unit += T.extras.pintura * t.caras; extras.push('pintado'); }
    var alto = !!(t.altura && p.altura);
    if (alto) { unit = unit * (1 + T.extras.altura); extras.push('más de 3 m de alto'); }
    unit = r2(unit);
    var cant = Math.max(0, Number(p.cantidad) || 0);

    var tec = t.tecnica.replace('{placa}', placa ? placa.texto : 'normal');
    if (lana) tec += ', con lana mineral de 45 mm en el interior';
    if (t.unidad !== 'ud' || t.id === 'hornacina' || t.id === 'mueble' || t.id === 'reparacion') {
      if (t.id !== 'registrable' && t.id !== 'corredera') {
        tec += pint ? '. Juntas con cinta y pasta, lijado y pintado en blanco (2 manos)' :
          (t.id === 'reparacion' ? '' : '. Juntas con cinta y pasta (3 manos) y lijado: queda lista para pintar');
      }
    }
    if (alto) tec += '. Incluye medios auxiliares para altura superior a 3 m';
    tec += '.';
    if (p.nota) tec += ' Nota: ' + String(p.nota).trim();

    return {
      trabajo: t, placa: placa, cantidad: cant, unidad: t.unidad, precioUd: unit,
      importe: r2(unit * cant), extras: extras, tecnica: tec,
      dias: t.rend ? cant / t.rend : 0, pintura: pint
    };
  }

  /* obra = { km, municipio, plazo, iva } */
  function calcular(T, partidas, obra) {
    obra = obra || {};
    var lineas = [];
    var sub = 0, dias = 0, pinta = false;
    partidas.forEach(function (p) {
      var l = partida(T, p);
      if (!l || !l.cantidad) return;
      lineas.push(l); sub += l.importe; dias += l.dias; if (l.pintura) pinta = true;
    });
    var plazo = byId(T.plazos, obra.plazo) || byId(T.plazos, 'normal') || T.plazos[0];
    var iva = byId(T.iva, obra.iva) || byId(T.iva, 'general') || T.iva[T.iva.length - 1];
    var ajustePlazo = r2(sub * plazo.factor);
    var minimo = 0;
    if (lineas.length && sub + ajustePlazo < T.ajustes.minimoObra) minimo = r2(T.ajustes.minimoObra - (sub + ajustePlazo));
    var desp = desplazamiento(T, obra.km);
    var base = r2(sub + ajustePlazo + minimo + desp.precio);
    var cuotaIva = r2(base * iva.tipo / 100);
    var total = r2(base + cuotaIva);
    var h = T.ajustes.horquilla;
    var diasTrab = lineas.length ? Math.max(1, Math.ceil(dias + (pinta ? 1 : 0))) : 0;
    return {
      lineas: lineas, subtotal: r2(sub), plazo: plazo, ajustePlazo: ajustePlazo, minimo: minimo,
      desplazamiento: desp, base: base, iva: iva, cuotaIva: cuotaIva, total: total,
      desde: Math.floor(total * (1 - h) / 10) * 10, hasta: Math.ceil(total * (1 + h) / 10) * 10,
      dias: diasTrab, diasMax: diasTrab ? diasTrab + Math.max(1, Math.round(diasTrab * 0.25)) : 0
    };
  }

  function numero() {
    var d = new Date();
    var y = String(d.getFullYear()).slice(2), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    var r = String(Math.floor(Math.random() * 900) + 100);
    return 'P' + y + m + dd + '-' + r;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fecha(d) {
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* Documento de presupuesto (HTML). sol = { numero, fecha, cliente:{nombre,telefono,email}, obra:{municipio,...} } */
  function documento(T, R, sol) {
    var N = T.negocio;
    var f = sol.fecha ? new Date(sol.fecha) : new Date();
    var vence = new Date(f.getTime() + T.ajustes.validezDias * 86400000);
    var c = sol.cliente || {};
    var o = sol.obra || {};
    var filas = R.lineas.map(function (l, i) {
      return '<tr><td class="d-n">' + (i + 1) + '</td><td><strong>' + esc(l.trabajo.titulo) + '</strong>' +
        (l.extras.length ? ' <span class="d-ex">· ' + esc(l.extras.join(' · ')) + '</span>' : '') +
        '<p>' + esc(l.tecnica) + '</p></td>' +
        '<td class="d-r">' + num(l.cantidad) + ' ' + UNIDAD[l.unidad] + '</td>' +
        '<td class="d-r">' + eur(l.precioUd) + '</td><td class="d-r">' + eur(l.importe) + '</td></tr>';
    }).join('');
    var extra = '';
    if (R.ajustePlazo) extra += '<tr><td></td><td colspan="3">' + (R.ajustePlazo < 0 ? 'Descuento por fecha flexible' : 'Suplemento por urgencia') + ' (' + (R.plazo.factor > 0 ? '+' : '') + Math.round(R.plazo.factor * 100) + ' %)</td><td class="d-r">' + eur(R.ajustePlazo) + '</td></tr>';
    if (R.minimo) extra += '<tr><td></td><td colspan="3">Ajuste a mínimo de obra (' + eur0(T.ajustes.minimoObra) + ')</td><td class="d-r">' + eur(R.minimo) + '</td></tr>';
    extra += '<tr><td></td><td colspan="3">Desplazamiento' + (o.municipio ? ' a ' + esc(o.municipio) : '') +
      (R.desplazamiento.consultar ? ' <em>(a confirmar)</em>' : '') + '</td><td class="d-r">' + (R.desplazamiento.precio ? eur(R.desplazamiento.precio) : 'Incluido') + '</td></tr>';

    return '' +
      '<article class="doc">' +
      '<header class="doc-h"><img src="img/aplomo-horizontal-color-claro-sin-fondo.svg" alt="APLOMO" class="doc-logo">' +
      '<div class="doc-num"><span>Presupuesto</span><strong>' + esc(sol.numero) + '</strong><small>' + fecha(f) + '</small></div></header>' +
      '<div class="doc-partes"><div><h4>De</h4><p><strong>' + esc(N.marca) + '</strong> · ' + esc(N.titular) + '<br>NIF ' + esc(N.nif) + '<br>' + esc(N.telefono) + ' · ' + esc(N.email) + '</p></div>' +
      '<div><h4>Para</h4><p><strong>' + esc(c.nombre || 'Cliente') + '</strong>' + (c.telefono ? '<br>' + esc(c.telefono) : '') + (c.email ? '<br>' + esc(c.email) : '') +
      '<br>Obra en ' + esc(o.municipio || 'por confirmar') + '</p></div>' +
      '<div><h4>Validez</h4><p>Hasta el ' + fecha(vence) + '<br>Plazo de obra: ' + (R.dias ? R.dias + (R.diasMax > R.dias ? '–' + R.diasMax : '') + ' días' : '—') + '<br>' + esc(R.plazo.nombre) + '</p></div></div>' +
      '<table class="doc-t"><thead><tr><th>#</th><th>Descripción</th><th class="d-r">Cantidad</th><th class="d-r">Precio</th><th class="d-r">Importe</th></tr></thead>' +
      '<tbody>' + filas + extra + '</tbody></table>' +
      '<div class="doc-tot"><div><span>Base imponible</span><b>' + eur(R.base) + '</b></div>' +
      '<div><span>IVA ' + R.iva.tipo + ' %' + (R.iva.tipo === 10 ? ' (reforma de vivienda*)' : '') + '</span><b>' + eur(R.cuotaIva) + '</b></div>' +
      '<div class="doc-total"><span>Total</span><b>' + eur(R.total) + '</b></div></div>' +
      '<div class="doc-cond"><h4>Condiciones</h4><ul>' + T.condiciones.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      (R.iva.tipo === 10 ? '<p class="doc-nota">* IVA reducido del 10 % para reformas de vivienda particular terminada hace más de 2 años, si los materiales no superan el 40 % del precio. Se confirma en la visita.</p>' : '') +
      '</div>' +
      '<footer class="doc-f"><span>' + esc(N.marca) + ' · ' + esc(N.descriptor) + '</span><span>Presupuesto generado automáticamente en aplomopladur.es</span></footer>' +
      '</article>';
  }

  function resumenTexto(T, R, sol) {
    var o = sol.obra || {}, c = sol.cliente || {};
    var t = 'Hola, ' + (c.nombre ? 'soy ' + c.nombre + '. ' : '') + 'He hecho un presupuesto en vuestra web:\n\n';
    t += '*Presupuesto ' + sol.numero + '*\n';
    R.lineas.forEach(function (l) {
      t += '• ' + l.trabajo.titulo + ': ' + num(l.cantidad) + ' ' + UNIDAD[l.unidad] + (l.extras.length ? ' (' + l.extras.join(', ') + ')' : '') + '\n';
    });
    t += '\nObra en ' + (o.municipio || 'por confirmar') + ' · ' + R.plazo.nombre.toLowerCase() + '\n';
    t += '*Total: ' + eur(R.total) + '* (IVA ' + R.iva.tipo + ' % incluido)\n\n';
    t += '¿Cuándo podríais venir a medir?';
    return t;
  }

  function waLink(numeroTel, texto) {
    return 'https://wa.me/' + String(numeroTel).replace(/\D/g, '') + '?text=' + encodeURIComponent(texto);
  }

  global.Aplomo = {
    tarifas: tarifas, guardarTarifas: guardarTarifas, borrarTarifas: borrarTarifas, tarifasPropias: tarifasPropias,
    solicitudes: solicitudes, guardarSolicitudes: guardarSolicitudes,
    calcular: calcular, partida: partida, documento: documento, resumenTexto: resumenTexto, waLink: waLink,
    numero: numero, eur: eur, eur0: eur0, num: num, esc: esc, byId: byId, fecha: fecha,
    UNIDAD: UNIDAD, UNIDAD_LARGA: UNIDAD_LARGA
  };
})(typeof window !== 'undefined' ? window : globalThis);
