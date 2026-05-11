param([switch]$All)

$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$PidDir = Join-Path $RepoRoot 'tmp\dev-pids'

if (-not (Test-Path $PidDir)) {
  Write-Host 'No tracked dev processes.'
  return
}

$results = @()

$results += foreach ($pidFile in Get-ChildItem -Path $PidDir -Filter '*.pid') {
  $name = [System.IO.Path]::GetFileNameWithoutExtension($pidFile.Name)
  $rawPid = (Get-Content -Path $pidFile.FullName -TotalCount 1).Trim()
  $stopped = $false
  if ($rawPid) {
    $process = Get-Process -Id ([int]$rawPid) -ErrorAction SilentlyContinue
    if ($process) {
      Stop-Process -Id $process.Id -Force
      $stopped = $true
    }
  }
  Remove-Item -Path $pidFile.FullName -Force -ErrorAction SilentlyContinue
  [pscustomobject]@{ Name = $name; Pid = $rawPid; Stopped = $stopped }
}

if ($All) {
  $repoPath = (Resolve-Path $RepoRoot).Path
  $results += Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and
    $_.CommandLine -match [regex]::Escape($repoPath) -and
    $_.CommandLine -match 'vite|@nestjs|nest\.js|tsx.*src/main'
  } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    [pscustomobject]@{ Name = 'repo-dev'; Pid = $_.ProcessId; Stopped = $true }
  }
}

if ($results) {
  $results | Format-Table -AutoSize
} else {
  Write-Host 'No tracked dev processes.'
}
