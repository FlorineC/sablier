<#
  maj.ps1 — met Sablier à jour depuis le zip envoyé par Claude, puis publie tout en une commande :
    1. prend le zip le plus récent « sablier-app*.zip » du dossier Téléchargements ;
    2. remplace le contenu du dépôt (garde .git, connector\wrangler.jsonc, android\local.properties,
       node_modules et les dossiers de build) ;
    3. installe les dépendances (npm ci), construit l'appli (src → docs/app.js) et lance les tests
       (types, appli, connecteur) : s'ils échouent, rien n'est publié ;
    4. commit et push (tout sauf README.md et ETAT.md) → le site GitHub Pages se met à jour ;
    5. Android : cap sync, puis compile et installe sur le téléphone (sans Android Studio), branché en USB
       ou connecté en débogage sans fil (le script propose de le connecter s'il n'en trouve pas) ;
    6. connecteur : npm ci puis wrangler deploy.

  Usage (dans le dossier du dépôt) :  .\maj.cmd            tout faire
                                      .\maj.cmd -Simulation montrer ce qui serait fait, sans rien changer
  Options : -Zip <chemin>  -SansAndroid  -SansConnecteur  -SansPush  -SansTests
#>
param(
  [string]$Zip,
  [switch]$Simulation,
  [switch]$SansAndroid,
  [switch]$SansConnecteur,
  [switch]$SansPush,
  [switch]$SansTests
)
$ErrorActionPreference = "Stop"
$repo = $PSScriptRoot
$prive = @("README.md", "ETAT.md")          # gardés en local, jamais commités
$garde = @(".git", "node_modules", "build", ".gradle", ".idea", ".wrangler")  # dossiers jamais touchés
# fichiers jamais touchés : config du connecteur, SDK Android, clés de signature, secrets locaux
$gardeFichiers = @("wrangler.jsonc", "local.properties", "*.keystore", "*.jks", "keystore.properties", "google-services.json", ".dev.vars", ".env", ".env.*")

function Etape([string]$t) { Write-Host ""; Write-Host "== $t" -ForegroundColor Cyan }
function Info([string]$t) { Write-Host "   $t" }
function Stop-Maj([string]$t) { Write-Host ""; Write-Host "ARRÊT : $t" -ForegroundColor Red; exit 1 }
# Lance une commande externe dans un dossier ; s'arrête si elle échoue.
function Lancer([string]$dossier, [string]$exe, [string[]]$arguments) {
  Info "> $exe $($arguments -join ' ')"
  if ($Simulation) { return }
  Push-Location $dossier
  $ErrorActionPreference = "Continue" # une commande qui écrit sur stderr (git push, gradle) n'est pas une erreur : seul le code de sortie compte
  try {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { Stop-Maj "« $exe $($arguments -join ' ') » a échoué (code $LASTEXITCODE)." }
  } finally { Pop-Location }
}

# Le premier téléphone prêt dans « adb devices » (USB ou sans fil) : son identifiant, sinon $null.
function Trouver-Telephone([string]$adb) {
  if (-not (Test-Path $adb)) { return $null }
  $ErrorActionPreference = "Continue"
  $ligne = & $adb devices | Select-String -Pattern '^(\S+)\s+device$' | Select-Object -First 1
  if ($ligne) { return $ligne.Matches[0].Groups[1].Value }
  return $null
}

# Débogage sans fil (Android 11 ou plus) : association une seule fois par ordinateur, puis connexion
# (le port de connexion change à chaque fois qu'on réactive le débogage sans fil).
function Connecter-SansFil([string]$adb) {
  $ok = Read-Host "   Aucun téléphone en USB. Le connecter en débogage sans fil ? (o/N)"
  if ($ok -notmatch '^[oOyY]') { return $null }
  $ErrorActionPreference = "Continue"
  Info "Sur le téléphone, connecté au même Wi-Fi que le PC : Paramètres > Options pour les développeurs >"
  Info "Débogage sans fil : active-le, puis touche le texte « Débogage sans fil » pour ouvrir son écran."
  $deja = Read-Host "   Ce PC est-il déjà dans la liste « Appareils associés » de cet écran ? (o/N)"
  if ($deja -notmatch '^[oOyY]') {
    Info "Touche « Associer l'appareil avec un code d'association »."
    $adr = (Read-Host "   Adresse IP et port affichés sous le code (ex. 192.168.1.20:37099)").Trim()
    $code = (Read-Host "   Code d'association Wi-Fi (6 chiffres)").Trim()
    & $adb pair $adr $code | Out-Host
    Start-Sleep -Seconds 2
    $tel = Trouver-Telephone $adb # souvent connecté tout seul juste après l'association
    if ($tel) { return $tel }
  }
  $adr = (Read-Host "   Adresse IP et port en haut de l'écran « Débogage sans fil » (ex. 192.168.1.20:41235, pas celui du code)").Trim()
  & $adb connect $adr | Out-Host
  Start-Sleep -Seconds 1
  $tel = Trouver-Telephone $adb
  if (-not $tel) { Write-Host "   Toujours pas de téléphone (même Wi-Fi ? débogage sans fil toujours activé ?)." -ForegroundColor Yellow }
  return $tel
}

# Dépendances npm : « npm ci » (rapide, exactement le package-lock.json) ; s'il refuse, « npm install ».
function Installer([string]$dossier) {
  Info "> npm ci"
  if ($Simulation) { return }
  Push-Location $dossier
  $ErrorActionPreference = "Continue"
  try {
    & npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
      Write-Host "   npm ci a refusé (package-lock.json pas à jour ?) : j'essaie npm install." -ForegroundColor Yellow
      & npm.cmd install --no-audit --no-fund
      if ($LASTEXITCODE -ne 0) { Stop-Maj "npm install a échoué dans $dossier (code $LASTEXITCODE)." }
    }
  } finally { Pop-Location }
}

if (-not (Test-Path (Join-Path $repo ".git"))) { Stop-Maj "maj.ps1 doit être à la racine du dépôt Sablier (dossier .git introuvable)." }
if ($Simulation) { Write-Host "SIMULATION : rien ne sera modifié." -ForegroundColor Yellow }

# ---------------------------------------------------------------- 1. le zip
Etape "Zip de Claude"
if (-not $Zip) {
  $dl = Join-Path $env:USERPROFILE "Downloads"
  $dernier = Get-ChildItem -Path $dl -Filter "sablier-app*.zip" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $dernier) { Stop-Maj "aucun sablier-app*.zip dans $dl. Télécharge le zip, ou passe -Zip <chemin>." }
  $Zip = $dernier.FullName
}
if (-not (Test-Path $Zip)) { Stop-Maj "zip introuvable : $Zip" }
$infoZip = Get-Item $Zip
Info "$($infoZip.Name) — $($infoZip.LastWriteTime)"
$ok = Read-Host "   Utiliser ce zip ? (O/n)"
if ($ok -and $ok -notmatch '^[oOyY]') { Stop-Maj "annulé." }

# rien de non commité qui serait écrasé (en dehors des fichiers privés et de la config)
$sale = @(git -C $repo status --porcelain | Where-Object { $_ -and ($_.Substring(3) -notmatch '^(README\.md|ETAT\.md|connector/wrangler\.jsonc)$') })
if ($sale.Count -gt 0) {
  Write-Host "   Modifications non commitées dans le dépôt :" -ForegroundColor Yellow
  $sale | ForEach-Object { Write-Host "     $_" }
  $ok = Read-Host "   Elles seront écrasées par le zip. Continuer ? (o/N)"
  if ($ok -notmatch '^[oOyY]') { Stop-Maj "annulé, rien n'a changé." }
}

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("sablier-maj-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
Expand-Archive -Path $Zip -DestinationPath $tmp -Force
$src = Join-Path $tmp "sablier-app"
if (-not (Test-Path (Join-Path $src "src\main.ts"))) { Remove-Item $tmp -Recurse -Force; Stop-Maj "ce zip ne contient pas sablier-app\src\main.ts : ce n'est pas un zip de Sablier (v26 ou plus)." }
$version = "?"
$sw = Select-String -Path (Join-Path $src "docs\sw.js") -Pattern 'sablier-v(\d+)' | Select-Object -First 1
if ($sw) { $version = "v" + $sw.Matches[0].Groups[1].Value }
Info "Version : $version"

# ---------------------------------------------------------------- 2. remplacement du contenu
Etape "Remplacement du contenu du dépôt (garde .git, wrangler.jsonc, local.properties)"
$roboArgs = @($src, $repo, "/MIR", "/NFL", "/NDL", "/NJH", "/NP", "/XD") + $garde + @("/XF") + $gardeFichiers
if ($Simulation) { $roboArgs += "/L" }
& robocopy @roboArgs | Out-Host
if ($LASTEXITCODE -ge 8) { Remove-Item $tmp -Recurse -Force; Stop-Maj "la copie a échoué (robocopy $LASTEXITCODE)." }
Remove-Item $tmp -Recurse -Force

# ---------------------------------------------------------------- 3. construction et tests
$npx = "npx.cmd"
Etape "Construction de l'appli (src -> docs/app.js)"
Installer $repo
Lancer $repo "npm.cmd" @("run", "build")
if (-not $SansTests) {
  Etape "Tests (types et logique de l'appli)"
  Lancer $repo "npm.cmd" @("test")
}

# ---------------------------------------------------------------- 4. web : commit + push
if (-not $SansPush) {
  Etape "Site web : commit et push"
  if (-not $Simulation) {
    $ErrorActionPreference = "Continue"
    git -C $repo add -A
    foreach ($f in $prive) { if (git -C $repo ls-files --cached -- $f) { git -C $repo reset -q -- $f } }
    git -C $repo diff --cached --quiet
    if ($LASTEXITCODE -eq 0) { Info "Rien à commiter (déjà à jour)." }
    else {
      Lancer $repo "git" @("commit", "-m", "Sablier $version")
      Lancer $repo "git" @("push")
      Info "GitHub Pages sera à jour dans 1 à 2 minutes."
    }
    $ErrorActionPreference = "Stop"
  } else { Info "> git add -A ; git reset $($prive -join ' ') ; git commit -m `"Sablier $version`" ; git push" }
}

# ---------------------------------------------------------------- 5. Android
if (-not $SansAndroid) {
  Etape "Android"
  Lancer $repo $npx @("cap", "sync", "android")
  # Java : celui d'Android Studio (JDK 21 pour Capacitor 8), sinon un JDK 21 de ~\.jdks
  $javas = @(
    (Join-Path $env:ProgramFiles "Android\Android Studio\jbr"),
    (Join-Path $env:LOCALAPPDATA "Programs\Android Studio\jbr")
  ) + @(Get-ChildItem (Join-Path $env:USERPROFILE ".jdks") -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '21' } | Sort-Object Name -Descending | ForEach-Object { $_.FullName })
  $java = $javas | Where-Object { $_ -and (Test-Path (Join-Path $_ "bin\java.exe")) } | Select-Object -First 1
  if (-not $java) { Stop-Maj "pas de JDK 21 trouvé (Android Studio\jbr ou ~\.jdks). Indique-le avec : `$env:JAVA_HOME = 'C:\chemin\du\jdk'" }
  $env:JAVA_HOME = $java
  Info "Java : $java"
  if (-not $env:ANDROID_HOME) {
    $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
    if (Test-Path $sdk) { $env:ANDROID_HOME = $sdk }
  }
  $adb = if ($env:ANDROID_HOME) { Join-Path $env:ANDROID_HOME "platform-tools\adb.exe" } else { "adb" }
  $android = Join-Path $repo "android"
  $tel = Trouver-Telephone $adb
  if (-not $tel -and -not $Simulation -and (Test-Path $adb)) { $tel = Connecter-SansFil $adb }
  if ($tel) {
    $env:ANDROID_SERIAL = $tel # Gradle et adb visent ce téléphone (sinon « more than one device » s'il apparaît deux fois)
    Info "Téléphone détecté ($tel) : compilation et installation."
    Lancer $android ".\gradlew.bat" @("installDebug")
    if (-not $Simulation) { & $adb -s $tel shell monkey -p fr.sablier.app -c android.intent.category.LAUNCHER 1 | Out-Null }
    Info "Sablier est installé et ouvert sur le téléphone."
  } else {
    Info "Pas de téléphone (ni USB ni sans fil) : je compile seulement l'APK."
    Lancer $android ".\gradlew.bat" @("assembleDebug")
    Info "APK : android\app\build\outputs\apk\debug\app-debug.apk. Pour l'installer : relance avec -SansConnecteur -SansPush"
    Info "une fois le téléphone connecté, ou copie l'APK sur le téléphone et ouvre-le."
  }
}

# ---------------------------------------------------------------- 6. connecteur
if (-not $SansConnecteur) {
  Etape "Connecteur Claude"
  $conn = Join-Path $repo "connector"
  $conf = Join-Path $conn "wrangler.jsonc"
  if (-not (Test-Path $conf)) { Stop-Maj "connector\wrangler.jsonc introuvable : remets ta copie, puis relance avec -SansAndroid -SansPush." }
  if (Select-String -Path $conf -Pattern "REMPLACE_PAR" -Quiet) { Stop-Maj "connector\wrangler.jsonc contient encore des valeurs d'exemple (REMPLACE_PAR…) : remets ta copie." }
  Installer $conn
  if (-not $SansTests) { Lancer $conn "npm.cmd" @("test") }  # types du connecteur + ses tests
  Lancer $conn $npx @("wrangler", "deploy")
  Info "Vérifie <adresse du connecteur>/verification si besoin."
}

Write-Host ""
Write-Host "Terminé : Sablier $version est en ligne." -ForegroundColor Green
