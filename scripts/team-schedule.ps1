# scripts/team-schedule.ps1 — تشغيل جدولي ساعي لفريق Aqua Vision (Windows Task Scheduler)
# يستدعي /api/cron/team بأمان، ويشغّل السيرفر تلقائيًا إن لم يكن يعمل.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$logDir = Join-Path $root '.team-tools'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir 'team-cron.log'
$lockFile = Join-Path $logDir 'team-cron.lock'

function Write-Log([string]$msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') | $msg"
  Add-Content -Path $logFile -Value $line -Encoding UTF8
}

if (Test-Path $lockFile) {
  $age = (Get-Date) - (Get-Item $lockFile).LastWriteTime
  if ($age.TotalMinutes -lt 20) {
    Write-Log 'SKIP: previous run still in progress (lock < 20m)'
    exit 0
  }
}
Set-Content -Path $lockFile -Value $PID -Encoding UTF8

try {
  # قراءة TEAM_CRON_SECRET من .env.local إن لم يكن مضبوطًا في البيئة
  if (-not $env:TEAM_CRON_SECRET -and (Test-Path '.env.local')) {
    $line = Get-Content '.env.local' | Where-Object { $_ -like 'TEAM_CRON_SECRET=*' } | Select-Object -First 1
    if ($line) { $env:TEAM_CRON_SECRET = ($line -replace '^TEAM_CRON_SECRET=', '').Trim() }
  }
  if (-not $env:TEAM_CRON_SECRET) {
    Write-Log 'ERROR: TEAM_CRON_SECRET missing'
    exit 1
  }

  $url = 'http://localhost:3000/api/cron/team'
  $alive = $false
  try {
    $null = Invoke-WebRequest -Uri $url -Method Get -TimeoutSec 4 -ErrorAction Stop
    $alive = $true
  } catch {
    if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) { $alive = $true }
  }

  if (-not $alive) {
    Write-Log 'Server not responding — starting Aqua Vision server'
    $startCmd = if (Test-Path '.next\BUILD_ID') { 'npm run start' } else { 'npm run dev' }
    Start-Process -FilePath 'cmd.exe' -ArgumentList "/c $startCmd > `"$logDir\server.log`" 2>&1" -WindowStyle Hidden
    for ($i = 0; $i -lt 45; $i++) {
      Start-Sleep -Seconds 2
      try {
        $null = Invoke-WebRequest -Uri $url -Method Get -TimeoutSec 3 -ErrorAction Stop
        $alive = $true
        break
      } catch {
        if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401) { $alive = $true; break }
      }
    }
  }
  if (-not $alive) {
    Write-Log 'ERROR: server failed to start within 90s'
    exit 1
  }

  $resp = Invoke-RestMethod -Uri $url -Method Get -Headers @{ Authorization = "Bearer $env:TEAM_CRON_SECRET" } -TimeoutSec 180
  $ran = @($resp.ran) -join ', '
  Write-Log "OK ran=[$ran] results=$($resp.results.PSObject.Properties.Count)"
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
} finally {
  Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
}
