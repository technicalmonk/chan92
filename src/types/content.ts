// Shared types
export type ContentType = 'reddit' | '4chan' | 'twitter' | 'blog';

// Base interface for all platform content
export interface PlatformContent {
  type: ContentType;
  timestamp: number;
}

// Reddit specific content structure
export interface RedditContent extends PlatformContent {
  type: 'reddit';
  title: string;
  post: {
    content: string;
    author: string;
    score: number;
    awards?: string[];
  };
  comments: RedditComment[];
}

export interface RedditComment {
  id: string;
  author: string;
  content: string;
  score: number;
  depth: number;
  replies?: RedditComment[];
}

// 4chan specific content structure
export interface ChanContent extends PlatformContent {
  type: '4chan';
  title: string;
  post: {
    postId: string;
    content: string;
    image?: string;
  };
  replies: ChanReply[];
}

export interface ChanReply {
  id: string;
  postNumber: string;
  content: string;
  quotingIds?: string[];
}

// Twitter specific content structure
export interface TwitterContent extends PlatformContent {
  type: 'twitter';
  mainThread: Tweet[];
  replies: Tweet[];
}

export interface Tweet {
  id: string;
  author: string;
  username: string;
  content: string;
  likes: number;
  retweets: number;
  time: string;
  replyTo?: string;
}

// Blog specific content structure
export interface BlogContent extends PlatformContent {
  type: 'blog';
  title: string;
  subtitle?: string;
  author: string;
  publishDate: string;
  content: {
    sections: BlogSection[];
  };
  tags?: string[];
}

export interface BlogSection {
  id: string;
  title?: string;
  level: 1 | 2 | 3;
  content: string;
} 