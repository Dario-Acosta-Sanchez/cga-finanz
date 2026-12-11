'use strict';

const CONFIG_RESERVAS = {
  dias: [6, 0],
  turnos: ['11:00', '12:30'],
  duracion: 60,
  aforo: 20,
  festivosCerrados: [],
  telefono: '957 380 087',
};

const zona = 'Europe/Madrid';
const fechaMadrid = new Intl.DateTimeFormat('sv-SE', { timeZone: zona });
const fechaLarga = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });
const nombreMes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const formulario = document.querySelector('#form-reserva');
const calendario = document.querySelector('#dias-reserva');
const tituloMes = document.querySelector('#mes-reserva');
const etiquetaFecha = document.querySelector('#fecha-reserva');
const anterior = document.querySelector('#mes-anterior');
const siguiente = document.querySelector('#mes-siguiente');
const turno = document.querySelector('#turno-reserva');
const personas = document.querySelector('#personas-reserva');
const nombre = document.querySelector('#nombre-reserva');
const telefono = document.querySelector('#telefono-reserva');
const correo = document.querySelector('#correo-reserva');
const tipo = document.querySelector('#tipo-reserva');
const privacidad = document.querySelector('#privacidad-reserva');
const error = document.querySelector('#error-reserva');
const editor = document.querySelector('#reserva-editor');
const confirmacion = document.querySelector('#confirmacion-reserva');
const resumen = document.querySelector('#resumen-reserva');
const enviar = formulario.querySelector('[type=submit]');
const clave = fecha => fecha.toISOString().slice(0, 10);
const hoy = () => fechaMadrid.format(new Date());
const mesDe = fecha => new Date(fecha.slice(0, 7) + '-01T00:00:00Z');
let mes = mesDe(hoy());
let seleccion;
let evento;

for (const enlace of document.querySelectorAll('[data-telefono-ayuntamiento]')) {
  enlace.textContent = CONFIG_RESERVAS.telefono;
  enlace.href = 'tel:+34' + CONFIG_RESERVAS.telefono.replace(/\s/g, '');
}

function plazas(fecha, indice) {
  const [, numeroMes, dia] = clave(fecha).split('-').map(Number);
  const semilla = dia + numeroMes * 11 + fecha.getUTCFullYear();
  if (semilla % 5 === 0) return 0;
  return (semilla * 11 + indice * 13) % (CONFIG_RESERVAS.aforo + 1);
}

function plazasDelTurno(fecha, indice, ahora) {
  const inicio = fechaCalendario(clave(fecha), CONFIG_RESERVAS.turnos[indice]);
  return inicio > ahora ? plazas(fecha, indice) : 0;
}

function pintarDias() {
  const fechaActual = hoy();
  const ahora = new Date();
  tituloMes.textContent = nombreMes.format(mes);
  anterior.disabled = mes <= mesDe(hoy());
  calendario.replaceChildren();
  for (const [corto, completo] of [['L', 'Lunes'], ['M', 'Martes'], ['X', 'Miércoles'], ['J', 'Jueves'], ['V', 'Viernes'], ['S', 'Sábado'], ['D', 'Domingo']]) {
    const etiqueta = document.createElement('span');
    etiqueta.textContent = corto;
    etiqueta.setAttribute('aria-label', completo);
    calendario.append(etiqueta);
  }
  for (let i = 0; i < (mes.getUTCDay() + 6) % 7; i++) {
    calendario.append(document.createElement('span'));
  }
  const fecha = new Date(mes);
  while (fecha.getUTCMonth() === mes.getUTCMonth()) {
    const fechaISO = clave(fecha);
    const conVisita = fechaISO >= fechaActual && CONFIG_RESERVAS.dias.includes(fecha.getUTCDay())
      && !CONFIG_RESERVAS.festivosCerrados.includes(fechaISO);
    const disponibles = conVisita && CONFIG_RESERVAS.turnos.some((_, i) => plazasDelTurno(fecha, i, ahora) > 0);
    const casilla = document.createElement(conVisita ? 'button' : 'span');
    casilla.className = 'dia-reserva';
    casilla.textContent = fecha.getUTCDate();
    if (conVisita) {
      casilla.type = 'button';
      casilla.dataset.fecha = fechaISO;
      casilla.disabled = !disponibles;
      casilla.setAttribute('aria-label', fechaLarga.format(fecha) + (disponibles ? ', con plazas' : ', completo'));
      casilla.setAttribute('aria-pressed', String(fechaISO === seleccion));
    }
    calendario.append(casilla);
    fecha.setUTCDate(fecha.getUTCDate() + 1);
  }
}

function cambiarMes(salto) {
  mes.setUTCMonth(mes.getUTCMonth() + salto);
  pintarDias();
  if (anterior.disabled && salto < 0) siguiente.focus();
}

function elegirFecha(fechaISO) {
  seleccion = fechaISO;
  const fecha = new Date(fechaISO);
  etiquetaFecha.textContent = fechaLarga.format(fecha) + ' · ' + CONFIG_RESERVAS.duracion + ' min de visita';
  turno.replaceChildren();
  const ahora = new Date();
  for (const [i, hora] of CONFIG_RESERVAS.turnos.entries()) {
    const libres = plazasDelTurno(fecha, i, ahora);
    const texto = libres ? libres + (libres === 1 ? ' plaza libre' : ' plazas libres') : 'completo';
    const opcion = new Option(hora + ' · ' + texto, hora);
    opcion.disabled = !libres;
    turno.append(opcion);
  }
  turno.selectedIndex = [...turno.options].findIndex(opcion => !opcion.disabled);
  for (const dia of calendario.querySelectorAll('button')) {
    dia.setAttribute('aria-pressed', String(dia.dataset.fecha === fechaISO));
  }
  quitarErrores();
}

function mostrarError(campo, mensaje) {
  error.textContent = mensaje;
  campo.setAttribute('aria-invalid', 'true');
  campo.setAttribute('aria-describedby', error.id);
  campo.focus();
}

function quitarErrores() {
  for (const campo of formulario.querySelectorAll('[aria-invalid]')) {
    campo.removeAttribute('aria-invalid');
    campo.removeAttribute('aria-describedby');
  }
  if (error.textContent) error.textContent = '';
}

function fechaCalendario(fechaISO, hora) {
  const horaLocal = Date.parse(fechaISO + 'T' + hora + ':00Z');
  const partes = new Intl.DateTimeFormat('en', { timeZone: zona, timeZoneName: 'longOffset' }).formatToParts(horaLocal);
  const desfase = partes.find(parte => parte.type === 'timeZoneName').value.replace('GMT', '');
  return new Date(Date.parse(fechaISO + 'T' + hora + ':00' + desfase));
}

function formatoICS(fecha) {
  return fecha.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

anterior.addEventListener('click', () => cambiarMes(-1));
siguiente.addEventListener('click', () => cambiarMes(1));
calendario.addEventListener('click', e => {
  const dia = e.target.closest('button[data-fecha]');
  if (dia) elegirFecha(dia.dataset.fecha);
});
formulario.addEventListener('input', quitarErrores);
formulario.addEventListener('submit', e => {
  e.preventDefault();
  quitarErrores();
  const primerDia = calendario.querySelector('button:not(:disabled)') || siguiente;
  if (!seleccion || seleccion < hoy()) {
    mostrarError(primerDia, 'Elige un día de visita con plazas disponibles.');
    return;
  }
  const indiceTurno = CONFIG_RESERVAS.turnos.indexOf(turno.value);
  if (indiceTurno < 0) {
    mostrarError(turno, 'Elige un turno con plazas disponibles.');
    return;
  }
  const libres = plazas(new Date(seleccion), indiceTurno);
  const cantidad = personas.valueAsNumber;
  const inicio = fechaCalendario(seleccion, turno.value);
  if (inicio <= new Date()) {
    mostrarError(turno, 'Este turno ya ha pasado. Elige otro turno u otro día.');
    return;
  }
  if (!personas.validity.valid) {
    mostrarError(personas, 'Indica entre 1 y 10 personas. Para grupos mayores, llama al Ayuntamiento.');
    return;
  }
  if (cantidad > libres) {
    mostrarError(personas, 'Quedan ' + libres + (libres === 1 ? ' plaza en este turno.' : ' plazas en este turno.') + ' Ajusta el grupo o elige otro turno.');
    return;
  }
  if (!nombre.value.trim()) {
    mostrarError(nombre, 'Escribe tu nombre.');
    return;
  }
  if (!/^\+?[\d\s().-]+$/.test(telefono.value.trim()) || telefono.value.replace(/\D/g, '').length < 9) {
    mostrarError(telefono, 'Escribe un número de teléfono válido con al menos 9 cifras.');
    return;
  }
  if (!correo.validity.valid) {
    mostrarError(correo, 'Escribe un correo electrónico válido.');
    return;
  }
  if (!privacidad.checked) {
    mostrarError(privacidad, 'Marca la casilla de privacidad para continuar.');
    return;
  }

  const referencia = 'PR-' + seleccion.slice(0, 4) + '-'
    + crypto.getRandomValues(new Uint16Array(1))[0].toString(16).padStart(4, '0').toUpperCase();
  evento = { inicio, referencia };
  const datos = [
    ['Fecha', fechaLarga.format(new Date(seleccion))],
    ['Turno', turno.value + ' · ' + CONFIG_RESERVAS.duracion + ' min'],
    ['Personas', cantidad],
    ['Nombre', nombre.value.trim()],
    ['Localizador', referencia],
  ];
  if (tipo.value) datos.push(['Tipo de visita', tipo.value]);
  resumen.replaceChildren();
  for (const [etiqueta, valor] of datos) {
    const grupo = document.createElement('div');
    const termino = document.createElement('dt');
    const detalle = document.createElement('dd');
    termino.textContent = etiqueta;
    detalle.textContent = valor;
    grupo.append(termino, detalle);
    resumen.append(grupo);
  }
  formulario.reset();
  editor.hidden = true;
  confirmacion.hidden = false;
  document.querySelector('#titulo-confirmacion').focus();
});

document.querySelector('#calendario-descarga').addEventListener('click', () => {
  const fin = new Date(evento.inicio.getTime() + CONFIG_RESERVAS.duracion * 60000);
  const contenido = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CGA Finanz//Palacio en Ruta//ES',
    'BEGIN:VEVENT',
    'UID:' + crypto.randomUUID() + '@cgafinanz.es',
    'DTSTAMP:' + formatoICS(new Date()),
    'DTSTART:' + formatoICS(evento.inicio),
    'DTEND:' + formatoICS(fin),
    'SUMMARY:Palacio en Ruta (demostración)',
    'LOCATION:Palacio Ducal de Fernán Núñez',
    'DESCRIPTION:Reserva de demostración ' + evento.referencia,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }));
  const descarga = document.createElement('a');
  descarga.href = url;
  descarga.download = 'palacio-en-ruta-' + evento.referencia + '.ics';
  descarga.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelector('#otra-reserva').addEventListener('click', () => {
  evento = undefined;
  seleccion = undefined;
  resumen.replaceChildren();
  mes = mesDe(hoy());
  turno.replaceChildren(new Option('Elige una fecha primero', ''));
  etiquetaFecha.textContent = 'Elige un día con plazas.';
  pintarDias();
  confirmacion.hidden = true;
  editor.hidden = false;
  (calendario.querySelector('button:not(:disabled)') || siguiente).focus();
});

pintarDias();
enviar.disabled = false;
