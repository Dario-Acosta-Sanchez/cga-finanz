/* APLOMO · panel profesional (demo: todo en el navegador; en producción, Supabase). */
(function () {
  'use strict';
  var A = window.Aplomo;
  var T = A.tarifas();
  var W = JSON.parse(JSON.stringify(T)); // copia de trabajo de las tarifas
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var SS = 'aplomo.pn';

  /* ── Acceso ── */
  function dentro() {
    $('#pin').hidden = true; $('#panel').hidden = false; $('#pnSalir').hidden = false;
    pintarSolicitudes(); pintarTarifas(); pintarNegocio();
  }
  $('#pin').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('#pinIn').value === String(T.negocio.pin)) {
      try { sessionStorage.setItem(SS, '1'); } catch (er) { /* nada */ }
      dentro();
    } else { $('#pinMal').textContent = 'PIN incorrecto. En la demo es 1234.'; $('#pinIn').select(); }
  });
  $('#btnSalir').addEventListener('click', function () { try { sessionStorage.removeItem(SS); } catch (e) { /* nada */ } location.reload(); });

  /* ── Pestañas ── */
  $('.pn-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
    $$('[role=tabpanel]').forEach(function (p) { p.hidden = p.id !== 'tab-' + b.dataset.tab; });
  });

  /* ── Solicitudes ── */
  var ESTADOS = [['nueva', 'Nueva'], ['visitada', 'Visita hecha'], ['aceptada', 'Aceptada'], ['rechazada', 'No sale']];
  function pintarSolicitudes() {
    var L = A.solicitudes();
    var nuevas = L.filter(function (s) { return s.estado === 'nueva'; }).length;
    var acept = L.filter(function (s) { return s.estado === 'aceptada'; });
    var suma = L.reduce(function (a, s) { return a + (s.total || 0); }, 0);
    var sumaA = acept.reduce(function (a, s) { return a + (s.total || 0); }, 0);
    $('#nNuevas').hidden = !nuevas; $('#nNuevas').textContent = nuevas;
    $('#kpis').innerHTML =
      kpi('Nuevas', nuevas) + kpi('Total pedidos', L.length) + kpi('Presupuestado', A.eur0(suma)) + kpi('Aceptado', A.eur0(sumaA));
    if (!L.length) {
      $('#listaSol').innerHTML = '<div class="pn-vacio"><p>Todavía no hay solicitudes.</p><p class="mini">Haz una prueba desde la web («Quiero la visita gratis») o pulsa «Cargar ejemplos».</p></div>';
      return;
    }
    $('#listaSol').innerHTML = L.map(function (s, i) {
      var c = s.cliente || {}, o = s.obra || {};
      var R = A.calcular(T, s.partidas || [], o);
      var tel = String(c.telefono || '').replace(/\D/g, '');
      var wa = A.waLink(tel.length === 9 ? '34' + tel : tel, 'Hola ' + (c.nombre || '') + ', soy ' + T.negocio.titular + ' de ' + T.negocio.marca + '. He recibido tu presupuesto ' + s.numero + ' (' + A.eur(R.total) + '). ¿Cuándo te viene bien que pase a medir?');
      var resumen = R.lineas.map(function (l) { return l.trabajo.nombre + ' ' + A.num(l.cantidad) + ' ' + A.UNIDAD[l.unidad]; }).join(' · ');
      return '<div class="pn-sol"><div><b>' + A.esc(c.nombre || 'Sin nombre') + '</b><small>' + A.esc(c.telefono || '') + ' · ' + A.esc(o.municipio || '') + ' · ' + A.fecha(new Date(s.fecha)) + '</small></div>' +
        '<div><small>' + A.esc(resumen) + '</small><br><small>Nº ' + A.esc(s.numero) + '</small></div>' +
        '<div class="tot">' + A.eur0(R.total) + '</div>' +
        '<select data-i="' + i + '" class="est-' + s.estado + '" aria-label="Estado">' + ESTADOS.map(function (e) { return '<option value="' + e[0] + '"' + (s.estado === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select>' +
        '<div class="acc"><button type="button" data-ver="' + i + '">Ver presupuesto</button>' +
        (tel ? '<a href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a><a href="tel:' + tel + '">Llamar</a>' : '') +
        '<button type="button" data-del="' + i + '">Borrar</button></div></div>';
    }).join('');
  }
  function kpi(t, v) { return '<div class="pn-kpi"><small>' + t + '</small><b>' + v + '</b></div>'; }

  $('#listaSol').addEventListener('change', function (e) {
    if (!e.target.dataset.i) return;
    var L = A.solicitudes(); L[+e.target.dataset.i].estado = e.target.value; A.guardarSolicitudes(L); pintarSolicitudes();
  });
  $('#listaSol').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var L = A.solicitudes();
    if (b.dataset.ver) {
      var s = L[+b.dataset.ver];
      $('#dlgCuerpo').innerHTML = A.documento(T, A.calcular(T, s.partidas || [], s.obra || {}), s);
      $('#dlgDoc').showModal();
    }
    if (b.dataset.del) {
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return; }
      L.splice(+b.dataset.del, 1); A.guardarSolicitudes(L); pintarSolicitudes();
    }
  });
  $('#dlgClose').addEventListener('click', function () { $('#dlgDoc').close(); });
  $('#dlgPrint').addEventListener('click', function () {
    $('#print-root').innerHTML = $('#dlgCuerpo').innerHTML;
    document.documentElement.classList.add('imprimiendo');
    var fin = function () { document.documentElement.classList.remove('imprimiendo'); };
    window.addEventListener('afterprint', fin, { once: true });
    window.print(); setTimeout(fin, 1000);
  });

  $('#btnEjemplos').addEventListener('click', function () {
    var hoy = Date.now(), d = 86400000;
    var ej = [
      { numero: 'P261128-311', fecha: new Date(hoy - 3 * d).toISOString(), estado: 'aceptada', cliente: { nombre: 'Rafael M. (ejemplo)', telefono: '611 111 111' }, obra: { municipio: 'La Rambla', km: 13, plazo: 'normal', iva: 'vivienda' },
        partidas: [{ trabajo: 'techo', cantidad: 24, placa: 'normal', pintura: true }, { trabajo: 'foseado', cantidad: 18, pintura: true }] },
      { numero: 'P261130-582', fecha: new Date(hoy - 1 * d).toISOString(), estado: 'visitada', cliente: { nombre: 'Carmen R. (ejemplo)', telefono: '622 222 222' }, obra: { municipio: 'Montilla', km: 20, plazo: 'flexible', iva: 'vivienda' },
        partidas: [{ trabajo: 'tabique', cantidad: 9.5, placa: 'hidro', lana: true }, { trabajo: 'corredera', cantidad: 1 }] },
      { numero: 'P261201-907', fecha: new Date(hoy - 2 * 3600000).toISOString(), estado: 'nueva', cliente: { nombre: 'Bar La Plaza (ejemplo)', telefono: '633 333 333' }, obra: { municipio: 'Fernán Núñez', km: 0, plazo: 'urgente', iva: 'general' },
        partidas: [{ trabajo: 'registrable', cantidad: 42 }, { trabajo: 'acustico', cantidad: 16 }] }
    ];
    var L = A.solicitudes().filter(function (s) { return !/\(ejemplo\)/.test((s.cliente || {}).nombre || ''); });
    ej.forEach(function (s) { s.total = A.calcular(T, s.partidas, s.obra).total; });
    A.guardarSolicitudes(ej.concat(L).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }));
    pintarSolicitudes();
  });

  $('#btnCsv').addEventListener('click', function () {
    var L = A.solicitudes();
    var filas = [['Número', 'Fecha', 'Estado', 'Nombre', 'Teléfono', 'Email', 'Municipio', 'Trabajos', 'Total con IVA']];
    L.forEach(function (s) {
      var c = s.cliente || {}, R = A.calcular(T, s.partidas || [], s.obra || {});
      filas.push([s.numero, new Date(s.fecha).toLocaleDateString('es-ES'), s.estado, c.nombre || '', c.telefono || '', c.email || '', (s.obra || {}).municipio || '',
        R.lineas.map(function (l) { return l.trabajo.nombre + ' ' + A.num(l.cantidad) + ' ' + A.UNIDAD[l.unidad]; }).join(' | '), String(R.total).replace('.', ',')]);
    });
    var csv = '﻿' + filas.map(function (f) { return f.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    bajar('solicitudes-aplomo.csv', csv, 'text/csv;charset=utf-8');
  });
  function bajar(nombre, texto, tipo) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ── Tarifas ── */
  function inp(path, val, pct) {
    var v = pct ? Math.round(val * 1000) / 10 : val;
    return '<input type="text" inputmode="decimal" data-k="' + path + '"' + (pct ? ' data-pct="1"' : '') + ' value="' + String(v).replace('.', ',') + '">';
  }
  function pintarTarifas() {
    $$('.js-base').forEach(function (e) { e.textContent = W.negocio.base; });
    $('#tTrab').innerHTML = '<thead><tr><th>Trabajo</th><th>Precio</th><th></th><th>Rendimiento / día</th></tr></thead><tbody>' +
      W.trabajos.map(function (t, i) {
        var u = A.UNIDAD[t.unidad];
        return '<tr><td>' + A.esc(t.titulo) + '</td><td>' + inp('trabajos.' + i + '.precio', t.precio) + '</td><td class="u">€/' + u + '</td><td>' + inp('trabajos.' + i + '.rend', t.rend) + ' <span class="u">' + u + '</span></td></tr>';
      }).join('') + '</tbody>';
    $('#tPlacas').innerHTML = '<tbody>' + W.placas.filter(function (p) { return p.id !== 'normal'; }).map(function (p) {
      var i = W.placas.indexOf(p);
      return '<tr><td><span class="placa-sw" style="display:inline-block;vertical-align:middle;width:14px;height:18px;margin-right:8px;background:' + p.color + '"></span>' + A.esc(p.nombre) + '</td><td>' + inp('placas.' + i + '.extra', p.extra) + '</td><td class="u">€/m²</td></tr>';
    }).join('') + '</tbody>';
    $('#tExtras').innerHTML = '<tbody>' +
      '<tr><td>Lana mineral</td><td>' + inp('extras.lana', W.extras.lana) + '</td><td class="u">€/m²</td></tr>' +
      '<tr><td>Pintado (por cara)</td><td>' + inp('extras.pintura', W.extras.pintura) + '</td><td class="u">€/m²</td></tr>' +
      '<tr><td>Más de 3 m de alto</td><td>' + inp('extras.altura', W.extras.altura, true) + '</td><td class="u">%</td></tr></tbody>';
    $('#tDesp').innerHTML = '<thead><tr><th>Hasta</th><th></th><th>Precio</th><th></th></tr></thead><tbody>' + W.desplazamiento.map(function (d, i) {
      return '<tr><td>' + inp('desplazamiento.' + i + '.hasta', d.hasta) + '</td><td class="u">km</td><td>' + inp('desplazamiento.' + i + '.precio', d.precio) + '</td><td class="u">€</td></tr>';
    }).join('') + '</tbody>';
    $('#tAjustes').innerHTML = '<tbody>' +
      '<tr><td>Mínimo de obra</td><td>' + inp('ajustes.minimoObra', W.ajustes.minimoObra) + '</td><td class="u">€</td></tr>' +
      '<tr><td>Horquilla (±)</td><td>' + inp('ajustes.horquilla', W.ajustes.horquilla, true) + '</td><td class="u">%</td></tr>' +
      '<tr><td>Validez del presupuesto</td><td>' + inp('ajustes.validezDias', W.ajustes.validezDias) + '</td><td class="u">días</td></tr>' +
      W.plazos.map(function (p, i) { return '<tr><td>' + A.esc(p.nombre) + '</td><td>' + inp('plazos.' + i + '.factor', p.factor, true) + '</td><td class="u">%</td></tr>'; }).join('') +
      '</tbody>';
    estadoTarifas();
  }
  function estadoTarifas(txt) {
    $('#tarEstado').textContent = txt || (A.tarifasPropias() ? 'Usando tus tarifas guardadas.' : 'Usando las tarifas de fábrica (tarifas.js).');
  }
  function setPath(o, path, v) {
    var k = path.split('.'); var x = o;
    for (var i = 0; i < k.length - 1; i++) x = x[k[i]];
    x[k[k.length - 1]] = v;
  }
  document.addEventListener('input', function (e) {
    var k = e.target.dataset && e.target.dataset.k; if (!k) return;
    var n = parseFloat(String(e.target.value).replace(',', '.'));
    if (!isFinite(n)) return;
    setPath(W, k, e.target.dataset.pct ? n / 100 : n);
    estadoTarifas('Cambios sin guardar…');
  });
  function guardarTodo() {
    leerNegocio();
    W.desplazamiento.sort(function (a, b) { return a.hasta - b.hasta; });
    A.guardarTarifas(W); T = A.tarifas();
    estadoTarifas('Guardado. La web de este navegador ya usa estos precios.');
    pintarSolicitudes();
  }
  $('#btnGuardar').addEventListener('click', guardarTodo);
  $('#btnGuardar2').addEventListener('click', function () { guardarTodo(); this.textContent = 'Guardado ✓'; var b = this; setTimeout(function () { b.textContent = 'Guardar'; }, 1500); });
  $('#btnReset').addEventListener('click', function () {
    if (this.dataset.seguro !== '1') { this.dataset.seguro = '1'; this.textContent = '¿Seguro? Pulsa otra vez'; return; }
    this.dataset.seguro = ''; this.textContent = 'Volver a los de fábrica';
    A.borrarTarifas(); T = A.tarifas(); W = JSON.parse(JSON.stringify(T));
    pintarTarifas(); pintarNegocio(); pintarSolicitudes();
  });
  $('#btnDescargar').addEventListener('click', function () {
    leerNegocio();
    W.version = new Date().toISOString().slice(0, 10);
    var js = '/* Tarifas de APLOMO exportadas desde el panel el ' + new Date().toLocaleString('es-ES') + '.\n   Sustituye con este archivo el tarifas.js de la web. Precios sin IVA. */\nwindow.APLOMO_TARIFAS = ' + JSON.stringify(W, null, 2) + ';\n';
    bajar('tarifas.js', js, 'text/javascript;charset=utf-8');
  });

  /* ── Negocio ── */
  var CAMPOS = [['marca', 'Marca'], ['titular', 'Titular (nombre y apellidos)'], ['nif', 'NIF'], ['telefono', 'Teléfono (como se muestra)'], ['whatsapp', 'WhatsApp (con 34 delante, sin espacios)'], ['email', 'Email'], ['base', 'Pueblo base'], ['zona', 'Zona de trabajo'], ['horario', 'Horario'], ['pin', 'PIN del panel']];
  function pintarNegocio() {
    $('#fNeg').innerHTML = CAMPOS.map(function (c) {
      return '<div class="campo"><label for="n_' + c[0] + '">' + c[1] + '</label><input id="n_' + c[0] + '" data-n="' + c[0] + '" value="' + A.esc(W.negocio[c[0]] || '') + '"></div>';
    }).join('');
    $('#fCond').value = W.condiciones.join('\n');
  }
  function leerNegocio() {
    $$('[data-n]').forEach(function (i) { W.negocio[i.dataset.n] = i.value.trim(); });
    W.condiciones = $('#fCond').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* Sesión abierta: entrar directamente (al final, cuando todo está definido) */
  var sesion = false;
  try { sesion = sessionStorage.getItem(SS) === '1'; } catch (e) { /* nada */ }
  if (sesion) dentro();
})();
