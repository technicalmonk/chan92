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
 * GET endpoint to list all saved posts
 * @route GET /api/posts
 */
export async function GET(request: NextRequest) {
  try {
    // Extract the post ID from the URL if it exists
    const url = new URL(request.url);
    const postId = url.searchParams.get('id');
    
    // If a specific post ID was requested, return that post
    if (postId) {
      const postPath = path.join(POSTS_DIR, postId);
      
      // Check if the post exists
      if (!fs.existsSync(postPath)) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
      
      // Read the post content
      const content = fs.readFileSync(postPath, 'utf-8');
      
      return NextResponse.json({
        id: postId,
        content,
        path: `/posts/${postId}`
      });
    }
    
    // Otherwise list all posts
    const files = fs.readdirSync(POSTS_DIR);
    
    // Filter to only .md files and sort by date (newest first)
    const posts = files
      .filter(file => file.endsWith('.md'))
      .map(filename => {
        const filePath = path.join(POSTS_DIR, filename);
        const stats = fs.statSync(filePath);
        
        // Read the first line of the file to get the title
        const content = fs.readFileSync(filePath, 'utf-8');
        const firstLine = content.split('\n')[0] || 'Untitled Post';
        const title = firstLine.startsWith('# ') ? firstLine.substring(2) : firstLine;
        
        return {
          id: filename,
          title,
          date: stats.birthtime,
          size: stats.size,
          path: `/posts/${filename}`
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    return NextResponse.json({ posts });
  } catch (error) {
    console.error('Error handling posts request:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve posts' },
      { status: 500 }
    );
  }
} 