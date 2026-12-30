param([int]$LauncherId, [int]$ProxyId, [string]$NetworkKey)

# Only this short-lived monitor runs as administrator, independent of the terminal.
$ErrorActionPreference = 'Stop'
$launcher = Get-Process -Id $LauncherId
$proxy = Get-Process -Id $ProxyId
$readNetwork = (Get-Command "$PSScriptRoot\wifi-network.ps1").ScriptBlock
$network = & $readNetwork
if ($network.Key -cne $NetworkKey -or $proxy.ProcessName -ne 'caddy') { throw 'Unexpected network or proxy.' }
$listener = Get-NetTCPConnection -State Listen -LocalAddress $network.Address -LocalPort 8443
if ($listener.OwningProcess -ne $ProxyId) { throw 'Expected Caddy on the test port.' }

$options = @{
    Name = "PersonalSpace-WiFi-$ProxyId"
    DisplayName = 'PersonalSpace Wi-Fi test'
    Program = $proxy.Path
    Direction = 'Inbound'
    Action = 'Allow'
    Protocol = 'TCP'
    LocalPort = 8443
    InterfaceAlias = $network.Interface
    Profile = $network.Category
    LocalAddress = $network.Address
    RemoteAddress = $network.Subnet
}
$deadline = [DateTime]::UtcNow.AddHours(1)
$rule = New-NetFirewallRule @options
try {
    while (!$proxy.WaitForExit(2000) -and !$launcher.HasExited -and [DateTime]::UtcNow -lt $deadline) {
        $current = & $readNetwork
        if ($current.Key -cne $NetworkKey) { break }
    }
} finally {
    $rule | Remove-NetFirewallRule
}
