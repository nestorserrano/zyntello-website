import { useEffect, useState } from 'react'
import Icono from './Icono'
import SelectorIdioma from './SelectorIdioma'
import RedesSociales from './RedesSociales'
import { useIdioma } from '../hooks/useIdioma'
import { enAplicaciones, rutaPortada } from '../lib/vista'
import '../styles/Navbar.css'

// ⚠️ Cada sección lleva su CLAVE de traducción y su texto en español. El español se queda en el
//    código a propósito: es el respaldo si el panel no responde, así que el menú nunca sale con
//    las claves crudas ni en blanco.
const SECCIONES = [
  ['inicio',          'nav.inicio',          'Inicio'],
  ['servicios',       'nav.servicios',       'Servicios'],
  ['soluciones',      'nav.plataforma',      'Plataforma'],
  ['funcionalidades', 'nav.funcionalidades', 'Funcionalidades'],
  ['porque',          'nav.porque',          'Por qué'],
  ['portafolio',      'nav.portafolio',      'Portafolio'],
  ['nosotros',        'nav.nosotros',        'Nosotros'],
]

export default function Navbar() {
  const { t, idioma } = useIdioma()

  /* En la página de aplicaciones no hay hero con foto detrás, así que la barra va SIEMPRE
     opaca (con texto claro sobre fondo blanco no se leería), y los enlaces a secciones que
     solo están en la portada llevan a la portada. Catálogo y contacto sí están en esa página. */
  const apps = enAplicaciones()
  const ancla = (id) => (apps && id !== 'soluciones' && id !== 'contacto' ? `${rutaPortada(idioma)}#${id}` : `#${id}`)

  const [abierto, setAbierto] = useState(false)
  const [compacto, setCompacto] = useState(false)
  const [activa, setActiva] = useState(apps ? 'soluciones' : 'inicio')

  /* Navbar sólido en cuanto se despega del hero: sobre el vídeo claro, un
     navbar transparente deja los enlaces sin contraste garantizado. */
  useEffect(() => {
    const alScroll = () => {
      const abajo = window.scrollY > 24
      setCompacto(abajo)
      /* La barra de contacto se pliega al bajar, y con ella `--zy-navbar-h` (tokens.css):
         el aviso de idiomas, el menú móvil y el scroll por anclas la siguen sin tocarlos. */
      document.documentElement.classList.toggle('zy-desplazado', abajo)
    }
    alScroll()
    window.addEventListener('scroll', alScroll, { passive: true })
    return () => window.removeEventListener('scroll', alScroll)
  }, [])

  /* Marca en el menú la sección que se está viendo */
  useEffect(() => {
    const observador = new IntersectionObserver(
      entradas => {
        const visible = entradas
          .filter(e => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiva(visible.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, .25, .5] }
    )
    SECCIONES.forEach(([id]) => {
      const el = document.getElementById(id)
      if (el) observador.observe(el)
    })
    return () => observador.disconnect()
  }, [])

  return (
    /* ⚠️ Con el menú móvil abierto se pinta OPACA aunque esté arriba: sobre la foto la barra es
       transparente y lleva texto claro, y el panel desplegable no tiene foto detrás. */
    <nav className={`zy-nav ${compacto || abierto || apps ? 'zy-nav-compacto' : ''}`}>
      {/* Barra de contacto (formato Appicross). Solo escritorio y solo arriba del todo. */}
      <div className="zy-nav-barra">
        <div className="zy-nav-barra-caja container-fluid px-4 px-lg-5">
          <div className="zy-nav-barra-datos">
            <a href="tel:+18296399877" dir="ltr"><i className="fa-solid fa-phone" aria-hidden="true" /> +1 829 639 9877</a>
            <a href="mailto:info@zyntello.com"><i className="fa-regular fa-envelope" aria-hidden="true" /> info@zyntello.com</a>
          </div>
          <RedesSociales />
        </div>
      </div>

      <div className="zy-nav-caja container-fluid px-4 px-lg-5">

        <a className="zy-nav-marca" href={ancla('inicio')} onClick={() => setAbierto(false)}>
          <img src="/logos/zyntello_isotipo_transparente.png" alt="" width="58" height="58" />
          <span className="zy-nav-marca-texto">
            <strong>Zyntello</strong>
            <small>{t('nav.lema', 'Inteligencia Artificial · ERP · Tecnología Empresarial')}</small>
          </span>
        </a>

        <button
          type="button"
          className="zy-nav-hamburguesa"
          aria-expanded={abierto}
          aria-controls="zy-menu"
          /* ⚠️ No se ve: lo LEE un lector de pantalla. Dejarlo en español deja
             a quien navega a ciegas con las instrucciones en otro idioma. */
          aria-label={abierto ? t('a11y.menu.cerrar', 'Cerrar menú') : t('a11y.menu.abrir', 'Abrir menú')}
          onClick={() => setAbierto(a => !a)}
        >
          <Icono nombre={abierto ? 'cerrar' : 'menu'} size={24} />
        </button>

        <div id="zy-menu" className={`zy-nav-menu ${abierto ? 'zy-nav-menu-abierto' : ''}`}>
          <ul className="zy-nav-lista">
            {SECCIONES.map(([id, clave, etiqueta]) => (
              <li key={id}>
                <a
                  href={ancla(id)}
                  className={`zy-nav-enlace ${activa === id ? 'zy-nav-enlace-activo' : ''}`}
                  aria-current={activa === id ? 'true' : undefined}
                  onClick={() => setAbierto(false)}
                >
                  {t(clave, etiqueta)}
                </a>
              </li>
            ))}
            {/* [EVT-CART-2] La cartelera pública de Zyntello Eventos: vive en su propio dominio, así
                que no es un ancla de esta página ni lleva marca de sección activa. */}
            <li>
              <a href="https://eventos.zyntello.com/cartelera" className="zy-nav-enlace" onClick={() => setAbierto(false)}>
                {t('nav.eventos', 'Eventos')}
              </a>
            </li>
            <li>
              <a href="https://condominios.zyntello.com/unidades" className="zy-nav-enlace" onClick={() => setAbierto(false)}>
                {t('nav.inmuebles', 'Inmuebles')}
              </a>
            </li>
            <li>
              <a href="https://carwash.zyntello.com/directorio" className="zy-nav-enlace" onClick={() => setAbierto(false)}>
                {t('nav.lavaderos', 'Car Wash')}
              </a>
            </li>
          </ul>

          <div className="zy-nav-acciones">
            {/* ⚠️ El selector va ANTES del tema y VISIBLE: el sitio se adapta al idioma del
                navegador, y quien lo tenga en uno que no habla necesita corregirlo sin buscarlo. */}
            <SelectorIdioma />
            <a
              href="https://app.zyntello.com"
              className="zy-nav-acceso"
              onClick={() => setAbierto(false)}
            >
              {t('nav.acceder', 'Acceder')}
            </a>
            <a
              href="#contacto"
              className="zy-btn zy-btn-primario zy-nav-cta"
              onClick={() => setAbierto(false)}
            >
              {t('nav.contacto', 'Contacto')}
              <Icono nombre="flecha" size={17} className="zy-flecha" />
            </a>
          </div>
        </div>
      </div>
    </nav>
  )
}
