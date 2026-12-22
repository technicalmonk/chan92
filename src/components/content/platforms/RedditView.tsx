import React from 'react';
import { RedditContent, RedditComment } from '@/types/content';
import { FaArrowUp, FaArrowDown, FaAward, FaShare, FaBookmark, FaEllipsisH } from 'react-icons/fa';

interface RedditViewProps {
  content: RedditContent | string;
}

// Component to render a Reddit comment with nested replies
const Comment = ({ comment, level = 0 }: { comment: RedditComment, level?: number }) => {
  const borderColors = [
    'border-l-2 border-orange-500',
    'border-l-2 border-blue-500',
    'border-l-2 border-green-500',
    'border-l-2 border-purple-500',
    'border-l-2 border-yellow-500',
    'border-l-2 border-pink-500',
  ];
  
  const borderColor = borderColors[level % borderColors.length];
  
  return (
    <div className={`pl-4 pt-2 ${level > 0 ? borderColor : ''}`}>
      <div className="flex items-center text-xs text-gray-500 mb-1">
        <span className="font-medium text-gray-700 dark:text-gray-300">u/{comment.author}</span>
        <span className="mx-1">·</span>
        <span>{comment.score} points</span>
      </div>
      
      <div className="text-sm mb-2">{comment.content}</div>
      
      <div className="flex text-xs text-gray-500 mb-3 space-x-4">
        <div className="flex items-center space-x-1 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-1 rounded">
          <FaArrowUp className="text-gray-400" />
          <span>Upvote</span>
        </div>
        <div className="flex items-center space-x-1 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-1 rounded">
          <FaArrowDown className="text-gray-400" />
          <span>Downvote</span>
        </div>
        <div className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-1 rounded">Reply</div>
        <div className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-1 rounded">Share</div>
        <div className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-1 rounded">Report</div>
      </div>
      
      {comment.replies && (
        <div className="mt-1">
          {comment.replies.map((reply, index) => (
            <Comment key={reply.id || index} comment={reply} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

// Main Reddit view component
const RedditView: React.FC<RedditViewProps> = ({ content }) => {
  // Handle string-based content for backward compatibility
  if (typeof content === 'string') {
    const parts = content.split('---');
    const postContent = parts[0] || '';
    const commentsContent = parts[1] || '';
    
    // Extract title if it exists in the format "Title: [title]"
    const titleMatch = postContent.match(/^Title: (.+?)(?:\n|$)/);
    const title = titleMatch ? titleMatch[1] : 'Discussion';
    
    // Remove title from post content if it exists
    const cleanPostContent = titleMatch ? postContent.replace(titleMatch[0], '') : postContent;
    
    // Create a simplified Reddit content object
    const redditContent: RedditContent = {
      type: 'reddit',
      timestamp: Date.now(),
      title,
      post: {
        content: cleanPostContent,
        author: 'OriginalPoster',
        score: Math.floor(Math.random() * 1000) + 50,
        awards: ['Silver', 'Helpful'],
      },
      comments: [
        {
          id: '1',
          author: 'Commenter1',
          content: commentsContent,
          score: Math.floor(Math.random() * 200) + 10,
          depth: 0,
          replies: [],
        },
      ],
    };
    
    return <RedditView content={redditContent} />;
  }
  
  // Render structured Reddit content
  return (
    <div className="reddit-container bg-white dark:bg-gray-900 rounded-md overflow-hidden">
      {/* Post header with subreddit info */}
      <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
          <span className="font-bold text-black dark:text-white">r/books</span>
          <span className="mx-1">·</span>
          <span>Posted by u/{content.post.author}</span>
        </div>
      </div>
      
      {/* Post title and content */}
      <div className="px-4 py-3">
        <h3 className="text-xl font-medium mb-2">{content.title}</h3>
        
        <div className="text-sm mb-2">{content.post.content}</div>
        
        {/* Post metadata and actions */}
        <div className="flex items-center text-xs text-gray-500 mt-4 space-x-1">
          <div className="flex items-center mr-4">
            <FaArrowUp className="mr-1" />
            <FaArrowDown className="mr-1" />
            <span className="font-bold">{content.post.score}</span>
          </div>
          
          <div className="flex items-center space-x-4">
            {content.post.awards && content.post.awards.length > 0 && (
              <div className="flex items-center mr-4">
                <FaAward className="text-yellow-500 mr-1" />
                <span>{content.post.awards.length} {content.post.awards.length === 1 ? 'Award' : 'Awards'}</span>
              </div>
            )}
            
            <div className="flex items-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-1 rounded">
              <FaShare className="mr-1" />
              <span>Share</span>
            </div>
            
            <div className="flex items-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-1 rounded">
              <FaBookmark className="mr-1" />
              <span>Save</span>
            </div>
            
            <div className="flex items-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 px-2 py-1 rounded">
              <FaEllipsisH className="mr-1" />
            </div>
          </div>
        </div>
      </div>
      
      {/* Comments section */}
      <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 text-sm border-t border-b border-gray-200 dark:border-gray-700">
        <span className="font-medium">Comments</span>
      </div>
      
      <div className="px-4 py-3">
        <div className="mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center text-xs text-gray-500 mb-1">
            <span>Sort by: Best</span>
          </div>
        </div>
        
        {/* Render comments */}
        <div className="space-y-4">
          {content.comments.map((comment, index) => (
            <Comment key={comment.id || index} comment={comment} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default RedditView; 