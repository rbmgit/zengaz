[CmdletBinding()]
param(
    [string]$Methods = [Environment]::GetEnvironmentVariable("DOKU_METHODS"),
    [string]$ShippingJson = [Environment]::GetEnvironmentVariable("SHIPPING_LANES")
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$allowedVirtualAccounts = @(
    "VIRTUAL_ACCOUNT_BCA",
    "VIRTUAL_ACCOUNT_BANK_MANDIRI",
    "VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI",
    "VIRTUAL_ACCOUNT_DOKU",
    "VIRTUAL_ACCOUNT_BRI",
    "VIRTUAL_ACCOUNT_BNI",
    "VIRTUAL_ACCOUNT_BANK_PERMATA",
    "VIRTUAL_ACCOUNT_BANK_CIMB",
    "VIRTUAL_ACCOUNT_BANK_DANAMON",
    "VIRTUAL_ACCOUNT_BNC",
    "VIRTUAL_ACCOUNT_BTN",
    "VIRTUAL_ACCOUNT_BSS",
    "VIRTUAL_ACCOUNT_SINARMAS"
)

$selected = @($Methods -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ })
if ($selected.Count -eq 0) { throw "DOKU_METHODS is empty. Keep public payments disabled until approved method IDs are provided." }
if ($selected -contains "QRIS") { throw "QRIS is not allowed by this validator while the merchant status is UPDATING." }
$unsupported = @($selected | Where-Object { $_ -notin $allowedVirtualAccounts })
if ($unsupported.Count -gt 0) { throw "Unsupported or non-VA method IDs: $($unsupported -join ', ')" }

if ([string]::IsNullOrWhiteSpace($ShippingJson)) { throw "SHIPPING_LANES is absent; no shipping approval is inferred." }
try { $lanes = @($ShippingJson | ConvertFrom-Json) } catch { throw "SHIPPING_LANES is not valid JSON." }
if ($lanes.Count -eq 0) { throw "SHIPPING_LANES contains no approved lane." }

$now = Get-Date
$valid = 0
foreach ($lane in $lanes) {
    if ($lane.mode -ne "production") { throw "Every production lane must have mode=production." }
    if ($lane.approved -ne $true) { throw "Every production lane must carry explicit approved=true." }
    if ([string]::IsNullOrWhiteSpace([string]$lane.reference)) { throw "Every lane needs a written approval reference." }
    if ([string]::IsNullOrWhiteSpace([string]$lane.service)) { throw "Every lane needs a service name." }
    if ($null -eq $lane.until -or [DateTime]::Parse([string]$lane.until) -le $now) { throw "Every lane must have a future until timestamp." }
    if ($lane.fee -isnot [int] -and $lane.fee -isnot [long]) { throw "Every lane fee must be an integer." }
    if ($lane.maxUnits -isnot [int] -and $lane.maxUnits -isnot [long]) { throw "Every lane maxUnits must be an integer." }
    if ($lane.maxUnits -lt 1 -or $lane.maxUnits -gt 999) { throw "Every lane maxUnits must be between 1 and 999." }
    if ($lane.skus -isnot [System.Collections.IEnumerable]) { throw "Every lane needs an SKU array." }
    $valid++
}

Write-Host "PASS: $($selected.Count) approved Virtual Account method ID(s) validated."
Write-Host "Methods: $($selected -join ', ')"
Write-Host "PASS: $valid production shipping lane(s) have explicit approval references and future expiry."
Write-Host "No Worker configuration was changed."
