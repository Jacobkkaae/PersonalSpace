$ErrorActionPreference = 'Stop'
$wifi = @(Get-NetAdapter -Physical | Where-Object {
    $_.Status -eq 'Up' -and $_.NdisPhysicalMedium -in 1, 9
})
if ($wifi.Count -ne 1) { throw 'Connect to one trusted Wi-Fi network first.' }
$index = $wifi[0].InterfaceIndex
$profile = Get-NetConnectionProfile -InterfaceIndex $index
$addresses = @(Get-NetIPAddress -InterfaceIndex $index -AddressFamily IPv4 -AddressState Preferred |
    Where-Object { !$_.SkipAsSource })
if ($addresses.Count -ne 1) { throw 'Expected one active Wi-Fi IPv4 address.' }
$address = $addresses[0].IPAddress
$prefix = $addresses[0].PrefixLength

# Accept only subnets entirely inside private IPv4 space.
if (!(($address -match '^10\.' -and $prefix -ge 8) -or
      ($address -match '^172\.(1[6-9]|2[0-9]|3[01])\.' -and $prefix -ge 12) -or
      ($address -match '^192\.168\.' -and $prefix -ge 16))) {
    throw 'Wi-Fi testing requires a private IPv4 subnet.'
}
$bytes = ([ipaddress]$address).GetAddressBytes()
for ($i = 0; $i -lt 4; $i++) {
    $bits = [Math]::Min(8, [Math]::Max(0, [int]$prefix - 8 * $i))
    $bytes[$i] = $bytes[$i] -band (255 -shl (8 - $bits))
}
$subnet = "$($bytes -join '.')/$prefix"

# Compare snapshots across the UAC prompt without putting a network name on the command line.
$identity = "$index|$address|$subnet|$($profile.NetworkCategory)|$($profile.Name)"
[pscustomobject]@{
    Name = $profile.Name
    Interface = $wifi[0].Name
    # The network and firewall enums use different numbers (Public = 0 vs Any = 0).
    Category = $profile.NetworkCategory.ToString()
    Address = $address
    Subnet = $subnet
    Key = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($identity))
}
