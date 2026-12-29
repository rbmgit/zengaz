[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = "High")]
param(
    [switch]$Quarantine,
    [switch]$DeleteQuarantine,
    [switch]$Approve,
    [string]$QuarantineRoot = "E:\Hermes-nested-quarantine"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$junctionPath = "C:\Users\JOMOK\AppData\Local\hermes"
$junction = Get-Item -LiteralPath $junctionPath -Force
if ($junction.LinkType -ne "Junction") { throw "$junctionPath bukan junction; berhenti." }
$target = (Resolve-Path -LiteralPath $junction.Target).Path.TrimEnd('\\')
if ($target -ne "E:\Hermes") { throw "Junction target tidak sesuai: $target" }

$gatewayPidFile = Join-Path $target "gateway.pid"
if (Test-Path -LiteralPath $gatewayPidFile) {
    try {
        $gateway = Get-Content -Raw -LiteralPath $gatewayPidFile | ConvertFrom-Json
        $active = Get-Process -Id ([int]$gateway.pid) -ErrorAction SilentlyContinue
        if ($active) {
            Write-Host "Active Hermes gateway PID $($gateway.pid) terdeteksi. Root $target tidak akan disentuh."
        }
    } catch {
        Write-Warning "gateway.pid tidak dapat dibaca; cleanup tetap hanya dry-run."
    }
}

function Measure-Tree([string]$Path) {
    $m = Get-ChildItem -LiteralPath $Path -File -Recurse -Force -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum
    [pscustomobject]@{
        Path = $Path
        Files = $m.Count
        Bytes = [int64]$m.Sum
    }
}

$candidates = @(Get-ChildItem -LiteralPath $target -Directory -Force |
    Where-Object { $_.Name -eq "hermes" })

if ($candidates.Count -eq 0) {
    Write-Host "Tidak ada nested E:\Hermes\hermes directory."
    exit 0
}

Write-Host "Active root: $target"
Write-Host "Nested candidates (dry-run):"
foreach ($candidate in $candidates) {
    $m = Measure-Tree $candidate.FullName
    $protected = @("state.db", "auth.json", "config.yaml", "sessions", "credentials", "runtime") |
        Where-Object { Test-Path -LiteralPath (Join-Path $candidate.FullName $_) }
    Write-Host ("{0} | files={1} | bytes={2} | protected={3}" -f $m.Path, $m.Files, $m.Bytes, (($protected -join ", ") -replace '^$', "none"))
}

if (-not $Quarantine -and -not $DeleteQuarantine) {
    Write-Host "No changes made. Use -Quarantine only after owner approval; it moves stale copies without deleting them."
    exit 0
}

$gatewayPid = $null
if (Test-Path -LiteralPath $gatewayPidFile) {
    try { $gatewayPid = [int]((Get-Content -Raw -LiteralPath $gatewayPidFile | ConvertFrom-Json).pid) } catch { }
}
if ($gatewayPid -and (Get-Process -Id $gatewayPid -ErrorAction SilentlyContinue)) {
    throw "Hermes gateway is active (PID $gatewayPid). Stop Hermes separately, then rerun this script."
}

if ($Quarantine) {
    New-Item -ItemType Directory -Path $QuarantineRoot -Force | Out-Null
    $destination = Join-Path $QuarantineRoot (Get-Date -Format "yyyyMMdd-HHmmss")
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    foreach ($candidate in $candidates) {
        $dest = Join-Path $destination $candidate.Name
        if ($PSCmdlet.ShouldProcess($candidate.FullName, "Move stale nested copy to $dest")) {
            Move-Item -LiteralPath $candidate.FullName -Destination $dest
        }
    }
    Write-Host "Nested copies moved to quarantine: $destination"
    Write-Host "No active root files, databases, history, credentials, or runtime files were deleted."
}

if ($DeleteQuarantine) {
    if (-not $Approve) { throw "-DeleteQuarantine requires -Approve and a prior quarantine review." }
    if (-not (Test-Path -LiteralPath $QuarantineRoot)) { throw "Quarantine root tidak ditemukan: $QuarantineRoot" }
    foreach ($item in Get-ChildItem -LiteralPath $QuarantineRoot -Directory -Force) {
        if ($PSCmdlet.ShouldProcess($item.FullName, "Permanently delete reviewed quarantine copy")) {
            Remove-Item -LiteralPath $item.FullName -Recurse -Force
        }
    }
}
