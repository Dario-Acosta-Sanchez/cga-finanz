#!/usr/bin/env python3
"""Genera las páginas de servicio de cgafinanz.es (SEO local) a partir de la portada.

Uso:  python3 _herramientas/paginas_servicio.py   (desde la raíz del repo)
- Toma los símbolos SVG de index.html, así el logo y los iconos son los mismos.
- Escribe <slug>/index.html para cada servicio y actualiza sitemap.xml.
- Jekyll no publica las carpetas que empiezan por «_», así que este script no se sirve.
Textos: solo lo que ya dice la portada (sin inventar precios ni promesas).
"""
import datetime as dt
import html
import json
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://cgafinanz.es'
HOY = dt.date.today().isoformat()
idx = (RAIZ / 'index.html').read_text()
SIMBOLOS = re.search(r'<!-- ===== Símbolos SVG ===== -->\s*(<svg.*?</svg>)', idx, re.S).group(1)

TEL, TEL_TXT, WA = '+34646818554', '646 81 85 54', 'https://wa.me/34646818554'

PAGINAS = [
 dict(slug='ahorro-facturas', menu='Ahorro en facturas', icono='i-down',
      titulo='Ahorro en facturas de luz, telefonía, alarmas y seguros en Fernán Núñez',
      title='Ahorro en facturas de luz, teléfono y seguros en Fernán Núñez · CGA Finanz',
      desc='Revisamos gratis lo que pagas en luz, comunicaciones, alarmas y seguros en Fernán Núñez y la provincia de Córdoba. Hasta un 40 % de ahorro según lo que contrates.',
      lead='Revisamos gratis lo que ya pagas en luz, comunicaciones, alarmas y seguros, negociamos por ti con los proveedores y lo tramitamos todo. Para particulares, autónomos, pymes y comunidades de vecinos de Fernán Núñez y de toda la provincia de Córdoba.',
      incluye=[('Luz y energía', 'Revisamos tu tarifa y tu potencia y buscamos mejores condiciones.'),
               ('Comunicaciones', 'Móvil, fibra y fijo. Somos distribuidores oficiales de Digi.'),
               ('Alarmas', 'Mismo nivel de seguridad, mejor precio.'),
               ('Seguros', 'Coche, hogar, vida, salud, decesos o negocio.'),
               ('Combustible', 'Tarjeta de descuento para el transporte de tu empresa (hasta un 20 %).')],
      para=['Particulares que quieren pagar menos cada mes', 'Autónomos y pymes con varias facturas fijas', 'Comunidades de vecinos (luz de zonas comunes, ascensor, seguros)'],
      dato=('hasta', '40 %', 'de ahorro en tus facturas, según los servicios que contrates'),
      faq=[('¿Cuánto cuesta el estudio?', 'Nada. El análisis de tus facturas es gratis y sin compromiso.'),
           ('¿Qué necesito traer?', 'Una factura reciente de cada servicio. Puedes mandarnos una foto por WhatsApp.'),
           ('¿Tengo que hacer yo los cambios?', 'No. Nosotros lo contratamos con el proveedor y tramitamos todo, facturas incluidas.')]),
 dict(slug='digi-fernan-nunez', menu='Digi en Fernán Núñez', icono='i-phone',
      titulo='Distribuidor oficial de Digi en Fernán Núñez',
      title='Digi en Fernán Núñez: móvil y fibra · Distribuidor oficial · CGA Finanz',
      desc='Contrata Digi (móvil, fibra y fijo) en Fernán Núñez con un distribuidor oficial: CGA Finanz, Calle La Feria 25. Te hacemos la portabilidad y todos los trámites.',
      lead='¿Quieres pasarte a Digi en Fernán Núñez? En CGA Finanz somos distribuidores oficiales: te asesoramos, comparamos con lo que pagas ahora y te hacemos el alta y la portabilidad sin que tengas que pelearte con nadie.',
      incluye=[('Móvil', 'Te traemos tu número de siempre (portabilidad).'),
               ('Fibra y fijo', 'Para tu casa o tu negocio.'),
               ('Comparativa', 'Te decimos cuánto vas a pagar frente a tu compañía actual antes de cambiar.'),
               ('Trámites', 'Alta, portabilidad y seguimiento: lo hacemos nosotros.')],
      para=['Particulares de Fernán Núñez y alrededores', 'Autónomos y negocios con varias líneas', 'Quien quiera una persona de confianza en el pueblo en lugar de un call center'],
      dato=None,
      faq=[('¿Dónde estáis?', 'En Calle La Feria, 25, Bajo, en Fernán Núñez (Córdoba).'),
           ('¿Puedo mantener mi número?', 'Sí, hacemos la portabilidad de tu número.'),
           ('¿Hay que pedir cita?', 'No es necesario: pásate en horario de oficina o escríbenos por WhatsApp.')]),
 dict(slug='servicios-empresas', menu='Servicios para empresas', icono='i-brief',
      titulo='Contabilidad, asesoramiento legal y servicios para empresas en Fernán Núñez',
      title='Contabilidad y servicios para autónomos y pymes en Fernán Núñez · CGA Finanz',
      desc='Contabilidad, asesoramiento legal, laboral, mercantil, civil y fiscal, contratación y búsqueda de personal para autónomos y pymes de Fernán Núñez y Córdoba, a coste inferior.',
      lead='Ponemos a tu alcance los servicios que tu negocio necesita, con profesionales de confianza y a un coste inferior al habitual. Tú te ocupas de tu negocio; nosotros, de lo demás.',
      incluye=[('Contabilidad', 'Tu contabilidad al día, por menos (hasta un 40 %).'),
               ('Asesoramiento legal', 'Consultas gratis con un equipo de abogados y, si contratas el bufete, a coste reducido.'),
               ('Laboral, mercantil, civil y fiscal', 'Todas las áreas que tu empresa necesita cubrir.'),
               ('Contratación de personal', 'Altas y trámites de tus trabajadores (hasta un 20 % menos).'),
               ('Búsqueda de personal', 'Gratis, a través de nuestro registro de profesionales.'),
               ('Proveedores', 'Mayoristas con precios negociados para el comercio y la empresa.'),
               ('Proyección y planificación', 'Planifica el futuro de tu negocio con números.')],
      para=['Autónomos que empiezan o quieren pagar menos', 'Pymes y comercios de Fernán Núñez y de la provincia de Córdoba', 'Asesorías, gestorías y bufetes que quieran colaborar con nosotros'],
      dato=('hasta', '40 %', 'menos en contabilidad frente al precio habitual'),
      faq=[('¿Sois una gestoría?', 'Somos una consultora de gestión: trabajamos con profesionales colaboradores y negociamos por ti mejores condiciones.'),
           ('¿El asesoramiento legal es gratis?', 'La consulta, sí. Si necesitas contratar el bufete, lo tienes a coste reducido.'),
           ('¿Trabajáis fuera de Fernán Núñez?', 'Sí, en toda la provincia de Córdoba.')]),
 dict(slug='comunidades-de-vecinos', menu='Comunidades de vecinos', icono='i-users',
      titulo='Ahorro y mantenimiento para comunidades de vecinos en Fernán Núñez y Córdoba',
      title='Comunidades de vecinos: ahorro y mantenimiento en Fernán Núñez · CGA Finanz',
      desc='Ahorro en la luz, seguros y servicios de la comunidad, y mantenimiento (jardinería, limpieza, piscinas, obras, electricidad) a coste inferior en Fernán Núñez y Córdoba.',
      lead='Reducimos los gastos fijos de tu comunidad y te conseguimos el mantenimiento a coste inferior. Trabajamos con presidentes y administradores de fincas.',
      incluye=[('Facturas de la comunidad', 'Luz de zonas comunes, ascensor, comunicaciones y seguros.'),
               ('Mantenimiento', 'Jardinería, limpieza, piscinas, obras y electricidad (hasta un 20 % menos).'),
               ('Seguridad', 'Alarmas y seguros de la comunidad revisados.'),
               ('Administradores de fincas', 'Colabora con nosotros y ofrece ahorro a tus comunidades.')],
      para=['Presidentes de comunidad', 'Administradores de fincas', 'Urbanizaciones con piscina o zonas verdes'],
      dato=None,
      faq=[('¿Cuánto cuesta revisar los gastos de la comunidad?', 'Nada: el estudio es gratis y sin compromiso.'),
           ('¿Soy administrador de fincas, puedo colaborar?', 'Sí: firmamos un contrato de colaboración y cobras una comisión por lo que se contrate gracias a ti.')]),
 dict(slug='diseno-web-y-marca', menu='Diseño, web y redes', icono='i-pen',
      titulo='Diseño de logo, página web y redes sociales en Fernán Núñez',
      title='Diseño de logo, web y redes sociales en Fernán Núñez · CGA Finanz',
      desc='Logo, página web, flyers, vídeo corporativo y redes sociales para negocios de Fernán Núñez y Córdoba. Diagnóstico de imagen gratis y planes cerrados.',
      lead='Tu negocio también entra por los ojos. Te hacemos un diagnóstico gratis de tus redes y de tu imagen y te proponemos planes cerrados: del logo y unas redes al día a una marca completa con web y app.',
      incluye=[('Diagnóstico de imagen', 'Gratis: revisamos tus redes y tu comunicación y te proponemos cómo actualizar tu logo.'),
               ('Logo y manual de marca', 'Desde un rediseño hasta un manual corporativo completo.'),
               ('Página web', 'Sencilla, con galería y formulario, o de hasta 10 apartados.'),
               ('Redes sociales', 'Portada, perfil e historias destacadas renovadas.'),
               ('Flyers y vídeo', 'Flyers, animación del logo y vídeo corporativo.'),
               ('App móvil', 'En el plan Full.')],
      para=['Negocios sin web o con una web anticuada', 'Comercios que quieren renovar su imagen', 'Empresas que necesitan vídeo y redes al día'],
      dato=None,
      faq=[('¿Cómo empezamos?', 'Nos conocemos en la oficina o te llamamos, estudiamos tu imagen actual y te presentamos propuestas en persona.'),
           ('¿La web tiene mantenimiento?', 'Pago único, salvo otro acuerdo, y un mantenimiento anual de coste reducido.')]),
]
EXTRA = [('seguros', 'Seguros')]  # páginas que ya existen

CSS_EXTRA = """<style>
.miga{font-size:.9rem;opacity:.8;margin-bottom:10px}.miga a{color:inherit}
.hero .lead{max-width:62ch}
.serv-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.serv-links a{display:inline-flex;padding:8px 16px;border-radius:999px;border:1.5px solid var(--linea);background:#fff;color:var(--petroleo);font:600 .95rem var(--titulo);text-decoration:none}
.serv-links a[aria-current]{background:var(--petroleo);color:#fff;border-color:var(--petroleo)}
.dato{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-top:28px;padding:18px 22px;border-radius:var(--r);background:var(--petroleo);color:var(--claro)}
.dato b{font:800 2.2rem var(--titulo);color:#fff}.dato small{text-transform:uppercase;letter-spacing:.08em;font-size:.8rem}
.faq{display:grid;gap:12px;max-width:820px}.faq details{background:#fff;border:1px solid var(--linea);border-radius:var(--r);padding:16px 20px}
.faq summary{font:700 1.05rem var(--titulo);color:var(--petroleo);cursor:pointer}.faq p{margin-top:8px;color:var(--suave)}
</style>"""

e = html.escape


def enlaces(actual):
    todas = [(p['slug'], p['menu']) for p in PAGINAS] + EXTRA
    return ''.join(f'<a href="/{s}/"{" aria-current=page" if s == actual else ""}>{e(t)}</a>' for s, t in todas)


def pagina(p):
    url = f"{URL}/{p['slug']}/"
    ld = [{
        '@context': 'https://schema.org', '@type': 'Service', 'name': p['titulo'], 'description': p['desc'], 'url': url,
        'serviceType': p['menu'],
        'areaServed': [{'@type': 'City', 'name': 'Fernán Núñez'}, {'@type': 'AdministrativeArea', 'name': 'Provincia de Córdoba'}],
        'provider': {'@type': 'ProfessionalService', 'name': 'CGA Finanz', 'url': URL + '/', 'telephone': '+34 646 81 85 54',
                     'address': {'@type': 'PostalAddress', 'streetAddress': 'Calle La Feria, 25, Bajo', 'postalCode': '14520',
                                 'addressLocality': 'Fernán Núñez', 'addressRegion': 'Córdoba', 'addressCountry': 'ES'}}},
        {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'CGA Finanz', 'item': URL + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': p['menu'], 'item': url}]},
        {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in p['faq']]}]
    cards = ''.join(f'<article class="card"><h4>{e(a)}</h4><p>{e(b)}</p></article>' for a, b in p['incluye'])
    para = ''.join(f'<li>{e(x)}</li>' for x in p['para'])
    dato = f'<div class="dato"><small>{p["dato"][0]}</small><b>{p["dato"][1]}</b><span>{e(p["dato"][2])}</span></div>' if p['dato'] else ''
    faq = ''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in p['faq'])
    return f"""<!doctype html>
<html lang="es" data-precios="ocultos" data-porcentajes="visibles">
<!-- Generada por _herramientas/paginas_servicio.py: cambiar allí y volver a ejecutar. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(p['title'])}</title>
<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#1C4041">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{URL}/img/cga-finanz-logo.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
{CSS_EXTRA}
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1)}
</script>
</head>
<body>
{SIMBOLOS}
<header class="nav" id="nav">
  <div class="wrap nav-in">
    <a href="/" class="nav-logo" aria-label="CGA Finanz, ir a la portada"><svg viewBox="0 0 1100 530"><use href="#logo"/></svg></a>
    <button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="navMenu"><svg class="ico" aria-hidden="true"><use href="#i-menu"/></svg><span>Menú</span></button>
    <nav class="nav-menu" id="navMenu" aria-label="Principal">
      <a href="/">Inicio</a>
      <a href="/#servicios">Servicios</a>
      <a href="#preguntas">Preguntas</a>
      <a href="#contacto">Contacto</a>
      <a href="#contacto" class="btn btn-dark nav-cta" data-tel><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>Llámanos</a>
    </nav>
  </div>
</header>
<main>
<section class="hero">
  <div class="wrap hero-in">
    <p class="miga"><a href="/">CGA Finanz</a> › {e(p['menu'])}</p>
    <p class="eyebrow light">Fernán Núñez · Córdoba</p>
    <h1 style="max-width:22ch">{e(p['titulo'])}</h1>
    <p class="lead light">{e(p['lead'])}</p>
    <div class="ctas">
      <a href="tel:{TEL}" class="btn btn-accent btn-lg" data-tel><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>Llámanos</a>
      <a href="{WA}" class="btn btn-line-light btn-lg" data-wa><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>WhatsApp</a>
      <a href="/cita/" class="btn btn-line-light btn-lg"><svg class="ico" aria-hidden="true"><use href="#i-cal"/></svg>Pide cita</a>
    </div>
  </div>
</section>
<section class="sec sec-alt">
  <div class="wrap">
    <div class="head"><p class="eyebrow"><svg class="tri" aria-hidden="true"><use href="#tri"/></svg>Qué incluye</p><h2>Lo que hacemos por ti</h2></div>
    <div class="cards">{cards}</div>
    {dato}
  </div>
</section>
<section class="sec">
  <div class="wrap split">
    <div>
      <p class="eyebrow"><svg class="tri" aria-hidden="true"><use href="#tri"/></svg>Para quién</p>
      <h2>Pensado para</h2>
      <ul class="lista lista-grande">{para}</ul>
    </div>
    <div>
      <p class="eyebrow"><svg class="tri" aria-hidden="true"><use href="#tri"/></svg>Cómo funciona</p>
      <h2>Así de sencillo</h2>
      <ul class="lista lista-grande"><li><b>Contacto:</b> te llamamos nosotros o nos escribes tú.</li><li><b>Análisis:</b> estudiamos lo que pagas y lo que necesitas.</li><li><b>Propuesta:</b> a tu medida, con tu descuento.</li><li><b>Gestión:</b> lo contratamos y tramitamos todo.</li></ul>
    </div>
  </div>
</section>
<section class="sec sec-alt" id="preguntas">
  <div class="wrap">
    <div class="head"><p class="eyebrow"><svg class="tri" aria-hidden="true"><use href="#tri"/></svg>Preguntas frecuentes</p><h2>Lo que nos suelen preguntar</h2></div>
    <div class="faq">{faq}</div>
  </div>
</section>
<section class="sec" id="contacto">
  <div class="wrap">
    <div class="head"><p class="eyebrow"><svg class="tri" aria-hidden="true"><use href="#tri"/></svg>Contacto</p><h2>Cuéntanos qué pagas y qué necesitas.</h2>
    <p class="lead">Te atiende Martín, en la oficina de Fernán Núñez.</p></div>
    <dl class="datos">
      <div><dt><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>Teléfono y WhatsApp</dt><dd><a href="tel:{TEL}">{TEL_TXT}</a></dd></div>
      <div><dt><svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>Teléfono fijo</dt><dd><a href="tel:+34857700232">857 70 02 32</a></dd></div>
      <div><dt><svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>Dirección</dt><dd>Calle La Feria, 25, Bajo<br>14520 Fernán Núñez (Córdoba)</dd></div>
      <div><dt><svg class="ico" aria-hidden="true"><use href="#i-clock"/></svg>Horario</dt><dd>Lunes a jueves: 9:30–13:30 y 17:00–19:30<br>Viernes: 9:30–13:30</dd></div>
    </dl>
    <p class="eyebrow" style="margin-top:36px">Más servicios</p>
    <nav class="serv-links" aria-label="Servicios">{enlaces(p['slug'])}</nav>
  </div>
</section>
</main>
<footer class="pie">
  <div class="wrap pie-in">
    <svg class="pie-logo" viewBox="0 0 1100 530" role="img" aria-label="CGA Finanz"><use href="#logo"/></svg>
    <p class="pie-lema">Colaboración · Gestión · Asesoramiento</p>
    <nav class="pie-links" aria-label="Legal"><a href="/legal.html#aviso-legal">Aviso legal</a><a href="/legal.html#privacidad">Privacidad</a><a href="/legal.html#cookies">Cookies</a></nav>
    <p class="pie-redes">
      <a href="https://www.instagram.com/cgaf_es/" target="_blank" rel="noopener" title="Instagram de CGA Finanz"><svg class="ico" aria-hidden="true"><use href="#i-ig"/></svg>@cgaf_es</a>
      <a href="https://www.linkedin.com/company/cga-finanz/" target="_blank" rel="noopener" title="LinkedIn de CGA Finanz"><svg class="ico" aria-hidden="true"><use href="#i-in"/></svg>LinkedIn</a>
      <a href="https://g.page/r/CZDN6pGGDoLSEBM/review" target="_blank" rel="noopener" title="Déjanos tu opinión en Google"><svg class="ico" aria-hidden="true"><use href="#i-star"/></svg>Opiniones en Google</a>
    </p>
    <p class="pie-copy">© <span id="y">2026</span> CGA Finanz</p>
  </div>
</footer>
<a href="{WA}" class="wa-flot" data-wa aria-label="Escríbenos por WhatsApp"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg></a>
<script src="/script.js"></script>
</body>
</html>
"""


for p in PAGINAS:
    d = RAIZ / p['slug']; d.mkdir(exist_ok=True)
    (d / 'index.html').write_text(pagina(p))

urls = [('/', HOY)] + [(f"/{p['slug']}/", HOY) for p in PAGINAS] + [('/seguros/', '2026-12-04'), ('/cita/', '2026-12-11')]
(RAIZ / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                  + ''.join(f'  <url><loc>{URL}{u}</loc><lastmod>{m}</lastmod></url>\n' for u, m in urls) + '</urlset>\n')
print('Generadas:', ', '.join(p['slug'] for p in PAGINAS))
