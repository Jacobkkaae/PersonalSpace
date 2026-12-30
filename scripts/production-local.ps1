param([Parameter(Mandatory)][ValidateSet('start', 'wifi', 'status', 'stop')][string]$Action)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$project = 'personalspace-local'
$settings = Join-Path $env:LOCALAPPDATA 'PersonalSpace\production-local.env'
$origin = 'https://127.0.0.1:8443'

# Shell variables take precedence over Compose's env file. Only change this process.
$env:POSTGRES_DB = 'personalspace_local'
$env:POSTGRES_USER = 'personalspace_local'
$env:POSTGRES_PASSWORD = $null
$env:WEB_ORIGIN = $origin
$env:VITE_API_URL = '/api'
$env:PS_TEST_HOST = '127.0.0.1'
$env:PS_TEST_SUBNET = '127.0.0.1'

function Invoke-LocalCompose {
    & docker compose -p $project --env-file $settings -f compose.production.yaml -f compose.production.local.yaml @args
    if ($LASTEXITCODE -ne 0) { throw "Local Compose command failed: $args" }
}

# Signal the owning terminal rather than killing unrelated Caddy processes.
$eventName = 'Local\PersonalSpace-Production-Stop'
if ($Action -in 'status', 'stop') {
    [Threading.EventWaitHandle]$signal = $null
    $running = [Threading.EventWaitHandle]::TryOpenExisting($eventName, [ref]$signal)
    if ($Action -eq 'status') {
        if ($running) { $signal.Dispose() }
        if (Test-Path $settings) { Invoke-LocalCompose ps -a }
        else { Write-Host 'Local production has not been set up.' }
        if (!$running) { Write-Host 'Local HTTPS launcher stopped.'; return }
        $origin = docker exec personalspace-local-api-1 printenv WEB_ORIGIN
        if ($LASTEXITCODE -ne 0) { Write-Host 'API not running yet.'; return }
        try {
            $null = Invoke-RestMethod "$origin/api/health/database" -TimeoutSec 3
            Write-Host "$origin - HTTPS, API and database reachable"
        } catch { Write-Host "$origin - database health check unavailable" }
    } elseif ($running) {
        $null = $signal.Set()
        $signal.Dispose()
        Write-Host 'Stop requested. Watch the launcher terminal for shutdown.'
    } elseif (Test-Path $settings) {
        # Also works after an interrupted terminal or Docker Desktop restart.
        Invoke-LocalCompose stop --timeout 20
    }
    return
}

$caddy = (Get-Command caddy.exe -ErrorAction SilentlyContinue).Source
if (!$caddy) {
    $caddy = Get-Item "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\CaddyServer.Caddy*\caddy.exe" -ErrorAction SilentlyContinue |
        Select-Object -First 1 -ExpandProperty FullName
}
if (!$caddy) { throw 'Install Caddy first. See docs/DEPLOYMENT.md.' }

$created = $false
$signal = [Threading.EventWaitHandle]::new($false, 'ManualReset', $eventName, [ref]$created)
if (!$created) {
    $signal.Dispose()
    throw 'Local production is already starting or running. Use npm run prod:status.'
}

$proxy = $null
$firewall = $null
$started = $false
try {
    if ($Action -eq 'wifi') {
        $network = & "$PSScriptRoot\wifi-network.ps1"
        $env:PS_TEST_HOST = $network.Address
        $env:PS_TEST_SUBNET = $network.Subnet
        $origin = "https://$($network.Address):8443"
        $env:WEB_ORIGIN = $origin
        Write-Host "Wi-Fi: $($network.Name) - allow $($network.Subnet) only on trusted networks."
    }
    if (!(Test-Path $settings)) {
        $volume = docker volume ls -q --filter "name=^${project}_postgres_production_data$"
        if ($LASTEXITCODE -ne 0) { throw 'Check that Docker Desktop is running.' }
        if ($volume) { throw "Existing test database: restore $settings before starting." }
        $null = New-Item -ItemType Directory -Force -Path (Split-Path $settings)
        "POSTGRES_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content $settings -Encoding ascii
    }
    $started = $true
    Invoke-LocalCompose up --build -d --wait
    if ($signal.WaitOne(0)) { return }
    Invoke-LocalCompose exec -T api npm run db:migrate
    if ($signal.WaitOne(0)) { return }

    Write-Host "Starting $origin - keep this terminal open. Ctrl+C or npm run prod:stop to stop."
    $proxy = Start-Process -FilePath $caddy -ArgumentList 'run --config Caddyfile.local --adapter caddyfile' -NoNewWindow -PassThru
    if ($Action -eq 'wifi') {
        $helper = Join-Path $PSScriptRoot 'wifi-firewall.ps1'
        $arguments = "-NoProfile -File `"$helper`" $PID $($proxy.Id) $($network.Key)"
        $firewall = Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList $arguments -PassThru
        for ($i = 0; $i -lt 30; $i++) {
            if ($signal.WaitOne(500)) { return }
            if ($firewall.HasExited) { throw 'Wi-Fi access failed. Check the network and administrator approval.' }
            $rule = Get-NetFirewallRule -Name "PersonalSpace-WiFi-$($proxy.Id)" -ErrorAction SilentlyContinue
            if ($rule) { break }
        }
        if (!$rule) { throw 'Timed out waiting for the Wi-Fi firewall rule.' }
        Write-Host "Open $origin on both devices. Wi-Fi access ends after one hour."
    }
    while (!$signal.WaitOne(500)) {
        if ($proxy.HasExited) { throw "Caddy exited ($($proxy.ExitCode)). Check the log above." }
        if ($firewall -and $firewall.HasExited) { Write-Host 'Wi-Fi access ended.'; break }
    }
} finally {
    try {
        if ($proxy -and !$proxy.HasExited) { $proxy.Kill(); $proxy.WaitForExit() }
        if ($firewall -and !$firewall.WaitForExit(10000)) { Write-Warning 'Check the Wi-Fi rule in Windows Firewall.' }
        if ($started) { Invoke-LocalCompose stop --timeout 20 }
    } finally { $signal.Dispose() }
}
