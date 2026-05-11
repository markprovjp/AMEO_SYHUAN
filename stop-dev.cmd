@echo off
setlocal
pwsh -NoProfile -ExecutionPolicy Bypass -File "%~dp0infra\scripts\stop-dev.ps1" %*
