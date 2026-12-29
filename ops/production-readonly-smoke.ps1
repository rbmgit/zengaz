[CmdletBinding()]
param(
    [string]$BaseUrl = "https://zengaz.id",
    [switch]$Execute
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
if ($BaseUrl.TrimEnd('/') -ne "https://zengaz.id") { throw "This restricted smoke script only targets the approved production hostname." }

if (-not $Execute) {
    Write-Host "DRY PLAN ONLY - no production request was sent."
    Write-Host "The -Execute path performs GET /, GET /checkout/, GET /pesanan/, and a malformed POST /api/trade/order."
    Write-Host "The malformed order request must return HTTP 503 while public payments remain disabled."
    exit 0
}

function RequestStatus([string]$Method, [string]$Uri, [hashtable]$Headers, [string]$Body) {
    try {
        $requestArgs = @{
            Method = $Method
            Uri = $Uri
            Headers = $Headers
            ErrorAction = "Stop"
        }
        if ($null -ne $Body) {
            $requestArgs.ContentType = "application/json"
            $requestArgs.Body = $Body
        }
        $response = Invoke-WebRequest @requestArgs
        return [pscustomobject]@{ Status = [int]$response.StatusCode }
    }
    catch {
        if ($_.Exception.Response) {
            return [pscustomobject]@{ Status = [int]$_.Exception.Response.StatusCode }
        }
        throw
    }
}

foreach ($path in @("/", "/checkout/", "/pesanan/")) {
    $result = RequestStatus "GET" ($BaseUrl.TrimEnd('/') + $path) @{} $null
    if ($result.Status -ne 200) { throw "GET $path returned HTTP $($result.Status); expected 200." }
    Write-Host "PASS GET $path HTTP 200"
}

$origin = $BaseUrl.TrimEnd('/')
$result = RequestStatus "POST" ($origin + "/api/trade/order") @{ Origin = $origin } "{}"
if ($result.Status -ne 503) {
    throw "Public order endpoint returned HTTP $($result.Status), not the expected 503 fail-closed response. Stop before any payment test."
}
Write-Host "PASS POST /api/trade/order returned HTTP 503 with an empty malformed body."
Write-Host "No real checkout, payment creation, capture, refund, or inventory mutation was attempted."
