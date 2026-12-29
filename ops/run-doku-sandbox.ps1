[CmdletBinding()]
param(
    [switch]$DryRunWorker,
    [switch]$NetworkSmoke
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

function Run-Step([string]$Label, [string]$Command, [string[]]$CommandArgs) {
    Write-Host "== $Label =="
    & $Command @CommandArgs
    if ($LASTEXITCODE -ne 0) { throw "$Label failed with exit code $LASTEXITCODE" }
}

# Local sandbox defaults are non-production and use synthetic fixtures only.
$env:PAYMENT_MODE = "sandbox"
$env:TEST_ELIGIBLE = "true"
$env:TEST_HOST = "stage.invalid"
$env:INDEX_PUBLIC = "false"
$env:PG_BIN = "C:/Program Files/PostgreSQL/17/bin"
$env:LOCAL_DB_PORT = [string](Get-Random -Minimum 5500 -Maximum 5599)

Run-Step "Node DOKU and commerce tests" "npm" @("test")
Run-Step "Static build" "npm" @("run", "build")
Run-Step "Edge compilation" "npm" @("run", "check:edge")
Run-Step "Ephemeral isolated PostgreSQL migration/RPC suite" "npm" @("run", "test:db")

if ($DryRunWorker) {
    Run-Step "Cloudflare Worker dry-run only" "npx" @("wrangler", "deploy", "--dry-run", "--config", "wrangler.workers.jsonc", "--name", "zengaz-staging")
}

if ($NetworkSmoke) {
    if ($env:RUN_SANDBOX -ne "yes") { throw "Network smoke requires RUN_SANDBOX=yes." }
    if ($env:TEST_HOST -match "(^|\.)zengaz\.id$") { throw "Production host is forbidden for sandbox smoke." }
    foreach ($name in @("DOKU_SANDBOX_CLIENT_ID", "DOKU_SANDBOX_SECRET_KEY", "SANDBOX_SKU", "SANDBOX_METHOD")) {
        if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name))) {
            throw "$name is required in the local environment; do not provide it in chat."
        }
    }
    Run-Step "Opt-in DOKU sandbox Checkout smoke" "node" @("tests/sandbox.mjs")
}
else {
    Write-Host "Network smoke not executed. Set -NetworkSmoke only with isolated sandbox credentials and RUN_SANDBOX=yes."
}

Write-Host "PASS: isolated local DOKU sandbox gates completed without production deployment or database mutation."
