# Zyntello — Ecosistema SaaS

> Directorio raíz: `c:/wamp64/www/zyntello/`
> Dominio principal: zyntello.com
> Hosting: Bluehost (Shared Hosting, sin SSH)
> País de operación principal: República Dominicana
> Operación regional: RD, Venezuela, Colombia, Guatemala, Costa Rica, Soporte Remoto

> **Para detalles de arquitectura interna de la app SaaS, ver `app/zyntello-app/CLAUDE.md`.**
> **Memorias del proyecto:** `/memories/repo/zyntello-app-reglas-codigos.md` y otros archivos en `/memories/repo/`
> **Planes activos:** `C:\Users\Sistemas\.claude\plans\` (cada plan describe un sprint o refactor en curso)

---

## 🇩🇴 DIRECTIVA DE IDIOMA — MANDATORIA, SIN EXCEPCIÓN

> **TODO en español. Absolutamente todo.**
>
> El director técnico (Nestor) **no lee inglés**. Cualquier salida en inglés es trabajo no entregado.
>
> Aplica a:
> - **Respuestas al usuario** — mensajes, resúmenes, explicaciones, preguntas.
> - **Razonamiento visible / pensamientos** — el bloque de análisis que el usuario ve también va en español.
> - **Análisis, auditorías, diagnósticos, reportes de discrepancias.**
> - **Código**: nombres de métodos y variables de negocio, comentarios, docblocks, mensajes de excepción, mensajes de validación, flash messages, textos de vista.
> - **Commits**: descripción en español, **sin número**. Ver la nota de abajo.
> - **Documentación**: CLAUDE.md, blueprints, DISCREPANCIAS, memorias.
> - **Tests**: nombres descriptivos y mensajes de aserción en español.
>
> Única excepción: palabras clave del framework/lenguaje que son estándar técnico
> (`public function`, `Schema::create`, `belongsTo`, nombres de columnas ya existentes, etc.).
>
> Si una herramienta o subagente devuelve algo en inglés, **se traduce antes de mostrarlo**.

---

## 🔢 LA NUMERACIÓN `[#NNN]` DE LOS COMMITS QUEDA DEPRECADA (2026-10-03)

> **Decisión del director técnico.** Los commits se identifican por su **hash** —`e0d4afc33`—,
> que es lo único que de verdad identifica uno. El prefijo `[#NNN]` **ya no se escribe**.

### Por qué se retira

No era un problema de coordinación entre sesiones, y por eso no se arreglaba hablando más:

⚠️⚠️ **La serie se REINICIÓ.** Julio terminó en **1639** y septiembre empezó en **1023**, así que
cuando la serie iba por 1392 había **247 números ya usados por delante**. Los siguientes 247
commits habrían colisionado uno a uno **aunque nadie se equivocara**.

⚠️ Y encima el checkout es compartido: con cuatro sesiones cogiendo «el siguiente» con `git log`
a la vez, el 2026-10-03 se midieron **19 números duplicados en 60 commits**.

### Lo que eso costaba de verdad

**Buscar un commit por su número devolvía el de otro.** Pasó en esta misma sesión verificando el
cierre: un `grep "\[#1372\]"` apuntó a un commit de IA y `[#1375]` a una bitácora ajena. Quien
busque `[#1375]` dentro de un mes se llevará el trabajo equivocado y lo dará por bueno — un
identificador que señala al sitio equivocado es peor que no tener ninguno.

### Qué se hace ahora

- El mensaje empieza directamente por la descripción, en español y diciendo **qué cambia para
  quien usa el sistema**. Esa parte no cambia: es la que de verdad sirve.
- Para referirse a un commit —en la bitácora, en un comentario, entre sesiones— se usa su **hash
  corto**. Es único, no hay que reservarlo y no colisiona.
- Las etiquetas de trabajo (`[CONT-DEMO-3]`, `[SIRLA-CAT-2]`, `[AISL-11]`) **se mantienen**: esas
  no son correlativas, agrupan un trabajo y se eligen a mano. El problema era la serie numérica.
- ⚠️ Los `[#NNN]` ya escritos **se dejan como están**: reescribir la historia por esto costaría
  más de lo que vale, y los commits antiguos ya tienen su hash.

---

## 🔒 DIRECTIVA SUPERIOR — AISLAMIENTO `company_id` + `empresa_id` (MANDATORIA, SIN EXCEPCIÓN)

> **Está por encima de cualquier otra consideración técnica: rendimiento, elegancia, comodidad o
> plazo. Los datos de dos suscriptores NUNCA se mezclan, y los de dos empresas del mismo
> suscriptor TAMPOCO.**
>
> No es una convención del proyecto: es la promesa que Zyntello le vende a cada cliente y la que
> afirman los documentos legales publicados. Un cruce no produce un error que alguien vea — produce
> **una pantalla plausible con los datos de otro**, y eso se descubre cuando un cliente ve el nombre
> de un tercero en su propio sistema.

### La regla, en una línea

**Toda tabla, todo modelo, toda consulta, toda vista, todo combo, todo reporte, todo endpoint,
todo seeder y toda prueba se acota por `company_id` Y por `empresa_id`. Las dos, siempre.**

### Al crear una TABLA

1. Lleva **`company_id`** y **`empresa_id`**, salvo que esté en la lista cerrada de excepciones
   (más abajo). No hay una tercera opción.
2. Su UNIQUE **incluye las dos columnas**. ⚠️ Un UNIQUE que se olvida de `empresa_id` no falla al
   escribirlo: **revienta con un 1062 la primera vez que la segunda empresa lo use de verdad**, y
   el usuario solo ve «Duplicate entry» — un error del motor que no dice nada del negocio.
   (Pasó en `inv_config_inventario`, en `fact_configuracion_fiscal` y en `tn_permission_grants`.)
3. Si la tabla guarda un permiso, una configuración o una preferencia, la dimensión que la acota va
   **en la CLAVE del `updateOrCreate`, nunca en los valores**: si va en los valores, guardar en la
   empresa B **pisa la fila de la A** sin decir nada.

### Al crear un MODELO

1. Usa el trait **`HasEmpresa`**, cuyo global scope filtra `company_id` **y** `empresa_id`.
2. ⚠️ **El scope es LAXO con el NULL**: una fila **sin `empresa_id` se ve desde TODAS las empresas
   del tenant.** Por eso una fila huérfana de empresa no es un detalle cosmético — es una fuga.
   Hay que medir que no existan (`WHERE empresa_id IS NULL`), no suponerlo.

### ⚠️⚠️ `sinScopeEmpresa()` — la puerta por la que se cuelan los cruces

`sinScopeEmpresa()` **apaga el global scope entero**, o sea las DOS condiciones. Cada consulta que
lo use **tiene que reponerlas a mano**, y ahí es donde se cuela el defecto:

- Filtrar solo `company_id` → se ven **los datos de otras empresas del mismo suscriptor**.
- No filtrar nada → se ven **los de otros suscriptores**.

**Reglas de uso, obligatorias:**

1. `sinScopeEmpresa()` **solo** en seeders, procesos por CLI que reciben el tenant por parámetro,
   reportes cross-empresa explícitamente autorizados, y catálogos globales del tenant.
   **NUNCA en un endpoint operativo** para «que se vea todo».
2. Siempre que se use, la reposición del filtro va en un **scope con nombre y fuente única**
   (ej. `scopeDelTenant($companyId, $empresaId)` de `App\Models\Tablas\Agente`), **nunca escrita a
   mano en cada consulta**: con el criterio repetido en seis sitios, el primero que se olvide
   devuelve el dato a ser global **y nada lo dice**. (Medido: de seis copias, **dos ya habían
   divergido**.)
3. Ese scope reproduce **exactamente** lo que hace el global scope, incluido el
   `orWhereNull('empresa_id')` de los registros globales del tenant — sin esa rama, los registros
   globales **desaparecen de todas las pantallas** al desactivar el scope.
4. Un método que **recibe la empresa por parámetro NO puede resolver sus datos con modelos que
   leen la sesión**, y **sus relaciones tampoco**: con el usuario en la empresa A, un proceso de la
   B falla o —peor— escribe en la empresa equivocada. En CLI el scope está desactivado, así que
   **funciona por casualidad en la consola y falla en la web**, o al revés.

### Al escribir un CONTROLADOR

```php
$empresa = empresa_activa();
$company = company();
abort_unless($empresa && $company, 403);
```

⚠️ Y no basta con ponerlo: **un `abort_unless` que valida `company()` no protege si dos líneas
después se redefine `$company` con `currentCompany`**, que puede ser null. Ese anti-patrón ya
apareció en 10 métodos de un mismo archivo.

⚠️ **Un id que llega del REQUEST o de la URL se resuelve SIEMPRE acotado por las dos dimensiones.**
Sin eso, pegar el id de otra empresa en la URL abre —y deja EDITAR— su ficha, y la pantalla no
muestra nada raro.

### Al escribir una VISTA, un COMBO o un REPORTE

1. Un combo se llena con lo de la **empresa ACTIVA**. ⚠️ El síntoma de no hacerlo **no es una lista
   vacía: es una lista llena de otra empresa** — y el usuario elige de ahí sin sospechar nada.
2. Los ids que un documento ya trae (`$incluirIds`) también se resuelven acotados: vienen de un
   documento, pero el documento pudo capturarse mal.
3. Un reporte cross-empresa **declara en pantalla** que lo es. Si no lo declara, no lo es.

### Al escribir un SEEDER

Un seeder que corre una vez por empresa **crea una fila por empresa**. Si la entidad es del tenant
(una por suscriptor), se acota a la empresa principal **y la limpieza borra las anteriores**, o el
UNIQUE revienta en el siguiente reset.

### Al escribir una PRUEBA

**El aislamiento se prueba con DOS suscriptores y DOS empresas reales, no con uno.** Una prueba que
monta un solo tenant no puede ver un cruce ni aunque lo haya. Y toda consulta que use
`sinScopeEmpresa()` necesita **una guarda estructural** que falle si alguien vuelve a filtrar solo
por `company_id` — *lo que se detecta leyendo el código a mano se degrada; lo que se convierte en
prueba, no.*

### Las ÚNICAS excepciones (lista cerrada)

Catálogos compartidos a nivel tenant, sin `empresa_id`
(la 5, la 6 y la 7, además, sin `company_id`: son de **plataforma**):

1. **Países** (`paises`)
2. **Estados y ciudades** (`estados`, `ciudades`)
3. **Monedas** (`monedas`)
4. **Identificaciones tributarias** (`nits`) — *declarada el 2026-09-20 por el director técnico*

   **El motivo**: un mismo cliente o proveedor lo es de **todas las empresas** del suscriptor. El
   RNC de una empresa no cambia según con cuál de tus sucursales facture, así que partir el
   catálogo por empresa obligaría a registrar el mismo contribuyente tantas veces como empresas
   tenga el suscriptor — y bastaría con que una copia tuviera el número mal escrito para que las
   facturas de esa empresa salieran con un RNC inválido.

   ⚠️ **La excepción es solo para `empresa_id`. `company_id` sigue siendo obligatorio**, y se
   resuelve por `Nit::delTenant()` y `Nit::reglaExiste()`, nunca a mano. Hasta `[AISL-NIT]` el
   `nit_id` llegaba del formulario sin acotar y validado con `exists:nits,id`, que comprueba que el
   id exista **pero no que sea tuyo**: pegando el id de otro suscriptor, su número de
   identificación fiscal se copiaba al cliente propio, sin ningún error.

   ✅ **DECIDIDO el 2026-09-20 e implementado en `[NIT-GLOBAL-1]`: son DOS catálogos.**
   `nits` sigue siendo del tenant, con su `company_id` obligatorio. El padrón oficial vive aparte,
   en una tabla por país (ver excepción 5).

   ✅ **RATIFICADO el 2026-09-29**: `nits` se queda **por TENANT, sin `empresa_id`**. Se planteó
   partirlo por empresa y se descartó por el mismo motivo de arriba — el contribuyente es el
   mismo para todas las empresas del suscriptor, y partirlo obligaría a registrarlo tantas veces
   como empresas tenga, bastando una copia con el número mal escrito para emitir con un RNC
   inválido desde esa empresa.

5. **Padrón oficial de identificaciones** — **UNA TABLA POR PAÍS**
   (`nits_rd`, `nits_ve`, `nits_co`, `nits_gt`, `nits_cr`)
   — *declarado el 2026-09-20; partido por país el 2026-09-29 (`[NIT-PAIS-1]`)*

   **Sin `company_id` ni `empresa_id`.** Es lo que publica el organismo de cada país —DGII en RD,
   SENIAT en Venezuela, DIAN en Colombia, SAT en Guatemala, Hacienda en Costa Rica—. Lo mantiene
   **Zyntello**; para el suscriptor es **solo consulta**.

   ⚠️⚠️ **Ya NO existe `nits_oficiales`.** Era una sola tabla con una columna `pais_id`; el
   director técnico decidió el 2026-09-29 partirla en una tabla física por país. El mapa
   país → tabla vive en **`config/padron_nits.php` y es la fuente única**: lo leen el modelo, el
   importador, la pantalla de catálogos y `ResolverNit`. Escrito en cuatro sitios divergiría, y
   el primero que se quedara atrás consultaría la tabla equivocada — devolviendo **el
   contribuyente de otro país**, sin dar ningún error.

   ⚠️⚠️ **`NitOficial` NO tiene tabla por defecto, a propósito.** No se consulta con
   `NitOficial::where(...)`: se entra por **`NitOficial::delPais($pais)`**, que devuelve la
   consulta ya apuntada — o **`null` si ese país no tiene padrón**. Y `null` y «cero resultados»
   son respuestas DISTINTAS: una dice «de ese país no tenemos padrón» y la otra «ese
   contribuyente no está en él». Confundirlas hace que el usuario dé por inexistente a un cliente
   que sí existe y lo registre a mano con los datos que crea recordar.

   ⚠️ **Añadir un país es su fila en la config Y su tabla en una migración.** Solo lo primero deja
   el mapa apuntando a una tabla que no existe. `NitOficial::tablaDe()` lo comprueba y lo registra
   en el log en vez de reventar con un «Table doesn't exist» que no menciona al país.

   **El flujo, y no hay otro** (`App\Services\Nits\ResolverNit`):
   1. Se busca en el catálogo del suscriptor (`nits`). Si está, se devuelve.
   2. Si no, se busca en el padrón y **se COPIA** al del suscriptor (`origen = 'padron'`).
   3. Si tampoco está, se crea **en el tenant** (`origen = 'propio'`). **Nunca en el padrón.**

   ⚠️⚠️ **Por qué se copia y no se lee siempre el padrón**: una factura tiene que seguir diciendo
   a quién se emitió **aunque el padrón cambie**. Si apuntara al global y el organismo corrigiera
   un nombre, las facturas viejas cambiarían de destinatario retroactivamente.

   ⚠️⚠️ **Por qué DOS tablas y no una con `company_id` nullable**: `nits` contiene lo que cada
   suscriptor escribió —nombres, alias propios, actividades suyas—. Con una sola tabla, el scope
   es **laxo con el NULL**: bastaría un `updateOrCreate` que olvidara el `company_id` para
   publicarle su dato a todos los demás suscriptores, **y sin ningún síntoma**.

6. **Catálogos del Ministerio de Trabajo** (`nom_sirla_catalogos`) — *declarado el 2026-09-20
   como `nom_posiciones_mt`; **reemplazado el 2026-10-02** en `[SIRLA-CAT-2]`*

   **Sin `company_id` ni `empresa_id`.** Son las ocupaciones, niveles educativos, nacionalidades y
   discapacidades que publica el ministerio de cada país, más las causas de suspensión del Art. 51
   —esas salen de la LEY, no de un fichero—. Se acotan por **`pais_codigo`**. Lo mantiene
   **Zyntello**; para el suscriptor es **solo consulta**.

   ⚠️⚠️ **Y el «solo consulta» no es comodidad: es lo que evita la planilla rechazada.** Antes el
   suscriptor podía añadir una ocupación propia, y eso era un defecto con forma de funcionalidad:
   `cod_posicion_mt` es un `varchar(20)`, así que un código inventado **pasa todas las
   comprobaciones internas** y llega al archivo del SIRLA. El portal **no valida al teclear:
   rechaza el ARCHIVO COMPLETO al subirlo**, sin decir cuál de los trescientos trabajadores lo
   causó. El cliente creería haber resuelto una falta del catálogo, y lo que habría hecho es
   dejarse la planilla del mes sin presentar. Si falta una ocupación, se pide a Zyntello y entra
   en el catálogo del país — para todo el que la necesite, no solo para quien la escribió.

   ⚠️⚠️ **Esta excepción nació con DOS tablas, y esa era la verdadera trampa.** `nom_posiciones_mt`
   y `nom_sirla_catalogos` guardaban **la misma lista del mismo fichero** (`CatalogoOcupacional.csv`)
   por dos importadores distintos — y el 2026-10-02 se midió que **ninguna de las dos estaba
   cargada en ninguna instalación**: 5 marcadores «TODO-MT» en una, 12 causas de suspensión en la
   otra, cero ocupaciones. Con dos copias, el día que el Ministerio publicara una ocupación nueva
   habría que cargarla dos veces, y la que se quedara atrás ofrecería un código que el portal
   rechaza. Se retiró `nom_posiciones_mt`; queda **una**.

   ⚠️ **Y la que se retiró guardaba una fila POR EMPRESA**: 2.835 ocupaciones multiplicadas por
   cada empresa de cada suscriptor, todas idénticas. Un catálogo que publica el Estado no es dato
   de nadie: es del país, como `monedas` o `paises`.

   ⚠️ **Vienen sembrados desde el repo** (`database/catalogos/{ISO2}/`, ver su `LEEME.md`): hasta
   `[SIRLA-CAT-1]` solo entraban corriendo un comando contra una carpeta del ordenador de quien
   tuviera los CSV descargados, así que tener catálogo dependía de que alguien se acordara — y
   durante meses nadie se acordó. Una pantalla vacía es indistinguible de un módulo sin terminar.

   ⚠️⚠️ **La codificación se MIRA, no se supone.** Los ministerios publican en ISO-8859-1: la «Í»
   de `ASESOR JURÍDICO` es el byte `0xCD`, que no es UTF-8 válido, así que MySQL **no lo guarda
   mal — lo RECHAZA** con un `1366 Incorrect string value`, y como la carga va en transacción
   **una sola fila tumba las 2.835**. Pero convertir a ciegas es el defecto contrario y **ese no
   da ningún error**: rompe los acentos del fichero que ya venía bien, en la base, para siempre.
   Lo decide `App\Support\Csv::aUtf8()`, en un solo sitio.

7. **Puertos y aeropuertos del mundo** (`puertos`) — *declarado el 2026-09-20, implementado en
   `[PUERTO-1..4]`*

   **Sin `company_id` ni `empresa_id`.** Es el **UN/LOCODE** que publican las Naciones Unidas:
   28.035 puntos de embarque en 239 países, el mismo código que entienden las navieras y las
   aduanas. El puerto de Burgas es `BGBOJ` para todo el mundo — no lo define cada suscriptor, no
   cambia entre empresas y no es un dato de operación. Lo mantiene **Zyntello**; para el suscriptor
   es **solo consulta**. Se carga con `php artisan puertos:importar`.

   ⚠️⚠️ **El nombre del país va en la propia tabla**, no se resuelve contra `paises`: ahí están los
   194 estados soberanos y **52 de los 232 con puerto no están** —Puerto Rico, Curazao, Aruba, Hong
   Kong, las Islas Vírgenes—, que para una empresa dominicana son destinos de exportación
   habituales. El combo los ofrecía como «PR», «CW», «AW». Y **no se arreglan metiéndolos en
   `paises`**: ese catálogo decide qué ley se le aplica a una empresa, así que añadirlos los
   volvería elegibles como país de la empresa, con sus pantallas de parámetros vacías.

   ✅ **El catálogo del suscriptor sigue existiendo aparte**: `pur_puertos`, de Compras, con sus dos
   columnas obligatorias. Del padrón **se COPIA** lo que haga falta —igual que `nits` copia de
   el padrón por país— y lo que el estándar no tiene (Punta Cana no está en el UN/LOCODE) se crea
   ahí a mano y solo lo ve quien lo creó.

   ⚠️⚠️ **Por qué se copia y no se apunta**: una compra tiene que seguir diciendo por dónde entró la
   mercancía **aunque el estándar cambie**. Si apuntara al padrón y las Naciones Unidas corrigieran
   un nombre, los documentos viejos cambiarían de puerto retroactivamente.

8. **Tarifas de los proveedores de IA** (`ia_precios_modelo`) — *declarado y decidido el
   2026-10-01 por el director técnico; implementado en `[IATEN-F4-1]`*

   **Sin `company_id` ni `empresa_id`.** Es el precio público que cobra cada proveedor —Anthropic,
   OpenAI, Google, Mistral, Groq— por millón de tokens: idéntico para todo el mundo, igual que el
   código de un país o el símbolo de una moneda. Lo mantiene **Zyntello**; para el suscriptor es
   **solo consulta**, y lo único que ve es el importe ya calculado en su panel de consumo.

   **La alternativa se evaluó y se descartó por escrito**: una copia por suscriptor son ~60 filas
   cada uno, y cada cambio de tarifa habría que replicarlo en todos. ⚠️⚠️ El primero que se quede
   sin actualizar le muestra a su cliente **un costo calculado con la tarifa vieja** — un número
   plausible y equivocado, con el que ese cliente va a decidir si apaga una herramienta o sube su
   tope de gasto. Es justo el defecto que esta tabla existe para evitar.

   ⚠️⚠️ **Es una TABLA con vigencia, no una constante, y eso no es recortable.** Las tarifas
   cambian. Con una constante, **todo el histórico se recalcularía con el precio de hoy**: el
   cliente abriría el panel de marzo y vería un importe distinto del que leyó en marzo. Se busca
   la fila **vigente a la fecha del consumo** (`PrecioModeloIa::vigenteEn()`), nunca la última, y
   una tarifa nueva entra como **fila nueva** — jamás se edita una existente.

   ⚠️ **`null` y «cuesta cero» son respuestas DISTINTAS.** Sin tarifa sembrada, `CostoIaService`
   devuelve `null` y la pantalla declara cuántas preguntas no pudo estimar. Devolver `0.0`
   pintaría **$0,00** y el cliente leería «esto no me cuesta nada», que es lo contrario de lo que
   pasa. Groq sí está sembrado en cero, y ahí el cero **es verdad**: su capa gratuita no cobra.

   ⚠️ **`ia_consumo` NO es una excepción de tabla**: lleva `company_id` y `empresa_id`, porque sí
   es dato del suscriptor. Las que no se ofrecen como origen de reporte son `ia_credenciales` y su
   pivote —contienen una credencial de pago— y esta misma, que no es dato de nadie.

   ⚠️⚠️ **Matiz medido el 2026-10-03: su `empresa_id` SÍ admite NULL, y es deliberado.** Una
   llamada puede venir de un proceso sin empresa —un cron, un comando—, e inventarle una metería
   ese gasto en el panel de una empresa que no lo hizo. Y cerrarla cuesta más de lo que protege:
   `CuotaIaService::registrar()` anota DESPUÉS de que la llamada ya se cobró, así que un NOT NULL
   convierte ese `null` en un 1048 que **pierde el registro de un gasto ya hecho** — el dinero sale
   y no queda anotado.

   ⚠️ **Ese NULL no abre fuga, y se midió**: `ConsumoIa` no usa `HasEmpresa`, así que no hay scope
   laxo que enseñe la fila desde todas las empresas; cada consulta filtra a mano, y el tope de
   gasto suma por `company_id`, que es quien paga. El hueco del NULL en el UNIQUE lo cierra una
   columna generada (`COALESCE(empresa_id, '_tenant_')`), o dos consumos sin empresa del mismo día
   y modelo se contarían DOS VECES. Declarado en `AislamientoNoAdmiteNullTest::PUEDEN_SER_NULL`.

9. **La cuenta del cliente final de Zyntello Carwash** (`cw_cuentas_app`) — *declarada y decidida
   el 2026-12-01 por el director técnico* (`[CWP-7]`)

   **Sin `company_id` ni `empresa_id`.** Es la PERSONA que usa el APK de clientes de Carwash —su
   teléfono verificado, su nombre y su token de notificaciones—, y una persona lleva su carro a
   **varios lavaderos de suscriptores distintos**. Partirla por suscriptor obligaría a verificar el
   mismo teléfono una vez por lavadero, y sus recibos no la seguirían.

   ⚠️⚠️ **Lo que es del lavadero NO vive aquí.** Sus turnos, recibos, deuda, crédito y citas siguen
   en las tablas del tenant (`cw_ordenes`, `clientes`, `cw_citas`…) con sus dos columnas. La cuenta
   se enlaza a la ficha de cliente de CADA lavadero por una tabla puente (`cw_cuentas_app_vinculos`)
   que **sí lleva `company_id` y `empresa_id`**: el lavadero A no puede saber que esa persona
   también es cliente del B.

   ⚠️ **Guarda SOLO lo que la persona entregó a la app** (teléfono, nombre, token). Nunca un dato
   que un lavadero escribió sobre ella: eso es del lavadero, y copiarlo aquí se lo enseñaría a los
   demás.

**Y una CONSULTA que cruza el tenant a propósito** (como `Event::scopeDelDirectorio()`):
**el directorio de lavaderos del APK de Carwash** — *declarado y decidido el 2026-12-01*
(`[CWP-7]`). Es lo que permite tomar turno a distancia eligiendo lavadero.
- **Lo que cruza**: nombre comercial, dirección, teléfono, horario y servicios con su precio, del
  lavadero que **lo marque como público** (nace APAGADO por empresa).
- **Lo que NO cruza jamás**: clientes, turnos, ventas, ocupación, lavadores ni cuántos clientes
  tiene — con eso un competidor mediría el negocio de otro abriendo la app.
- Vive en **un solo scope con nombre**, con su prueba verificada al revés, igual que el de Eventos.

**Todo lo demás lleva las dos columnas**: clientes, proveedores, artículos, agentes, facturas,
cobros, pagos, movimientos, planes de comisión, empleados, permisos, configuraciones, preferencias,
consecutivos y cualquier dato operativo o de configuración.

> Si crees haber encontrado una excepción nueva, **no la implementes**: se declara, se justifica por
> escrito con su motivo y se decide con el director técnico. Una excepción no declarada es una fuga
> que nadie va a volver a mirar.

### Checklist antes de dar por terminado cualquier trabajo

- [ ] ¿Las tablas nuevas tienen `company_id` **y** `empresa_id`?
- [ ] ¿El UNIQUE incluye las dos?
- [ ] ¿Cada `sinScopeEmpresa()` repone las dos condiciones, desde una fuente única?
- [ ] ¿Los ids que llegan del request se resuelven acotados por las dos?
- [ ] ¿Los combos y reportes muestran solo la empresa activa?
- [ ] ¿Hay filas con `empresa_id` NULL que deberían tenerlo? (medirlo, no suponerlo)
- [ ] ¿Hay una prueba con **dos tenants y dos empresas** que falle si el filtro se quita?

---

## 📦 DIRECTIVA DE ENTREGA COMPLETA — NADA SE ENTREGA A MEDIAS (MANDATORIA)

> **Decisión del director técnico, 2026-09-09.** Nace de una cuenta concreta: **1.034 pantallas y
> 5.434 campos hubo que documentarlos DESPUÉS**, en sesiones enteras dedicadas a ir detrás de
> trabajo ya entregado. Hacerlo en el momento cuesta minutos; hacerlo después cuesta semanas — y
> mientras tanto **el suscriptor pagó una pantalla que no sabe usar.**

### La regla, en una línea

**Toda pantalla, vista o sección nueva se entrega TRADUCIDA a los 8 idiomas y CON su ayuda, sus
tooltips, su diccionario de datos y —si aplica— su reporte. En el MISMO trabajo que la crea, no en
el siguiente.**

No es documentación de cortesía: **es parte del producto.** Una pantalla sin ayuda es una pantalla
que el usuario no usa, y un campo sin explicar es un campo que se llena mal.

| # | Artefacto | Dónde | Si falta… |
|---|---|---|---|
| 1 | **Idioma** | `idioma:extraer {modulo}` + `idioma:extraer-dialogos {modulo}` + `idioma:verificar {modulo}` **+** las claves nuevas traducidas en los 7 `lang/modulos/{modulo}/{idioma}.json` | la pantalla sale **en español dentro de una interfaz en inglés** y la suite se pone roja |
| 2 | Ayuda de la pantalla | entrada en `resources/help/{modulo}.php` **+** `@section('ayudaClave', ...)` en la vista | el panel «?» no aparece y **nada lo dice** |
| 3 | Tooltips de los campos | `<x-help.campo>` tras cada `<label>` | el usuario adivina qué va en el campo |
| 4 | Diccionario de la tabla | `resources/diccionario/{modulo}.php` | el dato queda sin explicar y la suite falla |
| 5 | Reporte, si aplica | decidir si se ofrece como origen y con qué etiquetas | el usuario ve ids crudos, o ve una tabla interna |

### ⚠️⚠️ El idioma es el artefacto 1 desde el 2026-11-06, y hace falta decir por qué

Era el que más fácil se olvidaba **porque no se nota al escribirlo**: quien crea la pantalla la
mira en español, donde se ve perfecta. El texto sin envolver no da ningún error, no falta ninguna
clave —la clave no llega a existir— y hasta ese día **ninguna guarda miraba las vistas**: medían
que lo ya extraído estuviera completo en los ocho idiomas, y eso daba verde.

Medido ese día: **340 textos en 26 módulos**, escritos después de la ola de extracción de cada
uno, saliendo en español en las ocho interfaces con la suite en verde todo ese tiempo.

Ahora lo custodian tres trinquetes, y los tres fallan **hoy**, no dentro de seis meses:

- `NingunaVistaLlevaTextoSinTraducirTest` — una vista con un literal sin `__()`.
- `ExtractorDeDialogosTest` — que el extractor de diálogos no toque un atributo, una clase CSS ni un color.
- `DiccionarioIdiomasCompletoTest` — una clave sin sus 7 traducciones. ⚠️ Desde el 2026-11-06 los
  módulos **se descubren del disco**: ya no hay lista blanca a la que hubiera que acordarse de
  añadirse. Lo que se declara es la excepción (`config/idiomas.php → modulos_sin_traducir`), y
  está vacía.
- `ElContenidoPasaPorElTraductorTest` — una etiqueta nueva del generador de reportes sin traducir.
- `LasTraduccionesRespetanElGlosarioTest` — un término del glosario escrito de otra forma.

⚠️ **Y hay un cuarto sitio que no es una vista: los mensajes de PHP** (validación, respuestas JSON
de la API móvil, `abort()`). No los ve el extractor ni ninguna guarda de vistas, y una frase con un
dato dentro se reescribe **con parámetros** —`__('La fecha :fecha …', [...])`—, nunca envolviendo
solo el primer trozo: a medias sale «The date 05/11/2026 está fuera del período».

⚠️ **Y el CONTENIDO también se traduce, no solo la interfaz.** La ayuda y el diccionario viven en
archivos PHP, así que no pasan por `__()`: van por `App\Support\ContenidoTraducido`, que lee
`lang/contenido/{idioma}.json` y, si no lo encuentra ahí, reutiliza lo que la interfaz ya traduce.
Se mide con `php artisan idioma:censo-contenido`. ✅ **Desde el 2026-11-10 está al 100%**: 19.830
textos en los siete idiomas. El proceso entero —cómo repartirlo entre varias sesiones y qué hay
pendiente de revisar— vive en **`app/zyntello-app/docs/traduccion-contenido/LEEME.md`**.

Para lo que se añada a partir de ahora hay **dos vías, y las dos entran por la misma validación**:

- `idioma:lotes-contenido` + agentes + `idioma:traducir-contenido --desde=…` (es como se hizo).
- `idioma:traducir-contenido` a secas, con un proveedor de IA. ⚠️⚠️ Esa vía usa la clave de
  **Zyntello** (`IA_TRADUCTOR_CLAVE` del `.env` del servidor), nunca la de un suscriptor:
  traducir el producto no se le puede cobrar a un cliente ni descontar de su tope mensual de IA.

⚠️⚠️ **El glosario (`lang/glosario.json`) MULTIPLICA lo que contiene.** Un término se mete tras
**CONTAR** cuántas veces usa la app cada variante, mirando singular **y** plural. Se fijó «Nómina»
→ `Lapè` (7 usos) en vez de `pewòl` (214) y se propagó a **157 textos**, con la suite en verde: la
guarda comprueba que el glosario se respete, **nunca que el glosario tenga razón**.

⚠️⚠️ **Escribir la ayuda y CONECTARLA son DOS actos, y al segundo le falta síntoma.** Sin el
`@section('ayudaClave')` el panel no se pinta: no hay error ni log. **Medido: 115+ pantallas
tenían su texto escrito y commiteado, y el suscriptor nunca lo vio.**

⚠️ **La calidad del texto no la puede exigir ninguna guarda**, y es la mitad del valor: la ayuda se
escribe diciendo **qué le cuesta dinero, tiempo o acceso** a quien usa la pantalla, nunca
describiendo cómo funciona el código. *«Lo mejor para el suscriptor es una vista útil para sus
operaciones.»*

**El detalle operativo —comandos, guardas, la comprobación campo por campo y qué decidir sobre los
reportes— está en el Paso 8 de [`app/zyntello-app/CLAUDE.md`](app/zyntello-app/CLAUDE.md).**
Custodian la regla `AyudaCompletoTest`, `AyudaIntegridadTest`, `DiccionarioCompletoTest`,
`NingunaVistaLlevaTextoSinTraducirTest`, `DiccionarioIdiomasCompletoTest` y
`ElContenidoPasaPorElTraductorTest`: son trinquetes, así que **una pantalla nueva sin ayuda, sin
tooltips o sin traducir pone la suite roja hoy**.

---

## 🪢 PRECEDENCIA — ponytail opera DENTRO de las directivas, nunca por encima

> **Incorporado el 2026-09-21.** El plugin `ponytail` está instalado a nivel de usuario y un hook
> `SessionStart` lo activa en **cada sesión**, en modo `full`. Empuja la solución más perezosa que
> funcione: YAGNI, librería estándar antes que código propio, función nativa antes que dependencia,
> una línea antes que cincuenta.
>
> **Se queda activo, y está bien que lo esté** — en este proyecto sobra abstracción especulativa.
> Pero su criterio se aplica **después** de las directivas de arriba, nunca contra ellas.

### Por qué hace falta escribirlo

La heurística de ponytail —«¿de verdad hace falta que esto exista?»— es correcta casi siempre y
**peligrosa exactamente donde este proyecto se juega el negocio**: el segundo filtro, el segundo
UNIQUE, el segundo tenant de la prueba y la ayuda de la pantalla **parecen** trabajo de más, porque
**la versión recortada funciona**. Pasa las pruebas de un solo tenant, no lanza ninguna excepción y
la pantalla se ve bien.

⚠️⚠️ **Ese es el punto**: recortar el aislamiento no produce un error que alguien vea — produce
**una pantalla plausible con los datos de otro**, y se descubre cuando un cliente lee el nombre de
un tercero en su propio sistema. «Lo más simple que funciona» no lo detecta, porque **funciona**.

### Lo que NO es recortable (lista cerrada)

Si ponytail señala algo de esta lista como sobreingeniería, **la respuesta es no**, y no hace falta
justificarlo cada vez:

1. **`company_id` + `empresa_id`** en toda tabla, consulta, combo, reporte, seeder y endpoint — y
   **en el UNIQUE**. Las dos columnas, siempre.
2. La **reposición del filtro** después de cada `sinScopeEmpresa()`, desde un scope con nombre y
   fuente única, incluido su `orWhereNull('empresa_id')`.
3. El `abort_unless($empresa && $company, 403)` de cada acción, y la **resolución acotada** de todo
   id que llegue del request o de la URL.
4. `DelTenant::existe()` en lugar de `Rule::exists` para cualquier tabla con `company_id`.
5. La prueba con **dos suscriptores y dos empresas**. Una prueba de un solo tenant no puede ver un
   cruce ni aunque lo haya: es más corta y **no mide nada**.
6. La entrega completa de una pantalla: **ayuda + `@section('ayudaClave')` + tooltips + diccionario
   + reporte**, en el mismo trabajo que la crea.
7. El **español** en respuestas, código, comentarios, commits, mensajes y pruebas.

### Lo que SÍ debe recortar — y conviene que lo haga

Capas con una sola implementación, interfaces sin segundo implementador, dependencias que Laravel o
PHP ya traen, helpers que reinventan `Collection` o `Str`, parámetros «por si acaso», y boilerplate
copiado de otra pantalla que aquí no hace nada.

### El marcador `ponytail:`

Un comentario `ponytail:` marca un atajo deliberado nombrando su techo y su disparador de revisión,
y `/ponytail-debt` los cosecha en un libro de deuda. ⚠️ **Nunca se usa para diferir un punto de la
lista cerrada**: esos no son deuda, son la promesa que se le vende al suscriptor.

---

---

## 🎨 SKILLS DE DISEÑO — quién manda (decidido el 2026-09-21)

> Con `ui-ux-pro-max` instalado hay **19 skills de UI/diseño disponibles a la vez**, repartidas
> entre plugins de usuario y el `.agents/skills/` del repo. **Varias se contradicen por
> definición** —`minimalist-ui` frente a `industrial-brutalist-ui`—, así que sin árbitro la
> elección sale distinta cada vez y las pantallas dejan de parecerse entre sí.

### El orden, y no hay otro

1. **Las convenciones de este proyecto** (este archivo) y las trampas de UI ya medidas. Mandan
   siempre, por encima de cualquier skill.
2. **`ui-ux-pro-max` es la skill de diseño por defecto.** Se eligió por dos motivos medibles, no
   estéticos: es **plugin de usuario**, así que está en los cinco proyectos sin instalar nada
   (las de `.agents/skills/` son por repo y difieren), y es la única que cubre **React y Bootstrap, que es el stack de este sitio**.
   Aporta datos —paletas, pares tipográficos, stacks— en vez de una estética única, así que no
   pelea con el aspecto que la app ya tiene.
3. **Las skills de gusto solo si el usuario las nombra.** `minimalist-ui`,
   `industrial-brutalist-ui`, `high-end-visual-design`, `stitch-design-taste`, `gpt-taste`,
   `emil-design-eng`, `design-taste-frontend`, `image-taste-frontend`,
   `redesign-existing-projects` y `frontend-design` son **direcciones estéticas incompatibles
   entre sí**. Nunca por iniciativa propia: aplicar una a una pantalla existente la deja distinta
   del resto de la app, y el usuario no pidió un rediseño.

⚠⚠ **Ninguna skill de diseño autoriza a rediseñar lo que ya funciona.** Si el encargo es añadir
un campo, se añade el campo. «De paso modernicé la pantalla» es trabajo que nadie pidió y que hay
que revisar entero.

### ⚠⚠ Las skills que envían material a terceros

`design` (logos, iconos, programa de identidad, fotos para redes) y `banner-design` **no son
locales**: mandan el material a **Gemini, Atlas Cloud o MuAPI** y necesitan `GEMINI_API_KEY` o
equivalente. **No se usan sin autorización explícita del director técnico**, y esa clave no se
escribe jamás en un archivo versionado.

### Lo que ninguna skill puede cambiar
- El **español** en todo texto de pantalla, etiqueta, mensaje y error.
- Vistas a **ancho completo**, filtros en **una sola línea**, confirmaciones con **SweetAlert2**,
  **TomSelect solo en combos grandes** (≤10 opciones → `select` nativo) y **nunca un UUID a la
  vista del usuario**.
- Las trampas sin síntoma: un `required` **oculto** cancela el envío sin disparar el `submit`; un
  `await` sin `async` descarta el `<script>` completo; un `integrity` que no cuadra bloquea el
  recurso y solo lo dice la consola; el **doble atributo `class`** deja los modales sin cerrar con
  clic fuera.
- ⚠ Este repo es **PÚBLICO**: ninguna clave de las skills de diseño puede acabar en él, y
  borrarla después **no la quita del historial**.

## 🔑 INSTRUCCIÓN PARA INICIAR SESIÓN

> **SIEMPRE hacer esto al comenzar cualquier sesión de trabajo en Zyntello:**
>
> 1. Leer `/memories/zyntello-convenciones.md` — Reglas mandatorias del ecosistema
> 2. Leer `/memories/repo/zyntello-app-reglas-codigos.md` — Estado actual del código y reglas
> 3. Leer sección "Bitácora técnica reciente" en `app/zyntello-app/CLAUDE.md`
> 4. Verificar push pendiente: `git log --oneline -3` y `git status` en el repo activo
>
> **Regla de validación — NUNCA omitir:**
> En TODO controlador de zyntello-app, al inicio de cualquier acción:
> ```php
> $empresa = empresa_activa();
> $company = company();
> abort_unless($empresa && $company, 403);
> ```
>
> ⚠️⚠️ **Y antes de escribir una sola línea, releer la
> [DIRECTIVA SUPERIOR de aislamiento `company_id` + `empresa_id`](#-directiva-superior--aislamiento-company_id--empresa_id-mandatoria-sin-excepción)
> que está al inicio de este archivo.** No se crea ninguna tabla, vista, combo, consulta ni prueba
> sin la doble protección. Es la directiva que más veces se ha incumplido teniéndola escrita, así
> que **se lee, no se recuerda.**
>
> ⚠️ **Y antes de dar por terminada una pantalla, la
> [DIRECTIVA DE ENTREGA COMPLETA](#-directiva-de-entrega-completa--nada-se-entrega-a-medias-mandatoria):**
> su ayuda, sus tooltips, su diccionario y su reporte van **en el mismo trabajo que la crea**.
> Lo que se deja «para después» se convierte en sesiones enteras de ir detrás del trabajo ya
> entregado — ya pasó con 1.034 pantallas y 5.434 campos.
>
> ⚠️ **Y si la sesión arranca con `ponytail` activo** (lo hace por defecto, con un hook), su criterio
> de «lo más simple que funcione» va **después** de las dos directivas de arriba, nunca contra ellas:
> [PRECEDENCIA — ponytail opera DENTRO de las directivas](#-precedencia--ponytail-opera-dentro-de-las-directivas-nunca-por-encima).
> Ahí está la **lista cerrada de lo que no es recortable**. Se apaga con `/ponytail off`.

---

## Empresa

**Zyntello, S.R.L.** vende suscripciones mensuales a módulos de software empresarial (SaaS B2B). Todos los módulos viven bajo `app.zyntello.com` dentro de una sola app Laravel multi-tenant.

- **Correo:** info@zyntello.com
- **Correo de soporte:** soporte@zyntello.com — canal principal del
  [Acuerdo de Nivel de Servicio](https://zyntello.com/sla/) y el que citan los mensajes de cuota
  de licencias agotada. ⚠️ Está atendido: no sustituirlo por `info@` en textos de cara al cliente.
- **Teléfono / WhatsApp:** +1 829 639 9877

---

## Estructura de carpetas

```
c:/wamp64/www/zyntello/         ← Esta carpeta (repo: zyntello-website)
├── src/                        ← Sitio web principal (React + Vite)
├── dist/                       ← Build para producción (commitear siempre)
├── admin/                      ← Panel interno Zyntello (repo: zyntello-admin)
├── app/                        ← App SaaS unificada (repo: zyntello-app)
│   └── zyntello-app/           ← Laravel multi-tenant con TODOS los módulos
├── medicos/                    ← Zyntello Salud, consultorios médicos (repo: zyntello-salud) — app INDEPENDIENTE
└── CLAUDE.md                   ← Este archivo
```

> `admin/`, `app/zyntello-app/` y `medicos/` son repositorios Git independientes y están ignorados en este repo del sitio web.

---

## Arquitectura — definitiva

**Una sola app Laravel** (`zyntello-app`) bajo `app.zyntello.com` aloja TODOS los módulos SaaS.
**Una sola base de datos** (`zyntello_app` local / `ukrmeumy_zyntello` producción). Aislamiento por **prefijo de tabla**, no por BD separada. Ningún modelo define `$connection`.

> ⚠️ Nunca crear:
> - Apps Laravel separadas por módulo
> - Subdominios nuevos por módulo
> - Bases de datos nuevas por módulo
> - Conexiones nuevas en `config/database.php`

### ⚠️ Las excepciones declaradas: Zyntello Salud y Zyntello Encuestas

#### Zyntello Salud (`medicos/`)

> **Decisión del director técnico, 2026-11-25.**

El vertical de consultorios médicos **salió** de zyntello-app (`[MED-RETIRO]` `7b22ce018`, que
borró las tablas `med_*`) y pasó a una aplicación aparte, **Zyntello Salud**:

- **Repo, base y subdominio propios.** Repo privado `nestorserrano/zyntello-salud`, base
  `ukrmeumy_zyntello_salud` y `medicos.zyntello.com`.
- **No se comunica con zyntello-app.** No comparte usuarios, clientes, base ni cobros.
- **Solo compañía (`company_id`, el MISMO UUID que en el ERP), sin empresas.** Desde
  `[SALUD-ADM]` (2026-11-26) el alta, la suscripción y el corte los decide el admin, igual que en
  Encuestas, y tiene registro público en `medicos.zyntello.com/registro`. Sus reglas —aislamiento, roles, portabilidad a
  SQL Server u Oracle, despliegue— están en **`medicos/CLAUDE.md`**. Las de este archivo sobre
  `empresa_id`, los 8 idiomas y la ayuda/diccionario **no aplican allí**.
- **Dental** será OTRA app independiente, con el mismo criterio, cuando se haga.

Por qué: Zyntello ERP es demasiado avanzado para un consultorio, y el médico necesita módulos
simples.

⚠️ El árbol de Salud estuvo **publicado** en `zyntello.com/medicos/` hasta el 2026-11-25
(`.git/config` y `composer.json` daban 200). Lo cierra desde `af9a4e2` su propio `.htaccess` raíz.
**Toda app que viva dentro de `public_html/zyntello/` necesita el suyo**: el de la carpeta padre
NO cierra nada.

#### Zyntello Encuestas (`encuestas-app/`)

> **Decisión del director técnico, 2026-11-25.** Plan:
> `app/zyntello-app/docs/blueprints/encuestas/01-BLUEPRINT.md`.

Análisis de datos por encuestas para firmas encuestadoras, campañas y empresas, vendible aparte:

- **Repo, base y subdominio propios.** Repo privado `nestorserrano/zyntello-encuestas`, base
  `ukrmeumy_encuestas` (usuario propio `ukrmeumy_encuestas`) y `encuestas.zyntello.com`.
- ⚠️⚠️ **La carpeta es `encuestas-app/`, NO `encuestas/`**: esa la ocupa la landing comercial que
  el admin genera para `zyntello.com/encuestas/`. Meter ahí la app obligaría a cerrar la carpeta
  de una página pública.
- **Independiente del ERP, no del admin.** No comparte código ni base con zyntello-app (lo que hizo
  falta se COPIÓ); el alta, el cobro, el vencimiento y el corte de acceso sí los decide el admin,
  como en el ERP.
- **`company_id` con el MISMO UUID que en el ERP** (`char(36)`), sin `empresa_id`: un cliente con
  los dos productos es uno solo en el admin. Además del muro de la compañía tiene un **muro por
  estudio**. Sus reglas están en **`encuestas-app/CLAUDE.md`**.
- Salud sigue el mismo modelo (`company_id` + suscripción por el admin) desde `[SALUD-ADM]`.

#### Zyntello Directorio (`directorio/`)

> **Decisión del usuario, 2026-12-08.** Viene de un directorio que corría en SQL Server en la red
> de Hyplast.

Directorio de funcionarios electos y personalidades, para cualquier país (cumpleaños, mapa,
WhatsApp, APK, inscripción por enlace). ⚠️ Ningún texto de cara al cliente nombra a RD.

- **Repo, base y subdominio propios.** Repo privado `nestorserrano/zyntello-directorio` (rama
  **`main`**, no `master`), base `ukrmeumy_directorio` (usuario propio `ukrmeumy_directorio`) y
  `directorio.zyntello.com`. Deploy: `.\deploy-independiente.ps1 -App directorio`.
- **`public/fotos/` NO va en git** (las fotos se suben desde la app): se copian aparte.
- **Multi-compañía** (`company_id` UUID como Encuestas, desde `[DIR-F2]`). Global solo la
  geografía; tipos y tratamientos mixtos (NULL = del sistema). **Los funcionarios NO se
  comparten** (guardan teléfono personal, asistente y cumpleaños de cada cliente): una compañía
  nueva recibe una COPIA del catálogo público sin esos campos (`CatalogoPublico`). Demo todo
  ficticio. Aislamiento: `php scripts/verificar-aislamiento.php` (revierte todo, apto en prod).
- **Admin (`[DIR-ADM]`):** módulo **`directorio-politico`** (⚠️ NO `directorio`: la landing del
  módulo se publica en `zyntello.com/{slug}/` y `directorio/` es la app). Lee el admin con su
  usuario `ukrmeumy_diradmin` (SOLO SELECT e INSERT, como `encadmin`/`saladmin`). Sin plan o
  vencido = solo lectura. La compañía original ya tiene su suscripción en el admin (sin cargo,
  hasta el 2027-12-13) y `DIRECTORIO_CORTESIA` está vacía desde el 2026-12-13. Alta de un solo módulo sin tocar los demás:
  `SOLO_MODULO=slug php artisan db:seed --class=ModulosSeeder --force`.
- **Estructura política por país (`[DIR-PAIS]`):** cargos por compañía copiados de
  `config/paises.php` (RD y Venezuela) en una sola tabla `funcionarios`; geografía con columna
  `pais`. Pruebas: `php scripts/verificar-estructura.php` (y las otras 4; todas revierten).

#### Zyntello IA Team (`equipo-ia-app/`)

> **Decisión del director técnico, 2026-12-13.** Plan: `admin/docs/blueprints/04-ZYNTELLO-IA-TEAM.md`.

Equipo de agentes de IA (Alma y los especialistas) con chat, voz y app Android:

- **Repo, base y subdominio propios.** Repo privado `nestorserrano/zyntello-equipo-ia` (rama
  **`main`**), base `ukrmeumy_equipoia` (usuario propio `ukrmeumy_equipoia`) y
  **`team.zyntello.com`**. Deploy: `.\deploy-independiente.ps1 -App equipo`.
- ⚠️⚠️ **La carpeta es `equipo-ia-app/`, NO `equipo-ia/`**: esa es la landing que el admin genera
  para `zyntello.com/equipo-ia/`. Y el subdominio es `team`, no `equipo`.
- **Admin:** módulo `equipo-ia` (USD 25/mes, 250/año desde el 2026-12-16). Lo lee con `ukrmeumy_iaadmin` (SOLO SELECT e
  INSERT, como `encadmin`). Los USD 299 por agente **no son módulo**: se acuerdan por WhatsApp.
- **`company_id` con el MISMO UUID que en el ERP**, sin `empresa_id`, más un muro por usuario:
  ni el dueño de la cuenta lee las conversaciones de otro. Reglas en **`equipo-ia-app/CLAUDE.md`**.

⚠️ **Las excepciones se deciden una a una.** Cualquier otro módulo sigue la regla de arriba.

---

## Estructura en Bluehost (servidor)

```
/home4/ukrmeumy/public_html/
  zyntello/
    index.html (+ assets/)      ← Sitio web (zyntello.com)
    admin/
      public/                   ← Document root de admin.zyntello.com
    app/                        ← Repo zyntello-app
      public/                   ← Document root de app.zyntello.com
    medicos/                    ← Repo zyntello-salud (Zyntello Salud)
      public/                   ← Document root de medicos.zyntello.com
    encuestas-app/              ← Repo zyntello-encuestas (Zyntello Encuestas)
      public/                   ← Document root de encuestas.zyntello.com
    encuestas/                  ← ⚠️ NO es la app: landing de zyntello.com/encuestas/ (la genera el admin)
```

| Subdominio | Document Root |
|---|---|
| zyntello.com | `public_html/zyntello/` |
| admin.zyntello.com | `public_html/zyntello/admin/public` |
| app.zyntello.com | `public_html/zyntello/app/public` |
| medicos.zyntello.com | `public_html/zyntello/medicos/public` |
| encuestas.zyntello.com | `public_html/zyntello/encuestas-app/public` |
| directorio.zyntello.com | `public_html/zyntello/directorio/public` |
| team.zyntello.com | `public_html/zyntello/equipo-ia-app/public` |

---

## Repositorios GitHub

| Proyecto | Repo | Estado |
|---|---|---|
| Sitio web | `nestorserrano/zyntello-website` | Activo |
| Admin interno | `nestorserrano/zyntello-admin` | Activo |
| App unificada (todos los módulos) | `nestorserrano/zyntello-app` | Activo |
| Zyntello Salud (consultorios médicos) | `nestorserrano/zyntello-salud` | Activo, **privado** |
| App antigua ConstructFlow | `nestorserrano/zyntello-constructflow` | Archivado |

---

## Bases de datos (Bluehost)

> **Cualquier módulo nuevo va a `ukrmeumy_zyntello` con prefijo de tabla.** La única excepción es
> Zyntello Salud, que tiene base y usuario propios (ver la excepción declarada en «Arquitectura»).

| Aplicación | BD producción | BD local | Usuario |
|---|---|---|---|
| App SaaS unificada (todos los módulos) | `ukrmeumy_zyntello` | `zyntello_app` (puerto 3308) | `ukrmeumy_zyntello_user` |
| Admin interno | `ukrmeumy_zyntello_admin` | `zyntello_admin` | `ukrmeumy_zyntello_user` |
| Zyntello Salud (`medicos/`) | `ukrmeumy_zyntello_salud` | `zyntello_salud` (puerto 3308) | `ukrmeumy_salud` (propio) |

> 🔐 **Las contraseñas NO se documentan aquí.** Viven en el `.env` de cada entorno —
> el del servidor para producción, el local para desarrollo— y ese archivo está en
> `.gitignore`. Para leer la local: `grep DB_PASSWORD app/zyntello-app/.env`.
> ⚠️ Este repositorio (`zyntello-website`) es **PÚBLICO**: cualquier credencial escrita
> en él queda expuesta en internet y sigue expuesta en el historial de Git aunque
> después se borre del archivo.

### Prefijos de tabla en `ukrmeumy_zyntello`

| Prefijo | Módulo |
|---|---|
| *(sin prefijo)* | Core: `companies`, `users`, `proveedores`, `clientes`, `monedas`, `tasas_cambio` |
| `cxp_*` | Cuentas por Pagar |
| `cxc_*` | Cuentas por Cobrar |
| `ban_*` | Bancos |
| `cf_*` | ConstructFlow |
| `nom_*` | Nómina |
| `cont_*` | Contabilidad |
| `inv_*` | Inventario |
| `fact_*` | Facturación |
| `cch_*` | Caja Chica (bundle ERP) |
| `af_*` | Activos Fijos (bundle ERP) |
| `pg_*` | Presupuesto (bundle ERP) |
| `pur_*` | Compras (bundle ERP) |
| `loc_*` | Localización multi-país |
| `evt_*` | Events (gestión de eventos, QR, check-in) |
| `psa_*` | PSA (Professional Services Automation — timesheets, planilla, ponches) |
| `crm_*` | CRM (pipeline leads, contactos, reportes) |
| `caj_*` | Caja (POS) — integrado a Facturación, sesiones y movimientos de efectivo |
| `cw_*` | Car Wash (vertical) |
| `pre_*` | Prestamello (vertical de préstamos y venta a crédito) |
| `cnd_*` | Condominios (vertical) |
| `rest_*` | Restaurante (vertical de gastronomía) |
| `med_*` | Consultorios Médicos (vertical `doctores`) |
| `nav_*` | Navegación (favoritos y últimos accesos del menú, por usuario y empresa) |

> Histórico: hasta el commit `[#408]` existían 5 BDs separadas (`zyntello_constructflow`, `zyntello_nomina`, `zyntello_contabilidad`, `zyntello_inventario`, `zyntello_facturacion`). Fueron consolidadas en `zyntello_app`. No volver a crearlas.

---

## Despliegue en Bluehost

### Sitio web (este repo)

**Se despliega con `.\deploy-website.ps1`. No se despliega solo, y nunca lo hizo.**

```powershell
.\deploy-website.ps1 -Build     # build + commit dist + push + deploy + poda de assets
.\deploy-website.ps1            # solo deploy (si dist ya esta pusheado)
```

⚠️⚠️ **Lo de «cPanel Git Version Control» que ponia aqui es lo que hacia perder el rato.** El
`.cpanel.yml` existe y es correcto, pero **cPanel no lo ha ejecutado ni una sola vez**: medido el
2026-11-07, no hay ningun `.cpanel_deploy.log` en toda la cuenta.

El motivo es el mecanismo, no una averia. cPanel instala un hook **`post-receive`**, que —como su
nombre dice— corre cuando el servidor **RECIBE un push**. Nuestro flujo es el contrario: se pushea
a GitHub y el servidor hace `git pull`. **Un `pull` no dispara `post-receive`.** El repo del
servidor queda en el commit nuevo —lo que invita a darlo por desplegado— mientras
`public_html/zyntello/` sigue sirviendo el build anterior.

⚠️ **Y ese es justo el sintoma que no se ve**: `git log` en el servidor responde lo que uno quiere
oir, el sitio carga sin ningun error y lo unico desactualizado es lo que ve el visitante.
Verificar por el commit no verifica — hay que mirar el archivo publicado.

El script replica el `.cpanel.yml` desde aqui (pull + `cp -rf dist/.`) y ademas **poda los assets
huerfanos**, que el `cp -rf` nunca borra: en septiembre habia 27 acumulados, 7,3 MB.

⚠️ `public_html/zyntello/` tambien aloja `admin/` y `app/`, que son OTROS repos. Por eso la copia
es `cp -rf` y **jamas `rsync --delete`**: borraria las dos aplicaciones.

Antes de cualquier push manual, el build:
```powershell
& 'C:\Program Files\nodejs\node.exe' 'C:\Users\Sistemas\AppData\Roaming\npm\node_modules\npm\bin\npm-cli.js' run build
```
Commitear `dist/` siempre antes del push.

### App SaaS unificada (zyntello-app)
Deploy via **SSH + plink (PuTTY)** del repo `nestorserrano/zyntello-app` a `/home4/ukrmeumy/public_html/zyntello/app/`.

**Configuración SSH:**
- Key: `C:\wamp64\www\zyntello\zyntello.ppk`
- Host: `ukrmeumy@ukr.meu.mybluehost.me`
- Puerto: `2222`
- Passphrase: **no se documenta** (repo público — pedírsela al director técnico)
- Script automatizado: `.\deploy-bluehost.ps1`

**Deploy manual (PowerShell):**
```powershell
$KEY = "C:\wamp64\www\zyntello\zyntello.ppk"
$SSHHOST = "ukrmeumy@ukr.meu.mybluehost.me"
$PORT = "2222"

# Método 1: Git pull directo (RECOMENDADO - preserva .env)
plink -i $KEY -P $PORT -batch $SSHHOST "cd public_html/zyntello/app && git pull origin master"

# Método 2: Rsync desde repositories (si necesario - CUIDADO con .env)
# plink -i $KEY -P $PORT -batch $SSHHOST "cd repositories/zyntello-app && git pull origin master"
# plink -i $KEY -P $PORT -batch $SSHHOST "rsync -av --delete --exclude='.git' --exclude='storage' --exclude='bootstrap/cache' --exclude='.env' repositories/zyntello-app/ public_html/zyntello/app/"

# Paso 2: Limpiar caché y ejecutar migraciones
plink -i $KEY -P $PORT -batch $SSHHOST "cd public_html/zyntello/app && /usr/local/bin/php artisan optimize:clear && /usr/local/bin/php artisan migrate --force"

# Paso 3: Reconstruir caché optimizado
plink -i $KEY -P $PORT -batch $SSHHOST "cd public_html/zyntello/app && /usr/local/bin/php artisan config:cache && /usr/local/bin/php artisan route:cache && /usr/local/bin/php artisan view:cache"
```

**O ejecutar script completo:**
```powershell
.\deploy-bluehost.ps1
```

**Requisitos:**
- Plink (PuTTY) instalado y en PATH
- `vendor/` y `public/build/` están en el repo (Bluehost no tiene Composer/Node)
- `.env` se mantiene manualmente en el servidor

⚠️ **CRÍTICO — Nunca eliminar .env en producción:**

El archivo `.env` de producción NO está en Git (está en `.gitignore`). Contiene configuración crítica:
- `APP_URL=https://app.zyntello.com` (si falta o dice localhost → app inaccesible)
- Credenciales de base de datos
- MAIL_PASSWORD, APP_KEY

**Si el .env fue eliminado accidentalmente:**
1. Crear nuevo con configuración correcta (ver sección "Bases de datos")
2. `chmod 644 .env`
3. `php artisan config:clear && php artisan config:cache`

**Regla:** Usar `git pull` directo en `public_html/zyntello/app/`. Si usas `rsync`, SIEMPRE `--exclude='.env'`.

### ⚠️⚠️ El deploy NO es atómico: una petición durante el `git merge` puede dar 500

**Medido el 2026-09-08.** Un `Undefined variable $stats` apareció en producción a las 20:31, y las
horas lo explicaron: cayó **entre dos `git pull`** del servidor (20:28:49 y 20:37:11). El código no
tenía ningún defecto —el controlador pasaba la variable y la pantalla funciona— pero Apache sirvió
una petición **mientras los archivos se estaban reemplazando**.

El síntoma es desconcertante porque **no se reproduce después**: el error dice que falta una
variable que sí existe, y al ir a mirarlo la pantalla va bien. Se pierde el rato buscando un
defecto que no está.

⚠️ **Con DOS sesiones desplegando** —algo habitual en este proyecto— la ventana se multiplica.

**Recomendación**: envolver el deploy en modo mantenimiento.

```powershell
plink -i $KEY -P $PORT -batch $SSHHOST "cd public_html/zyntello/app && /usr/local/bin/php artisan down --retry=15"
# … fetch, merge, migrate, optimize:clear, config:cache, route:cache …
plink -i $KEY -P $PORT -batch $SSHHOST "cd public_html/zyntello/app && /usr/local/bin/php artisan up"
```

⚠️ **El `up` va SIEMPRE, incluso si un paso intermedio falla**: un deploy que revienta a medias con
la app en `down` la deja caída para todos, que es peor que el 500 puntual que se quería evitar. Y
si dos sesiones despliegan a la vez, la segunda `up` puede levantar la app mientras la primera aún
copia — coordinarlo o desplegar de una en una.

⚠️ **IMPORTANTE — Permisos de directorio después de cada deploy:**

**El problema:** Después de cada `rsync` o `git pull`, los directorios pierden permisos de lectura. Apache (usuario `nobody`) no puede acceder → Error 403/500.

**Solución — Ejecutar SIEMPRE después de deploy:**
```powershell
$KEY = "C:\wamp64\www\zyntello\zyntello.ppk"
$SSHHOST = "ukrmeumy@ukr.meu.mybluehost.me"
$PORT = "2222"

# Paso 1: Crear directorios de caché si no existen
plink -i $KEY -P $PORT -batch $SSHHOST "mkdir -p /home4/ukrmeumy/public_html/zyntello/app/storage/framework/{views,cache,sessions}"

# Paso 2: Arreglar permisos (CRÍTICO)
plink -i $KEY -P $PORT -batch $SSHHOST "
  chmod 755 /home4/ukrmeumy/public_html/zyntello/app
  chmod -R 755 /home4/ukrmeumy/public_html/zyntello/app/public
  chmod -R 755 /home4/ukrmeumy/public_html/zyntello/app/bootstrap
  chmod -R 777 /home4/ukrmeumy/public_html/zyntello/app/storage
  chmod -R 777 /home4/ukrmeumy/public_html/zyntello/app/bootstrap/cache
"

# Paso 3: Limpiar caché de vistas compiladas
plink -i $KEY -P $PORT -batch $SSHHOST "rm -rf /home4/ukrmeumy/public_html/zyntello/app/storage/framework/views/*"
```

**Por qué ocurre:** El repositorio local o la sincronización preservan umask restrictivo. Apache necesita:
- **755** en directorios para traverse/list
- **777** en `storage/` para escribir logs/caché

**Regla:** Si ves error 403/500 después de deploy → ejecuta esto primero.

---

## 📚 Bitácora y reglas aprendidas — están FUERA de este archivo

> **Movidas el 2026-09-08. No se borró ni una línea.**
>
> La bitácora vivía aquí dentro y había crecido hasta **520 KB (~152k tokens)**. Sumada a la de
> `app/zyntello-app/CLAUDE.md` daba **~598k tokens** de instrucciones cargadas en cada sesión,
> que consumían contexto de trabajo sin que casi nada de eso se releyera. Ahora son **~9k**.
>
> ⚠️ **Lo que NO era**: no es lo que impide despachar subagentes. Medido — antes de mover nada
> un subagente moría con un prompt de 229.723 tokens; después de quitar 589k de aquí, murió con
> **229.094**. Una diferencia de 629 tokens: el `CLAUDE.md` apenas entraba en ese prompt. El peso
> viene de las **definiciones de herramientas** (los servidores MCP conectados). Se anota para
> que nadie repita el diagnóstico.
>
> | Dónde | Qué es |
> |---|---|
> | [`docs/REGLAS-APRENDIDAS.md`](docs/REGLAS-APRENDIDAS.md) | Reglas del ecosistema, destiladas de la bitácora |
> | [`docs/bitacora/ecosistema-historico.md`](docs/bitacora/ecosistema-historico.md) | El relato completo de cada sesión |
> | [`app/zyntello-app/docs/REGLAS-APRENDIDAS.md`](app/zyntello-app/docs/REGLAS-APRENDIDAS.md) | **502 reglas** de la app SaaS, por tema |
> | [`app/zyntello-app/docs/bitacora/app-historico.md`](app/zyntello-app/docs/bitacora/app-historico.md) | Bitácora técnica de la app |
>
> ⚠️ **Al cerrar un trabajo, la entrada nueva va en `docs/bitacora/`, no aquí.** Este archivo es
> para lo que hay que leer SIEMPRE; la bitácora es para consultar. Mezclarlas es lo que produjo
> el problema que este cambio resuelve.
