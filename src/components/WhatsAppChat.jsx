import { useState, useEffect, useRef } from 'react'
import { useIdioma } from '../hooks/useIdioma'
import { claveChat } from '../lib/claveChat'

/* ⚠️⚠️ EN ESTE COMPONENTE SE TRADUCE LO QUE SE MUESTRA, NUNCA LO QUE IDENTIFICA
   O LO QUE SE ENVÍA. Las dos cosas se romperían en silencio:

   1. El texto de cada opción **es la clave del mapa `siguiente`**
      (`nodo.siguiente[opcion]`). Traducirlo dejaría el chat mudo: el visitante
      pulsa y no pasa nada, sin ningún error en consola.
   2. El `historial` es lo que se manda a WhatsApp al final. Traducirlo haría
      llegar la consulta en chino o en árabe a quien la atiende en español.

   Por eso el español se queda donde está, mandando, y la traducción se busca
   al pintar: `t(claveChat(texto), texto)`. */

const NUMERO = '18296399877'

/**
 * El texto sin emojis, para el mensaje que viaja a WhatsApp.
 *
 * ⚠️⚠️ NO es una preferencia de estilo: WhatsApp entrega los emojis de esta URL
 * convertidos en el carácter de reemplazo. Medido en el mensaje RECIBIDO el
 * 2026-10-10 — los acentos y la viñeta llegan intactos, los emojis no. Quien
 * atiende lee una viñeta seguida de un rombo con interrogante en cada línea, y
 * eso no se lee como «un emoji que no cargó»: se lee como un sistema roto.
 *
 * Quitarlos no pierde nada. En el chat el emoji identifica la opción de un
 * vistazo dentro de una lista de doce; en el mensaje cada respuesta ya va en su
 * propia línea con su viñeta, así que ahí no distingue nada — solo decoraba.
 *
 * ⚠️ Se quitan también los selectores de variante (U+FE0F) y las banderas, que
 * son pares de indicadores regionales y NO entran en Extended_Pictographic. Sin
 * esa segunda parte, la bandera de República Dominicana dejaría dos caracteres
 * sueltos que WhatsApp vuelve a romper igual.
 */
function sinEmojis(texto) {
  return String(texto)
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

// ─── Árbol de conversación ────────────────────────────────────────────────────
const NODOS = {

  inicio: {
    mensajes: [
      '¡Hola! 👋 Bienvenido a **Zyntello**.',
      '¿En qué área podemos ayudarte hoy?'
    ],
    opciones: [
      '⚙️ Implementar un ERP / CRM',
      '🤖 Automatización con IA',
      '🛒 Desarrollo web y tiendas en línea',
      '📣 Marketing Digital',
      '🗳️ Consultoría Electoral & Política',
      '📊 Encuestas y Estudios de Mercado',
      '🔧 Soporte Técnico TI',
      '📒 Consultoría Contable',
      '👥 Colocación de Personal TI',
      '🖥️ Venta de Equipos y Software',
      '🏗️ Transformación Digital',
      '💬 Hablar con un asesor ahora',
    ],
    siguiente: {
      '⚙️ Implementar un ERP / CRM': 'erp_1',
      '🤖 Automatización con IA': 'ia_1',
      '🛒 Desarrollo web y tiendas en línea': 'web_1',
      '📣 Marketing Digital': 'mkt_1',
      '🗳️ Consultoría Electoral & Política': 'electoral_1',
      '📊 Encuestas y Estudios de Mercado': 'encuestas_1',
      '🔧 Soporte Técnico TI': 'soporte_1',
      '📒 Consultoría Contable': 'contable_1',
      '👥 Colocación de Personal TI': 'personal_1',
      '🖥️ Venta de Equipos y Software': 'equipos_1',
      '🏗️ Transformación Digital': 'transformacion_1',
      '💬 Hablar con un asesor ahora': 'convertir',
    }
  },

  // ── ERP ────────────────────────────────────────────────────────────────────
  erp_1: {
    mensajes: [
      '¡Excelente elección! Implementamos **Softland ERP**, **Profit 2K8/2K12** y **ODOO** — sistemas que centralizan contabilidad, inventario, ventas y operaciones en una sola plataforma.',
      '¿Cuál de estas situaciones describe mejor a tu empresa?'
    ],
    opciones: [
      '🔄 Tenemos un sistema desactualizado y queremos migrar',
      '🆕 No tenemos ERP, queremos implementar uno desde cero',
      '🔗 Queremos integrar el ERP con otras herramientas',
      '🤔 No sé cuál ERP nos conviene, necesito orientación',
    ],
    siguiente: {
      '🔄 Tenemos un sistema desactualizado y queremos migrar': 'erp_migracion',
      '🆕 No tenemos ERP, queremos implementar uno desde cero': 'erp_nuevo',
      '🔗 Queremos integrar el ERP con otras herramientas': 'erp_integracion',
      '🤔 No sé cuál ERP nos conviene, necesito orientación': 'erp_orientacion',
    }
  },
  erp_migracion: {
    mensajes: [
      'La migración de ERP es un proceso delicado pero completamente manejable con la metodología correcta.',
      'Trabajamos en **4 fases**: auditoría del sistema actual → parametrización → migración de datos históricos → capacitación y go-live. Garantizamos **cero pérdida de información**.',
      '¿Con qué sistema trabajan actualmente?'
    ],
    opciones: ['📄 Excel y procesos manuales', '💾 Software contable básico', '🖥️ Otro ERP u otro sistema', '📞 Prefiero explicarlo con un asesor'],
    siguiente: { default: 'erp_cierre' }
  },
  erp_nuevo: {
    mensajes: [
      'Perfecto. Para una implementación nueva, el primer paso es entender los módulos que tu empresa necesita: **contabilidad, inventario, compras, ventas, nómina, producción**, entre otros.',
      '¿Cuántos usuarios aproximadamente utilizarían el sistema?'
    ],
    opciones: ['👤 1 a 5 usuarios', '👥 6 a 20 usuarios', '🏢 Más de 20 usuarios'],
    siguiente: { default: 'erp_cierre' }
  },
  erp_integracion: {
    mensajes: [
      'La integración entre sistemas elimina la doble digitación y mantiene toda tu información sincronizada en tiempo real.',
      'Conectamos ERP con **e-commerce, POS, CRM, bancos, plataformas de facturación electrónica** y más.',
      '¿Qué sistema necesitas conectar con tu ERP?'
    ],
    opciones: ['🛒 Tienda online / e-commerce', '💳 Punto de venta (POS)', '🏦 Sistema bancario', '📧 CRM o plataforma de clientes', '🧾 Facturación electrónica'],
    siguiente: { default: 'erp_cierre' }
  },
  erp_orientacion: {
    mensajes: [
      'Con gusto te orientamos. La elección del ERP depende del tamaño de tu empresa, el sector y tu presupuesto.',
      '**Softland** es ideal para empresas medianas/grandes con operaciones complejas. **Profit** es perfecto para PyMEs en Venezuela y RD. **ODOO** es una excelente opción open-source altamente personalizable.',
      '¿En qué país opera tu empresa?'
    ],
    /* ⚠⚠ SIN banderas: en Windows el emoji de bandera no existe y el sistema lo pinta
       como el par de letras del país, asi que salía «DO República Dominicana». El resto de
       los emojis del chat sí se ven —no son indicadores regionales—, por eso se sustituyen
       por un icono de lugar en vez de quitarlos: la lista mantiene el patrón visual. */
    opciones: ['📍 República Dominicana', '📍 Venezuela', '📍 Colombia', '📍 Guatemala', '📍 Costa Rica', '🌎 Otro país'],
    siguiente: { default: 'erp_cierre' }
  },
  erp_cierre: {
    mensajes: [
      'Perfecto, con esa información podemos prepararte una **propuesta personalizada sin costo**.',
      '¿Te gustaría que uno de nuestros consultores ERP te contacte por WhatsApp para coordinar una demo o reunión de evaluación?'
    ],
    opciones: ['✅ Sí, quiero que me contacten', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero que me contacten': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── IA ─────────────────────────────────────────────────────────────────────
  ia_1: {
    mensajes: [
      '¡La automatización con IA puede transformar completamente tu operación!',
      'Implementamos agentes que trabajan 24/7 automatizando tareas como **generación de reportes, atención al cliente, procesamiento de documentos, aprobaciones y análisis de datos**.',
      '¿Qué proceso te gustaría automatizar primero?'
    ],
    opciones: [
      '📈 Reportes y análisis de datos automáticos',
      '💬 Atención al cliente con chatbot',
      '📄 Procesamiento de documentos y facturas',
      '🔄 Flujos de aprobación internos',
      '🔌 Conectar IA con mi sistema actual',
      '🧪 Quiero una evaluación / demo',
    ],
    siguiente: {
      '📈 Reportes y análisis de datos automáticos': 'ia_reportes',
      '💬 Atención al cliente con chatbot': 'ia_chatbot',
      '📄 Procesamiento de documentos y facturas': 'ia_documentos',
      default: 'ia_cierre'
    }
  },
  ia_reportes: {
    mensajes: [
      'Con IA conectamos tus fuentes de datos — ERP, hojas de cálculo, bases de datos — y generamos reportes automáticos con análisis inteligente.',
      '**Sin trabajo manual. Sin errores humanos. Con alertas automáticas cuando algo está fuera de rango.**',
      '¿Con qué frecuencia necesitas estos reportes?'
    ],
    opciones: ['⏰ Diariamente', '📅 Semanalmente', '📊 En tiempo real', '📩 Bajo demanda / cuando lo necesito'],
    siguiente: { default: 'ia_cierre' }
  },
  ia_chatbot: {
    mensajes: [
      'Los chatbots con IA pueden atender a tus clientes **24/7**, responder preguntas frecuentes, calificar prospectos y transferir casos complejos a tu equipo.',
      'Los integramos en tu **sitio web, WhatsApp Business, Instagram y Facebook**.',
      '¿En qué canal lo necesitas principalmente?'
    ],
    opciones: ['💬 WhatsApp Business', '🌐 Sitio web', '📸 Instagram / Facebook', '📱 Todos los canales'],
    siguiente: { default: 'ia_cierre' }
  },
  ia_documentos: {
    mensajes: [
      'Nuestros agentes de IA pueden **leer, clasificar y procesar** facturas, contratos, formularios y otros documentos automáticamente.',
      'Se integran con tu ERP o sistema de archivos para registrar la información sin intervención humana.',
      '¿Qué tipo de documentos necesitas procesar?'
    ],
    opciones: ['🧾 Facturas de proveedores', '📋 Contratos y documentos legales', '📝 Formularios de clientes', '📦 Órdenes de compra / despacho'],
    siguiente: { default: 'ia_cierre' }
  },
  ia_cierre: {
    mensajes: [
      'Excelente. Lo que describes tiene una solución concreta que podemos implementar.',
      '¿Te gustaría que un especialista en IA de Zyntello te contacte por WhatsApp para mostrarte una demo personalizada?'
    ],
    opciones: ['✅ Sí, quiero la demo', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la demo': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Desarrollo web y tiendas en línea (servicio 21, 2026-11-24) ───────────
  web_1: {
    mensajes: [
      'Hacemos **sitios corporativos y tiendas en línea conectados a tu inventario y tu facturación**: lo que se vende en la web no se vuelve a escribir a mano.',
      '¿Qué necesitas específicamente?'
    ],
    opciones: [
      '🏢 Una web corporativa para que nos encuentren',
      '🛒 Una tienda en línea',
      '🔗 Conectar mi tienda actual con el ERP',
      '🔧 Mejorar la web que ya tenemos',
    ],
    siguiente: { default: 'web_cierre' }
  },
  web_cierre: {
    mensajes: [
      'Perfecto. La propuesta depende de lo que tiene que lograr tu web: que te encuentren, que te escriban o que te compren.',
      '¿Te gustaría que un especialista de Zyntello te contacte por WhatsApp para prepararte la propuesta?'
    ],
    opciones: ['✅ Sí, quiero la propuesta', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la propuesta': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Marketing Digital ──────────────────────────────────────────────────────
  mkt_1: {
    mensajes: [
      'El marketing digital bien ejecutado puede multiplicar tus ventas y posicionar tu marca de forma sostenible.',
      'Trabajamos en **redes sociales, SEO, publicidad pagada (Google Ads, Meta Ads) y analítica de audiencias**.',
      '¿Cuál es tu principal objetivo en este momento?'
    ],
    opciones: [
      '📱 Mejorar presencia en redes sociales',
      '🔍 Aparecer en Google (SEO / SEM)',
      '💰 Lanzar publicidad pagada',
      '📊 Entender mejor a mi audiencia',
      '🚀 Estrategia digital completa desde cero',
    ],
    siguiente: {
      '📱 Mejorar presencia en redes sociales': 'mkt_redes',
      '🔍 Aparecer en Google (SEO / SEM)': 'mkt_seo',
      default: 'mkt_cierre'
    }
  },
  mkt_redes: {
    mensajes: [
      'Una presencia sólida en redes sociales construye confianza y genera leads de forma orgánica.',
      'Nos encargamos de la **creación de contenido, diseño gráfico, publicación, gestión de comentarios y reportes mensuales** de resultados.',
      '¿En qué redes sociales quieres enfocarte?'
    ],
    opciones: ['📸 Instagram', '👍 Facebook', '💼 LinkedIn', '🎵 TikTok', '📱 Varias / todas'],
    siguiente: { default: 'mkt_cierre' }
  },
  mkt_seo: {
    mensajes: [
      'El SEO es una de las inversiones con mejor retorno a mediano plazo — una vez posicionado, el tráfico es **gratuito y constante**.',
      'Para resultados más inmediatos, combinamos SEO con **Google Ads y Meta Ads**.',
      '¿Tu empresa tiene sitio web actualmente?'
    ],
    opciones: ['✅ Sí, tenemos sitio web', '🆕 No, necesitamos uno también', '🔧 Tenemos uno pero necesita mejoras'],
    siguiente: { default: 'mkt_cierre' }
  },
  mkt_cierre: {
    mensajes: [
      'Perfecto. Con esa información podemos diseñar una estrategia digital enfocada en resultados reales para tu empresa.',
      '¿Te gustaría que un especialista en marketing de Zyntello te contacte por WhatsApp para prepararte una propuesta?'
    ],
    opciones: ['✅ Sí, quiero la propuesta', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la propuesta': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Electoral ──────────────────────────────────────────────────────────────
  electoral_1: {
    mensajes: [
      'Nuestra consultoría electoral combina **análisis de datos, encuestas de percepción, diseño de estrategia y monitoreo de tendencias** para maximizar resultados en procesos electorales.',
      '¿Para qué tipo de proceso necesitas apoyo?'
    ],
    opciones: [
      '🏛️ Campaña política / candidatura',
      '📋 Medición de percepción ciudadana',
      '🗳️ Encuestas y sondeos electorales',
      '📊 Análisis de datos demográficos y electorales',
    ],
    siguiente: {
      '🏛️ Campaña política / candidatura': 'electoral_campana',
      default: 'electoral_cierre'
    }
  },
  electoral_campana: {
    mensajes: [
      'Para una campaña política efectiva, el primer paso es entender el **perfil del electorado, los temas prioritarios y el posicionamiento actual del candidato**.',
      'Diseñamos estrategias basadas en datos — no en suposiciones.',
      '¿En qué etapa se encuentra la campaña actualmente?'
    ],
    opciones: ['📌 Etapa inicial / exploratoria', '📣 Ya en campaña activa', '📅 Próximas elecciones en menos de 6 meses', '🔄 Post-electoral / análisis de resultados'],
    siguiente: { default: 'electoral_cierre' }
  },
  electoral_cierre: {
    mensajes: [
      'Este tipo de servicio requiere una conversación confidencial para entender el contexto completo.',
      '¿Te gustaría hablar directamente con nuestro equipo de consultoría estratégica por WhatsApp?'
    ],
    opciones: ['✅ Sí, quiero conversar', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero conversar': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Encuestas ──────────────────────────────────────────────────────────────
  encuestas_1: {
    mensajes: [
      'Realizamos estudios de mercado, encuestas de opinión, sondeos y análisis estadísticos con metodología rigurosa para organismos públicos y privados.',
      '¿Qué tipo de estudio necesitas?'
    ],
    opciones: [
      '📢 Encuesta de opinión pública',
      '🏢 Estudio de mercado para mi empresa',
      '🗂️ Censo o levantamiento de datos',
      '📈 Análisis de datos ya recopilados',
    ],
    siguiente: {
      '📢 Encuesta de opinión pública': 'encuestas_opinion',
      '🏢 Estudio de mercado para mi empresa': 'encuestas_mercado',
      default: 'encuestas_cierre'
    }
  },
  encuestas_opinion: {
    mensajes: [
      'Las encuestas de opinión pública requieren un diseño metodológico riguroso para garantizar resultados representativos y confiables.',
      'Diseñamos el cuestionario, definimos la muestra, realizamos el trabajo de campo y entregamos un **informe con visualizaciones y análisis profundo**.',
      '¿Cuál es el ámbito geográfico de la encuesta?'
    ],
    opciones: ['🏙️ Local / municipal', '🌆 Regional / provincial', '🗺️ Nacional', '🌎 Multi-país'],
    siguiente: { default: 'encuestas_cierre' }
  },
  encuestas_mercado: {
    mensajes: [
      'Un estudio de mercado bien hecho puede darte una ventaja competitiva real — entendiendo las necesidades de tus clientes, el comportamiento de la competencia y las oportunidades del mercado.',
      '¿Cuál es el objetivo principal del estudio?'
    ],
    opciones: ['🚀 Lanzar un nuevo producto o servicio', '📊 Entender mejor a mis clientes actuales', '🆚 Analizar la competencia', '💡 Identificar nuevas oportunidades de negocio'],
    siguiente: { default: 'encuestas_cierre' }
  },
  encuestas_cierre: {
    mensajes: [
      'Entendido. Para prepararte una propuesta con metodología y presupuesto necesitamos conocer un poco más el alcance del proyecto.',
      '¿Te gustaría hablar con nuestro equipo de investigación por WhatsApp?'
    ],
    opciones: ['✅ Sí, quiero la propuesta', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la propuesta': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Soporte TI ─────────────────────────────────────────────────────────────
  soporte_1: {
    mensajes: [
      'Ofrecemos soporte técnico presencial y remoto con **SLA adaptados a tu operación**. Cubrimos infraestructura, redes, servidores y sistemas.',
      'Tenemos presencia directa en RD, Venezuela, Colombia, Guatemala y Costa Rica.',
      '¿Cuál es tu necesidad principal?'
    ],
    opciones: [
      '🔴 Tengo un problema urgente ahora',
      '📅 Quiero un contrato de soporte mensual',
      '🌐 Necesito configurar red o servidores',
      '🔧 Mantenimiento preventivo de equipos',
    ],
    siguiente: {
      '🔴 Tengo un problema urgente ahora': 'soporte_urgente',
      default: 'soporte_cierre'
    }
  },
  soporte_urgente: {
    mensajes: [
      'Entendemos que es urgente. Nuestro equipo puede atenderte de inmediato de forma remota.',
      'Cuéntanos brevemente: **¿qué sistema o equipo está fallando y cómo afecta tu operación?**'
    ],
    opciones: ['💻 Computadoras / estaciones de trabajo', '🌐 Red / internet de la empresa', '🖥️ Servidor caído', '📊 Sistema o software específico'],
    siguiente: { default: 'convertir' }
  },
  soporte_cierre: {
    mensajes: [
      'Perfecto. Nuestros planes de soporte se adaptan al tamaño y necesidades de tu empresa.',
      '¿Te gustaría que un técnico de Zyntello te contacte por WhatsApp para evaluar tu caso?'
    ],
    opciones: ['✅ Sí, que me contacten', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, que me contacten': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Contable ───────────────────────────────────────────────────────────────
  contable_1: {
    mensajes: [
      'Nuestra consultoría contable está integrada con los sistemas ERP que implementamos, lo que garantiza que la contabilidad esté siempre actualizada y los reportes fiscales listos.',
      '¿Qué necesitas específicamente?'
    ],
    opciones: [
      '📒 Asesoría contable general',
      '⚙️ Configuración contable dentro de mi ERP',
      '📑 Reportes financieros y fiscales',
      '✅ Cumplimiento normativo y regulatorio',
    ],
    siguiente: {
      '⚙️ Configuración contable dentro de mi ERP': 'contable_erp',
      default: 'contable_cierre'
    }
  },
  contable_erp: {
    mensajes: [
      'La configuración contable en el ERP es clave para que los reportes sean confiables desde el primer día.',
      'Configuramos **plan de cuentas, centros de costo, impuestos, retenciones y conciliaciones** según las normas contables de tu país.',
      '¿Con qué ERP trabajas actualmente?'
    ],
    opciones: ['⚙️ Softland', '💾 Profit 2K8 / 2K12', '🔄 ODOO', '🖥️ Otro sistema'],
    siguiente: { default: 'contable_cierre' }
  },
  contable_cierre: {
    mensajes: [
      'Entendido. Nuestros consultores contables pueden darte orientación específica para tu caso.',
      '¿Te gustaría que te contacten por WhatsApp para coordinar una consulta?'
    ],
    opciones: ['✅ Sí, quiero la consulta', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la consulta': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Personal TI ────────────────────────────────────────────────────────────
  personal_1: {
    mensajes: [
      'Conectamos empresas con talento TI calificado en la región. Nuestros perfiles van desde técnicos de soporte hasta arquitectos de sistemas y especialistas en IA.',
      '¿Qué perfil necesitas?'
    ],
    opciones: [
      '🔧 Técnico de soporte TI',
      '💻 Desarrollador de software',
      '🌐 Administrador de redes / sistemas',
      '⚙️ Especialista en ERP',
      '🤖 Especialista en IA / datos',
    ],
    siguiente: { default: 'personal_cierre' }
  },
  personal_cierre: {
    mensajes: [
      'Perfecto. Para ese perfil necesitamos conocer más detalles: modalidad (presencial / remoto), experiencia requerida y ubicación.',
      '¿Te gustaría hablar con nuestro equipo de recursos tecnológicos por WhatsApp?'
    ],
    opciones: ['✅ Sí, quiero información', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero información': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Equipos ────────────────────────────────────────────────────────────────
  equipos_1: {
    mensajes: [
      'Suministramos equipos tecnológicos empresariales con **asesoría técnica incluida, garantía y soporte local**. Trabajamos con las marcas líderes del mercado.',
      '¿Qué tipo de equipo necesitas?'
    ],
    opciones: [
      '💻 Computadoras / laptops',
      '🖥️ Servidor para la empresa',
      '🌐 Equipos de red (router, switches, AP)',
      '🖨️ Impresoras y periféricos',
      '📦 Licencias de software',
    ],
    siguiente: { default: 'equipos_cierre' }
  },
  equipos_cierre: {
    mensajes: [
      'Podemos prepararte una **cotización técnica personalizada** con especificaciones y precios según tu presupuesto.',
      '¿Te gustaría que te enviemos la cotización por WhatsApp?'
    ],
    opciones: ['✅ Sí, quiero la cotización', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero la cotización': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Transformación Digital ─────────────────────────────────────────────────
  transformacion_1: {
    mensajes: [
      'La transformación digital va más allá de comprar tecnología — se trata de **rediseñar cómo opera tu empresa** con las herramientas correctas.',
      'Iniciamos con un **diagnóstico gratuito** de tu infraestructura y procesos actuales.',
      '¿Cuál es el mayor desafío tecnológico de tu empresa hoy?'
    ],
    opciones: [
      '⏱️ Procesos manuales que consumen demasiado tiempo',
      '🔌 Sistemas desconectados que no se comunican',
      '📉 Sin visibilidad en tiempo real de la operación',
      '🤖 Queremos adoptar IA pero no sabemos por dónde empezar',
      '🏗️ Infraestructura obsoleta o poco confiable',
    ],
    siguiente: { default: 'transformacion_cierre' }
  },
  transformacion_cierre: {
    mensajes: [
      'Es un desafío muy común — y completamente solucionable con la estrategia correcta.',
      'El primer paso es una sesión de diagnóstico sin costo para mapear tu situación actual y definir la hoja de ruta.',
      '¿Te gustaría agendar esa sesión por WhatsApp?'
    ],
    opciones: ['✅ Sí, quiero el diagnóstico gratuito', '❓ Tengo más preguntas'],
    siguiente: { '✅ Sí, quiero el diagnóstico gratuito': 'convertir', '❓ Tengo más preguntas': 'inicio' }
  },

  // ── Conversión a WhatsApp ──────────────────────────────────────────────────
  convertir: {
    mensajes: [
      '¡Perfecto! 🎉 Un asesor de Zyntello estará contigo en breve.',
      'Te redirigimos ahora a WhatsApp con el resumen de tu consulta. Nos vemos allá 👋'
    ],
    opciones: [],
    siguiente: {}
  }
}

// ─── Utilidades ───────────────────────────────────────────────────────────────
/* ⚠️⚠️ Se ESCAPA antes de poner las negritas: el texto ya no es solo del árbol, también viene de la IA
   (Alma) y del visitante, y se pinta con `dangerouslySetInnerHTML`. Sin escapar, una respuesta con
   `<img onerror=…>` se ejecutaría en zyntello.com. */
const bold = (texto) =>
  String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')

// ─── Alma, el asistente con IA (IA Team, team.zyntello.com) ──────────────────
/* El chat contesta con Alma; el árbol de opciones de arriba queda de RESPALDO: si Alma no puede
   contestar (tope de gasto, sin red, demasiadas preguntas seguidas), se ofrecen las opciones y
   WhatsApp, como antes. El visitante nunca se queda sin camino. */
const TEAM = (import.meta.env.VITE_TEAM_URL || 'https://team.zyntello.com').replace(/\/$/, '')
// En local (.env.development.local) va por el proxy de vite.config.js: el CORS de team admite solo zyntello.com.
const API_ALMA = import.meta.env.VITE_ASISTENTE_API || `${TEAM}/api/publico/asistente`
const ORIGEN_TEAM = new URL(TEAM).origin
const VISTA_ALMA = `${TEAM}/alma3d/vista.html?p=alma`
const VISTA_ALMA_CUERPO = `${VISTA_ALMA}&cuerpo=1`
const RETRATO_ALMA = `${TEAM}/modelos/alma-retrato.png`

/* El visitante es anónimo: un UUID guardado en este navegador, para que Alma recuerde la conversación
   y el servidor cuente sus mensajes. No identifica a nadie. */
function idVisitante() {
  try {
    let id = localStorage.getItem('zyntello-asistente-visitante')
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('zyntello-asistente-visitante', id) }
    return id
  } catch {
    return crypto.randomUUID()
  }
}

/* Avisa a IA Team de que el visitante pulsó WhatsApp, para contar cuántos pasan del chat a WhatsApp.
   sendBeacon con formulario: no pide permiso CORS previo, no espera respuesta y sobrevive a que se abra
   otra pestaña. Se cuenta el clic, no el mensaje: lo que escriba en WhatsApp no pasa por nosotros.
   ⚠️ Medir NO guarda nada en el navegador: si el visitante no ha usado el chat, va un número de un solo
   uso que no se guarda (cada clic suyo cuenta aparte). Guardarlo solo para medir pediría consentimiento. */
function avisarWhatsapp() {
  try {
    const visitante = localStorage.getItem('zyntello-asistente-visitante') || crypto.randomUUID()
    navigator.sendBeacon?.(`${API_ALMA}/whatsapp`, new URLSearchParams({ visitante }))
  } catch { /* sin aviso, sin cuenta */ }
}

// La voz del navegador por idioma del sitio (el criollo haitiano casi nunca trae voz: cae al francés).
const VOZ_IDIOMA = { es: 'es', en: 'en', fr: 'fr', it: 'it', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', ar: 'ar', ht: 'fr' }
const SALUDO_ALMA = '¡Hola! Soy **Alma**, del equipo de Zyntello. Pregúntame lo que quieras sobre nuestras soluciones y precios.'
// ⚠️⚠️ La voz se ELIGE, nunca se deja al navegador (2026-12-18, «tono masculino y robotizado, parecía en inglés»):
// sin voz, Chrome y Edge leen con la de Windows por defecto, que en muchos equipos es SOLO inglesa (David, Mark, Zira):
// el español salía con voz de hombre y acento inglés. Se busca por NOMBRE una voz de mujer del idioma: Edge trae las
// naturales de Microsoft (Ramona es dominicana) y Chrome las de Google. En chino y árabe Edge pone el nombre en su
// alfabeto, por eso va la lista exacta y no una deducción. Medido en Edge el 2026-12-18 (324 voces).
const VOCES_ALMA = {
  es: ['Ramona', 'Dalia', 'Paloma', 'Salome', 'Paola', 'Elvira', 'Ximena', 'Google español'],
  en: ['Jenny', 'Aria', 'Ava', 'Emma', 'Michelle', 'Google US English', 'Zira'],
  fr: ['Denise', 'Eloise', 'Vivienne', 'Sylvie', 'Google français'],
  it: ['Elsa', 'Isabella', 'Google italiano'],
  'zh-CN': ['晓晓', 'Xiaoxiao', '晓伊', 'Google 普通话', 'Google\u00a0普通话'],
  'zh-TW': ['曉臻', 'HsiaoChen', '曉雨', 'Google 國語', 'Google\u00a0國語'],
  ar: ['زارية', 'Zariyah', 'سلمى', 'فاطمة', 'Google العربية'],
}
// Las voces llegan TARDE (Chrome devuelve [] la primera vez): se esperan hasta 3 s.
const cargarVoces = () => new Promise((listo) => {
  const ya = window.speechSynthesis.getVoices(); if (ya.length) return listo(ya)
  const fin = () => listo(window.speechSynthesis.getVoices())
  window.speechSynthesis.addEventListener('voiceschanged', fin, { once: true }); setTimeout(fin, 3000)
})
// Sin voz del idioma devuelve null y Alma no habla: mejor callada que el español leído con voz inglesa.
const vozDeAlma = (voces, lang) => {
  const delIdioma = voces.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang.toLowerCase().slice(0, 2)))
  for (const nombre of VOCES_ALMA[lang] || []) { const v = delIdioma.find(x => x.name.includes(nombre)); if (v) return v }
  return delIdioma.find(v => /natural|online/i.test(v.name)) || delIdioma[0] || null
}

const NUMERO_WA = NUMERO
const OPCION_OTRO = '✏️ Otro, prefiero escribirlo...'

// Nodos que solo tienen opciones Sí/No — no agregar "Otro"
const NODOS_BINARIOS = new Set([
  'erp_cierre','ia_cierre','web_cierre','mkt_cierre','electoral_cierre',
  'encuestas_cierre','soporte_cierre','contable_cierre',
  'personal_cierre','equipos_cierre','transformacion_cierre','convertir'
])

export default function WhatsAppChat() {
  const { idioma, t } = useIdioma()
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState([])
  const [nodoActual, setNodoActual] = useState('inicio')
  const [opciones, setOpciones] = useState([])
  const [input, setInput] = useState('')
  const [esperando, setEsperando] = useState(false)
  const [historial, setHistorial] = useState([])
  const [modoOtro, setModoOtro] = useState(false)       // esperando texto libre del "Otro"
  const [destinoOtro, setDestinoOtro] = useState(null)  // nodo al que ir tras escribir
  const inputRef = useRef(null)
  const bottomRef = useRef(null)

  // Alma: `respaldo` = ya no pudo contestar y manda el árbol de opciones.
  const [respaldo, setRespaldo] = useState(false)
  const [voz, setVoz] = useState(false)
  const [listo3d, setListo3d] = useState(false)
  const marco3d = useRef(null)
  // Alma de cuerpo entero en el botón: su 3D (~2 MB) se pide cuando la página ya terminó de cargar,
  // para no retrasar lo que el visitante vino a ver. Hasta que avisa «listo», su retrato.
  const [cargarBoton, setCargarBoton] = useState(false)
  const [listoBoton, setListoBoton] = useState(false)
  const marcoBoton = useRef(null)

  // Órdenes a la Alma 3D del iframe (estado, hablar, palabra, callar). Sin 3D, no hace nada.
  const ordenar = (orden, args = []) => marco3d.current?.contentWindow?.postMessage({ orden, args }, ORIGEN_TEAM)

  useEffect(() => {
    const alAvisar = (e) => {
      if (e.origin !== ORIGEN_TEAM || e.data?.personaje !== 'listo') return
      if (e.source === marco3d.current?.contentWindow) setListo3d(true)
      else if (e.source === marcoBoton.current?.contentWindow) setListoBoton(true)
    }
    window.addEventListener('message', alAvisar)
    return () => window.removeEventListener('message', alAvisar)
  }, [])

  useEffect(() => {
    let espera
    const empezar = () => { espera = setTimeout(() => setCargarBoton(true), 2500) }
    if (document.readyState === 'complete') empezar()
    else window.addEventListener('load', empezar, { once: true })
    return () => { clearTimeout(espera); window.removeEventListener('load', empezar) }
  }, [])
  // Con el chat abierto el botón es la ✕ y su 3D se suelta (un solo visor WebGL a la vez); al cerrar vuelve a cargar.
  useEffect(() => { if (abierto) setListoBoton(false) }, [abierto])

  // Al cerrar el panel se calla: una voz que sigue sonando sin la ventana abierta asusta.
  // El iframe se rehace en cada apertura: hasta que vuelva a avisar «listo», el retrato.
  useEffect(() => { if (!abierto) { window.speechSynthesis?.cancel(); setListo3d(false) } }, [abierto])
  // Al abrir el chat, Alma saluda con la mano en cuanto su 3D está listo (el iframe se monta de nuevo en cada apertura).
  useEffect(() => {
    if (!abierto || !listo3d) return
    // Tras el fundido de entrada (antes se veía solo el final). Saluda con la mano Y lo dice en voz alta, aunque el
    // altavoz esté apagado: el visitante acaba de pulsarla, y el saludo es lo único que suena sin pedirlo.
    const temporizador = setTimeout(() => { ordenar('saludar'); decir(t('chat.alma.saludo', SALUDO_ALMA), true) }, 600)
    return () => clearTimeout(temporizador)
  }, [abierto, listo3d])

  const decir = async (texto, siempre = false) => {
    const limpio = String(texto).replace(/\*\*/g, '')
    if ((!voz && !siempre) || !window.speechSynthesis) { ordenar('estado', ['esperando']); return }
    window.speechSynthesis.cancel()
    const v = vozDeAlma(await cargarVoces(), VOZ_IDIOMA[idioma] || 'es')
    if (!v) { ordenar('estado', ['esperando']); return }
    const u = new SpeechSynthesisUtterance(limpio)
    u.voice = v; u.lang = v.lang
    let palabra = 0
    u.onstart = () => ordenar('hablar', [limpio, 1])
    u.onboundary = (e) => { if (e.name === 'word') ordenar('palabra', [palabra++, e.charLength || 0]) }
    u.onend = u.onerror = () => { ordenar('callar'); ordenar('estado', ['esperando']) }
    window.speechSynthesis.speak(u)
  }

  const preguntarAlma = async (texto, nuevoHistorial) => {
    setEsperando(true)
    ordenar('estado', ['pensando'])
    let d = null
    try {
      const r = await fetch(API_ALMA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ visitante: idVisitante(), texto, clave: crypto.randomUUID(), idioma }),
        signal: AbortSignal.timeout(60000),
      })
      d = r.ok ? await r.json() : null
    } catch { /* sin red o sin respuesta: se trata igual que «no pudo» */ }
    setEsperando(false)

    if (d?.ok && d.texto) {
      await agregarMensaje('bot', d.texto)
      decir(d.texto)
      return
    }
    ordenar('estado', ['esperando'])
    await agregarMensaje('bot', d?.texto || t('chat.alma.no-puede', 'Ahora mismo no puedo responderte. Elige una opción y te atendemos por WhatsApp.'))
    setRespaldo(true)
    await cargarNodo('inicio', nuevoHistorial)
  }

  /* El botón se puede ARRASTRAR para destapar lo que tenga debajo (pedido por el director técnico el
     2026-11-24: en el teléfono tapaba el «Conoce más» de las tarjetas).
     ⚠️ La posición vive solo en memoria, a propósito: al recargar o volver a la página el botón
     está otra vez en su esquina. Por eso NO se guarda en localStorage, y por eso `pageshow`
     la reinicia: al volver con «atrás» el navegador restaura la página de su caché CON su estado,
     y el botón aparecería donde se dejó. */
  const [desplazo, setDesplazo] = useState({ x: 0, y: 0 })
  const arrastre = useRef(null)
  const fueArrastre = useRef(false)
  useEffect(() => {
    const aLaEsquina = () => setDesplazo({ x: 0, y: 0 })
    const alVolver = (e) => { if (e.persisted) aLaEsquina() }
    // Solo al cambiar el ANCHO (girar el teléfono): en el móvil, al desplazarse, la barra del
    // navegador aparece y desaparece y dispara `resize` cambiando solo el alto; reiniciar ahí
    // devolvería el botón a la esquina cada vez que el visitante baja por la página.
    let ancho = window.innerWidth
    const alCambiarAncho = () => { if (window.innerWidth !== ancho) { ancho = window.innerWidth; aLaEsquina() } }
    window.addEventListener('pageshow', alVolver)
    window.addEventListener('resize', alCambiarAncho)
    return () => { window.removeEventListener('pageshow', alVolver); window.removeEventListener('resize', alCambiarAncho) }
  }, [])

  const empezarArrastre = (e) => {
    arrastre.current = { px: e.clientX, py: e.clientY, ox: desplazo.x, oy: desplazo.y, movido: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const arrastrar = (e) => {
    const a = arrastre.current
    if (!a) return
    const dx = e.clientX - a.px, dy = e.clientY - a.py
    // Menos de 6 px es un toque tembloroso, no un arrastre: tiene que seguir abriendo el chat.
    if (!a.movido && Math.hypot(dx, dy) < 6) return
    a.movido = true
    // Dentro de la pantalla: el botón (62 px) parte de la esquina, a 24 px de cada borde.
    const borde = 24, lado = 62, margen = 8
    const x = Math.min(borde - margen, Math.max(-(window.innerWidth - lado - borde - margen), a.ox + dx))
    const y = Math.min(borde - margen, Math.max(-(window.innerHeight - lado - borde - margen), a.oy + dy))
    setDesplazo({ x, y })
  }
  const soltar = () => {
    fueArrastre.current = !!arrastre.current?.movido
    arrastre.current = null
  }

  useEffect(() => {
    if (abierto && mensajes.length === 0) {
      if (respaldo) cargarNodo('inicio')
      else agregarMensaje('bot', t('chat.alma.saludo', SALUDO_ALMA))
    }
  }, [abierto])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes, opciones, esperando])

  const agregarMensaje = (tipo, texto) =>
    new Promise(resolve => {
      setMensajes(prev => [...prev, { tipo, texto, id: Date.now() + Math.random() }])
      setTimeout(resolve, 80)
    })

  const cargarNodo = async (nodoId, msgHistorial = historial) => {
    const nodo = NODOS[nodoId]
    if (!nodo) return

    setOpciones([])
    setEsperando(true)

    for (let i = 0; i < nodo.mensajes.length; i++) {
      await new Promise(r => setTimeout(r, i === 0 ? 400 : 800))
      await agregarMensaje('bot', nodo.mensajes[i])
    }

    setEsperando(false)

    if (nodoId === 'convertir') {
      await new Promise(r => setTimeout(r, 900))
      /* ⚠️⚠️ El resumen va SIEMPRE en español y SIN emojis: lo lee quien
         atiende el WhatsApp, y WhatsApp entrega los emojis de esta URL rotos.
         Pero si el visitante recorrió el chat en otro idioma hay que decirlo —
         contestar en español a quien eligió chino es perder la consulta, y sin
         este aviso no hay manera de saberlo: el resumen llega idéntico. */
      const avisoIdioma = idioma === 'es' ? '' : `\n\n[El visitante navegaba el sitio en: ${idioma}]`
      const resumen = (msgHistorial.length > 0
        ? `Hola, vengo del sitio web de Zyntello. Estoy interesado en:\n\n${msgHistorial.map(m => `• ${sinEmojis(m)}`).join('\n')}\n\nMe gustaría más información.`
        : 'Hola, vengo del sitio web de Zyntello y me gustaría información sobre sus servicios.') + avisoIdioma
      avisarWhatsapp()
      window.open(`https://wa.me/${NUMERO_WA}?text=${encodeURIComponent(resumen)}`, '_blank')
      setTimeout(() => {
        setMensajes([])
        setHistorial([])
        setNodoActual('inicio')
        cargarNodo('inicio', [])
      }, 3000)
      return
    }

    setNodoActual(nodoId)
    if (nodo.opciones?.length > 0) {
      // Agregar "Otro" automáticamente a listas no binarias
      const lista = NODOS_BINARIOS.has(nodoId)
        ? nodo.opciones
        : [...nodo.opciones, OPCION_OTRO]
      setOpciones(lista)
    }
  }

  const seleccionarOpcion = async (opcion) => {
    setOpciones([])

    // ── Opción "Otro": pedir que escriban ─────────────────────────────────────
    if (opcion === OPCION_OTRO) {
      await agregarMensaje('user', opcion)
      const nodo = NODOS[nodoActual]
      // Destino: nodo cierre del servicio actual o convertir
      const destino = nodo?.siguiente?.default || 'convertir'
      setDestinoOtro(destino)
      setModoOtro(true)
      setEsperando(true)
      await new Promise(r => setTimeout(r, 600))
      setEsperando(false)
      await agregarMensaje('bot', '¡Claro! Escribe tu respuesta a continuación y la incluiremos en tu consulta 👇')
      setTimeout(() => inputRef.current?.focus(), 100)
      return
    }

    // ── Opción normal ─────────────────────────────────────────────────────────
    await agregarMensaje('user', opcion)
    const nodo = NODOS[nodoActual]
    const nuevoHistorial = [...historial, opcion]
    setHistorial(nuevoHistorial)

    const siguiente = nodo?.siguiente?.[opcion] || nodo?.siguiente?.default
    if (siguiente) {
      await new Promise(r => setTimeout(r, 400))
      await cargarNodo(siguiente, nuevoHistorial)
    }
  }

  const enviarLibre = async () => {
    const msg = input.trim()
    if (!msg || esperando) return
    setInput('')
    setOpciones([])
    await agregarMensaje('user', msg)

    const nuevoHistorial = [...historial, msg]
    setHistorial(nuevoHistorial)

    // ── Si estamos en modo "Otro": continuar al nodo destino ──────────────────
    if (modoOtro && destinoOtro) {
      setModoOtro(false)
      setDestinoOtro(null)
      await new Promise(r => setTimeout(r, 400))
      await cargarNodo(destinoOtro, nuevoHistorial)
      return
    }

    // ── Texto libre: lo contesta Alma, salvo que ya haya caído al respaldo ────
    if (!respaldo) {
      await preguntarAlma(msg, nuevoHistorial)
      return
    }

    // ── Respaldo: texto libre fuera de flujo, directo a WhatsApp ──────────────
    setEsperando(true)
    await new Promise(r => setTimeout(r, 800))
    setEsperando(false)
    await agregarMensaje('bot', 'Recibido. 👍 Para darte la mejor atención, un asesor de Zyntello te responderá directamente por WhatsApp.')
    await new Promise(r => setTimeout(r, 900))
    await cargarNodo('convertir', nuevoHistorial)
  }

  return (
    <>
      {/*
        ⚠️⚠️ El z-index es 55 y NO 9999, y esto se midió el 2026-11-20 en un
        teléfono de 375px: con 9999 este botón se sentaba ENCIMA del botón
        «Entendido» del aviso de cookies (z-index 60). `elementFromPoint` sobre
        el centro de «Entendido» devolvía este botón, así que en el móvil el
        aviso legal NO SE PODÍA ACEPTAR — quien lo intentaba abría el chat de
        WhatsApp, y el aviso seguía tapando media pantalla en cada página.

        El defecto no da ningún error: los dos botones existen, los dos están
        pintados y en el escritorio funciona, porque allí el aviso es una franja
        ancha y sus botones quedan lejos de esta esquina.

        Con 55 el chat sigue por encima de todo el contenido de la página y solo
        cede ante lo que exige una decisión del visitante —el aviso de cookies—,
        que además dura hasta que lo acepta y nunca más.
      */}
      <div data-chat style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', zIndex: 55, transform: `translate(${desplazo.x}px, ${desplazo.y}px)` }}>

        {/* Panel del chat */}
        {abierto && (
          <div className="rounded-4 overflow-hidden mb-3 shadow-lg"
            style={{ width: 'min(360px, calc(100vw - 2rem))', background: 'var(--zy-tarjeta)', border: '1px solid var(--zy-borde-medio)', display: 'flex', flexDirection: 'column' }}>

            {/* Cabecera */}
            <div className="d-flex align-items-center justify-content-between px-4 py-3" style={{ background: 'linear-gradient(135deg, #10568c, #6366f1)' }}>
              <div>
                <div className="fw-bold text-white" style={{ fontSize: '0.95rem', lineHeight: 1.2 }}>Alma · Zyntello</div>
                <div style={{ fontSize: '0.75rem', color: '#c7d2fe' }}>● {respaldo
                  ? t('chat.ui.en-linea', 'En línea · Responde rápido')
                  : t('chat.alma.estado', 'Asistente con inteligencia artificial')}</div>
              </div>
              <div className="d-flex align-items-center gap-3">
                {'speechSynthesis' in window && (
                  <button onClick={() => { if (voz) window.speechSynthesis.cancel(); setVoz(!voz) }}
                    aria-pressed={voz} title={t('chat.alma.voz', 'Responder con voz')} aria-label={t('chat.alma.voz', 'Responder con voz')}
                    style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.1rem', cursor: 'pointer', padding: 0, lineHeight: 1, opacity: voz ? 1 : 0.6 }}>
                    {voz ? '🔊' : '🔇'}
                  </button>
                )}
                <a href={`https://wa.me/${NUMERO_WA}`} target="_blank" rel="noopener noreferrer" onClick={avisarWhatsapp}
                  title={t('chat.alma.whatsapp', 'Escribir por WhatsApp')} aria-label={t('chat.alma.whatsapp', 'Escribir por WhatsApp')}
                  style={{ color: '#fff', lineHeight: 0 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.03c-.25.69-1.45 1.32-2 1.4-.51.08-1.16.11-1.87-.12-.43-.14-.98-.32-1.69-.62-2.98-1.29-4.93-4.29-5.08-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37h.57c.18.01.43-.07.67.51.25.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.87.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.18 1.42z"/></svg>
                </a>
                <button onClick={() => setAbierto(false)} aria-label={t('a11y.cerrar', 'Cerrar')}
                  style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.2rem', cursor: 'pointer', padding: 0, lineHeight: 1 }}>✕</button>
              </div>
            </div>

            {/* Alma en 3D (team.zyntello.com/alma3d): se carga solo al abrir el panel. Hasta que avisa
                «listo» se ve su retrato. Se mueve aunque el equipo tenga las animaciones apagadas
                (decisión del usuario, 2026-12-17): esperando solo respira y parpadea. */}
            <div style={{ position: 'relative', height: 150, background: 'radial-gradient(circle at 50% 80%, rgba(99,102,241,0.22), transparent 70%)' }}>
              {!listo3d && (
                <img src={RETRATO_ALMA} alt="Alma" style={{ position: 'absolute', left: '50%', bottom: 0, height: 140, transform: 'translateX(-50%)' }} />
              )}
              {(
                <iframe ref={marco3d} src={VISTA_ALMA} title="Alma" loading="lazy" allowtransparency="true"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent', opacity: listo3d ? 1 : 0, transition: 'opacity 0.4s' }} />
              )}
            </div>

            {/* Mensajes */}
            <div className="px-3 py-3 d-flex flex-column gap-2"
              style={{ overflowY: 'auto', maxHeight: 'min(280px, 38vh)', background: 'var(--zy-fondo)', scrollbarWidth: 'thin' }}>
              {mensajes.map(m => (
                <div key={m.id} className={`d-flex ${m.tipo === 'user' ? 'justify-content-end' : 'justify-content-start'}`}>
                  <div className="px-3 py-2"
                    style={{
                      maxWidth: '85%', color: 'var(--zy-texto)', fontSize: '0.875rem', lineHeight: 1.55, whiteSpace: 'pre-line',
                      background: m.tipo === 'user' ? 'rgba(52,211,153,0.16)' : 'rgba(255,255,255,0.06)',
                      borderRadius: m.tipo === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px'
                    }}
                    /* ⚠️ Se traduce al PINTAR, no al guardar: el estado conserva el
                       español, que es lo que viaja a WhatsApp. Y el texto libre que
                       escribe el visitante no tiene clave sembrada, así que cae a sí
                       mismo — no hace falta distinguirlo. */
                    dangerouslySetInnerHTML={{ __html: bold(t(claveChat(m.texto), m.texto)) }}
                  />
                </div>
              ))}

              {/* Indicador de escritura */}
              {esperando && (
                <div className="d-flex justify-content-start">
                  <div className="px-3 py-2 d-flex gap-1 align-items-center"
                    style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '4px 16px 16px 16px' }}>
                    {[0, 1, 2].map(i => (
                      <span key={i} style={{
                        width: 7, height: 7, borderRadius: '50%', background: 'var(--zy-indigo-claro)', display: 'block',
                        animation: `typing 1.2s ease-in-out ${i * 0.2}s infinite`
                      }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Opciones de respuesta rápida */}
              {!esperando && opciones.length > 0 && (
                <div className="d-flex flex-column gap-2 mt-1">
                  {opciones.map((op, i) => (
                    /* ⚠️ `op` sigue siendo el texto ESPAÑOL: es la clave del mapa
                       `siguiente` y lo que se guarda en el historial. Solo cambia
                       lo que se pinta. */
                    <button key={i} onClick={() => seleccionarOpcion(op)}
                      className="text-start px-3 py-2 rounded-3 fw-medium"
                      style={{
                        background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(52,211,153,0.32)',
                        color: '#6ee7b7', fontSize: '0.83rem', cursor: 'pointer', transition: 'background 0.15s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(52,211,153,0.14)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}>
                      {t(claveChat(op), op)}
                    </button>
                  ))}
                </div>
              )}

              {/* Quien prefiere el chat de opciones de siempre lo tiene a un toque. */}
              {!respaldo && !esperando && (
                <button onClick={() => { setRespaldo(true); cargarNodo('inicio') }}
                  className="align-self-start"
                  style={{ background: 'none', border: 'none', padding: 0, color: 'var(--zy-indigo-claro)', fontSize: '0.78rem', cursor: 'pointer', textDecoration: 'underline' }}>
                  {t('chat.alma.opciones', 'Prefiero elegir de una lista')}
                </button>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input libre */}
            <div className="d-flex gap-2 px-3 py-3" style={{ borderTop: '1px solid var(--zy-borde)', background: 'var(--zy-tarjeta)' }}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && enviarLibre()}
                placeholder={modoOtro
                  ? t('chat.ui.placeholder-respuesta', 'Escribe tu respuesta aquí...')
                  : t('chat.ui.placeholder-mensaje', 'Escribe tu mensaje...')}
                className="form-control rounded-3"
                style={{
                  background: 'var(--zy-fondo-alto)',
                  border: `1px solid ${modoOtro ? 'rgba(52,211,153,0.6)' : 'var(--zy-borde-medio)'}`,
                  color: 'var(--zy-texto)',
                  fontSize: '0.875rem',
                  transition: 'border-color 0.2s'
                }}
              />
              <button onClick={enviarLibre}
                className="rounded-3 d-flex align-items-center justify-content-center"
                style={{ background: '#6366f1', border: 'none', width: 44, height: 44, flexShrink: 0, cursor: 'pointer' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Botón flotante */}
        <div className="d-flex justify-content-end">
          <button
            onClick={() => {
              // Soltar tras arrastrar también dispara `click`: ese no abre el chat.
              if (fueArrastre.current) { fueArrastre.current = false; return }
              // Al abrir, el botón vuelve a su esquina: el panel se despliega hacia arriba y a la
              // izquierda, y desde otra posición se saldría de la pantalla.
              if (!abierto) setDesplazo({ x: 0, y: 0 })
              setAbierto(!abierto)
            }}
            onPointerDown={empezarArrastre}
            onPointerMove={arrastrar}
            onPointerUp={soltar}
            onPointerCancel={soltar}
            className={abierto ? 'rounded-circle d-flex align-items-center justify-content-center' : 'd-flex align-items-end justify-content-center'}
            aria-label={abierto ? t('a11y.cerrar', 'Cerrar') : t('chat.alma.abrir', 'Hablar con Alma')}
            style={abierto
              ? { width: 62, height: 62, background: '#6366f1', border: '2px solid #6366f1', boxShadow: '0 4px 20px rgba(99,102,241,0.45)', cursor: 'grab', position: 'relative', touchAction: 'none', padding: 0 }
              : { width: 96, height: 128, background: 'radial-gradient(ellipse 34% 7% at 50% 95%, rgba(49,46,129,0.35), transparent 100%)', border: 0, cursor: 'grab', position: 'relative', touchAction: 'none', padding: 0, transition: 'transform 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.06)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
            {abierto
              ? <svg width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
              : <>
                  {!listoBoton && <img src={RETRATO_ALMA} alt="" draggable="false" style={{ height: 116, pointerEvents: 'none' }} />}
                  {/* El iframe no recibe el puntero: pulsar y arrastrar los maneja el botón. */}
                  {cargarBoton && (
                    <iframe ref={marcoBoton} src={VISTA_ALMA_CUERPO} title="Alma" tabIndex={-1} aria-hidden="true" allowtransparency="true"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent', pointerEvents: 'none', opacity: listoBoton ? 1 : 0, transition: 'opacity 0.4s' }} />
                  )}
                </>
            }
          </button>
        </div>
      </div>

      <style>{`
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-5px); opacity: 1; }
        }
      `}</style>
    </>
  )
}
