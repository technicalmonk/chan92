# Chan92 Document Conversion Diagnostics
# PowerShell version for Windows users
# Run with: .\scripts\check-markitdown.ps1

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Chan92 Document Conversion Diagnostics" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

function Test-PythonInstallation {
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Checking Python Installation" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    try {
        $pythonVersion = python --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Python is installed" -ForegroundColor Green
            Write-Host "ℹ Version: $pythonVersion" -ForegroundColor Blue
            return $true
        }
    } catch {
        Write-Host "✗ Python is not installed or not in PATH" -ForegroundColor Red
        Write-Host "⚠ Install Python from: https://www.python.org/downloads/" -ForegroundColor Yellow
        return $false
    }
}

function Test-MarkItDownCLI {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Checking MarkItDown CLI Installation" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    try {
        $output = markitdown --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ MarkItDown CLI is installed" -ForegroundColor Green
            Write-Host "ℹ Version info: $output" -ForegroundColor Blue
            return $true
        }
    } catch {
        Write-Host "✗ MarkItDown CLI is not installed or not in PATH" -ForegroundColor Red
        Write-Host "⚠ Install with: pip install markitdown" -ForegroundColor Yellow
        return $false
    }
}

function Test-MarkItDownPython {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Checking MarkItDown Python API" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    try {
        $version = python -c "import markitdown; print(markitdown.__version__)" 2>&1
        if ($LASTEXITCODE -eq 0 -and $version -ne $null) {
            Write-Host "✓ MarkItDown Python API is available" -ForegroundColor Green
            Write-Host "ℹ Version: $version" -ForegroundColor Blue
            return $true
        }
    } catch {
        Write-Host "✗ MarkItDown Python API is not available" -ForegroundColor Red
        Write-Host "⚠ Install with: pip install markitdown" -ForegroundColor Yellow
        return $false
    }
}

function Test-PdfJsInstallation {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Checking PDF.js Installation (Fallback)" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    try {
        $packageJsonPath = Join-Path $PSScriptRoot "..\package.json"
        if (Test-Path $packageJsonPath) {
            $packageJson = Get-Content $packageJsonPath | ConvertFrom-Json

            if ($packageJson.dependencies.'pdfjs-dist') {
                Write-Host "✓ PDF.js is installed" -ForegroundColor Green
                Write-Host "ℹ Version: $($packageJson.dependencies.'pdfjs-dist')" -ForegroundColor Blue
                return $true
            } else {
                Write-Host "✗ PDF.js is not installed" -ForegroundColor Red
                Write-Host "⚠ Install with: npm install pdfjs-dist" -ForegroundColor Yellow
                return $false
            }
        } else {
            Write-Host "✗ Could not find package.json" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host "✗ Could not check PDF.js installation" -ForegroundColor Red
        Write-Host "Error: $_" -ForegroundColor Red
        return $false
    }
}

function Test-RequiredDirectories {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Checking Required Directories" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    $directories = @(
        (Join-Path $PSScriptRoot "..\public\uploads"),
        (Join-Path $PSScriptRoot "..\public\markdown")
    )

    foreach ($dir in $directories) {
        if (Test-Path $dir) {
            Write-Host "✓ Directory exists: $dir" -ForegroundColor Green
        } else {
            Write-Host "⚠ Directory missing: $dir" -ForegroundColor Yellow
            Write-Host "ℹ It will be created automatically when needed" -ForegroundColor Blue
        }
    }
}

function Test-DocumentConversion {
    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Cyan
    Write-Host "Testing Document Conversion" -ForegroundColor Cyan
    Write-Host "============================================================" -ForegroundColor Cyan

    $uploadsDir = Join-Path $PSScriptRoot "..\public\uploads"

    if (-not (Test-Path $uploadsDir)) {
        Write-Host "⚠ No uploads directory found - skipping conversion test" -ForegroundColor Yellow
        return
    }

    $files = Get-ChildItem $uploadsDir -File | Where-Object { $_.Name -notlike "*.metadata.json" }

    if ($files.Count -eq 0) {
        Write-Host "ℹ No documents found in uploads directory" -ForegroundColor Blue
        Write-Host "ℹ Upload a document to test conversion" -ForegroundColor Blue
        return
    }

    Write-Host "ℹ Found $($files.Count) document(s) in uploads directory" -ForegroundColor Blue

    $markdownDir = Join-Path $PSScriptRoot "..\public\markdown"

    foreach ($file in $files | Select-Object -First 3) {
        $markdownFile = Join-Path $markdownDir "$($file.Name).md"

        if (Test-Path $markdownFile) {
            Write-Host "✓ $($file.Name) - Markdown conversion available" -ForegroundColor Green
        } else {
            Write-Host "⚠ $($file.Name) - No markdown conversion yet" -ForegroundColor Yellow
        }
    }
}

# Run all checks
$results = @{
    Python = Test-PythonInstallation
    MarkItDownCLI = Test-MarkItDownCLI
    MarkItDownPython = Test-MarkItDownPython
    PdfJs = Test-PdfJsInstallation
}

Test-RequiredDirectories
Test-DocumentConversion

# Summary
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

if ($results.MarkItDownCLI -or $results.MarkItDownPython) {
    Write-Host "✓ MarkItDown is available - Full format support (PDF, EPUB, MOBI)" -ForegroundColor Green
} elseif ($results.PdfJs) {
    Write-Host "⚠ Only PDF.js fallback available - Limited to PDF files" -ForegroundColor Yellow
    Write-Host "ℹ Install MarkItDown for EPUB/MOBI support: pip install markitdown" -ForegroundColor Blue
} else {
    Write-Host "✗ No conversion methods available" -ForegroundColor Red
    Write-Host "⚠ Install at least one of:" -ForegroundColor Yellow
    Write-Host "  1. pip install markitdown (recommended)" -ForegroundColor Yellow
    Write-Host "  2. npm install pdfjs-dist (PDF-only fallback)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
