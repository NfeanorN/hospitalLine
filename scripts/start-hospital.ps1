# HospitalLine — локальный сервер для больницы
# Все ПК в одной Wi-Fi сети видят одну очередь. Облако не нужно.

$root = Split-Path $PSScriptRoot -Parent
$backend = Join-Path $root "backend"

# Локальный IP в сети больницы
$ip = (
  Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike "127.*" -and $_.PrefixOrigin -ne "WellKnown" } |
  Select-Object -First 1 -ExpandProperty IPAddress
)
if (-not $ip) { $ip = "127.0.0.1" }

$apiUrl = "http://${ip}:8080"
$webUrl = "http://${ip}:3000"

Write-Host ""
Write-Host "=== HospitalLine ===" -ForegroundColor Green
Write-Host "API:   $apiUrl"
Write-Host "Сайт:  $webUrl"
Write-Host ""
Write-Host "На других ПК открой:" -ForegroundColor Yellow
Write-Host "  Киоск:   $webUrl/kiosk"
Write-Host "  Staff:   $webUrl/staff"
Write-Host "  Экран:   $webUrl/display"
Write-Host ""

$env:NEXT_PUBLIC_API_URL = $apiUrl

Write-Host "Запуск backend..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "Set-Location '$backend'; Write-Host 'Backend :8080'; go run ./cmd/server"
)

Start-Sleep -Seconds 2

Write-Host "Запуск frontend..." -ForegroundColor Cyan
Set-Location $root
npm run dev -- --hostname 0.0.0.0
