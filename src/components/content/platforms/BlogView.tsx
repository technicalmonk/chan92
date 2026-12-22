import React from 'react';
import { BlogContent, BlogSection } from '@/types/content';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';

interface BlogViewProps {
  content: BlogContent | string;
}

// Component to render a blog section
const Section = ({ section }: { section: BlogSection }) => {
  // Render the correct heading level based on section.level
  const renderHeading = () => {
    if (!section.title) return null;
    
    switch (section.level) {
      case 1:
        return <h1 className="font-bold mb-3 text-2xl">{section.title}</h1>;
      case 2:
        return <h2 className="font-bold mb-3 text-xl">{section.title}</h2>;
      case 3:
        return <h3 className="font-bold mb-3 text-lg">{section.title}</h3>;
      default:
        return <h2 className="font-bold mb-3 text-xl">{section.title}</h2>;
    }
  };
  
  return (
    <div className="mb-6">
      {renderHeading()}
      <div className="prose dark:prose-invert max-w-none">
        <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
          {section.content}
        </ReactMarkdown>
      </div>
    </div>
  );
};

// Helper to extract blog sections from markdown
const extractBlogSections = (content: string): BlogSection[] => {
  const sections: BlogSection[] = [];
  
  // Split content by headers
  const headerPattern = /^(#+)\s+(.+)$/gm;
  const parts = content.split(headerPattern);
  
  if (parts.length === 1) {
    // No headers found, treat entire content as one section
    sections.push({
      id: '1',
      level: 1,
      content: content,
    });
    return sections;
  }

  // First part is content before any headers
  if (parts[0].trim()) {
    sections.push({
      id: 'intro',
      level: 1,
      content: parts[0].trim(),
    });
  }

  // Process the rest in groups of 3: marker, title, content
  for (let i = 1; i < parts.length; i += 3) {
    if (i + 2 < parts.length) {
      const marker = parts[i];
      const title = parts[i + 1];
      const content = parts[i + 2];
      
      // Determine heading level (limit to 1, 2, or 3)
      let level = marker.length;
      if (level > 3) level = 3;
      if (level < 1) level = 1;
      
      sections.push({
        id: `section-${sections.length}`,
        level: level as 1 | 2 | 3,
        title: title.trim(),
        content: content.trim(),
      });
    }
  }
  
  return sections;
};

// Main Blog view component
const BlogView: React.FC<BlogViewProps> = ({ content }) => {
  // Handle string-based content for backward compatibility
  if (typeof content === 'string') {
    // Extract title if it exists in the format "Title: [title]"
    const titleMatch = content.match(/^Title: (.+?)(?:\n|$)/);
    const title = titleMatch ? titleMatch[1] : 'Blog Post';
    
    // Remove title from post content if it exists
    const cleanContent = titleMatch ? content.replace(titleMatch[0], '') : content;
    
    // Extract sections from the content
    const sections = extractBlogSections(cleanContent);
    
    // Create a structured BlogContent object
    const blogContent: BlogContent = {
      type: 'blog',
      timestamp: Date.now(),
      title: title,
      author: 'Blog Author',
      publishDate: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      content: { sections },
      tags: ['books', 'literature', 'review'],
    };
    
    return <BlogView content={blogContent} />;
  }
  
  // Render structured Blog content
  return (
    <div className="blog-container bg-white dark:bg-gray-900 rounded-md overflow-hidden">
      {/* Blog header */}
      <div className="px-6 py-10 border-b border-gray-200 dark:border-gray-800 text-center">
        <h1 className="text-3xl font-bold mb-3 text-gray-900 dark:text-white">
          {content.title}
        </h1>
        
        {content.subtitle && (
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
            {content.subtitle}
          </p>
        )}
        
        <div className="flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
          <span>By {content.author}</span>
          <span className="mx-2">•</span>
          <span>{content.publishDate}</span>
        </div>
        
        {content.tags && content.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {content.tags.map((tag, index) => (
              <span 
                key={index}
                className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      
      {/* Blog content */}
      <div className="px-6 py-8 max-w-3xl mx-auto">
        {content.content.sections.map((section, index) => (
          <Section key={section.id || index} section={section} />
        ))}
        
        {/* Blog footer */}
        <div className="mt-10 pt-6 border-t border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
            <div>
              <span>Published: {content.publishDate}</span>
            </div>
            <div className="flex space-x-4">
              <span className="cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">Share</span>
              <span className="cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">Comment</span>
              <span className="cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">Subscribe</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogView; 