#!/usr/bin/env node

/**
 * Diagnostic script to check MarkItDown installation and configuration
 * Run with: node scripts/check-markitdown.js
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const fs = require('fs');

const execAsync = promisify(exec);

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✓ ${message}`, 'green');
}

function logError(message) {
  log(`✗ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠ ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ ${message}`, 'blue');
}

async function checkMarkItDownCLI() {
  log('\n' + '='.repeat(60), 'bold');
  log('Checking MarkItDown CLI Installation', 'bold');
  log('='.repeat(60), 'bold');

  try {
    const { stdout, stderr } = await execAsync('markitdown --version');

    if (stdout || stderr) {
      logSuccess('MarkItDown CLI is installed');
      if (stdout) logInfo(`Version info: ${stdout.trim()}`);
      return true;
    }
  } catch (error) {
    logError('MarkItDown CLI is not installed or not in PATH');
    logWarning('Install with: pip install markitdown');
    return false;
  }
}

async function checkMarkItDownPython() {
  log('\n' + '='.repeat(60), 'bold');
  log('Checking MarkItDown Python API', 'bold');
  log('='.repeat(60), 'bold');

  try {
    const { stdout, stderr } = await execAsync(`python -c "import markitdown; print(markitdown.__version__)"`);

    if (stdout && stdout.trim()) {
      logSuccess('MarkItDown Python API is available');
      logInfo(`Version: ${stdout.trim()}`);
      return true;
    }
  } catch (error) {
    logError('MarkItDown Python API is not available');
    logWarning('Install with: pip install markitdown');
    return false;
  }
}

async function checkPythonInstallation() {
  log('\n' + '='.repeat(60), 'bold');
  log('Checking Python Installation', 'bold');
  log('='.repeat(60), 'bold');

  try {
    const { stdout } = await execAsync('python --version');

    if (stdout && stdout.trim()) {
      logSuccess('Python is installed');
      logInfo(`Version: ${stdout.trim()}`);
      return true;
    }
  } catch (error) {
    logError('Python is not installed or not in PATH');
    logWarning('Install Python from: https://www.python.org/downloads/');
    return false;
  }
}

async function checkPdfJsInstallation() {
  log('\n' + '='.repeat(60), 'bold');
  log('Checking PDF.js Installation (Fallback)', 'bold');
  log('='.repeat(60), 'bold');

  try {
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

    const hasPdfJs = packageJson.dependencies && packageJson.dependencies['pdfjs-dist'];

    if (hasPdfJs) {
      logSuccess('PDF.js is installed');
      logInfo(`Version: ${packageJson.dependencies['pdfjs-dist']}`);
      return true;
    } else {
      logError('PDF.js is not installed');
      logWarning('Install with: npm install pdfjs-dist');
      return false;
    }
  } catch (error) {
    logError('Could not check PDF.js installation');
    return false;
  }
}

async function checkDirectories() {
  log('\n' + '='.repeat(60), 'bold');
  log('Checking Required Directories', 'bold');
  log('='.repeat(60), 'bold');

  const directories = [
    path.join(process.cwd(), 'public', 'uploads'),
    path.join(process.cwd(), 'public', 'markdown')
  ];

  for (const dir of directories) {
    if (fs.existsSync(dir)) {
      logSuccess(`Directory exists: ${dir}`);
    } else {
      logWarning(`Directory missing: ${dir}`);
      logInfo('It will be created automatically when needed');
    }
  }
}

async function testConversion() {
  log('\n' + '='.repeat(60), 'bold');
  log('Testing Document Conversion', 'bold');
  log('='.repeat(60), 'bold');

  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');

  if (!fs.existsSync(uploadsDir)) {
    logWarning('No uploads directory found - skipping conversion test');
    return;
  }

  const files = fs.readdirSync(uploadsDir).filter(f => !f.endsWith('.metadata.json'));

  if (files.length === 0) {
    logInfo('No documents found in uploads directory');
    logInfo('Upload a document to test conversion');
    return;
  }

  logInfo(`Found ${files.length} document(s) in uploads directory`);

  for (const file of files.slice(0, 3)) { // Test only first 3 files
    const markdownFile = path.join(process.cwd(), 'public', 'markdown', `${file}.md`);
    const hasMarkdown = fs.existsSync(markdownFile);

    if (hasMarkdown) {
      logSuccess(`${file} - Markdown conversion available`);
    } else {
      logWarning(`${file} - No markdown conversion yet`);
    }
  }
}

async function runDiagnostics() {
  log('\n' + '='.repeat(60), 'bold');
  log('Chan92 Document Conversion Diagnostics', 'bold');
  log('='.repeat(60) + '\n', 'bold');

  const results = {
    python: await checkPythonInstallation(),
    markitdownCLI: await checkMarkItDownCLI(),
    markitdownPython: await checkMarkItDownPython(),
    pdfjs: await checkPdfJsInstallation()
  };

  await checkDirectories();
  await testConversion();

  // Summary
  log('\n' + '='.repeat(60), 'bold');
  log('Summary', 'bold');
  log('='.repeat(60), 'bold');

  if (results.markitdownCLI || results.markitdownPython) {
    logSuccess('MarkItDown is available - Full format support (PDF, EPUB, MOBI)');
  } else if (results.pdfjs) {
    logWarning('Only PDF.js fallback available - Limited to PDF files');
    logInfo('Install MarkItDown for EPUB/MOBI support: pip install markitdown');
  } else {
    logError('No conversion methods available');
    logWarning('Install at least one of:');
    logWarning('  1. pip install markitdown (recommended)');
    logWarning('  2. npm install pdfjs-dist (PDF-only fallback)');
  }

  log('\n' + '='.repeat(60) + '\n', 'bold');
}

// Run diagnostics
runDiagnostics().catch(error => {
  logError(`Diagnostic script failed: ${error.message}`);
  process.exit(1);
});
