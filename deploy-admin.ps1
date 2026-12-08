# ============================================================================
# DEPLOY ZYNTELLO-ADMIN A BLUEHOST VÍA SSH  (DESATENDIDO)
# ============================================================================
# admin.zyntello.com — Laravel 12. Mismo servidor/clave que zyntello-app.
#
# MECANISMO (replica el .cpanel.yml del repo admin):
#   1. git pull en ~/repositories/zyntello-admin (clon con token de GitHub)
#   2. cp -r . a public_html/zyntello/admin/  (vendor va en el repo; .env se preserva)
#   2b. el .git de la carpeta publicada se alinea con el commit copiado (sin tocar archivos)
#   2c. artisan migrate --force (aplica las migraciones pendientes)
#   3. artisan optimize:clear + config/route/view cache
#   5. permisos 755/777
#   (todo en UNA sola conexion SSH: Bluehost corta las conexiones seguidas)
#
# ⚠ El admin SÍ usa `php artisan migrate` (medido el 2026-10-03 y el 2026-12-07: 122 lotes
# aplicados). «Las tablas se crean por SQL» fue cómo nació en abril y ya no es verdad. Para
# sembrar/actualizar el catálogo de módulos usar el flag -SeedModulos.
#
# USO:
#   .\deploy-admin.ps1                 # deploy desatendido
#   .\deploy-admin.ps1 -SeedModulos    # deploy + db:seed ModulosSeeder
#   .\deploy-admin.ps1 -Confirmar      # pide S/N antes
# ============================================================================

param([switch]$Confirmar, [switch]$SeedModulos)

$ErrorActionPreference = "Continue"

# ── Configuración ───────────────────────────────────────────────────────────
$KEY      = "C:\wamp64\www\zyntello\zyntello.ppk"
$HOSTKEY  = "SHA256:/J5knqfWDwYYC6DQvknQRMxco7GHIkAyPJQY8w2SFog"
$SSHHOST  = "ukrmeumy@ukr.meu.mybluehost.me"
$PORT     = "2222"
$REPO_DIR = "/home4/ukrmeumy/repositories/zyntello-admin"
$DEST_DIR = "/home4/ukrmeumy/public_html/zyntello/admin"

if (-not (Test-Path $KEY)) { Write-Host "ERROR: no se encontro la clave $KEY" -ForegroundColor Red; exit 1 }
if (Select-String -Path $KEY -Pattern 'Encryption: aes' -Quiet) {
    Write-Host "ERROR: la clave $KEY tiene passphrase. Quitala con PuTTYgen." -ForegroundColor Red; exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Magenta
Write-Host "        DEPLOY ZYNTELLO-ADMIN -> PRODUCCION (BLUEHOST)              " -ForegroundColor Magenta
Write-Host "=====================================================================" -ForegroundColor Magenta

if ($Confirmar) {
    $resp = Read-Host "Desplegar admin a produccion? (S/N)"
    if ($resp -ne "S" -and $resp -ne "s") { Write-Host "Cancelado." -ForegroundColor Red; exit 0 }
}

# ── Todos los pasos en UNA sola conexion SSH ─────────────────────────────────
#
# ⚠⚠ Hasta el 2026-12-08 cada paso abria su propia conexion (seis o siete por despliegue), y
#    Bluehost rechaza las conexiones seguidas («Connection refused»): el 2026-12-07 le corto a
#    Salud el despliegue entre las migraciones y la cache. Con una sola conexion, o entra entera
#    o no entra; y si no entra, no corrio nada y reintentar es seguro.
#
# PASO 1 — pull en el clon (~/repositories/zyntello-admin, con token de GitHub). Si falla: exit 11.
#
# PASO 2 — copiar al directorio publico (replica .cpanel.yml) con `rsync` SIN `--delete`, para no
#   tocar lo que vive solo en el destino: `.env`, `storage` y el `.git` propio de la carpeta.
#   ⚠⚠ El 2026-10-06 un `cp -r` que incluia `.git` fallo con «Permission denied» (los objetos de
#   git son 444), cortaba la cadena y produccion se quedaba con el codigo nuevo y la CACHE VIEJA,
#   respondiendo 200. Por eso se excluye `.git` en vez de copiarlo y borrarlo despues. ⚠ Y YA NO
#   se borra `$DEST_DIR/.git`: ese borrado es el patron que una vez se llevo produccion por
#   delante al expandirse mal una variable. Si falla: exit 12.
#
# PASO 2b — el `.git` de la carpeta publicada apunta al commit copiado. Hasta el 2026-12-07 se
#   quedaba en el commit en que se creo (`f84dfa83` sirviendo `099eb52`) y se leyo como «falta
#   desplegar». Se trae DESDE EL CLON (sin token) con `reset` MIXTO: mueve HEAD y el indice y no
#   toca un solo archivo. Nada de `--hard`: borraria lo que vive solo en el destino.
#
# PASO 2c — migraciones. Hasta el 2026-12-07 no se migraba: una migracion nueva subia el codigo
#   que lee la columna sin crearla («Unknown column», 500). Va despues de copiar y antes de la cache.
#
# PASO 3 — cache + permisos. Se reconstruye aunque fallen las migraciones: dejar la cache vieja
#   sirviendo vistas y rutas de antes sobre el codigo nuevo es peor.
#
# PASO 4 (opcional, -SeedModulos) — sembrar el catalogo de modulos. Va DESPUES de la cache.
$PHP = "/usr/local/bin/php"
$seed = if ($SeedModulos) { "echo '## [4/4] Sembrar catalogo de modulos'; $PHP artisan db:seed --class=ModulosSeeder --force || echo '##FALLO_SEED'" }
        else { "echo '## [4/4] Seed de modulos OMITIDO (usa -SeedModulos)'" }
$remoto_sh = @"
echo '## [1/4] Pull de GitHub en el clon'
cd $REPO_DIR && git pull origin master || exit 11
echo '## [2/4] Copiar al directorio publico'
/bin/mkdir -p $DEST_DIR && /usr/bin/rsync -a --exclude='.git' --exclude='node_modules' --exclude='.env' $REPO_DIR/ $DEST_DIR/ || exit 12
cd $DEST_DIR || exit 13
echo '## [2b/4] Alinear el commit de la carpeta publicada'
if test -d .git; then { git fetch -q $REPO_DIR master && git reset -q FETCH_HEAD; } || echo '##FALLO_ALINEAR'; else echo 'sin .git en el destino: nada que alinear'; fi
echo '## [2c/4] Migraciones'
$PHP artisan migrate --force || echo '##FALLO_MIGRATE'
echo '## [3/4] Cache y permisos'
{ $PHP artisan optimize:clear && $PHP artisan config:cache && $PHP artisan route:cache && $PHP artisan view:cache; } || echo '##FALLO_CACHE'
chmod 755 $DEST_DIR; chmod -R 755 $DEST_DIR/public $DEST_DIR/bootstrap; chmod -R 777 $DEST_DIR/storage $DEST_DIR/bootstrap/cache
$seed
git -C $REPO_DIR log --oneline -3
echo "##COPIADO `$(git -C $REPO_DIR rev-parse HEAD)"
echo "##PUBLICADO `$(git -C $DEST_DIR rev-parse HEAD 2>/dev/null)"
"@ -replace "`r", ""

# «Connection refused» quiere decir que el comando NO llego a correr: reintentar es seguro.
# Cualquier otro fallo no se reintenta, porque pudo haber corrido a medias.
for ($intento = 1; $intento -le 4; $intento++) {
    $salida = plink -i $KEY -P $PORT -hostkey $HOSTKEY -batch ${SSHHOST} $remoto_sh 2>&1 | Out-String
    $codigo = $LASTEXITCODE
    if ($salida -notmatch 'Connection refused') { break }
    if ($intento -lt 4) { Write-Host "`nBluehost rechazo la conexion SSH (intento $intento de 4). Reintentando en 60 s..." -ForegroundColor Yellow; Start-Sleep -Seconds 60 }
}
Write-Host $salida

if ($salida -match 'Connection refused') { Write-Host "ERROR: Bluehost sigue rechazando el SSH. No se ejecuto nada: produccion sigue como estaba." -ForegroundColor Red; exit 1 }
if ($codigo -eq 11) { Write-Host "ERROR en el pull. Abortado: nada cambio en produccion." -ForegroundColor Red; exit 1 }
if ($codigo -eq 12) { Write-Host "ERROR al copiar. Abortado ANTES de la cache: revisar que archivos quedaron copiados." -ForegroundColor Red; exit 1 }
if ($codigo -ne 0)  { Write-Host "ERROR (codigo $codigo). Revisar la salida de arriba." -ForegroundColor Red; exit 1 }
if ($salida -match '##FALLO_ALINEAR')  { Write-Host "Advertencia: no se pudo alinear el commit de la carpeta publicada (los archivos SI estan copiados)." -ForegroundColor Yellow }
if ($salida -match '##FALLO_MIGRATE')  { Write-Host "ERROR en las migraciones: el codigo nuevo esta copiado pero la base NO esta al dia." -ForegroundColor Red }
if ($salida -match '##FALLO_CACHE')    { Write-Host "Advertencia: error al reconstruir la cache." -ForegroundColor Yellow }
if ($salida -match '##FALLO_SEED')     { Write-Host "Error en el seed de modulos." -ForegroundColor Yellow }

# Verificacion: lo que se copio y lo que dice la carpeta publicada tienen que ser el mismo commit.
$copiado   = if ($salida -match '##COPIADO (\w+)')   { $Matches[1] } else { '' }
$publicado = if ($salida -match '##PUBLICADO (\w+)') { $Matches[1] } else { '' }
Write-Host "  copiado  : $copiado"
Write-Host "  publicado: $publicado"
if ($copiado -and $copiado -eq $publicado) { Write-Host "  CUADRA -> la carpeta publicada esta en el commit copiado" -ForegroundColor Green }
else { Write-Host "  NO CUADRA -> revisar el paso [2b/4]" -ForegroundColor Red }

try { $entrada = (Invoke-WebRequest https://admin.zyntello.com/login -UseBasicParsing -ErrorAction Stop).StatusCode }
catch { $entrada = [int]$_.Exception.Response.StatusCode }
if ($entrada -eq 200) { Write-Host "  entrada responde 200 (https://admin.zyntello.com/login)" -ForegroundColor Green }
else { Write-Host "  la entrada responde $entrada (https://admin.zyntello.com/login)" -ForegroundColor Red }
Write-Host ""

# ── Graphify: NO se ejecuta en el deploy (es un artefacto local manual).
#    Refrescar a mano cuando se necesite:  pwsh ./graphify-refresh.ps1
