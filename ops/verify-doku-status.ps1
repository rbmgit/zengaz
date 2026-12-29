[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$InvoiceNumber,
    [ValidateSet("production", "sandbox")][string]$Environment = "production"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ($InvoiceNumber -notmatch '^[A-Za-z0-9_-]{1,64}$') {
    throw "InvoiceNumber format is invalid; use the exact DOKU invoice or Request-Id without normalization."
}

if ($Environment -eq "production") {
    $client = [Environment]::GetEnvironmentVariable("DOKU_CLIENT_ID")
    $secret = [Environment]::GetEnvironmentVariable("DOKU_SECRET_KEY")
    $baseUrl = "https://api.doku.com"
}
else {
    $client = [Environment]::GetEnvironmentVariable("DOKU_SANDBOX_CLIENT_ID")
    $secret = [Environment]::GetEnvironmentVariable("DOKU_SANDBOX_SECRET_KEY")
    $baseUrl = "https://api-sandbox.doku.com"
}
if ([string]::IsNullOrWhiteSpace($client) -or [string]::IsNullOrWhiteSpace($secret)) {
    throw "Required DOKU credential environment variables are absent. Enter them locally or use the approved secret manager; never put them in chat or command arguments."
}

$requestId = [guid]::NewGuid().ToString()
$timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'")
$target = "/orders/v1/status/$InvoiceNumber"
$component = "Client-Id:$client`nRequest-Id:$requestId`nRequest-Timestamp:$timestamp`nRequest-Target:$target"
$hmac = [System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($secret))
$signature = "HMACSHA256=" + [Convert]::ToBase64String($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($component)))

$headers = @{
    "Client-Id" = $client
    "Request-Id" = $requestId
    "Request-Timestamp" = $timestamp
    "Signature" = $signature
}

try {
    $response = Invoke-RestMethod -Method Get -Uri ($baseUrl + $target) -Headers $headers -ErrorAction Stop
}
catch {
    $status = $null
    if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
    if ($null -eq $status) { $status = "transport-error" }
    throw "DOKU status request failed with $status. Response body was not printed."
}

$root = if ($response.response) { $response.response } else { $response }
$order = $root.order
$transaction = $root.transaction
Write-Host "DOKU $Environment status endpoint: HTTP 2xx"
Write-Host "Invoice returned: $($order.invoice_number)"
Write-Host "Transaction status: $($transaction.status)"
Write-Host "No create, capture, payment, refund, or other mutating operation was sent."
