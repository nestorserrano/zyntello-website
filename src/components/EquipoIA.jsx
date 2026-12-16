import { useIdioma } from '../hooks/useIdioma'
import Icono from './Icono'
import '../styles/EquipoIA.css'

/**
 * [IATEAM-F0] «Tu empresa en un dispositivo»: la presentación de Zyntello IA Team en la portada.
 *
 * ⚠️ Sin precio a mano: el precio lo decide el admin y lo muestra la landing del módulo
 *    (`/equipo-ia/`), que lo lee de él. Escrito aquí, el primer cambio de precio lo dejaría mintiendo.
 * ⚠️ Solo promete lo que funciona hoy: web y app Android (chat, voz, reuniones y modo emergencia).
 * ⚠️ La maqueta del teléfono es decorativa (`aria-hidden`): su conversación ya está dicha en el
 *    texto, y un lector de pantalla la leería como si fuera un chat real.
 */
const AGENTES = [
  { nombre: 'Alma', clave: 'equipoia.agente.alma', rol: 'Tu asistente personal', color: '#7c3aed' },
  { nombre: 'Bruno', clave: 'equipoia.agente.bruno', rol: 'Ventas', color: '#0891b2' },
  { nombre: 'Félix', clave: 'equipoia.agente.felix', rol: 'Finanzas', color: '#0d9488' },
  { nombre: 'Clara', clave: 'equipoia.agente.clara', rol: 'Proyectos', color: '#db2777' },
]

const PUNTOS = [
  { clave: 'equipoia.punto.1', texto: 'Alma te escucha y te presenta al especialista que lo hará mejor.' },
  { clave: 'equipoia.punto.2', texto: 'Les escribes o les hablas; si quieres, te responden en voz alta.' },
  { clave: 'equipoia.punto.3', texto: 'Responden con la IA de tu propia cuenta, con tope de gasto mensual.' },
  { clave: 'equipoia.punto.4', texto: 'Cada conversación es solo tuya: ni el dueño de la cuenta la lee.' },
  { clave: 'equipoia.punto.5', texto: 'Modo emergencia: dices tu frase secreta y avisa a tus contactos con tu ubicación, aunque el teléfono esté bloqueado.' },
]

export default function EquipoIA() {
  const { t, idioma } = useIdioma()

  return (
    <section id="equipo-ia" className="zy-equipoia" aria-labelledby="equipoia-titulo">
      <div className="container-fluid px-4 px-lg-5">
        <div className="zy-equipoia-rejilla">

          <div className="zy-equipoia-texto zy-revelar">
            <p className="zy-equipoia-nuevo">
              <span className="zy-equipoia-punto-vivo" aria-hidden="true" />
              {t('equipoia.eyebrow', 'Nuevo · Zyntello IA Team')}
            </p>
            {/* ⚠️ Igual que la portada: el resalte de una palabra solo cae bien en español; los
                demás idiomas reciben la frase entera. */}
            <h2 id="equipoia-titulo" className="zy-equipoia-titulo">
              {idioma === 'es'
                ? <>Tu empresa, <span className="zy-equipoia-degradado">en un dispositivo.</span></>
                : t('equipoia.titulo', 'Tu empresa, en un dispositivo.')}
            </h2>
            <p className="zy-equipoia-bajada">
              {t('equipoia.bajada', 'Un equipo de agentes de inteligencia artificial que trabaja para ti desde el teléfono o la computadora: ventas, finanzas, proyectos. Tú decides; ellos preparan.')}
            </p>

            <ul className="zy-equipoia-puntos">
              {PUNTOS.map((p) => (
                <li key={p.clave}>
                  <span className="zy-equipoia-check" aria-hidden="true">✓</span>
                  {t(p.clave, p.texto)}
                </li>
              ))}
            </ul>

            <div className="zy-equipoia-botones">
              <a href="https://team.zyntello.com/demo" className="zy-btn zy-btn-primario" target="_blank" rel="noopener">
                {t('equipoia.cta.demo', 'Habla con Alma en el demo')}
                <Icono nombre="flecha" size={18} className="zy-flecha" />
              </a>
              <a href="/equipo-ia/" className="zy-btn zy-btn-fantasma">
                {t('equipoia.cta.mas', 'Conoce IA Team')}
              </a>
            </div>
            <p className="zy-equipoia-nota">
              {t('equipoia.nota', 'En la web y en la app Android: chat, voz y reuniones.')}
            </p>
          </div>

          <div className="zy-equipoia-escena zy-revelar" aria-hidden="true">
            <div className="zy-equipoia-halo" />
            <div className="zy-equipoia-telefono">
              <div className="zy-equipoia-camara" />
              <div className="zy-equipoia-cabecera">
                <span className="zy-equipoia-avatar" style={{ background: '#7c3aed' }}>A</span>
                <div>
                  <strong>Alma</strong>
                  <span className="zy-equipoia-estado">{t('equipoia.demo.estado', 'Escuchando…')}</span>
                </div>
                <span className="zy-equipoia-onda"><i /><i /><i /><i /></span>
              </div>
              <div className="zy-equipoia-chat">
                <p className="zy-equipoia-burbuja zy-yo">{t('equipoia.demo.pregunta', 'Alma, ¿cómo cerramos el mes en ventas?')}</p>
                <p className="zy-equipoia-burbuja zy-ella">{t('equipoia.demo.respuesta', 'Le pedí a Bruno el resumen: tres clientes por llamar hoy. ¿Te preparo los mensajes?')}</p>
                <p className="zy-equipoia-burbuja zy-yo zy-equipoia-tarde">{t('equipoia.demo.si', 'Sí, prepáralos.')}</p>
              </div>
              <div className="zy-equipoia-equipo">
                {AGENTES.map((a) => (
                  <span key={a.nombre} className="zy-equipoia-miembro">
                    <span className="zy-equipoia-avatar zy-mini" style={{ background: a.color }}>{a.nombre[0]}</span>
                    <span>{a.nombre}<small>{t(a.clave, a.rol)}</small></span>
                  </span>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
