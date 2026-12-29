[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$HostName,
    [int]$Port = 5432,
    [string]$Database = "postgres",
    [Parameter(Mandatory = $true)][string]$UserName,
    [switch]$ConfirmStaging
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

if (-not $ConfirmStaging) {
    throw "Refusing to apply migration without -ConfirmStaging. This script never targets production."
}
if ($HostName -match "zengaz\.id|xhmqfxehudzlgcbtyois" -or $UserName -match "xhmqfxehudzlgcbtyois") {
    throw "Production ZENGAZ target detected; this staging-only script refuses it."
}

$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$migration = Join-Path $repo "supabase\migrations\007_doku_checkout.sql"
if (-not (Test-Path -LiteralPath $psql)) { throw "psql.exe tidak ditemukan: $psql" }
if (-not (Test-Path -LiteralPath $migration)) { throw "Migration tidak ditemukan: $migration" }

if (Test-Path Env:PGPASSWORD) { Remove-Item Env:PGPASSWORD }
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $migration).Hash
Write-Host "Staging target: ${HostName}:$Port/$Database"
Write-Host "Migration: $migration"
Write-Host "Migration SHA-256: $hash"
Write-Host "psql akan meminta password langsung di terminal. Jangan menyalinnya ke chat atau file."

$verify = @"
select case when to_regclass('public.payment_notifications') is not null then 'PASS payment_notifications' else 'FAIL payment_notifications' end;
select case when exists (select 1 from pg_indexes where schemaname='public' and indexname='trades_provider_invoice_key') then 'PASS trades_provider_invoice_key' else 'FAIL trades_provider_invoice_key' end;
select case when exists (select 1 from information_schema.columns where table_schema='public' and table_name='trades' and column_name='claim_until') then 'PASS trades.claim_until' else 'FAIL trades.claim_until' end;
select case when has_function_privilege(current_user, 'public.service_trade(jsonb)', 'EXECUTE') then 'PASS service_trade grant' else 'FAIL service_trade grant' end;
"@
$tempSql = Join-Path ([System.IO.Path]::GetTempPath()) ("zengaz-doku-staging-" + [guid]::NewGuid().ToString("N") + ".sql")
try {
    $content = (Get-Content -Raw -LiteralPath $migration) + "`r`n" + $verify
    [System.IO.File]::WriteAllText($tempSql, $content, [System.Text.UTF8Encoding]::new($false))
    & $psql --host=$HostName --port=$Port --username=$UserName --dbname=$Database --set=ON_ERROR_STOP=1 --no-psqlrc --password --file=$tempSql
    if ($LASTEXITCODE -ne 0) { throw "Staging migration gagal dengan exit code $LASTEXITCODE" }
    Write-Host "PASS: DOKU migration applied and verification queries returned."
}
finally {
    Remove-Item -LiteralPath $tempSql -Force -ErrorAction SilentlyContinue
}
