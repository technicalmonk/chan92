import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Directory for uploaded documents
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
// Directory for storing converted markdown files
const MARKDOWN_DIR = path.join(process.cwd(), 'public', 'markdown');

// Ensure markdown directory exists
if (!fs.existsSync(MARKDOWN_DIR)) {
  fs.mkdirSync(MARKDOWN_DIR, { recursive: true });
}

/**
 * Get file path in uploads directory
 */
function getUploadFilePath(fileName: string): string {
  return path.join(UPLOAD_DIR, fileName);
}

/**
 * Get markdown file path for storing converted content
 */
function getMarkdownFilePath(documentId: string): string {
  return path.join(MARKDOWN_DIR, `${documentId}.md`);
}

/**
 * Check if a markdown file already exists for this document
 */
function markdownExists(documentId: string): boolean {
  const mdPath = getMarkdownFilePath(documentId);
  return fs.existsSync(mdPath);
}

/**
 * Read stored markdown file
 */
function readMarkdownFile(documentId: string): string {
  const mdPath = getMarkdownFilePath(documentId);
  return fs.readFileSync(mdPath, 'utf-8');
}

/**
 * Save markdown content to file
 */
function saveMarkdownFile(documentId: string, content: string): void {
  const mdPath = getMarkdownFilePath(documentId);
  fs.writeFileSync(mdPath, content, 'utf-8');
  console.log(`Saved markdown file to: ${mdPath}`);
}

/**
 * Convert document to Markdown using Microsoft's MarkItDown tool
 * @see https://github.com/microsoft/markitdown
 */
async function convertToMarkdown(filePath: string, outputPath: string): Promise<string> {
  try {
    // Escape paths for Windows
    const escapedInputPath = filePath.replace(/\\/g, '\\\\');
    const escapedOutputPath = outputPath.replace(/\\/g, '\\\\');
    
    console.log('Converting document to Markdown using MarkItDown:', escapedInputPath);
    console.log('Saving output to:', escapedOutputPath);
    
    // Run MarkItDown as a process to convert the document and save to file
    const { stderr } = await execAsync(`markitdown "${escapedInputPath}" -o "${escapedOutputPath}"`, { 
      maxBuffer: 10 * 1024 * 1024 // 10MB buffer for large documents
    });

    if (stderr && stderr.trim()) {
      console.error('MarkItDown stderr output:', stderr);
    }

    // Read the saved markdown file
    if (fs.existsSync(outputPath)) {
      const content = fs.readFileSync(outputPath, 'utf-8');
      
      if (!content || content.trim() === '') {
        console.error('Empty content in saved MarkItDown output file');
        throw new Error('Empty output from MarkItDown');
      }
      
      console.log('MarkItDown conversion successful, content length:', content.length);
      return content;
    } else {
      console.error('MarkItDown output file not found');
      throw new Error('MarkItDown output file not found');
    }
  } catch (error) {
    console.error('Error converting document to Markdown:', error);
    
    // Provide helpful error message
    if (error instanceof Error) {
      if (error.message.includes('maxBuffer exceeded')) {
        console.warn('Document is too large for conversion. Falling back to simple extraction.');
      } else if (error.message.includes('command not found')) {
        console.error('MarkItDown not found in PATH. Make sure it is installed correctly.');
      }
    }
    
    throw error; // Let the caller handle the fallback
  }
}

/**
 * Enhanced text extraction fallback using pdfjs
 */
async function extractTextFromPdf(filePath: string): Promise<string> {
  try {
    console.log('Using fallback text extraction for:', filePath);
    
    // Use a more direct approach to extract text with better error handling
    const { stdout, stderr } = await execAsync(`node -e "
      try {
        const fs = require('fs');
        const pdfjs = require('pdfjs-dist/legacy/build/pdf.js');
        
        // Set the worker path to fetch from the pdfjs-dist package
        const pdfjsWorker = require('pdfjs-dist/legacy/build/pdf.worker.js');
        if (typeof window === 'undefined') {
          pdfjs.GlobalWorkerOptions.workerPort = new pdfjsWorker.WorkerMessageHandler();
        }
        
        const filePath = '${filePath.replace(/\\/g, '\\\\')}';
        
        if (!fs.existsSync(filePath)) {
          console.log('# Error: File not found');
          process.exit(1);
        }
        
        // Get file name for the title
        const fileName = require('path').basename(filePath);
        
        // Read the PDF file as a buffer
        const data = fs.readFileSync(filePath);
        
        // Load document with explicit parameters
        pdfjs.getDocument({
          data: new Uint8Array(data),
          disableFontFace: true,
          cMapUrl: undefined,
          cMapPacked: true
        }).promise.then(async (pdf) => {
          try {
            // Build markdown content
            let markdown = '# ' + fileName + '\\n\\n';
            
            // Process each page
            for (let i = 1; i <= Math.min(pdf.numPages, 50); i++) {
              try {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                const textItems = content.items || [];
                
                // Extract text from the page
                if (textItems.length > 0) {
                  let pageText = '';
                  let lastY = null;
                  
                  for (const item of textItems) {
                    // Check if this is a new line based on Y position
                    if (lastY !== null && Math.abs(lastY - item.transform[5]) > 5) {
                      pageText += '\\n';
                    }
                    
                    // Add the text
                    if (item.str) {
                      pageText += item.str;
                    }
                    
                    // Save the Y position for next comparison
                    lastY = item.transform[5];
                  }
                  
                  markdown += '## Page ' + i + '\\n\\n' + pageText + '\\n\\n';
                }
              } catch (pageError) {
                markdown += '## Page ' + i + '\\n\\n*Error extracting text from this page*\\n\\n';
                console.error('Error processing page ' + i + ':', pageError);
              }
            }
            
            // If we processed all pages, add a note
            if (pdf.numPages > 50) {
              markdown += '\\n\\n*Note: This document contains ' + pdf.numPages + ' pages, but only the first 50 were processed.*';
            }
            
            // Output the markdown
            console.log(markdown);
            process.exit(0);
          } catch (error) {
            console.error('Error extracting text:', error);
            console.log('# Error\\n\\nFailed to extract text from the document: ' + error.message);
            process.exit(1);
          }
        }).catch((error) => {
          console.error('PDF loading error:', error);
          console.log('# Error\\n\\nFailed to load PDF document: ' + error.message);
          process.exit(1);
        });
      } catch (error) {
        console.error('General error:', error);
        console.log('# Error\\n\\nAn unexpected error occurred: ' + error.message);
        process.exit(1);
      }
    "`);
    
    if (stderr && stderr.trim()) {
      console.error('Error in fallback extraction:', stderr);
    }
    
    if (stdout && stdout.trim()) {
      // Log a preview of the extracted content
      const preview = stdout.length > 100 ? `${stdout.substring(0, 100)}...` : stdout;
      console.log('Successfully extracted content (preview):', preview);
      return stdout;
    }
    
    // Return a simple fallback if everything fails
    const fileName = path.basename(filePath);
    return `# ${fileName}\n\nThis document couldn't be processed automatically.\n\nThe file might be encrypted, damaged, or in a format that's not supported by the text extraction tools.\n\nYou can still use the AI to analyze this document by describing its contents.`;
  } catch (error) {
    console.error('Error in fallback text extraction:', error);
    return `# Error\n\nFailed to extract text from the document. Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

/**
 * Try MarkItDown Python conversion as a second option
 */
async function tryMarkItDownPython(filePath: string, outputPath: string): Promise<string> {
  try {
    console.log('Trying MarkItDown Python API for:', filePath);
    console.log('Saving output to:', outputPath);
    
    // Use Python script to run MarkItDown and save output
    const { stdout, stderr } = await execAsync(`python -c "
try:
    from markitdown import MarkItDown
    import sys
    
    md = MarkItDown(enable_plugins=False)
    result = md.convert('${filePath.replace(/\\/g, '\\\\')}')
    
    # Save the output to a file
    with open('${outputPath.replace(/\\/g, '\\\\')}', 'w', encoding='utf-8') as f:
        f.write(result.text_content)
    
    print(result.text_content)
except Exception as e:
    print(f'Error using MarkItDown Python API: {str(e)}', file=sys.stderr)
    sys.exit(1)
"`, { maxBuffer: 10 * 1024 * 1024 });

    if (stderr && stderr.trim()) {
      console.error('Error in MarkItDown Python API:', stderr);
    }
    
    // Check if the file was saved successfully
    if (fs.existsSync(outputPath)) {
      const content = fs.readFileSync(outputPath, 'utf-8');
      
      if (!content || content.trim() === '') {
        console.error('Empty content in saved MarkItDown output file');
        throw new Error('Empty output from MarkItDown Python API');
      }
      
      console.log('MarkItDown Python API successful, content length:', content.length);
      return content;
    } else {
      // Try to use stdout if the file wasn't saved
      if (stdout && stdout.trim()) {
        console.log('Using stdout from MarkItDown Python API, content length:', stdout.length);
        // Save the stdout content to the file
        fs.writeFileSync(outputPath, stdout, 'utf-8');
        return stdout;
      }
      
      throw new Error('MarkItDown Python API output file not found');
    }
  } catch (error) {
    console.error('Error in MarkItDown Python extraction:', error);
    throw error;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentId } = body;

    if (!documentId) {
      return NextResponse.json({ error: 'Document ID is required' }, { status: 400 });
    }

    // Get the file path
    const filePath = getUploadFilePath(documentId);
    const mdFilePath = getMarkdownFilePath(documentId);

    console.log('Processing document conversion for ID:', documentId);
    console.log('Source file path:', filePath);
    console.log('Target markdown path:', mdFilePath);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error('Document not found:', filePath);
      return NextResponse.json({
        error: 'Document not found',
        details: `File does not exist at path: ${filePath}`
      }, { status: 404 });
    }

    // Get file extension to determine conversion method
    const fileExtension = path.extname(documentId).toLowerCase();
    console.log('File extension:', fileExtension);

    // Check if markdown already exists for this document
    if (markdownExists(documentId)) {
      console.log('Markdown already exists for this document, using cached version');
      const cachedMarkdown = readMarkdownFile(documentId);
      return NextResponse.json({
        markdown: cachedMarkdown,
        cached: true
      });
    }

    // Try converting to markdown using different methods
    let markdown = '';
    let conversionMethod = 'unknown';
    const errors: string[] = [];

    // Method 1: Try MarkItDown CLI
    try {
      console.log('Method 1: Attempting MarkItDown CLI conversion');
      markdown = await convertToMarkdown(filePath, mdFilePath);
      conversionMethod = 'markitdown-cli';
      console.log('MarkItDown CLI conversion successful');
    } catch (conversionError) {
      const errorMsg = conversionError instanceof Error ? conversionError.message : 'Unknown error';
      console.error('MarkItDown CLI conversion failed:', errorMsg);
      errors.push(`MarkItDown CLI: ${errorMsg}`);

      // Method 2: Try MarkItDown Python API
      try {
        console.log('Method 2: Falling back to MarkItDown Python API');
        markdown = await tryMarkItDownPython(filePath, mdFilePath);
        conversionMethod = 'markitdown-python';
        console.log('MarkItDown Python API successful');
      } catch (pythonError) {
        const pythonErrorMsg = pythonError instanceof Error ? pythonError.message : 'Unknown error';
        console.error('MarkItDown Python API failed:', pythonErrorMsg);
        errors.push(`MarkItDown Python: ${pythonErrorMsg}`);

        // Method 3: Fallback to PDF.js (only for PDFs)
        if (fileExtension === '.pdf') {
          console.log('Method 3: Falling back to PDF.js text extraction');
          try {
            markdown = await extractTextFromPdf(filePath);
            conversionMethod = 'pdfjs-fallback';
            console.log('PDF.js fallback extraction successful');

            // Save the fallback extraction result
            saveMarkdownFile(documentId, markdown);
          } catch (pdfError) {
            const pdfErrorMsg = pdfError instanceof Error ? pdfError.message : 'Unknown error';
            console.error('PDF.js fallback failed:', pdfErrorMsg);
            errors.push(`PDF.js: ${pdfErrorMsg}`);
          }
        } else {
          // EPUB/MOBI without MarkItDown available
          console.error(`No fallback method available for ${fileExtension} files`);
          errors.push(`No conversion method available for ${fileExtension} files without MarkItDown`);

          return NextResponse.json({
            error: 'Conversion failed',
            details: `EPUB/MOBI files require MarkItDown to be installed. Please install it with: pip install markitdown`,
            fileType: fileExtension,
            attemptedMethods: errors
          }, { status: 500 });
        }
      }
    }

    // Validate markdown content
    if (!markdown || markdown.trim() === '') {
      console.error('Failed to extract content from document');
      return NextResponse.json({
        error: 'Failed to extract content from document',
        details: 'All conversion methods produced empty content',
        attemptedMethods: errors,
        markdown: `# Conversion Failed\n\nCould not extract content from the provided document.\n\n## Attempted Methods:\n${errors.map(e => `- ${e}`).join('\n')}`
      }, { status: 500 });
    }

    // Check if conversion produced meaningful content
    if (markdown.includes('# Error')) {
      console.warn('Conversion produced error content');
      return NextResponse.json({
        error: 'Conversion produced errors',
        markdown,
        conversionMethod,
        warnings: errors
      }, { status: 200 }); // Still return 200 since we have some content
    }

    console.log(`Conversion successful using ${conversionMethod}, content length: ${markdown.length}`);

    // Update metadata with conversion status
    try {
      const metadataPath = path.join(UPLOAD_DIR, `${documentId}.metadata.json`);
      if (fs.existsSync(metadataPath)) {
        const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
        metadata.conversionStatus = 'completed';
        metadata.conversionMethod = conversionMethod;
        metadata.convertedAt = new Date().toISOString();
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
        console.log('Updated metadata with conversion status');
      }
    } catch (metaError) {
      console.warn('Failed to update metadata with conversion status:', metaError);
    }

    return NextResponse.json({
      markdown,
      conversionMethod,
      cached: false
    });
  } catch (error) {
    console.error('Unexpected error processing document:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;

    return NextResponse.json({
      error: 'Failed to process document',
      details: errorMessage,
      stack: process.env.NODE_ENV === 'development' ? errorStack : undefined,
      markdown: `# Error\n\nAn unexpected error occurred while processing the document.\n\nError: ${errorMessage}`
    }, { status: 500 });
  }
} 