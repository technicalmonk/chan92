import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Directory for uploaded documents
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json({ error: 'Document ID is required' }, { status: 400 });
    }
    
    const filePath = path.join(UPLOAD_DIR, id);
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }
    
    const stats = fs.statSync(filePath);
    
    // For now, we'll just return the document metadata
    // In a real implementation, we would extract text or provide a download link
    return NextResponse.json({
      id,
      name: id,
      size: stats.size,
      createdAt: stats.birthtime,
      path: `/uploads/${id}`
    });
  } catch (error) {
    console.error('Error getting document:', error);
    return NextResponse.json({ error: 'Failed to get document' }, { status: 500 });
  }
} 