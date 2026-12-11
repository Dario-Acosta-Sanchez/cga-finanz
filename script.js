// ===== CONFIG: datos de contacto =====
// [PENDIENTE] Rellenar cuando se confirmen. Mientras estén vacíos, los botones
// de llamar y WhatsApp llevan a la sección de contacto y los formularios avisan.
const CONFIG = {
  telefono: '646 81 85 54',   // se muestra tal cual
  whatsapp: '34646818554',   // solo cifras con prefijo
  fijo: '857 70 02 32',       // teléfono fijo de la oficina
  email: 'cgaespain@gmail.com',
};

const soloCifras = (s) => s.replace(/\D/g, '');

// Enlaces de llamar y WhatsApp
if (CONFIG.telefono) {
  document.querySelectorAll('[data-tel]').forEach((a) => { a.href = 'tel:+34' + soloCifras(CONFIG.telefono).replace(/^34/, ''); });
}
if (CONFIG.whatsapp) {
  document.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = 'https://wa.me/' + soloCifras(CONFIG.whatsapp);
    a.target = '_blank'; a.rel = 'noopener';
  });
}

// Datos visibles en la sección de contacto
const pintar = (clave, html) => { const dd = document.querySelector(`[data-txt="${clave}"]`); if (dd) dd.innerHTML = html; };
if (CONFIG.telefono) pintar('telefono', `<a href="tel:+34${soloCifras(CONFIG.telefono).replace(/^34/, '')}">${CONFIG.telefono}</a>`
  + (CONFIG.fijo ? ` (móvil)<br><a href="tel:+34${soloCifras(CONFIG.fijo)}">${CONFIG.fijo}</a> (fijo)` : ''));
if (CONFIG.whatsapp) pintar('whatsapp', `<a href="https://wa.me/${soloCifras(CONFIG.whatsapp)}" target="_blank" rel="noopener">${CONFIG.telefono}</a>`);
if (CONFIG.email) pintar('email', `<a href="mailto:${CONFIG.email}">${CONFIG.email}</a>`);

// Menú móvil
const nav = document.getElementById('nav');
const toggle = document.getElementById('navToggle');
const cerrarMenu = () => { nav.classList.remove('abierto'); toggle.setAttribute('aria-expanded', 'false'); };
toggle.addEventListener('click', () => {
  const abierto = nav.classList.toggle('abierto');
  toggle.setAttribute('aria-expanded', String(abierto));
});
document.querySelectorAll('#navMenu a').forEach((a) => a.addEventListener('click', cerrarMenu));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenu(); });

// Formularios: sin servidor. Componen el mensaje y lo abren en WhatsApp o en el correo.
document.querySelectorAll('form[data-form]').forEach((form) => {
  const msg = form.querySelector('.form-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach((el) => {
      const vacio = el.type === 'checkbox' ? !el.checked : !el.value.trim();
      el.classList.toggle('campo-error', vacio);
      if (vacio) ok = false;
    });
    if (!ok) { msg.textContent = 'Revisa los campos obligatorios y acepta la política de privacidad.'; return; }

    const titulo = form.dataset.form === 'colabora' ? 'Quiero colaborar con CGA Finanz' : 'Contacto desde la web de CGA Finanz';
    const lineas = [titulo];
    new FormData(form).forEach((v, k) => { if (k !== 'privacidad' && String(v).trim()) lineas.push(`${k[0].toUpperCase() + k.slice(1)}: ${v}`); });
    const texto = lineas.join('\n');

    if (CONFIG.whatsapp) {
      window.open(`https://wa.me/${soloCifras(CONFIG.whatsapp)}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
      msg.textContent = 'Te abrimos WhatsApp con tu mensaje listo para enviar.';
    } else if (CONFIG.email) {
      location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(texto)}`;
      msg.textContent = 'Te abrimos el correo con tu mensaje listo para enviar.';
    } else {
      msg.textContent = '[PENDIENTE] El formulario aún no está conectado: faltan el WhatsApp o el correo de CGA.';
    }
  });
});

document.getElementById('y').textContent = new Date().getFullYear();
