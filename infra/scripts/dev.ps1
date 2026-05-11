param(
  [switch]$NoInstall,
  [switch]$NoPrismaGenerate,
  [switch]$NoDb,
  [switch]$UiOnly,
  [switch]$ApiOnly,
  [switch]$Restart,
  [switch]$OpenAdmin
)
$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$LogDir = Join-Path $RepoRoot 'tmp\dev-logs'
$PidDir = Join-Path $RepoRoot 'tmp\dev-pids'

New-Item -ItemType Directory -Force -Path $LogDir, $PidDir | Out-Null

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
    if ($LASTEXITCODE -ne 0) {
      throw "Command failed: $FilePath $($Arguments -join ' ')"
    }
  } finally {
    Pop-Location
  }
}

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

function Stop-TrackedProcess {
  param([string]$Name)
  $pidFile = Join-Path $PidDir "$Name.pid"
  if (-not (Test-Path $pidFile)) { return }
  $rawPid = (Get-Content -Path $pidFile -TotalCount 1).Trim()
  if (-not $rawPid) { return }
  $process = Get-Process -Id ([int]$rawPid) -ErrorAction SilentlyContinue
  if ($process) {
    Stop-Process -Id $process.Id -Force
  }
  Remove-Item -Path $pidFile -Force -ErrorAction SilentlyContinue
}

function Get-PortOwnerPid {
  param([int]$Port)
  $cmd = Get-Command 'Get-NetTCPConnection' -ErrorAction SilentlyContinue
  if ($cmd) {
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) { return [int]$conn.OwningProcess }
  }

  $line = netstat -ano -p tcp | Select-String -Pattern ":$Port\s+.*LISTENING\s+(\d+)" | Select-Object -First 1
  if ($line -and $line.Matches.Count -gt 0) { return [int]$line.Matches[0].Groups[1].Value }
  return $null
}

function Stop-RepoDevProcesses {
  $processes = Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and
    $_.CommandLine -match [regex]::Escape($RepoRoot.Path) -and
    $_.CommandLine -match 'vite|@nestjs|nest\.js|tsx.*src/main'
  }
  foreach ($process in $processes) {
    Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
  }
  foreach ($name in @('api', 'pos', 'admin')) {
    Remove-Item -Path (Join-Path $PidDir "$name.pid") -Force -ErrorAction SilentlyContinue
  }
}

function Start-DevProcess {
  param(
    [string]$Name,
    [string]$PackageName,
    [int]$Port,
    [string]$Url
  )

  $pidFile = Join-Path $PidDir "$Name.pid"
  if (Test-Path $pidFile) {
    $existingPid = (Get-Content -Path $pidFile -TotalCount 1).Trim()
    if ($existingPid -and (Get-Process -Id ([int]$existingPid) -ErrorAction SilentlyContinue)) {
      return [pscustomobject]@{ Name = $Name; Status = 'already-running'; Pid = [int]$existingPid; Port = $Port; Url = $Url }
    }
    Remove-Item -Path $pidFile -Force -ErrorAction SilentlyContinue
  }

  if (Test-Port -Port $Port) {
    return [pscustomobject]@{ Name = $Name; Status = 'port-in-use'; Pid = (Get-PortOwnerPid -Port $Port); Port = $Port; Url = $Url }
  }

  $outLog = Join-Path $LogDir "$Name.out.log"
  $errLog = Join-Path $LogDir "$Name.err.log"
  $process = Start-Process -FilePath $Pnpm -ArgumentList @('--filter', $PackageName, 'dev') -WorkingDirectory $RepoRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $outLog -RedirectStandardError $errLog
  Set-Content -Path $pidFile -Value $process.Id
  return [pscustomobject]@{ Name = $Name; Status = 'started'; Pid = $process.Id; Port = $Port; Url = $Url }
}

function Test-Port {
  param([int]$Port)
  try {
    $client = [System.Net.Sockets.TcpClient]::new()
    $async = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne(1000)
    if ($ok) { $client.EndConnect($async) }
    $client.Dispose()
    return $ok
  } catch {
    return $false
  }
}
function Start-LocalDatabase {
  $composeFile = Join-Path $RepoRoot 'infra\docker\compose.yml'
  if (-not (Test-Path $composeFile)) { return }

  if (Test-Port -Port 5432) { return }

  $docker = Get-Command 'docker' -ErrorAction SilentlyContinue
  if (-not $docker) {
    throw 'Docker not found. Start PostgreSQL on localhost:5432 or install Docker Desktop.'
  }

  Push-Location $RepoRoot
  try {
    & $docker.Source compose -f $composeFile up -d postgres | Out-Host
    if ($LASTEXITCODE -ne 0) {
      throw 'Failed to start local PostgreSQL container.'
    }
  } finally {
    Pop-Location
  }

  $deadline = (Get-Date).AddSeconds(45)
  while ((Get-Date) -lt $deadline) {
    if (Test-Port -Port 5432) { return }
    Start-Sleep -Seconds 1
  }
  throw 'PostgreSQL did not open port 5432 in time.'
}

if ($UiOnly -and $ApiOnly) {
  throw 'Use either -UiOnly or -ApiOnly, not both.'
}

$Pnpm = Get-PnpmCommand
Import-EnvFile -Path (Join-Path $RepoRoot '.env.example')
Import-EnvFile -Path (Join-Path $RepoRoot '.env') -Override

if ($Restart) {
  Stop-RepoDevProcesses
}

if (-not $NoInstall -and -not (Test-Path (Join-Path $RepoRoot 'node_modules'))) {
  Invoke-RepoCommand -FilePath $Pnpm -Arguments @('install')
}

$startApi = -not $UiOnly
$startPos = -not $ApiOnly
$startAdmin = -not $ApiOnly


if ($startApi -and -not $NoDb) {
  Start-LocalDatabase
}
if ($startApi -and -not $NoPrismaGenerate) {
  Invoke-RepoCommand -FilePath $Pnpm -Arguments @('--filter', '@sy-huan/api', 'prisma:generate')
}

$started = New-Object System.Collections.Generic.List[object]
if ($startApi) { $started.Add((Start-DevProcess -Name 'api' -PackageName '@sy-huan/api' -Port 3000 -Url 'http://localhost:3000')) | Out-Null }
if ($startPos) { $started.Add((Start-DevProcess -Name 'pos' -PackageName '@sy-huan/pos' -Port 5173 -Url 'http://localhost:5173')) | Out-Null }
if ($startAdmin) { $started.Add((Start-DevProcess -Name 'admin' -PackageName '@sy-huan/admin' -Port 5174 -Url 'http://localhost:5174')) | Out-Null }

Start-Sleep -Seconds 5

$status = foreach ($item in $started) {
  [pscustomobject]@{
    Name = $item.Name
    Status = $item.Status
    Pid = $item.Pid
    Url = $item.Url
    PortOpen = (Test-Port -Port $item.Port)
    OutLog = (Join-Path $LogDir "$($item.Name).out.log")
    ErrLog = (Join-Path $LogDir "$($item.Name).err.log")
  }
}

if ($status) {
  $status | Format-Table -AutoSize
} else {
  Write-Host 'No service selected.'
}

if ($OpenAdmin) {
  Start-Process 'http://localhost:5174'
}

Write-Host ''
Write-Host 'Commands:'
Write-Host '  pnpm dev:run       # start api + pos + admin'
Write-Host '  pnpm dev:ui        # start pos + admin only'
Write-Host '  pnpm dev:api       # start api only'
Write-Host '  pnpm dev:stop      # stop tracked dev processes'
Write-Host '  pnpm dev:run -- -Restart  # restart tracked dev processes'
Write-Host '  pnpm dev:run -- -NoDb     # skip local PostgreSQL startup'
Write-Host '  pnpm dev:run -- -OpenAdmin  # open admin in browser'





