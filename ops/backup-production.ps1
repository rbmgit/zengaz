[CmdletBinding()]
param(
    [string]$OutputRoot = "E:\ZENGAZ_BACKUP\production"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$pgBin = "C:\Program Files\PostgreSQL\17\bin"
$pgDump = Join-Path $pgBin "pg_dump.exe"
$pgRestore = Join-Path $pgBin "pg_restore.exe"
$hostName = "aws-1-ap-southeast-1.pooler.supabase.com"
$port = "5432"
$database = "postgres"
$username = "postgres.xhmqfxehudzlgcbtyois"

if (-not (Test-Path -LiteralPath $pgDump)) {
    throw "pg_dump.exe tidak ditemukan: $pgDump"
}
if (-not (Test-Path -LiteralPath $pgRestore)) {
    throw "pg_restore.exe tidak ditemukan: $pgRestore"
}

# Never inherit a password from the parent process. pg_dump will prompt directly.
if (Test-Path Env:PGPASSWORD) {
    Remove-Item Env:PGPASSWORD
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$runDir = Join-Path $OutputRoot "zengaz-production-$stamp"
New-Item -ItemType Directory -Path $runDir -Force | Out-Null
$dumpFile = Join-Path $runDir "zengaz-production.dump"
$listFile = Join-Path $runDir "pg_restore-list.txt"
$metaFile = Join-Path $runDir "backup-metadata.txt"

@"
Created: $(Get-Date -Format o)
Host: $hostName
Port: $port
Database: $database
Username: $username
Format: PostgreSQL custom archive
Password: entered interactively; never stored by this script
"@ | Set-Content -LiteralPath $metaFile -Encoding UTF8

Write-Host "Target: ${hostName}:$port/$database"
Write-Host "Output: $dumpFile"
Write-Host "pg_dump akan meminta password langsung di terminal. Jangan menyalinnya ke chat atau file."

& $pgDump `
    --host=$hostName `
    --port=$port `
    --username=$username `
    --dbname=$database `
    --format=custom `
    --file=$dumpFile `
    --no-owner `
    --no-acl `
    --password

if ($LASTEXITCODE -ne 0) {
    throw "pg_dump gagal dengan exit code $LASTEXITCODE"
}

& $pgRestore --list $dumpFile | Set-Content -LiteralPath $listFile -Encoding UTF8
if ($LASTEXITCODE -ne 0) {
    throw "pg_restore --list gagal dengan exit code $LASTEXITCODE"
}

$hash = Get-FileHash -Algorithm SHA256 -LiteralPath $dumpFile
$size = (Get-Item -LiteralPath $dumpFile).Length
Add-Content -LiteralPath $metaFile -Value "Archive bytes: $size"
Add-Content -LiteralPath $metaFile -Value "Archive SHA-256: $($hash.Hash)"

Write-Host "Backup berhasil dibuat dan archive dapat dibaca oleh pg_restore."
Write-Host "Archive bytes: $size"
Write-Host "Archive SHA-256: $($hash.Hash)"
Write-Host "Metadata: $metaFile"
