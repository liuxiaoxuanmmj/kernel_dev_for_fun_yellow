# Task Dispatch Module Frontend API Test Script

$ErrorActionPreference = "Stop"

$API_BASE_URL = "http://localhost:3000"
$TEST_USERNAME = "testuser"
$TEST_PASSWORD = "test123456"

function Print-Header {
    param([string]$title)
    Write-Host "=========================================" -ForegroundColor Cyan
    Write-Host $title -ForegroundColor Cyan
    Write-Host "=========================================" -ForegroundColor Cyan
    Write-Host ""
}

function Print-Step {
    param([int]$step, [string]$description)
    Write-Host "Step ${step}: ${description}" -ForegroundColor Yellow
}

function Print-Success {
    param([string]$message)
    Write-Host "[PASS] $message" -ForegroundColor Green
}

function Print-Failure {
    param([string]$message)
    Write-Host "[FAIL] $message" -ForegroundColor Red
}

function Invoke-ApiRequest {
    param(
        [string]$Method,
        [string]$Endpoint,
        [string]$Token = "",
        [hashtable]$Data = $null
    )
    
    $headers = @{}
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }
    
    $body = $null
    if ($Data) {
        $body = $Data | ConvertTo-Json -Depth 10
    }
    
    try {
        if ($Method -eq "GET") {
            $response = Invoke-RestMethod -Uri "$API_BASE_URL$Endpoint" -Method Get -Headers $headers
        } elseif ($Method -eq "POST") {
            $response = Invoke-RestMethod -Uri "$API_BASE_URL$Endpoint" -Method Post -Headers $headers -Body $body -ContentType "application/json"
        }
        return @{
            Success = $true
            Data = $response
            StatusCode = 200
        }
    } catch {
        return @{
            Success = $false
            Error = $_.Exception.Message
            StatusCode = $_.Exception.Response.StatusCode.value__
        }
    }
}

Print-Header "Task Dispatch Module Frontend API Test"
Write-Host "Test User: $TEST_USERNAME"
Write-Host ""

$tests = @(
    @{Name = "Get Local Devices"; Endpoint = "/api/dispatcher/devices/local"; Method = "POST"},
    @{Name = "Get Remote Devices"; Endpoint = "/api/dispatcher/forwarder"; Method = "GET"},
    @{Name = "Get Test Case Prefixes"; Endpoint = "/api/dispatcher/testcases/prefixes"; Method = "GET"},
    @{Name = "Get Test Case Suites"; Endpoint = "/api/dispatcher/testcases/suites?prefix=hm-test"; Method = "GET"},
    @{Name = "Get Tasks List"; Endpoint = "/api/dispatcher/tasks"; Method = "GET"}
)

$passed = 0
$failed = 0

foreach ($test in $tests) {
    Print-Header $test.Name
    
    Print-Step 1 "Login to get Token"
    $loginBody = @{
        username = $TEST_USERNAME
        password = $TEST_PASSWORD
    }
    $loginResult = Invoke-ApiRequest -Method "POST" -Endpoint "/api/auth/login" -Data $loginBody
    
    if ($loginResult.Success) {
        Print-Success "Login successful"
        $token = $loginResult.Data.access_token
    } else {
        Print-Failure "Login failed: $($loginResult.Error)"
        $failed++
        continue
    }
    
    Print-Step 2 "Call API: $($test.Endpoint)"
    $apiResult = Invoke-ApiRequest -Method $test.Method -Endpoint $test.Endpoint -Token $token
    
    if ($apiResult.Success) {
        Print-Success "API call successful (HTTP $($apiResult.StatusCode))"
        Write-Host "Response data:"
        $apiResult.Data | ConvertTo-Json -Depth 10 | Write-Host
        Write-Host ""
        $passed++
    } else {
        Print-Failure "API call failed (HTTP $($apiResult.StatusCode)): $($apiResult.Error)"
        $failed++
    }
    Write-Host ""
}

Print-Header "Test Summary"
Write-Host "Total tests: $($tests.Count)" -ForegroundColor Cyan
Write-Host "Passed: $passed" -ForegroundColor Green
Write-Host "Failed: $failed" -ForegroundColor Red

if ($failed -eq 0) {
    Write-Host ""
    Write-Host "All tests passed!" -ForegroundColor Green
    exit 0
} else {
    Write-Host ""
    Write-Host "Some tests failed!" -ForegroundColor Red
    exit 1
}
