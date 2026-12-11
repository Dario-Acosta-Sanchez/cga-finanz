/* APLOMO · web pública: portada, trabajos y presupuestador. */
(function () {
  'use strict';
  var A = window.Aplomo;
  var T = A.tarifas();
  var N = T.negocio;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var LS_BORRADOR = 'aplomo.borrador';

  /* ── Iconos de trabajos (trazo, 48×48) ── */
  var I = {
    tabique: '<rect x="8" y="6" width="32" height="36" rx="1"/><path d="M16 6v36M24 6v36M32 6v36" stroke-dasharray="3 3"/><path d="M4 42h40"/>',
    tabique2: '<rect x="8" y="6" width="32" height="36" rx="1"/><path d="M12 6v36M36 6v36"/><path d="M20 6v36M28 6v36" stroke-dasharray="3 3"/><path d="M4 42h40"/>',
    trasdosado: '<path d="M8 6v36M8 12h8M8 20h8M8 28h8M8 36h8M12 12v8M12 28v8"/><rect x="24" y="6" width="6" height="36"/><path d="M36 6v36" stroke-dasharray="3 3"/><path d="M4 42h40"/>',
    acustico: '<rect x="28" y="6" width="6" height="36"/><path d="M38 6v36"/><path d="M8 18c3 2 3 10 0 12M14 14c5 4 5 16 0 20M20 10c6 5 6 23 0 28"/><path d="M4 42h40"/>',
    techo: '<path d="M4 8h40M14 8v9M34 8v9"/><rect x="6" y="17" width="36" height="5" rx="1"/><path d="M8 42h32M12 42V30M36 42V30" stroke-dasharray="3 3"/>',
    registrable: '<path d="M4 8h40M12 8v6M36 8v6"/><rect x="6" y="14" width="36" height="16" rx="1"/><path d="M18 14v16M30 14v16M6 22h36"/><path d="M19 37l10-4" /><rect x="18" y="34" width="12" height="7" transform="rotate(-12 24 37)"/>',
    foseado: '<path d="M4 10h12v9h16v-9h12"/><path d="M18 23l-3 7M24 23v8M30 23l3 7"/><path d="M4 42h40"/>',
    cajeado: '<rect x="15" y="4" width="18" height="38" rx="1"/><path d="M22 4v38M26 4v38" stroke-dasharray="3 3"/><path d="M4 42h40"/>',
    hornacina: '<rect x="6" y="6" width="36" height="36" rx="1"/><rect x="16" y="12" width="16" height="22" rx="1"/><path d="M16 23h16"/><path d="M20 23v-5h3v5M26 34v-6h3v6"/>',
    mueble: '<rect x="14" y="8" width="20" height="13" rx="1"/><path d="M4 28h40M4 36h40M10 28v8M38 28v8M24 21v7"/>',
    corredera: '<rect x="4" y="8" width="40" height="34" rx="1"/><rect x="9" y="14" width="14" height="28" stroke-dasharray="3 2.5"/><rect x="24" y="14" width="14" height="28"/><path d="M19 28h-7M12 28l3-3M12 28l3 3"/>',
    reparacion: '<rect x="6" y="6" width="36" height="36" rx="1"/><path d="M14 11l6 8-4 4 6 8"/><rect x="25" y="22" width="12" height="12" stroke-dasharray="2.5 2.5"/>'
  };
  function icono(id) {
    return '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[id] || I.tabique) + '</svg>';
  }

  function unidadPrecio(t) { return A.eur(t.precio, t.precio % 1 ? 2 : 0) + '/' + A.UNIDAD[t.unidad].replace('.', ''); }
  function parseNum(v) { var n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; }

  /* ── Estado ── */
  var S = { partidas: [], obra: { municipio: N.base, km: 0, plazo: 'normal', iva: 'vivienda' }, cliente: { nombre: '', telefono: '', email: '' }, numero: '' };
  try {
    var b = JSON.parse(localStorage.getItem(LS_BORRADOR) || 'null');
    if (b && Array.isArray(b.partidas)) {
      S.partidas = b.partidas.filter(function (p) { return A.byId(T.trabajos, p.trabajo); });
      if (b.obra) S.obra = Object.assign(S.obra, b.obra);
      if (b.cliente) S.cliente = Object.assign(S.cliente, b.cliente);
      S.numero = b.numero || '';
    }
  } catch (e) { /* sin borrador */ }
  function guardar() { try { localStorage.setItem(LS_BORRADOR, JSON.stringify(S)); } catch (e) { /* nada */ } }

  if (/[?&]demo=/.test(location.search)) {
    S.partidas = [
      { trabajo: 'tabique', modo: 'dims', largo: 4.2, alto: 2.6, cantidad: 10.92, placa: 'normal', lana: true, pintura: false, altura: false, nota: '' },
      { trabajo: 'techo', modo: 'dims', largo: 5, alto: 3.8, cantidad: 19, placa: 'hidro', lana: false, pintura: true, altura: false, nota: '' },
      { trabajo: 'foseado', modo: 'm2', cantidad: 12, placa: 'normal', lana: false, pintura: true, altura: false, nota: '' }
    ];
    S.obra = { municipio: 'Montilla', km: 20, plazo: 'normal', iva: 'vivienda' };
    S.cliente = { nombre: 'Ana López', telefono: '611 22 33 44', email: '' };
    S.numero = 'P261201-427';
  }

  /* ── Datos del negocio en la página ── */
  var waGeneral = A.waLink(N.whatsapp, 'Hola, he visto vuestra web y quería preguntar por un trabajo de pladur.');
  $$('.js-wa').forEach(function (a) { a.href = waGeneral; a.target = '_blank'; a.rel = 'noopener'; });
  $$('.js-tel').forEach(function (a) { a.href = 'tel:+' + N.whatsapp; });
  $$('.js-telefono').forEach(function (e) { e.textContent = N.telefono; });
  $$('.js-email').forEach(function (e) { e.textContent = N.email; });
  $$('.js-horario').forEach(function (e) { e.textContent = N.horario; });
  $$('.js-zona').forEach(function (e) { e.textContent = N.zona; });

  /* ── Trabajos (sección de servicios) ── */
  $('#listaServicios').innerHTML = T.trabajos.map(function (t) {
    return '<button class="serv" type="button" data-t="' + t.id + '">' +
      '<span class="serv-ico">' + icono(t.id) + '</span>' +
      '<h3>' + A.esc(t.titulo) + '</h3><p>' + A.esc(t.desc) + '</p>' +
      '<span class="desde">desde <b>' + unidadPrecio(t) + '</b></span></button>';
  }).join('');
  $('#listaServicios').addEventListener('click', function (e) {
    var b = e.target.closest('.serv'); if (!b) return;
    abrirConfig(b.dataset.t, -1);
    $('#paso1').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ── Paso 1: tipos ── */
  function renderTipos(activo) {
    $('#tipos').innerHTML = T.trabajos.map(function (t) {
      var n = S.partidas.filter(function (p) { return p.trabajo === t.id; }).length;
      return '<button class="tipo" type="button" role="listitem" data-t="' + t.id + '" aria-pressed="' + (t.id === activo) + '">' +
        '<span class="tipo-ico">' + icono(t.id) + '</span><span class="tipo-n">' + A.esc(t.nombre) + (n ? ' <span class="cuenta">· ' + n + '</span>' : '') + '</span>' +
        '<span class="tipo-p">desde ' + unidadPrecio(t) + '</span></button>';
    }).join('');
  }
  $('#tipos').addEventListener('click', function (e) {
    var b = e.target.closest('.tipo'); if (!b) return;
    abrirConfig(b.dataset.t, -1);
  });

  /* ── Configurador de una partida ── */
  var D = null, editIdx = -1;
  function nuevaPartida(id) {
    var t = A.byId(T.trabajos, id);
    return { trabajo: id, modo: t.unidad === 'm2' ? 'dims' : 'm2', largo: '', alto: '', cantidad: t.unidad === 'ud' ? 1 : '', placa: 'normal', lana: false, pintura: false, altura: false, nota: '' };
  }
  function abrirConfig(id, idx) {
    editIdx = idx;
    D = idx >= 0 ? JSON.parse(JSON.stringify(S.partidas[idx])) : nuevaPartida(id);
    renderTipos(D.trabajo);
    var t = A.byId(T.trabajos, D.trabajo);
    var box = $('#config');
    var techo = t.medida === 'techo';
    var h = '<div class="config-h"><div><h4>' + A.esc(t.titulo) + '</h4><p>' + A.esc(t.desc) + '</p></div><button class="config-x" type="button" data-acc="cerrar" aria-label="Cerrar">×</button></div>';

    h += '<div class="grupo"><span class="lbl">Medida</span>';
    if (t.unidad === 'm2') {
      h += '<div class="seg" role="group"><button type="button" data-modo="dims" aria-pressed="' + (D.modo === 'dims') + '">' + (techo ? 'Largo × ancho' : 'Largo × alto') + '</button>' +
        '<button type="button" data-modo="m2" aria-pressed="' + (D.modo === 'm2') + '">Ya sé los m²</button></div>';
      h += '<div class="medidas" data-vista="dims"' + (D.modo === 'dims' ? '' : ' hidden') + '>' +
        campoNum('largo', 'Largo', D.largo, 'm') + '<span class="x">×</span>' + campoNum('alto', techo ? 'Ancho' : 'Alto', D.alto, 'm') +
        '<span class="med-res" id="medRes"></span></div>';
      h += '<div class="medidas" data-vista="m2"' + (D.modo === 'm2' ? '' : ' hidden') + '>' + campoNum('cantidad', 'Superficie', D.cantidad, 'm²') + '</div>';
      h += '<p class="consejo">' + (techo ? 'Mide el largo y el ancho de la habitación de pared a pared.' : 'Mide el largo de la pared y la altura hasta el techo. No restes puertas ni ventanas pequeñas.') + '</p>';
    } else if (t.unidad === 'ml') {
      h += '<div class="medidas">' + campoNum('cantidad', 'Metros de recorrido', D.cantidad, 'm') + '</div>' +
        '<p class="consejo">' + (t.id === 'foseado' ? 'Suma todo lo que mide el foseado (si rodea la habitación, el perímetro).' : 'Suma los metros de todo lo que haya que tapar.') + '</p>';
    } else {
      h += '<div class="stepper"><button type="button" data-paso="-1" aria-label="Uno menos">−</button><output id="udOut">' + (D.cantidad || 1) + '</output><button type="button" data-paso="1" aria-label="Uno más">+</button></div>';
    }
    h += '</div>';

    if (t.placa) {
      h += '<div class="grupo"><span class="lbl">Tipo de placa</span><div class="placas">' + T.placas.map(function (p) {
        return '<button type="button" class="placa-op" data-placa="' + p.id + '" aria-pressed="' + (D.placa === p.id) + '"><span class="placa-sw" style="background:' + p.color + '"></span>' +
          '<span><b>' + A.esc(p.nombre) + '</b><small>' + A.esc(p.uso) + '</small>' + (p.extra ? '<span class="mas">+' + A.eur(p.extra * t.placas) + '/m²</span>' : '') + '</span></button>';
      }).join('') + '</div></div>';
    }
    var ops = '';
    if (t.lana) ops += opcion('lana', 'Con lana mineral', 'Aísla del frío, del calor y del ruido', '+' + A.eur(T.extras.lana) + '/m²');
    if (t.pintura) ops += opcion('pintura', 'Pintado incluido', 'Blanco, dos manos. Si no, queda lista para pintar', '+' + A.eur(T.extras.pintura * t.caras) + '/' + A.UNIDAD[t.unidad].replace('.', ''));
    if (t.altura) ops += opcion('altura', 'Más de 3 m de alto', 'Hace falta andamio', '+' + Math.round(T.extras.altura * 100) + ' %');
    if (ops) h += '<div class="grupo"><span class="lbl">Opciones</span><div class="opciones">' + ops + '</div></div>';
    h += '<div class="grupo"><span class="lbl">¿Algo que deba saber? <span style="text-transform:none;letter-spacing:0">(opcional)</span></span><textarea class="nota" data-campo="nota" placeholder="Ej.: va a ir una tele colgada, hay un enchufe en medio…">' + A.esc(D.nota || '') + '</textarea></div>';
    h += '<div class="config-pie"><div class="config-precio" id="cfgPrecio"></div><div class="acciones">' +
      (editIdx >= 0 ? '<button type="button" class="btn btn-linea-osc" data-acc="cerrar">Cancelar</button>' : '') +
      '<button type="button" class="btn btn-nivel" data-acc="ok" id="cfgOk">' + (editIdx >= 0 ? 'Guardar cambios' : 'Añadir al presupuesto') + '</button></div></div>';

    box.innerHTML = h;
    box.hidden = false;
    $$('input[type=checkbox]', box).forEach(function (c) { c.checked = !!D[c.name]; });
    actualizarConfig();
    if (window.innerWidth < 1000 || idx >= 0) setTimeout(function () { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
    var first = $('input[type=text]', box); if (first && window.innerWidth >= 1000) first.focus({ preventScroll: true });
  }
  function campoNum(name, label, val, u) {
    return '<div class="med"><label for="cfg_' + name + '">' + label + '</label><div class="med-in"><input id="cfg_' + name + '" type="text" inputmode="decimal" autocomplete="off" data-campo="' + name + '" value="' + (val === '' || val == null ? '' : String(val).replace('.', ',')) + '" placeholder="0"><span>' + u + '</span></div></div>';
  }
  function opcion(name, t, s, mas) {
    return '<label class="opcion"><input type="checkbox" name="' + name + '"><span><b>' + t + '</b><small>' + s + '</small></span><em>' + mas + '</em></label>';
  }
  function cantidadDe(d) {
    var t = A.byId(T.trabajos, d.trabajo);
    if (t.unidad === 'm2' && d.modo === 'dims') return Math.round(parseNum(d.largo) * parseNum(d.alto) * 100) / 100;
    if (t.unidad === 'ud') return Math.max(1, parseInt(d.cantidad, 10) || 1);
    return parseNum(d.cantidad);
  }
  function actualizarConfig() {
    if (!D) return;
    var t = A.byId(T.trabajos, D.trabajo);
    var q = cantidadDe(D);
    var l = A.partida(T, Object.assign({}, D, { cantidad: q }));
    var res = $('#medRes');
    if (res) res.innerHTML = q ? '= <b>' + A.num(q) + ' m²</b>' : '';
    $('#cfgPrecio').innerHTML = q ? A.eur(l.precioUd) + ' × ' + A.num(q) + ' ' + A.UNIDAD[t.unidad] + '<b>' + A.eur(l.importe) + '</b>' : 'Pon la medida para ver el precio<b>— €</b>';
    $('#cfgOk').disabled = !q;
  }
  $('#config').addEventListener('input', function (e) {
    var c = e.target.dataset.campo; if (!c || !D) return;
    D[c] = e.target.value;
    actualizarConfig();
  });
  $('#config').addEventListener('change', function (e) {
    if (e.target.type === 'checkbox' && D) { D[e.target.name] = e.target.checked; actualizarConfig(); }
  });
  $('#config').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !$('#cfgOk').disabled) { e.preventDefault(); confirmar(); }
  });
  $('#config').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !D) return;
    if (b.dataset.modo) {
      D.modo = b.dataset.modo;
      if (D.modo === 'm2' && !parseNum(D.cantidad)) { var q = cantidadDe(Object.assign({}, D, { modo: 'dims' })); if (q) D.cantidad = q; }
      $$('.seg button', this).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.modo === D.modo); });
      $$('.medidas[data-vista]', this).forEach(function (v) { v.hidden = v.dataset.vista !== D.modo; });
      var inp = $('.medidas[data-vista="' + D.modo + '"] input', this);
      if (inp) { if (D.modo === 'm2') inp.value = D.cantidad ? String(D.cantidad).replace('.', ',') : ''; inp.focus(); }
      actualizarConfig();
    } else if (b.dataset.placa) {
      D.placa = b.dataset.placa;
      $$('.placa-op', this).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.placa === D.placa); });
      actualizarConfig();
    } else if (b.dataset.paso) {
      D.cantidad = Math.max(1, Math.min(50, (parseInt(D.cantidad, 10) || 1) + parseInt(b.dataset.paso, 10)));
      $('#udOut').textContent = D.cantidad;
      actualizarConfig();
    } else if (b.dataset.acc === 'cerrar') {
      cerrarConfig();
    } else if (b.dataset.acc === 'ok') {
      confirmar();
    }
  });
  function confirmar() {
    var q = cantidadDe(D); if (!q) return;
    D.cantidad = q;
    var t = A.byId(T.trabajos, D.trabajo);
    if (editIdx >= 0) S.partidas[editIdx] = D; else S.partidas.push(D);
    S.numero = '';
    toast((editIdx >= 0 ? 'Cambiado: ' : 'Añadido: ') + '<b>' + A.esc(t.nombre) + '</b> · ' + A.num(q) + ' ' + A.UNIDAD[t.unidad]);
    cerrarConfig();
    renderTodo(true);
  }
  function cerrarConfig() { D = null; editIdx = -1; $('#config').hidden = true; $('#config').innerHTML = ''; renderTipos(null); }

  /* ── Lista de partidas ── */
  function renderPartidas() {
    $('#partidasBox').hidden = !S.partidas.length;
    $('#partidas').innerHTML = S.partidas.map(function (p, i) {
      var l = A.partida(T, p);
      return '<li class="partida"><span class="ico">' + icono(p.trabajo) + '</span><div><b>' + A.esc(l.trabajo.titulo) + '</b><small>' + A.num(l.cantidad) + ' ' + A.UNIDAD[l.unidad] +
        (l.extras.length ? ' · ' + A.esc(l.extras.join(' · ')) : '') + '</small></div>' +
        '<div><div class="imp">' + A.eur(l.importe) + '</div><div class="acc"><button type="button" data-edit="' + i + '">Cambiar</button><button type="button" data-del="' + i + '">Quitar</button></div></div></li>';
    }).join('');
  }
  $('#partidas').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) abrirConfig(null, +b.dataset.edit);
    if (b.dataset.del) {
      var i = +b.dataset.del;
      if (editIdx === i) cerrarConfig();
      S.partidas.splice(i, 1); S.numero = '';
      renderTodo(true);
    }
  });

  /* ── Paso 2: obra ── */
  var muni = $('#municipio');
  muni.innerHTML = T.municipios.slice().sort(function (a, b) { return a[1] - b[1]; }).map(function (m) {
    var d = desp(m[1]);
    return '<option value="' + A.esc(m[0]) + '" data-km="' + m[1] + '">' + A.esc(m[0]) + ' — ' + (d.consultar ? 'desplazamiento a consultar' : d.precio ? 'desplazamiento ' + A.eur0(d.precio) : 'sin desplazamiento') + '</option>';
  }).join('') + '<option value="Otro" data-km="">Otro pueblo (te digo el desplazamiento)</option>';
  function desp(km) { for (var i = 0; i < T.desplazamiento.length; i++) if (km <= T.desplazamiento[i].hasta) return { precio: T.desplazamiento[i].precio }; return { consultar: true }; }
  muni.value = S.obra.municipio; if (!muni.value) muni.selectedIndex = 0;
  muni.addEventListener('change', function () {
    var o = muni.options[muni.selectedIndex];
    S.obra.municipio = o.value === 'Otro' ? 'otro pueblo (a confirmar)' : o.value;
    S.obra.km = o.dataset.km === '' ? null : +o.dataset.km;
    renderTodo();
  });
  function chips(sel, lista, clave, extra) {
    $(sel).innerHTML = lista.map(function (x) {
      return '<button type="button" class="chip" data-v="' + x.id + '" aria-pressed="' + (S.obra[clave] === x.id) + '"><b>' + A.esc(x.nombre) + '</b><small>' + A.esc(x.detalle) + '</small>' + (extra ? ' <em>' + extra(x) + '</em>' : '') + '</button>';
    }).join('');
    $(sel).onclick = function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      S.obra[clave] = b.dataset.v;
      $$('.chip', this).forEach(function (c) { c.setAttribute('aria-pressed', c === b); });
      renderTodo();
    };
  }
  chips('#plazos', T.plazos, 'plazo', function (x) { return x.factor ? (x.factor > 0 ? '+' : '−') + Math.abs(Math.round(x.factor * 100)) + ' %' : ''; });
  chips('#ivas', T.iva, 'iva', function (x) { return 'IVA ' + x.tipo + ' %'; });

  /* ── Paso 3: cliente ── */
  [['#cNombre', 'nombre'], ['#cTel', 'telefono'], ['#cEmail', 'email']].forEach(function (c) {
    var el = $(c[0]); el.value = S.cliente[c[1]] || '';
    el.addEventListener('input', function () { S.cliente[c[1]] = el.value.trim(); guardar(); });
  });

  /* ── Ticket ── */
  var R = null;
  function renderTicket(animar) {
    R = A.calcular(T, S.partidas, S.obra);
    var hay = R.lineas.length > 0;
    if (hay && !S.numero) S.numero = A.numero();
    $('#tVacio').hidden = hay;
    $('#tTot').hidden = !hay;
    $('#tNum').textContent = hay ? 'Nº ' + S.numero : '';
    var li = R.lineas.map(function (l) {
      return '<li><span>' + A.esc(l.trabajo.nombre) + '<small>' + A.num(l.cantidad) + ' ' + A.UNIDAD[l.unidad] + ' × ' + A.eur(l.precioUd) + '</small></span><span class="v">' + A.eur(l.importe) + '</span></li>';
    });
    if (hay) {
      if (R.ajustePlazo) li.push('<li class="sub"><span>' + (R.ajustePlazo < 0 ? 'Descuento sin prisa' : 'Urgencia') + '</span><span class="v">' + A.eur(R.ajustePlazo) + '</span></li>');
      if (R.minimo) li.push('<li class="sub"><span>Ajuste a mínimo de obra</span><span class="v">' + A.eur(R.minimo) + '</span></li>');
      li.push('<li class="sub"><span>Desplazamiento' + (R.desplazamiento.consultar ? ' (a confirmar)' : '') + '</span><span class="v">' + (R.desplazamiento.precio ? A.eur(R.desplazamiento.precio) : 'Incluido') + '</span></li>');
    }
    $('#tLineas').innerHTML = li.join('');
    if (hay) {
      $('#tBase').textContent = A.eur(R.base);
      $('#tIvaL').textContent = 'IVA ' + R.iva.tipo + ' %';
      $('#tIva').textContent = A.eur(R.cuotaIva);
      $('#tTotal').textContent = A.eur(R.total);
      $('#tDesde').textContent = A.eur0(R.desde);
      $('#tHasta').textContent = A.eur0(R.hasta);
      $('#tPlazo').innerHTML = 'Trabajo en obra: <b>' + R.dias + (R.diasMax > R.dias ? '–' + R.diasMax : '') + ' días</b>';
      $('#bmTotal').textContent = A.eur0(R.total);
      if (animar) { var tt = $('#tTotal'); tt.classList.remove('pulso'); void tt.offsetWidth; tt.classList.add('pulso'); }
    }
    actualizarBarra();
  }
  function renderTodo(animar) { renderTipos(D ? D.trabajo : null); renderPartidas(); renderTicket(animar); guardar(); }

  /* Barra inferior en móvil: solo mientras se está en el presupuestador */
  var enCalc = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { enCalc = es[0].isIntersecting; actualizarBarra(); }, { threshold: 0 }).observe($('#paso1'));
  }
  function actualizarBarra() {
    var on = enCalc && R && R.lineas.length > 0;
    $('#barraMovil').hidden = !on;
    document.body.classList.toggle('con-barra', !!on);
  }

  /* ── Acciones ── */
  function aviso(txt, tipo) { var a = $('#aviso'); a.textContent = txt; a.className = 'aviso ' + (tipo || ''); }
  function hayPartidas() {
    if (R && R.lineas.length) return true;
    aviso('Primero elige al menos un trabajo y pon sus medidas.', 'mal');
    $('#paso1').scrollIntoView({ behavior: 'smooth' });
    return false;
  }
  function solicitud() {
    return { numero: S.numero, fecha: new Date().toISOString(), cliente: Object.assign({}, S.cliente), obra: Object.assign({}, S.obra), partidas: JSON.parse(JSON.stringify(S.partidas)), total: R.total };
  }
  function docHTML() { return A.documento(T, R, solicitud()); }

  var dlg = $('#dlgDoc');
  $('#btnVer').addEventListener('click', function () {
    if (!hayPartidas()) return;
    $('#dlgCuerpo').innerHTML = docHTML();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    aviso('');
  });
  $('#dlgClose').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $('#dlgPrint').addEventListener('click', imprimir);
  $('#dlgWa').addEventListener('click', enviarWa);
  $('#btnWa').addEventListener('click', function () { if (hayPartidas()) enviarWa(); });

  function imprimir() {
    var root = $('#print-root');
    root.innerHTML = docHTML();
    var titulo = document.title;
    document.title = 'Presupuesto ' + S.numero + ' · APLOMO';
    document.documentElement.classList.add('imprimiendo');
    var fin = function () { document.documentElement.classList.remove('imprimiendo'); document.title = titulo; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    var img = $('img', root);
    var go = function () { window.print(); setTimeout(fin, 1000); };
    if (img && !img.complete) { img.onload = go; img.onerror = go; } else go();
  }
  function enviarWa() {
    window.open(A.waLink(N.whatsapp, A.resumenTexto(T, R, solicitud())), '_blank', 'noopener');
  }
  $('#btnVisita').addEventListener('click', function () {
    if (!hayPartidas()) return;
    if (!S.cliente.nombre || S.cliente.telefono.replace(/\D/g, '').length < 9) {
      aviso('Para ir a medir necesito tu nombre y un teléfono.', 'mal');
      (S.cliente.nombre ? $('#cTel') : $('#cNombre')).focus();
      return;
    }
    var lista = A.solicitudes();
    var s = solicitud(); s.estado = 'nueva'; s.tipo = 'visita';
    lista = lista.filter(function (x) { return x.numero !== s.numero; });
    lista.unshift(s);
    A.guardarSolicitudes(lista);
    aviso('¡Hecho! Te llamo en menos de 24 horas para quedar. Se abre WhatsApp por si quieres mandarme fotos.', 'ok');
    var txt = A.resumenTexto(T, R, s).replace('¿Cuándo podríais venir a medir?', 'Quiero la visita gratis para medir. Mi teléfono: ' + S.cliente.telefono + '.');
    window.open(A.waLink(N.whatsapp, txt), '_blank', 'noopener');
  });

  var toastEl = null, toastT = 0;
  function toast(html) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = html; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ── Galería de obras y reproducción en pantalla ── */
  (function () {
    var galeria = $('#obras');
    var visor = $('#obrasDialogo');
    if (!galeria || !visor) return;

    var video = $('.obra-video', galeria);
    var movimiento = matchMedia('(prefers-reduced-motion: reduce)');
    var visible = false;

    function ajustarVideo() {
      if (visible && !document.hidden && !movimiento.matches && !visor.open) {
        video.play().catch(function () { /* Los controles permiten reproducirlo manualmente. */ });
      } else {
        video.pause();
      }
    }

    if ('IntersectionObserver' in window) {
      var observador = new IntersectionObserver(function (entradas) {
        visible = entradas[entradas.length - 1].isIntersecting;
        if (!movimiento.matches || !visible) ajustarVideo();
      });
      observador.observe(video);
      movimiento.addEventListener('change', ajustarVideo);
      document.addEventListener('visibilitychange', ajustarVideo);
    }

    if (!visor.showModal) return;
    var enlaces = $$('.obra-abrir', galeria);
    var contenido = $('.obras-contenido', visor);
    var pie = $('.obras-pie', visor);
    var cerrar = $('.obras-cerrar', visor);
    var anterior = $('.obras-anterior', visor);
    var siguiente = $('.obras-siguiente', visor);
    var indice = 0;
    var activador;
    var toque;
    var pulsacionFuera = false;

    function limpiarContenido() {
      var videoVisor = $('video', contenido);
      if (videoVisor) videoVisor.pause();
      contenido.replaceChildren();
    }

    function mostrar(posicion) {
      indice = (posicion + enlaces.length) % enlaces.length;
      var enlace = enlaces[indice];
      var foto = $('picture', enlace);
      var medio = (foto || video).cloneNode(true);
      limpiarContenido();
      if (foto) {
        $('img', medio).loading = 'eager';
      } else {
        medio.classList.remove('obra-video');
        medio.setAttribute('aria-describedby', pie.id);
      }
      contenido.appendChild(medio);
      pie.textContent = $('figcaption', enlace.closest('figure')).textContent;
    }

    enlaces.forEach(function (enlace, posicion) {
      enlace.setAttribute('aria-haspopup', 'dialog');
      enlace.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        activador = enlace;
        visor.showModal();
        video.pause();
        mostrar(posicion);
      });
    });

    anterior.addEventListener('click', function () { mostrar(indice - 1); });
    siguiente.addEventListener('click', function () { mostrar(indice + 1); });
    cerrar.addEventListener('click', function () { visor.close(); });
    visor.addEventListener('close', function () {
      if (visor.open) return;
      limpiarContenido();
      toque = null;
      activador.focus({ preventScroll: true });
      ajustarVideo();
    });
    visor.addEventListener('pointerdown', function (e) { pulsacionFuera = e.target === visor; });
    visor.addEventListener('click', function (e) {
      if (!pulsacionFuera || e.target !== visor) return;
      var limites = visor.getBoundingClientRect();
      if (e.clientX < limites.left || e.clientX >= limites.right ||
          e.clientY < limites.top || e.clientY >= limites.bottom) visor.close();
    });

    visor.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === cerrar) {
          e.preventDefault();
          siguiente.focus();
        } else if (!e.shiftKey && document.activeElement === siguiente) {
          e.preventDefault();
          cerrar.focus();
        }
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.tagName !== 'VIDEO') {
        e.preventDefault();
        mostrar(indice + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });

    contenido.addEventListener('touchstart', function (e) {
      toque = null;
      if (e.touches.length !== 1) return;
      var inicio = e.touches[0];
      if (e.target.tagName === 'VIDEO' && inicio.clientY > e.target.getBoundingClientRect().bottom - 56) return;
      toque = inicio;
    }, { passive: true });
    contenido.addEventListener('touchend', function (e) {
      if (!toque) return;
      var fin = e.changedTouches[0];
      var dx = fin.clientX - toque.clientX;
      var dy = fin.clientY - toque.clientY;
      toque = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) mostrar(indice + (dx < 0 ? 1 : -1));
    }, { passive: true });
    contenido.addEventListener('touchcancel', function () { toque = null; });
  })();

  /* ── Plomada de la portada: oscila y se queda quieta, a plomo (animación CSS) ── */
  (function () {
    var svg = $('#plomoSvg'), ok = $('#plomoOk');
    if (!svg) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function soltar() {
      if (reduce) { ok.classList.add('on'); return; }
      ok.classList.remove('on');
      svg.classList.remove('oscila'); void svg.getBoundingClientRect(); svg.classList.add('oscila');
    }
    $('#pendulo').addEventListener('animationend', function () { ok.classList.add('on'); });
    soltar();
    $('#plomoToca').addEventListener('click', soltar);
    svg.addEventListener('click', soltar);
  })();

  renderTodo();
  if (location.hash.length > 1) {
    var destino = document.getElementById(location.hash.slice(1));
    if (destino) setTimeout(function () { destino.scrollIntoView({ block: 'start' }); }, 60);
  }
  if (/[?&]demo=ver/.test(location.search)) setTimeout(function () { $('#btnVer').click(); }, 300);
})();
