# TNet Live Translator installer for Windows. A free tool from Transformaiton.net.
#
# What it does, and nothing else:
#   1. Asks GitHub for the newest release of transformaiton-ai/tnet-live-translator.
#   2. Downloads its Windows installer (TNetLiveTranslator-<version>.Setup.exe) and runs it. The installer puts the
#      app in your user folder (no admin rights), adds a Desktop and Start menu shortcut, and opens it.
# No API key, no account, no tracking: nothing about you or your computer is sent anywhere.
#
#   Install or update:  powershell -ExecutionPolicy Bypass -File install.ps1
#   Remove:             powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall
#   Without git:        irm https://raw.githubusercontent.com/transformaiton-ai/tnet-live-translator/main/install.ps1 | iex
param([switch]$Uninstall)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Repo = 'transformaiton-ai/tnet-live-translator'
$Name = 'TNet Live Translator'
$Help = 'https://www.transformaiton.net/tools/tnet-live-translator'
$InstallRoot = Join-Path $env:LOCALAPPDATA 'TNetLiveTranslator'

if ($Uninstall) {
  $update = Join-Path $InstallRoot 'Update.exe'
  if (Test-Path $update) {
    Write-Host "Removing $Name..."
    Start-Process -FilePath $update -ArgumentList '--uninstall' -Wait
    Write-Host 'Removed.'
  } else {
    Write-Host "$Name is not installed for this user (or remove it from Settings > Apps)."
  }
  return
}

Write-Host "Looking up the newest $Name release..."
try {
  $release = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers @{ 'User-Agent' = 'tnet-installer' }
} catch {
  throw "Could not reach GitHub. Check your internet connection and try again. ($Help)"
}
$asset = $release.assets | Where-Object { $_.name -match '^TNetLiveTranslator-.*[ .]Setup\.exe$' } | Select-Object -First 1
if (-not $asset) { throw "This release has no Windows installer yet. See $Help" }

$tmp = Join-Path $env:TEMP 'transformaiton'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$setup = Join-Path $tmp $asset.name
Write-Host "Downloading $Name $($release.tag_name)..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $setup -UseBasicParsing -Headers @{ 'User-Agent' = 'tnet-installer' }

Write-Host 'Installing (a window opens, then the app starts by itself)...'
Start-Process -FilePath $setup -Wait
Remove-Item $setup -Force -ErrorAction SilentlyContinue

Write-Host ''
Write-Host "$Name is installed, with a shortcut on your Desktop and in the Start menu."
Write-Host 'If Windows shows "Windows protected your PC", click More info, then Run anyway: the app is new and not yet code-signed.'
Write-Host 'To let Zoom, Meet or Teams hear the translation, the app offers to install VB-CABLE (a free virtual microphone) when you first need it.'
Write-Host "Help: $Help"
