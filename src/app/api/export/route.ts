import { NextRequest, NextResponse } from 'next/server';

/**
 * API route to export content in various formats
 * @route POST /api/export
 */
export async function POST(request: NextRequest) {
  try {
    const { content, format, filename = 'export' } = await request.json();
    
    if (!content) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      );
    }
    
    if (!format || !['text', 'markdown', 'html'].includes(format)) {
      return NextResponse.json(
        { error: 'Valid format (text, markdown, or html) is required' },
        { status: 400 }
      );
    }
    
    // Process content based on format
    let processedContent = content;
    let contentType = 'text/plain';
    let fileExtension = 'txt';
    
    switch (format) {
      case 'html':
        // Convert markdown to HTML
        processedContent = convertMarkdownToHtml(content);
        contentType = 'text/html';
        fileExtension = 'html';
        break;
      case 'markdown':
        contentType = 'text/markdown';
        fileExtension = 'md';
        break;
      case 'text':
        // Strip markdown formatting
        processedContent = stripMarkdownFormatting(content);
        contentType = 'text/plain';
        fileExtension = 'txt';
        break;
    }
    
    // Return the content with appropriate headers for download
    return new NextResponse(processedContent, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}.${fileExtension}"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: 'Failed to export content' },
      { status: 500 }
    );
  }
}

/**
 * Helper function to convert markdown to HTML
 */
function convertMarkdownToHtml(markdown: string): string {
  // Simple markdown to HTML conversion for export
  // In a production app, you'd use a markdown parser library
  // This is a simple implementation for common markdown elements
  
  // Replace headings
  let html = markdown
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/^## (.*$)/gm, '<h2>$1</h2>')
    .replace(/^# (.*$)/gm, '<h1>$1</h1>');
  
  // Replace bold and italic
  html = html
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // Replace lists
  html = html
    .replace(/^\s*-\s*(.*$)/gm, '<li>$1</li>')
    .replace(/<\/li>\n<li>/g, '</li>\n<li>');
  
  // Wrap in paragraphs
  html = html
    .replace(/^([^<\n].*)/gm, '<p>$1</p>')
    .replace(/<\/p><p>/g, '</p>\n<p>');
  
  // Add HTML structure
  html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Exported Content</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 1rem; }
    h1, h2, h3 { margin-top: 1.5em; }
    p { margin: 1em 0; }
  </style>
</head>
<body>
${html}
</body>
</html>`;
  
  return html;
}

/**
 * Helper function to strip markdown formatting
 */
function stripMarkdownFormatting(markdown: string): string {
  return markdown
    .replace(/^#+\s+/gm, '') // Remove headings
    .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
    .replace(/\*(.*?)\*/g, '$1') // Remove italic
    .replace(/^\s*-\s*/gm, '- ') // Simplify lists
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)'); // Simplify links
} 