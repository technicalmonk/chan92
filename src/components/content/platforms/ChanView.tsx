import React from 'react';
import { ChanContent, ChanReply } from '@/types/content';

interface ChanViewProps {
  content: ChanContent | string;
}

// Function to process chan text content to handle greentext
const processChanText = (text: string): React.ReactNode[] => {
  if (!text) return [];
  
  // Split by new lines and process each line
  return text.split('\n').map((line, index) => {
    // Handle greentext (lines starting with >)
    if (line.trim().startsWith('>')) {
      return (
        <p key={index} className="text-green-600 dark:text-green-500">
          {line}
        </p>
      );
    }
    
    // Handle quotes (marked with >>numbers)
    if (line.trim().match(/^>>\d+/)) {
      return (
        <p key={index} className="text-indigo-600 dark:text-indigo-400 cursor-pointer">
          {line}
        </p>
      );
    }
    
    // Regular text
    return <p key={index}>{line}</p>;
  });
};

// Component to render a 4chan reply
const Reply = ({ reply }: { reply: ChanReply }) => {
  return (
    <div className="py-2 border-t border-gray-200 dark:border-gray-700">
      <div className="flex items-center text-xs mb-1">
        <span className="font-medium text-green-600 dark:text-green-500">Anonymous</span>
        <span className="mx-1 text-gray-500">No.{reply.postNumber}</span>
        <span className="text-gray-500 text-xs ml-auto">
          {new Date().toLocaleDateString('en-US', {
            month: 'numeric',
            day: 'numeric',
            year: '2-digit',
            hour: 'numeric',
            minute: 'numeric',
          })}
        </span>
      </div>
      
      <div className="text-sm space-y-1 mt-1 font-sans">
        {processChanText(reply.content)}
      </div>
    </div>
  );
};

// Main 4chan view component
const ChanView: React.FC<ChanViewProps> = ({ content }) => {
  // Handle string-based content for backward compatibility
  if (typeof content === 'string') {
    const parts = content.split('---');
    const postContent = parts[0] || '';
    const repliesContent = parts[1] || '';
    
    // Extract title if it exists in the format "Title: [title]"
    const titleMatch = postContent.match(/^Title: (.+?)(?:\n|$)/);
    const title = titleMatch ? titleMatch[1] : 'Anonymous Thread';
    
    // Remove title from post content if it exists
    const cleanPostContent = titleMatch ? postContent.replace(titleMatch[0], '') : postContent;
    
    // Create a simplified 4chan content object
    const chanContent: ChanContent = {
      type: '4chan',
      timestamp: Date.now(),
      title,
      post: {
        postId: (Math.floor(Math.random() * 900000) + 100000).toString(),
        content: cleanPostContent,
      },
      replies: [
        {
          id: '1',
          postNumber: (Math.floor(Math.random() * 900000) + 100000).toString(),
          content: repliesContent,
        },
      ],
    };
    
    return <ChanView content={chanContent} />;
  }
  
  // Generate a random post number if not available
  const postId = content.post.postId || (Math.floor(Math.random() * 900000) + 100000).toString();
  
  // Render structured 4chan content
  return (
    <div className="chan-container bg-gray-100 dark:bg-gray-900 rounded-md overflow-hidden font-sans">
      {/* Board header */}
      <div className="bg-gray-200 dark:bg-gray-800 px-3 py-1 border-b border-gray-300 dark:border-gray-700">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold">/lit/ - Literature</span>
            <span className="text-gray-600 dark:text-gray-400">Return</span>
            <span className="text-gray-600 dark:text-gray-400">Catalog</span>
            <span className="text-gray-600 dark:text-gray-400">Bottom</span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">[Settings] [Style]</span>
          </div>
        </div>
      </div>
      
      {/* Thread title */}
      <div className="bg-orange-50 dark:bg-gray-800 px-3 py-1 border-b border-gray-300 dark:border-gray-700">
        <div className="text-sm">
          <span className="font-bold">{content.title}</span>
        </div>
      </div>
      
      {/* Original post */}
      <div className="p-3 bg-white dark:bg-gray-900">
        <div className="flex items-center text-xs mb-1">
          <span className="font-medium text-green-600 dark:text-green-500">Anonymous</span>
          <span className="mx-1 text-gray-500">No.{postId}</span>
          <span className="text-gray-500 text-xs ml-auto">
            {new Date().toLocaleDateString('en-US', {
              month: 'numeric',
              day: 'numeric',
              year: '2-digit',
              hour: 'numeric',
              minute: 'numeric',
            })}
          </span>
        </div>
        
        <div className="text-sm space-y-1 mt-2">
          {processChanText(content.post.content)}
        </div>
        
        {/* File attachment placeholder (if needed) */}
        {content.post.image && (
          <div className="mt-2 text-xs text-gray-500">
            File: {content.post.image} (123KB, 800x600)
          </div>
        )}
      </div>
      
      {/* Replies section */}
      <div className="px-3 py-2 bg-white dark:bg-gray-900">
        {content.replies.map((reply, index) => (
          <Reply key={reply.id || index} reply={reply} />
        ))}
      </div>
      
      {/* Footer */}
      <div className="bg-gray-200 dark:bg-gray-800 px-3 py-1 border-t border-gray-300 dark:border-gray-700 text-xs text-center">
        <span>[Return] [Top]</span>
      </div>
    </div>
  );
};

export default ChanView; 