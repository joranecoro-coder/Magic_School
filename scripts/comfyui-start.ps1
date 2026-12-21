# Запуск локального ComfyUI (портативная сборка в C:\AI\ComfyUI)
# Использование: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\comfyui-start.ps1
$ErrorActionPreference = 'Stop'
$root = 'C:\AI\ComfyUI'
$portable = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'python_embeded\python.exe') } | Select-Object -First 1
if (-not $portable) {
  $direct = Join-Path $root 'python_embeded\python.exe'
  if (Test-Path $direct) { $portable = Get-Item $root } else { throw "ComfyUI portable не найден в $root" }
}
$dir = $portable.FullName
Set-Location $dir
$env:PYTHONUTF8 = '1'
& (Join-Path $dir 'python_embeded\python.exe') -s (Join-Path $dir 'ComfyUI\main.py') --windows-standalone-build --listen 127.0.0.1 --port 8188 2>&1
