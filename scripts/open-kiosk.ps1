# Киоск: Chrome сразу печатает на принтер по умолчанию, без окна выбора.
# Перед запуском: Windows → Принтеры → Rongta = «По умолчанию».

param(
  [string]$Url = "https://hospital-line-ilac.vercel.app/kiosk/"
)

$chrome = @(
  "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) {
  Write-Host "Chrome не найден. Установи Google Chrome." -ForegroundColor Red
  exit 1
}

Write-Host "Киоск: $Url" -ForegroundColor Green
Write-Host "Печать без диалога (--kiosk-printing). Принтер по умолчанию должен быть термопринтер." -ForegroundColor Yellow

$profile = Join-Path $env:LOCALAPPDATA "HospitalLine\ChromeKiosk"

Start-Process $chrome -ArgumentList @(
  "--kiosk",
  "--kiosk-printing",
  "--no-first-run",
  "--disable-session-crashed-bubble",
  "--user-data-dir=$profile",
  $Url
)
