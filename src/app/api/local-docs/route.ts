import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Directory for uploaded documents
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
// Directory for markdown files
const MARKDOWN_DIR = path.join(process.cwd(), 'public', 'markdown');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Ensure markdown directory exists 
if (!fs.existsSync(MARKDOWN_DIR)) {
  fs.mkdirSync(MARKDOWN_DIR, { recursive: true });
}

// GET handler to list all documents
export async function GET() {
  try {
    const files = fs.readdirSync(UPLOAD_DIR);
    
    const documents = files.map(filename => {
      const filePath = path.join(UPLOAD_DIR, filename);
      const stats = fs.statSync(filePath);
      
      // Check if we have a markdown version of this file
      const markdownPath = path.join(MARKDOWN_DIR, `${filename}.md`);
      const hasMarkdown = fs.existsSync(markdownPath);
      
      return {
        id: filename,
        name: filename,
        size: stats.size,
        createdAt: stats.birthtime,
        path: `/uploads/${filename}`,
        markdownAvailable: hasMarkdown,
        markdownPath: hasMarkdown ? `/markdown/${filename}.md` : null
      };
    });
    
    return NextResponse.json({ documents });
  } catch (error) {
    console.error('Error getting documents:', error);
    return NextResponse.json({ error: 'Failed to get documents' }, { status: 500 });
  }
}

// DELETE handler to remove a document
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    
    if (!id) {
      return NextResponse.json({ error: 'Document ID is required' }, { status: 400 });
    }
    
    const filePath = path.join(UPLOAD_DIR, id);
    const markdownPath = path.join(MARKDOWN_DIR, `${id}.md`);
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    
    // Delete the original file
    fs.unlinkSync(filePath);
    
    // Delete the markdown file if it exists
    if (fs.existsSync(markdownPath)) {
      fs.unlinkSync(markdownPath);
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting document:', error);
    return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
  }
} 