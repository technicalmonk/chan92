import React from 'react';
import { TwitterContent, Tweet } from '@/types/content';

interface TwitterViewProps {
  content: TwitterContent | string;
}

// Function to process Twitter text content to handle mentions, hashtags, and links
const processTwitterText = (text: string): React.ReactNode[] => {
  if (!text) return [];
  
  // Match patterns for mentions (@username), hashtags (#hashtag), and links (http/https)
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  
  // Regex to match mentions, hashtags, and URLs
  const regex = /(@\w+)|(#\w+)|(https?:\/\/\S+)/g;
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    
    // Process the match based on its type
    if (match[1]) {
      // Mention (@username)
      parts.push(
        <span key={`mention-${match.index}`} className="text-blue-500 hover:underline cursor-pointer">
          {match[1]}
        </span>
      );
    } else if (match[2]) {
      // Hashtag (#hashtag)
      parts.push(
        <span key={`hashtag-${match.index}`} className="text-blue-500 hover:underline cursor-pointer">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      // URL
      parts.push(
        <span key={`url-${match.index}`} className="text-blue-500 hover:underline cursor-pointer">
          {match[3]}
        </span>
      );
    }
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }
  
  return parts;
};

// Component to render a single tweet
const TweetComponent = ({ tweet, isThread = false }: { tweet: Tweet; isThread?: boolean }) => {
  return (
    <div className={`py-3 ${isThread ? '' : 'border-b border-gray-200 dark:border-gray-700'}`}>
      <div className="flex">
        {/* Profile avatar */}
        <div className="mr-3 flex-shrink-0">
          <div className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-700"></div>
        </div>
        
        {/* Tweet content */}
        <div className="flex-1 min-w-0">
          {/* Tweet header */}
          <div className="flex items-center text-sm mb-1">
            <span className="font-bold text-gray-900 dark:text-white truncate">
              {tweet.author}
            </span>
            <span className="mx-1 text-gray-500">@{tweet.username}</span>
            <span className="text-gray-500">·</span>
            <span className="ml-1 text-gray-500">{tweet.time || '3h'}</span>
          </div>
          
          {/* Tweet text */}
          <div className="text-gray-900 dark:text-white mb-2">
            {processTwitterText(tweet.content)}
          </div>
          
          {/* Tweet actions */}
          <div className="flex justify-between max-w-md text-gray-500 mt-3">
            <div className="flex items-center cursor-pointer group">
              <div className="p-2 rounded-full group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 group-hover:text-blue-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                </svg>
              </div>
            </div>
            
            <div className="flex items-center cursor-pointer group">
              <div className="p-2 rounded-full group-hover:bg-green-50 dark:group-hover:bg-green-900/20 group-hover:text-green-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
              </div>
              <span className="ml-1">{tweet.retweets || 0}</span>
            </div>
            
            <div className="flex items-center cursor-pointer group">
              <div className="p-2 rounded-full group-hover:bg-red-50 dark:group-hover:bg-red-900/20 group-hover:text-red-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"></path>
                </svg>
              </div>
              <span className="ml-1">{tweet.likes || 0}</span>
            </div>
            
            <div className="flex items-center cursor-pointer group">
              <div className="p-2 rounded-full group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 group-hover:text-blue-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Twitter view component
const TwitterView: React.FC<TwitterViewProps> = ({ content }) => {
  // Handle string-based content for backward compatibility
  if (typeof content === 'string') {
    const parts = content.split('---');
    const threadContent = parts[0] || '';
    const repliesContent = parts[1] || '';
    
    // Try to extract tweet content
    const tweets: Tweet[] = [];
    const tweetPattern = /Tweet \d+: (.*?)(?=Tweet \d+:|$)/g;
    
    let match;
    let i = 1;
    while ((match = tweetPattern.exec(threadContent)) !== null) {
      tweets.push({
        id: i.toString(),
        author: 'Thread Author',
        username: 'author',
        content: match[1].trim(),
        likes: Math.floor(Math.random() * 100),
        retweets: Math.floor(Math.random() * 30),
        time: `${i === 1 ? 'now' : i + 'm'}`,
      });
      i++;
    }
    
    // If no tweets extracted, use the whole content as one tweet
    if (tweets.length === 0) {
      tweets.push({
        id: '1',
        author: 'Thread Author',
        username: 'author',
        content: threadContent.trim(),
        likes: Math.floor(Math.random() * 100),
        retweets: Math.floor(Math.random() * 30),
        time: 'now',
      });
    }
    
    // Process replies similarly
    const replies: Tweet[] = [];
    const replyPattern = /@(\w+): (.*?)(?=@\w+:|$)/g;
    
    let replyMatch;
    while ((replyMatch = replyPattern.exec(repliesContent)) !== null) {
      replies.push({
        id: `r${replies.length + 1}`,
        author: replyMatch[1],
        username: replyMatch[1].toLowerCase(),
        content: replyMatch[2].trim(),
        likes: Math.floor(Math.random() * 50),
        retweets: Math.floor(Math.random() * 10),
        time: `${Math.floor(Math.random() * 59) + 1}m`,
      });
    }
    
    // If no replies extracted but we have reply content, use it as one reply
    if (replies.length === 0 && repliesContent.trim()) {
      replies.push({
        id: 'r1',
        author: 'Replier',
        username: 'replier',
        content: repliesContent.trim(),
        likes: Math.floor(Math.random() * 50),
        retweets: Math.floor(Math.random() * 10),
        time: `${Math.floor(Math.random() * 59) + 1}m`,
      });
    }
    
    // Create a structured TwitterContent object
    const twitterContent: TwitterContent = {
      type: 'twitter',
      timestamp: Date.now(),
      mainThread: tweets,
      replies: replies,
    };
    
    return <TwitterView content={twitterContent} />;
  }
  
  // Render structured Twitter content
  return (
    <div className="twitter-container bg-white dark:bg-gray-900 rounded-md overflow-hidden">
      {/* Main thread */}
      <div className="px-4">
        {content.mainThread.map((tweet, index) => (
          <div key={tweet.id || index} className={index < content.mainThread.length - 1 ? 'thread-item' : ''}>
            <TweetComponent tweet={tweet} isThread={index < content.mainThread.length - 1} />
            
            {/* Thread connector */}
            {index < content.mainThread.length - 1 && (
              <div className="w-0.5 h-3 bg-gray-200 dark:bg-gray-700 ml-6"></div>
            )}
          </div>
        ))}
      </div>
      
      {/* Replies */}
      {content.replies.length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-800 mt-2">
          <div className="px-4 py-2 text-sm font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
            Replies
          </div>
          <div className="px-4">
            {content.replies.map((reply, index) => (
              <TweetComponent key={reply.id || `reply-${index}`} tweet={reply} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TwitterView; 