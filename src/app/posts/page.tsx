'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Post {
  id: string;
  title: string;
  date: string;
  size: number;
  path: string;
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/posts');
        
        if (!response.ok) {
          throw new Error(`Failed to fetch posts: ${response.statusText}`);
        }
        
        const data = await response.json();
        setPosts(data.posts || []);
      } catch (err) {
        console.error('Error fetching posts:', err);
        setError(err instanceof Error ? err.message : 'Failed to load posts');
      } finally {
        setLoading(false);
      }
    };
    
    fetchPosts();
  }, []);

  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };
  
  // Format file size for display
  const formatFileSize = (size: number): string => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Saved LM Studio Responses</h1>
      
      {loading && (
        <div className="flex justify-center my-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
      )}
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          Error: {error}
        </div>
      )}
      
      {!loading && posts.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded mb-4">
          No saved posts found. Generate responses with LM Studio to see them here.
        </div>
      )}
      
      <div className="grid grid-cols-1 gap-4">
        {posts.map(post => (
          <div 
            key={post.id} 
            className="border rounded-lg shadow-sm hover:shadow-md transition-shadow p-4"
          >
            <h2 className="text-xl font-semibold mb-2">{post.title}</h2>
            <div className="flex justify-between text-sm text-gray-600 mb-4">
              <span>Created: {formatDate(post.date)}</span>
              <span>Size: {formatFileSize(post.size)}</span>
            </div>
            <div className="flex justify-between items-center">
              <Link
                href={post.path}
                className="text-blue-600 hover:text-blue-800"
                target="_blank"
              >
                View Markdown
              </Link>
              <Link
                href={`/posts/${encodeURIComponent(post.id)}`}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                View Post
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 