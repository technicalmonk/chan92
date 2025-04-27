import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Directory for markdown posts
const POSTS_DIR = path.join(process.cwd(), 'public', 'posts');

// Ensure posts directory exists
if (!fs.existsSync(POSTS_DIR)) {
  fs.mkdirSync(POSTS_DIR, { recursive: true });
}

/**
 * POST endpoint to save a chat post as a markdown file
 * @route POST /api/posts/save
 */
export async function POST(request: NextRequest) {
  try {
    const { prompt, response } = await request.json();
    
    if (!prompt || !response) {
      return NextResponse.json(
        { error: 'Prompt and response are required' },
        { status: 400 }
      );
    }
    
    // Create a timestamp and sanitized filename
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const filename = `post_${timestamp}.md`;
    const filePath = path.join(POSTS_DIR, filename);
    
    // Format the content with user prompt and AI response
    const content = `# Chat Post ${timestamp}

## User Query
${prompt}

## LM Studio Response
${response}

---
*Saved at: ${new Date().toLocaleString()}*
`;
    
    // Write the file
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Saved chat to markdown file: ${filePath}`);
    
    return NextResponse.json({
      success: true,
      path: `/posts/${filename}`,
      filename
    });
  } catch (error) {
    console.error('Error saving post:', error);
    return NextResponse.json(
      { error: 'Failed to save post' },
      { status: 500 }
    );
  }
} 