# ============================================================================
# DEPLOY DE LAS APPS INDEPENDIENTES A BLUEHOST: ZYNTELLO SALUD Y ZYNTELLO ENCUESTAS
# ============================================================================
# Salud (medicos.zyntello.com) y Encuestas (encuestas.zyntello.com) tienen repo, base y
# subdominio propios, pero se despliegan igual: el clon del servidor ES la carpeta publicada.
#
#   1. git pull en la carpeta publicada (deploy key de solo lectura del propio repo)
#   2. artisan migrate --force
#   3. optimize:clear + config/route/view cache
#   4. verificacion: commit local = commit publicado (CUADRA) · el .htaccess raiz cierra el
#      arbol (composer.json -> 403) · la pantalla de entrada responde 200
#
# Hasta el 2026-12-07 no habia script: se desplegaba con un comando a mano, y que llevara el
# `migrate` o se comprobara el 403 dependia de que quien desplegaba se acordara.
#
# USO:
#   .\deploy-independiente.ps1 -App salud
#   .\deploy-independiente.ps1 -App encuestas
#   .\deploy-independiente.ps1 -App salud -Confirmar     # pide S/N antes
#
# ⚠ Si se resiembra el demo de Salud, va DESPUES de este script (con la cache ya reconstruida),
#   nunca antes: el seeder lee config('modulos') y con la cache vieja no ve un modulo nuevo.
# ============================================================================

param(
    [Parameter(Mandatory)][ValidateSet('salud', 'encuestas')][string]$App,
    [switch]$Confirmar
)

$ErrorActionPreference = "Continue"

# ── Configuración (la misma de deploy-bluehost.ps1) ──────────────────────────
$KEY     = "C:\wamp64\www\zyntello\zyntello.ppk"
$HOSTKEY = "SHA256:/J5knqfWDwYYC6DQvknQRMxco7GHIkAyPJQY8w2SFog"
$SSHHOST = "ukrmeumy@162.241.225.12"
$PORT    = "22"

$cfg = @{
    salud     = @{ Carpeta = 'medicos';       Url = 'https://medicos.zyntello.com/entrar' }
    encuestas = @{ Carpeta = 'encuestas-app'; Url = 'https://encuestas.zyntello.com/entrar' }
}[$App]
$LOCAL_DIR = Join-Path $PSScriptRoot $cfg.Carpeta
$DEST_DIR  = "/home4/ukrmeumy/public_html/zyntello/$($cfg.Carpeta)"
$PHP       = "/usr/local/bin/php"

if (-not (Test-Path $KEY)) { Write-Host "ERROR: no se encontro la clave $KEY" -ForegroundColor Red; exit 1 }

function Invoke-SSHCommand {
    param([string]$Command, [string]$Description)
    Write-Host "`n$Description" -ForegroundColor Cyan
    Write-Host ("=" * 70) -ForegroundColor DarkGray
    $result = plink -i $KEY -P $PORT -hostkey $HOSTKEY -batch ${SSHHOST} "$Command" 2>&1
    if ($LASTEXITCODE -eq 0) { Write-Host $result; Write-Host "Completado" -ForegroundColor Green; return $true }
    else { Write-Host $result -ForegroundColor Red; Write-Host "Error (codigo: $LASTEXITCODE)" -ForegroundColor Red; return $false }
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Magenta
Write-Host "        DEPLOY $($App.ToUpper()) -> PRODUCCION (BLUEHOST)" -ForegroundColor Magenta
Write-Host "=====================================================================" -ForegroundColor Magenta

# El servidor trae de GitHub: lo que no esta pusheado no llega, y el deploy «sale bien» igual.
$local = (git -C $LOCAL_DIR rev-parse HEAD).Trim()
git -C $LOCAL_DIR fetch -q origin master 2>$null
$remoto = (git -C $LOCAL_DIR rev-parse origin/master).Trim()
if ($local -ne $remoto) {
    Write-Host "`nAVISO: el commit local ($($local.Substring(0,8))) no es el de GitHub ($($remoto.Substring(0,8))). Falta un push o un pull: se desplegara lo que haya en GitHub." -ForegroundColor Yellow
}

if ($Confirmar) {
    $resp = Read-Host "Desplegar $App a produccion? (S/N)"
    if ($resp -ne "S" -and $resp -ne "s") { Write-Host "Cancelado." -ForegroundColor Red; exit 0 }
}

# PASO 1: pull
$ok = Invoke-SSHCommand -Command "cd $DEST_DIR && git pull origin master" -Description "[1/3] Pull de GitHub en $DEST_DIR..."
if (-not $ok) { Write-Host "`nError en el pull. Abortando: nada cambio en produccion." -ForegroundColor Red; exit 1 }

# PASO 2: migraciones. Va despues del pull (la migracion viaja con el codigo) y antes de la cache.
$ok = Invoke-SSHCommand -Command "cd $DEST_DIR && $PHP artisan migrate --force" -Description "[2/3] Aplicar migraciones pendientes..."
if (-not $ok) { Write-Host "`nERROR en las migraciones: el codigo nuevo esta publicado pero la base NO esta al dia." -ForegroundColor Red }

# PASO 3: cache. Se reconstruye aunque fallen las migraciones: dejar la cache vieja sirviendo
# vistas y rutas de antes sobre el codigo nuevo es peor.
$ok = Invoke-SSHCommand `
    -Command "cd $DEST_DIR && $PHP artisan optimize:clear && $PHP artisan config:cache && $PHP artisan route:cache && $PHP artisan view:cache" `
    -Description "[3/3] Reconstruir cache..."
if (-not $ok) { Write-Host "`nAdvertencia: error al reconstruir la cache." -ForegroundColor Yellow }

# ── Verificacion ─────────────────────────────────────────────────────────────
Write-Host "`nVerificacion" -ForegroundColor Cyan
Write-Host ("=" * 70) -ForegroundColor DarkGray
$publicado = (plink -i $KEY -P $PORT -hostkey $HOSTKEY -batch ${SSHHOST} "git -C $DEST_DIR rev-parse HEAD" 2>&1 | Select-Object -Last 1)
Write-Host "  GitHub   : $remoto"
Write-Host "  publicado: $publicado"
if ($publicado -eq $remoto) { Write-Host "  CUADRA -> produccion esta en el commit de GitHub" -ForegroundColor Green }
else { Write-Host "  NO CUADRA -> revisar el paso [1/3]" -ForegroundColor Red }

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
