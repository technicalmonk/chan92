import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { writeFile } from 'fs/promises';

// Directory for uploaded documents
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Supported file types
const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/epub+zip',
  'application/x-mobipocket-ebook',
  'application/vnd.amazon.ebook'
];

const SUPPORTED_EXTENSIONS = ['.pdf', '.epub', '.mobi'];

export async function POST(request: NextRequest) {
  try {
    // Get the form data from the request
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Extract metadata from form data
    const title = formData.get('title') as string | null;
    const author = formData.get('author') as string | null;

    // Validate file type by MIME type
    const fileType = file.type;
    const fileExtension = path.extname(file.name).toLowerCase();

    const isSupportedMime = SUPPORTED_MIME_TYPES.includes(fileType);
    const isSupportedExtension = SUPPORTED_EXTENSIONS.includes(fileExtension);

    if (!isSupportedMime && !isSupportedExtension) {
      return NextResponse.json({
        error: 'Unsupported file type. Please upload PDF, EPUB, or MOBI files.'
      }, { status: 400 });
    }

    // Create a unique filename
    const fileName = `${Date.now()}-${file.name}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    // Convert the file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Write the file
    await writeFile(filePath, buffer);

    // Write metadata file if title or author provided
    const metadataPath = path.join(UPLOAD_DIR, `${fileName}.metadata.json`);
    if (title || author) {
      const metadata = {
        title: title || file.name.replace(/\.[^/.]+$/, ''),
        author: author || 'Unknown',
        uploadedAt: new Date().toISOString()
      };
      await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
      console.log('Saved metadata for document:', fileName);
    }

    // Return the file information with metadata
    return NextResponse.json({
      id: fileName,
      name: file.name,
      size: file.size,
      path: `/uploads/${fileName}`,
      type: fileType,
      extension: fileExtension,
      title: title || file.name.replace(/\.[^/.]+$/, ''),
      author: author || 'Unknown'
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}
