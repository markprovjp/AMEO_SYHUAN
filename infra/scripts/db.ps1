param(
  [ValidateSet('up', 'push', 'seed', 'setup')]
  [string]$Action = 'setup'
)

$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')

function Import-EnvFile {
  param([string]$Path, [switch]$Override)
  if (-not (Test-Path $Path)) { return }
  foreach ($line in Get-Content -Path $Path) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
    $parts = $trimmed -split '=', 2
    if ($parts.Count -ne 2) { continue }
    $name = $parts[0].Trim()
    $value = $parts[1].Trim().Trim('"')
    if ($Override -or -not [Environment]::GetEnvironmentVariable($name, 'Process')) {
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
  }
}

function Get-PnpmCommand {
  $cmd = Get-Command 'pnpm.cmd' -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $cmd = Get-Command 'pnpm' -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  throw 'pnpm not found. Install pnpm or enable corepack first.'
}

function Invoke-RepoCommand {
  param([string]$FilePath, [string[]]$Arguments)
  Push-Location $RepoRoot
  try {
    & $FilePath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $FilePath $($Arguments -join ' ')" }
  } finally {
    Pop-Location
  }
}

function Start-Database {
  $composeFile = Join-Path $RepoRoot 'infra\docker\compose.yml'
  $docker = Get-Command 'docker' -ErrorAction SilentlyContinue
  if (-not $docker) { throw 'Docker not found. Start PostgreSQL on localhost:5432 or install Docker Desktop.' }
  Invoke-RepoCommand -FilePath $docker.Source -Arguments @('compose', '-f', $composeFile, 'up', '-d', 'postgres')
}

Import-EnvFile -Path (Join-Path $RepoRoot '.env.example')
Import-EnvFile -Path (Join-Path $RepoRoot '.env') -Override

$pnpm = Get-PnpmCommand

switch ($Action) {
  'up' { Start-Database }
  'push' { Invoke-RepoCommand -FilePath $pnpm -Arguments @('--filter', '@sy-huan/api', 'prisma:push') }
  'seed' { Invoke-RepoCommand -FilePath $pnpm -Arguments @('--filter', '@sy-huan/api', 'db:seed') }
  'setup' {
    Start-Database
    Invoke-RepoCommand -FilePath $pnpm -Arguments @('--filter', '@sy-huan/api', 'prisma:push')
    Invoke-RepoCommand -FilePath $pnpm -Arguments @('--filter', '@sy-huan/api', 'db:seed')
  }
}
