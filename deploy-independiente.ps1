# ============================================================================
# DEPLOY DE LAS APPS INDEPENDIENTES A BLUEHOST: ZYNTELLO SALUD Y ZYNTELLO ENCUESTAS
# ============================================================================
# Salud (medicos.zyntello.com) y Encuestas (encuestas.zyntello.com) tienen repo, base y
# subdominio propios, pero se despliegan igual: el clon del servidor ES la carpeta publicada.
#
#   1. git pull en la carpeta publicada (deploy key de solo lectura del propio repo)
#   2. artisan migrate --force
#   3. optimize:clear + config/route/view cache
#   (los tres en UNA sola conexion SSH: Bluehost corta las conexiones seguidas)
#   4. verificacion: commit local = commit publicado (CUADRA) · el .htaccess raiz cierra el
#      arbol (composer.json -> 403) · la pantalla de entrada responde 200
#
# Hasta el 2026-12-07 no habia script: se desplegaba con un comando a mano, y que llevara el
# `migrate` o se comprobara el 403 dependia de que quien desplegaba se acordara.
#
# USO:
#   .\deploy-independiente.ps1 -App salud
#   .\deploy-independiente.ps1 -App encuestas
#   .\deploy-independiente.ps1 -App directorio
#   .\deploy-independiente.ps1 -App equipo
#   .\deploy-independiente.ps1 -App dental
#   .\deploy-independiente.ps1 -App salud -Confirmar     # pide S/N antes
#
# ⚠ Si se resiembra el demo de Salud, va DESPUES de este script (con la cache ya reconstruida),
#   nunca antes: el seeder lee config('modulos') y con la cache vieja no ve un modulo nuevo.
# ============================================================================

param(
    [Parameter(Mandatory)][ValidateSet('salud', 'encuestas', 'directorio', 'equipo', 'dental')][string]$App,
    [switch]$Confirmar
)

$ErrorActionPreference = "Continue"

# ── Configuración (la misma de deploy-bluehost.ps1) ──────────────────────────
$KEY     = "C:\wamp64\www\zyntello\zyntello.ppk"
$HOSTKEY = "SHA256:/J5knqfWDwYYC6DQvknQRMxco7GHIkAyPJQY8w2SFog"
$SSHHOST = "ukrmeumy@162.241.225.12"
$PORT    = "22"

$cfg = @{
    salud      = @{ Carpeta = 'medicos';       Url = 'https://medicos.zyntello.com/entrar';   Rama = 'master' }
    encuestas  = @{ Carpeta = 'encuestas-app'; Url = 'https://encuestas.zyntello.com/entrar'; Rama = 'master' }
    # Directorio viene de Defensor (repo directorio-congresional), que trabaja en main.
    directorio = @{ Carpeta = 'directorio';    Url = 'https://directorio.zyntello.com/login'; Rama = 'main' }
    # Zyntello IA Team: la carpeta es equipo-ia-app/ (equipo-ia/ es su landing) y el subdominio, team.
    equipo     = @{ Carpeta = 'equipo-ia-app'; Url = 'https://team.zyntello.com/entrar';      Rama = 'main' }
    # Zyntello Dental: ⚠ en el servidor la carpeta es dental-app/ y en local es dental/. Hasta el
    # 2026-12-13 no estaba aqui y se desplegaba aparte, asi que un arreglo comun a todas las apps
    # (como [SEC-F3-7]) llegaba a las demas y no a esta sin que nada lo dijera.
    dental     = @{ Carpeta = 'dental-app'; Local = 'dental'; Url = 'https://dental.zyntello.com/entrar'; Rama = 'master' }
}[$App]
# La carpeta local suele llamarse igual que la del servidor; Dental es la excepcion.
$LOCAL_DIR = Join-Path $PSScriptRoot $(if ($cfg.Local) { $cfg.Local } else { $cfg.Carpeta })
$DEST_DIR  = "/home4/ukrmeumy/public_html/zyntello/$($cfg.Carpeta)"
$PHP       = "/usr/local/bin/php"
$RAMA      = $cfg.Rama

if (-not (Test-Path $KEY)) { Write-Host "ERROR: no se encontro la clave $KEY" -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Magenta
Write-Host "        DEPLOY $($App.ToUpper()) -> PRODUCCION (BLUEHOST)" -ForegroundColor Magenta
Write-Host "=====================================================================" -ForegroundColor Magenta

# El servidor trae de GitHub: lo que no esta pusheado no llega, y el deploy «sale bien» igual.
$local = (git -C $LOCAL_DIR rev-parse HEAD).Trim()
git -C $LOCAL_DIR fetch -q origin $RAMA 2>$null
$remoto = (git -C $LOCAL_DIR rev-parse origin/$RAMA).Trim()
if ($local -ne $remoto) {
    Write-Host "`nAVISO: el commit local ($($local.Substring(0,8))) no es el de GitHub ($($remoto.Substring(0,8))). Falta un push o un pull: se desplegara lo que haya en GitHub." -ForegroundColor Yellow
}

if ($Confirmar) {
    $resp = Read-Host "Desplegar $App a produccion? (S/N)"
    if ($resp -ne "S" -and $resp -ne "s") { Write-Host "Cancelado." -ForegroundColor Red; exit 0 }
}

# ── Los tres pasos en UNA sola conexion SSH ──────────────────────────────────
#
# ⚠⚠ La primera version abria una conexion por paso, y el 2026-12-07 Bluehost empezo a
#    rechazarlas («Connection refused») a mitad de un despliegue: limita las conexiones
#    seguidas. Asi, Salud se quedo con el pull y las migraciones hechos pero sin reconstruir la
#    cache. Con una sola conexion, o entra entera o no entra.
#
# Orden: pull -> migrate (la migracion viaja con el codigo) -> cache. Si falla el pull se para
# ahi (exit 11): nada cambio. Si fallan las migraciones la cache se reconstruye IGUAL: dejar la
# cache vieja sirviendo vistas y rutas de antes sobre el codigo nuevo es peor.
$remoto_sh = @"
cd $DEST_DIR || exit 10
echo '## [1/3] Pull de GitHub'
git pull origin $RAMA || exit 11
echo '## [2/3] Migraciones'
# Sin la caché de configuración vieja: una migración que lee un config NUEVO lo vería vacío
# (pasó el 2026-12-09 con config/paises.php de Directorio).
$PHP artisan config:clear > /dev/null
$PHP artisan migrate --force || echo '##FALLO_MIGRATE'
echo '## [3/3] Cache'
{ $PHP artisan optimize:clear && $PHP artisan config:cache && $PHP artisan route:cache && $PHP artisan view:cache; } || echo '##FALLO_CACHE'
echo "##COMMIT `$(git rev-parse HEAD)"
"@ -replace "`r", ""

# «Connection refused» quiere decir que el comando NO llego a correr, asi que reintentar es
# seguro. Cualquier otro fallo no se reintenta: el comando pudo haber corrido a medias.
for ($intento = 1; $intento -le 4; $intento++) {
    $salida = plink -i $KEY -P $PORT -hostkey $HOSTKEY -batch ${SSHHOST} $remoto_sh 2>&1 | Out-String
    $codigo = $LASTEXITCODE
    if ($salida -notmatch 'Connection refused') { break }
    if ($intento -lt 4) { Write-Host "`nBluehost rechazo la conexion SSH (intento $intento de 4). Reintentando en 60 s..." -ForegroundColor Yellow; Start-Sleep -Seconds 60 }
}
Write-Host $salida

if ($salida -match 'Connection refused') { Write-Host "ERROR: Bluehost sigue rechazando el SSH. No se ejecuto nada: produccion sigue como estaba." -ForegroundColor Red; exit 1 }
if ($codigo -eq 11) { Write-Host "ERROR en el pull. Abortado: nada cambio en produccion." -ForegroundColor Red; exit 1 }
if ($codigo -ne 0)  { Write-Host "ERROR (codigo $codigo). Revisar la salida de arriba." -ForegroundColor Red; exit 1 }
if ($salida -match '##FALLO_MIGRATE') { Write-Host "ERROR en las migraciones: el codigo nuevo esta publicado pero la base NO esta al dia." -ForegroundColor Red }
if ($salida -match '##FALLO_CACHE')   { Write-Host "Advertencia: error al reconstruir la cache." -ForegroundColor Yellow }

# ── Verificacion ─────────────────────────────────────────────────────────────
Write-Host "`nVerificacion" -ForegroundColor Cyan
Write-Host ("=" * 70) -ForegroundColor DarkGray
$publicado = if ($salida -match '##COMMIT (\w+)') { $Matches[1] } else { '(no se pudo leer)' }
Write-Host "  GitHub   : $remoto"
Write-Host "  publicado: $publicado"
if ($publicado -eq $remoto) { Write-Host "  CUADRA -> produccion esta en el commit de GitHub" -ForegroundColor Green }
else { Write-Host "  NO CUADRA -> revisar el pull" -ForegroundColor Red }

# ⚠ Sin -UserAgent a proposito: el cortafuegos de Bluehost responde 406 a un «Mozilla/5.0» a
#   secas, y la entrada parecia caida estando bien (medido el 2026-12-07).
function Get-Estado([string]$url) {
    try { (Invoke-WebRequest $url -UseBasicParsing -MaximumRedirection 0 -ErrorAction Stop).StatusCode }
    catch { [int]$_.Exception.Response.StatusCode }
}

# El arbol de Laravel vive dentro del document root de zyntello.com: sin el .htaccess raiz,
# el .env y el .git se descargan. 403 es lo correcto; 200 es una fuga.
$arbol = Get-Estado "https://zyntello.com/$($cfg.Carpeta)/composer.json"
if ($arbol -eq 403) { Write-Host "  arbol cerrado (composer.json -> 403)" -ForegroundColor Green }
else { Write-Host "  ⚠⚠ ARBOL ABIERTO: composer.json -> $arbol (deberia ser 403). Revisar el .htaccess raiz YA." -ForegroundColor Red }

$entrada = Get-Estado $cfg.Url
if ($entrada -eq 200) { Write-Host "  entrada responde 200 ($($cfg.Url))" -ForegroundColor Green }
else { Write-Host "  la entrada responde $entrada ($($cfg.Url))" -ForegroundColor Red }
Write-Host ""
