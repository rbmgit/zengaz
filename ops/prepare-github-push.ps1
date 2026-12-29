[CmdletBinding()]
param(
    [string]$RemoteUrl,
    [switch]$ConfigureRemote
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$expectedBranch = "integration/zengaz-v6-doku"
$requiredCheckpoint = "fa69da121fcd042b709aeed773ba3d70609de1a3"

function GitText([string[]]$GitArgs) {
    $value = & git @GitArgs 2>&1
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) { throw "git $($GitArgs -join ' ') gagal dengan exit code $exitCode" }
    return (($value | Out-String).Trim())
}

$branch = GitText @("branch", "--show-current")
if ($branch -ne $expectedBranch) { throw "Branch tidak sesuai: $branch" }
if ($branch -in @("main", "master")) { throw "Push ke main/master ditolak oleh script." }

$head = GitText @("rev-parse", "HEAD")
$ancestorCheck = & git merge-base --is-ancestor $requiredCheckpoint HEAD
$ancestorExit = $LASTEXITCODE
if ($ancestorExit -ne 0) { throw "Required checkpoint $requiredCheckpoint bukan ancestor dari HEAD $head" }
if ((GitText @("status", "--porcelain"))) { throw "Working tree tidak bersih; commit atau simpan perubahan terlebih dahulu." }

if ($ConfigureRemote) {
    if ([string]::IsNullOrWhiteSpace($RemoteUrl)) { throw "-RemoteUrl wajib diisi bersama -ConfigureRemote." }
    if ($RemoteUrl -match "^(file:|[A-Za-z]:[\\/]|[\\/]{1,2})") {
        throw "RemoteUrl harus URL GitHub HTTPS/SSH, bukan path lokal."
    }
    & git remote set-url origin $RemoteUrl
    if ($LASTEXITCODE -ne 0) { throw "Gagal mengubah origin." }
}

$origin = GitText @("remote", "get-url", "origin")
if ($origin -match "^(file:|[A-Za-z]:[\\/]|[\\/]{1,2})") {
    throw "origin masih menunjuk ke path lokal: $origin. Berikan URL GitHub yang tepat; script tidak menebak URL repository."
}
if ($origin -notmatch "github\.com[:/]") {
    throw "origin bukan URL GitHub yang terdeteksi: $origin"
}

$tracked = (& git ls-files)
$secretPatterns = @(
    '(?m)^[ \t]*(DOKU_SECRET_KEY|DOKU_CLIENT_ID|DOKU_SANDBOX_SECRET_KEY|DOKU_SANDBOX_CLIENT_ID|SUPABASE_SERVICE_ROLE_KEY|TURNSTILE_SECRET_KEY|JOB_TOKEN)[ \t]*=[ \t]*\S[^\r\n]*$',
    '-----BEGIN (RSA|OPENSSH|EC|PRIVATE) KEY-----',
    'AKIA[0-9A-Z]{16}'
)
$findings = @()
foreach ($path in $tracked) {
    if ($path -match '(^|/)(node_modules|dist|build|\.git)(/|$)') { continue }
    try { $text = Get-Content -Raw -LiteralPath $path -ErrorAction Stop } catch { continue }
    foreach ($pattern in $secretPatterns) {
        if ($text -match $pattern) { $findings += $path; break }
    }
}
if ($findings.Count -gt 0) {
    throw "Potential secret content found in tracked files: $($findings -join ', ')"
}

Write-Host "READY: branch=$branch"
Write-Host "HEAD=$head"
Write-Host "Checkpoint ancestor=$requiredCheckpoint"
Write-Host "origin=$origin"
Write-Host "Secret scan: no non-empty credential patterns found in tracked files."
Write-Host "No push was performed. After owner confirmation, run:"
Write-Host "git push --set-upstream origin $branch"
