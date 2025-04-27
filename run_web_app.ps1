# PowerShell script to run the Next.js web application

# Check if we're in the correct directory
if (-not (Test-Path "package.json")) {
    Write-Host "This script must be run from the project directory."
    exit 1
}

# Check if dependencies are installed
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing dependencies..."
    npm install
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install dependencies." -ForegroundColor Red
        exit 1
    }
}

# Ensure uploads directory exists
$uploadsDir = Join-Path (Get-Location) "public\uploads"
if (-not (Test-Path $uploadsDir)) {
    New-Item -ItemType Directory -Path $uploadsDir -Force | Out-Null
}

# Ensure posts directory exists
$postsDir = Join-Path (Get-Location) "public\posts"
if (-not (Test-Path $postsDir)) {
    New-Item -ItemType Directory -Path $postsDir -Force | Out-Null
}

# Check if LM Studio is running by attempting to connect to the API
try {
    $response = Invoke-RestMethod -Uri "http://localhost:1234/v1/models" -Method Get -Headers @{
        "Authorization" = "Bearer lm-studio"
    } -ErrorAction Stop -TimeoutSec 5
    
    Write-Host "Connected to LM Studio." -ForegroundColor Green
} catch {
    Write-Host "Could not connect to LM Studio." -ForegroundColor Red
    Write-Host "To use AI features, please:" -ForegroundColor Yellow
    Write-Host "1. Open LM Studio application" -ForegroundColor Yellow
    Write-Host "2. Load a model" -ForegroundColor Yellow
    Write-Host "3. Enable the server on port 1234" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Would you like to continue without LM Studio? (y/n)"
    $response = Read-Host
    if ($response -ne "y") {
        exit 1
    }
}

# Run the Next.js development server
Write-Host "Starting application..." -ForegroundColor Green
Write-Host "Once the server is running, open: http://localhost:3000" -ForegroundColor Cyan
npm run dev 