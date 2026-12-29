[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$HostName,
    [int]$Port = 5432,
    [string]$Database = "postgres",
    [Parameter(Mandatory = $true)][string]$UserName,
    [Parameter(Mandatory = $true)][string]$BackupPath,
    [switch]$ConfirmProduction
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$projectRef = "xhmqfxehudzlgcbtyois"

if (-not $ConfirmProduction) {
    throw "Refusing production migration without -ConfirmProduction."
}
if ($HostName -notmatch "^(aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com|db\.$projectRef\.supabase\.co)$") {
    throw "Host is not an approved Supabase endpoint for project ${projectRef}: $HostName"
}
if (-not (Test-Path -LiteralPath $BackupPath -PathType Leaf)) {
    throw "Verified rollback backup was not found: $BackupPath"
}
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$migration = Join-Path $repo "supabase\migrations\008_commerce_operations.sql"
if (-not (Test-Path -LiteralPath $psql)) { throw "psql.exe not found: $psql" }
if (-not (Test-Path -LiteralPath $migration)) { throw "Migration not found: $migration" }
if (Test-Path Env:PGPASSWORD) { Remove-Item Env:PGPASSWORD }

$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $migration).Hash
Write-Host "Production target: ${HostName}:$Port/$Database"
Write-Host "Migration: $migration"
Write-Host "Migration SHA-256: $hash"
Write-Host "Rollback reference: $BackupPath"
Write-Host "psql will request the database password directly in this terminal. Do not paste it into chat or save it to a file."

function Invoke-PsqlFile([string]$Path) {
    & $psql "--host=$HostName" "--port=$Port" "--username=$UserName" "--dbname=$Database" "--set=ON_ERROR_STOP=1" "--no-psqlrc" "--password" "--file=$Path"
    if ($LASTEXITCODE -ne 0) { throw "psql failed with exit code $LASTEXITCODE" }
}

$preflight = Join-Path ([System.IO.Path]::GetTempPath()) ("zengaz-commerce-preflight-" + [guid]::NewGuid().ToString("N") + ".sql")
$verify = Join-Path ([System.IO.Path]::GetTempPath()) ("zengaz-commerce-verify-" + [guid]::NewGuid().ToString("N") + ".sql")
try {
    [System.IO.File]::WriteAllText($preflight, @"
\set ON_ERROR_STOP on
select current_database();
do `$check$
begin
    if to_regclass('public.trades') is null then raise exception 'FAIL public.trades'; end if;
    if to_regclass('public.payment_notifications') is null then raise exception 'FAIL migration 007 objects'; end if;
    if to_regprocedure('public.service_trade(jsonb)') is null then raise exception 'FAIL service_trade'; end if;
end
`$check$;
"@, [System.Text.UTF8Encoding]::new($false))
    Invoke-PsqlFile $preflight

    Invoke-PsqlFile $migration

    [System.IO.File]::WriteAllText($verify, @"
\set ON_ERROR_STOP on
do `$check$
begin
    if to_regclass('public.shipping_zones') is null then raise exception 'FAIL shipping_zones'; end if;
    if to_regclass('public.shipping_rates') is null then raise exception 'FAIL shipping_rates'; end if;
    if to_regclass('public.commerce_controls') is null then raise exception 'FAIL commerce_controls'; end if;
    if to_regclass('public.payment_webhook_logs') is null then raise exception 'FAIL payment_webhook_logs'; end if;
    if to_regclass('public.payment_reconciliation_runs') is null then raise exception 'FAIL payment_reconciliation_runs'; end if;
    if to_regprocedure('public.public_commerce_config()') is null then raise exception 'FAIL public_commerce_config'; end if;
    if to_regprocedure('public.manage_commerce(jsonb)') is null then raise exception 'FAIL manage_commerce'; end if;
    if has_function_privilege('anon','public.public_commerce_config()','EXECUTE') then raise exception 'FAIL anon config grant'; end if;
    if has_function_privilege('authenticated','public.public_commerce_config()','EXECUTE') then raise exception 'FAIL authenticated config grant'; end if;
    if not has_function_privilege('authenticated','public.manage_commerce(jsonb)','EXECUTE') then raise exception 'FAIL authenticated commerce grant'; end if;
    if not has_function_privilege('service_role','public.public_commerce_config()','EXECUTE') then raise exception 'FAIL service config grant'; end if;
    if not has_function_privilege('service_role','public.manage_commerce(jsonb)','EXECUTE') then raise exception 'FAIL service commerce grant'; end if;
    if coalesce((select checkout_public from public.commerce_controls where id=1),false) then raise exception 'FAIL checkout default'; end if;
end
`$check$;
"@, [System.Text.UTF8Encoding]::new($false))
    Invoke-PsqlFile $verify
    Write-Host "PASS: commerce migration applied and post-migration verification completed."
}
finally {
    Remove-Item -LiteralPath $preflight,$verify -Force -ErrorAction SilentlyContinue
}
