import { useState, useEffect } from 'react';
import { Document, extractTextFromDocument } from '@/services/book';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import ExportButton from './ExportButton';
import { generatePlatformContent } from '@/services/lmstudio';
import './ContentStyles.css';

// Content types
type ContentType = 'reddit' | '4chan' | 'twitter' | 'blog';

// Props for the ContentExperience component
interface ContentExperienceProps {
  document: Document | null;
}

// Generation parameters interface
interface GenerationParameters {
  focus: string;
  emphasis: string;
  tone: string;
  depth: 'light' | 'standard' | 'in-depth';
}

// Default generation parameters
const defaultParameters: GenerationParameters = {
  focus: '',
  emphasis: '',
  tone: 'casual',
  depth: 'standard'
};

// Component for displaying content in a tabbed interface
export default function ContentExperience({ document }: ContentExperienceProps) {
  // State for selected tab
  const [activeTab, setActiveTab] = useState<ContentType>('reddit');
  
  // State for content
  const [content, setContent] = useState<{
    [key in ContentType]: string;
  }>({
    reddit: '',
    '4chan': '',
    twitter: '',
    blog: ''
  });
  
  // State for loading status
  const [loading, setLoading] = useState<{
    [key in ContentType]: boolean;
  }>({
    reddit: false,
    '4chan': false,
    twitter: false,
    blog: false
  });
  
  // State for generation progress
  const [generationProgress, setGenerationProgress] = useState<{
    [key in ContentType]: number;
  }>({
    reddit: 0,
    '4chan': 0,
    twitter: 0,
    blog: 0
  });
  
  // State for markdown content
  const [markdownContent, setMarkdownContent] = useState<string>('');
  
  // State for processing status
  const [processingStatus, setProcessingStatus] = useState<string>('');

  // State for available models
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  
  // State for selected model
  const [selectedModel, setSelectedModel] = useState<string>('');
  
  // State for showing parameters panel
  const [showParameters, setShowParameters] = useState<boolean>(false);
  
  // State for generation parameters
  const [parameters, setParameters] = useState<GenerationParameters>(defaultParameters);
  
  // Effect to fetch available models
  useEffect(() => {
    const fetchModels = async () => {
      try {
        console.log('Fetching available models from API');
        setProcessingStatus('Connecting to LM Studio...');
        
        const response = await fetch('/api/lmstudio');
        console.log('Models API response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('Models API response data:', data);
          
          if (data.connected && data.models && Array.isArray(data.models) && data.models.length > 0) {
            console.log('Setting available models:', data.models);
            setAvailableModels(data.models);
            setSelectedModel(data.models[0]);
            setProcessingStatus('Connected to LM Studio');
            setTimeout(() => setProcessingStatus(''), 2000);
          } else {
            console.warn('No models available from API or LM Studio is not available');
            setAvailableModels([]);
            setSelectedModel('');
            setProcessingStatus('LM Studio not available - using offline mode');
            setTimeout(() => setProcessingStatus(''), 3000);
          }
        } else {
          console.error('Error fetching models, status:', response.status);
          setAvailableModels([]);
          setSelectedModel('');
          setProcessingStatus('LM Studio not available - using offline mode');
          setTimeout(() => setProcessingStatus(''), 3000);
        }
      } catch (error) {
        console.error('Error fetching models:', error);
        setAvailableModels([]);
        setSelectedModel('');
        setProcessingStatus('LM Studio not available - using offline mode');
        setTimeout(() => setProcessingStatus(''), 3000);
      }
    };
    
    fetchModels();
    
    // Set up polling to periodically check for model availability
    const modelCheckInterval = setInterval(fetchModels, 30000); // Check every 30 seconds
    
    return () => {
      clearInterval(modelCheckInterval);
    };
  }, []);
  
  // Effect to generate content when document changes
  useEffect(() => {
    if (!document) return;
    
    // Process the document and generate content
    processDocument();
  }, [document]);
  
  // Function to process document
  const processDocument = async () => {
    if (!document) return;
    
    try {
      setProcessingStatus('Converting document to markdown...');
      
      // Extract text from the document and convert to markdown
      const markdown = await extractTextFromDocument(document);
      setMarkdownContent(markdown);
      
      // Generate content for all types sequentially
      await generateContentSequentially(markdown);
      
      setProcessingStatus('');
    } catch (error) {
      console.error('Error processing document:', error);
      setProcessingStatus('Error processing document');
    }
  };
  
  // Function to generate content sequentially
  const generateContentSequentially = async (markdown: string) => {
    const contentTypes: ContentType[] = ['reddit', '4chan', 'twitter', 'blog'];
    
    for (const type of contentTypes) {
      try {
        setProcessingStatus(`Generating ${type} content...`);
        await generateContentForType(type, markdown);
      } catch (error) {
        console.error(`Error generating ${type} content:`, error);
        // Continue with the next type even if one fails
      }
    }
    
    setProcessingStatus('All content generated');
    setTimeout(() => setProcessingStatus(''), 2000);
  };
  
  // Function to handle tab change
  const handleTabChange = (tab: ContentType) => {
    setActiveTab(tab);
  };
  
  // Function to handle model change
  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedModel(e.target.value);
  };
  
  // Function to handle parameter change
  const handleParameterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setParameters(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Function to toggle parameters panel
  const toggleParameters = () => {
    setShowParameters(prev => !prev);
  };
  
  // Function to reset parameters to defaults
  const resetParameters = () => {
    setParameters(defaultParameters);
  };
  
  // Function to regenerate content
  const handleRegenerate = async () => {
    if (!document || !markdownContent) {
      console.log("Cannot regenerate: no document or markdown content available");
      setProcessingStatus("No document or content available");
      setTimeout(() => setProcessingStatus(""), 3000);
      return;
    }
    
    try {
      console.log(`Regenerating ${activeTab} content`);
      setProcessingStatus(`Regenerating ${activeTab} content...`);
      await generateContentForType(activeTab, markdownContent);
      setProcessingStatus("Content regenerated successfully");
      setTimeout(() => setProcessingStatus(""), 3000);
    } catch (error) {
      console.error("Regeneration error:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setProcessingStatus(`Error: ${errorMsg}`);
      setTimeout(() => setProcessingStatus(""), 5000);
    }
  };
  
  // Function to simulate progress updates for a content type
  const simulateProgress = (type: ContentType) => {
    // Reset progress
    setGenerationProgress(prev => ({ ...prev, [type]: 0 }));
    
    // Create a sequence of progress updates
    const progressSteps = [10, 25, 40, 60, 75, 90];
    let stepIndex = 0;
    
    // Set up interval for progress updates
    const progressInterval = setInterval(() => {
      if (stepIndex < progressSteps.length) {
        setGenerationProgress(prev => ({ 
          ...prev, 
          [type]: progressSteps[stepIndex]
        }));
        stepIndex++;
      } else {
        clearInterval(progressInterval);
      }
    }, 800);
    
    // Return a function to clear the interval
    return () => clearInterval(progressInterval);
  };
  
  // Function to generate content for a specific type
  const generateContentForType = async (type: ContentType, markdown?: string) => {
    if (!document) {
      console.error('Cannot generate content: No document available');
      return;
    }
    
    console.log(`Starting content generation for ${type}`);
    setLoading(prev => ({ ...prev, [type]: true }));
    
    // Start progress simulation
    const stopProgress = simulateProgress(type);
    
    try {
      // Use provided markdown or extract text from the document
      const bookText = markdown || markdownContent || await extractTextFromDocument(document);
      console.log(`Prepared book text of length ${bookText.length} characters`);
      
      // If we got new markdown, update the state
      if (!markdown && bookText !== markdownContent) {
        setMarkdownContent(bookText);
      }
      
      // Get user preferences for style if available
      let style = parameters.tone;
      try {
        // Check if we're in a browser environment
        if (typeof window !== 'undefined') {
          const storedPrefs = localStorage.getItem('user-preferences');
          if (storedPrefs) {
            const prefs = JSON.parse(storedPrefs);
            if (prefs.contentGeneration) {
              switch (type) {
                case 'reddit':
                  style = prefs.contentGeneration.redditStyle || parameters.tone;
                  break;
                case '4chan':
                  style = prefs.contentGeneration.chanStyle || parameters.tone;
                  break;
                case 'blog':
                  style = prefs.contentGeneration.blogStyle || parameters.tone;
                  break;
                // Twitter doesn't have a style setting, but uses max length
              }
            }
          }
        }
      } catch (error) {
        console.error('Error getting user preferences:', error);
      }
      
      // Online mode with LM Studio
      console.log(`Calling generatePlatformContent with model: ${selectedModel}, style: ${style}, depth: ${parameters.depth}`);
      
      try {
        // Generate content with selected model, style, and parameters
        const generatedContent = await generatePlatformContent(
          bookText, 
          type, 
          selectedModel, 
          style,
          parameters.focus,
          document.id, // Pass document ID for chunk selection tracking
          parameters.emphasis,
          parameters.depth
        );
        
        // Check if we got minimal content back, which might indicate an error
        if (generatedContent.length < 50) {
          console.warn('Generated content suspiciously short, might be an error response');
          throw new Error('Generated content too short. API may have failed.');
        }
        
        console.log(`Content generated successfully for ${type}, length: ${generatedContent.length} characters`);
        
        // Update content state
        setContent(prev => ({ ...prev, [type]: generatedContent }));
      } catch (error) {
        console.error(`Error calling LM Studio API:`, error);
        
        let errorMessage = 'Failed to generate content';
        
        if (error instanceof Error) {
          errorMessage = error.message;
        }
        
        // Show the error in the processing status area
        setProcessingStatus(`Error: ${errorMessage}`);
        setTimeout(() => setProcessingStatus(''), 5000);
        throw error; // Rethrow to trigger the catch block below
      }
      
      // Set progress to 100%
      setGenerationProgress(prev => ({ ...prev, [type]: 100 }));
    } catch (error) {
      console.error(`Error generating ${type} content:`, error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setProcessingStatus(`Error generating ${type} content: ${errorMsg}`);
      setTimeout(() => setProcessingStatus(''), 5000);
      
      // Reset progress on error
      setGenerationProgress(prev => ({ ...prev, [type]: 0 }));
    } finally {
      // Stop progress simulation
      stopProgress();
      
      setLoading(prev => ({ ...prev, [type]: false }));
    }
  };
  
  // If no document is selected
  if (!document) {
    return (
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-8 text-center">
        <h2 className="text-xl font-semibold mb-4">No Document Selected</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Please select or upload a document to generate content.
        </p>
      </div>
    );
  }
  
  // Helper function to render platform-specific content with appropriate styling
  const renderPlatformContent = (platform: ContentType, content: string) => {
    if (!content) {
      return (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          {loading[platform] ? "Generating content..." : "Content will appear here after generation"}
        </div>
      );
    }
    
    switch (platform) {
      case 'reddit':
        return (
          <div className="reddit-content rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
            <div className="reddit-post mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
              <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                {content.split("---")[0]}
              </ReactMarkdown>
            </div>
            {content.split("---").length > 1 && (
              <div className="reddit-comments space-y-4">
                <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                  {content.split("---")[1]}
                </ReactMarkdown>
              </div>
            )}
          </div>
        );
        
      case '4chan':
        return (
          <div className="chan-content rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
            <div className="chan-post mb-6 pb-3 border-b border-gray-300 dark:border-gray-700">
              <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                {content.split("---")[0]}
              </ReactMarkdown>
            </div>
            {content.split("---").length > 1 && (
              <div className="chan-replies space-y-3">
                <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                  {content.split("---")[1]}
                </ReactMarkdown>
              </div>
            )}
          </div>
        );
        
      case 'twitter':
        return (
          <div className="twitter-content rounded-lg border border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
            <div className="twitter-post mb-4 pb-3 border-b border-gray-200 dark:border-gray-700">
              <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                {content.split("---")[0]}
              </ReactMarkdown>
            </div>
            {content.split("---").length > 1 && (
              <div className="twitter-replies space-y-3">
                <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                  {content.split("---")[1]}
                </ReactMarkdown>
              </div>
            )}
          </div>
        );
        
      case 'blog':
        return (
          <div className="blog-content rounded-lg border border-gray-200 dark:border-gray-700 p-6 bg-gray-50 dark:bg-gray-900">
            <article className="prose dark:prose-invert max-w-none">
              <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                {content}
              </ReactMarkdown>
            </article>
          </div>
        );
        
      default:
        return (
          <div className="prose dark:prose-invert max-w-none bg-gray-50 dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
              {content}
            </ReactMarkdown>
          </div>
        );
    }
  };
  
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-800">
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'reddit'
              ? 'bg-gray-100 dark:bg-gray-800 border-b-2 border-blue-500'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
          onClick={() => handleTabChange('reddit')}
        >
          Reddit
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === '4chan'
              ? 'bg-gray-100 dark:bg-gray-800 border-b-2 border-blue-500'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
          onClick={() => handleTabChange('4chan')}
        >
          4chan
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'twitter'
              ? 'bg-gray-100 dark:bg-gray-800 border-b-2 border-blue-500'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
          onClick={() => handleTabChange('twitter')}
        >
          Twitter
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'blog'
              ? 'bg-gray-100 dark:bg-gray-800 border-b-2 border-blue-500'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
          onClick={() => handleTabChange('blog')}
        >
          Blog
        </button>
      </div>
      
      {/* Content */}
      <div className="p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">
            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Content
          </h2>
          <div className="flex gap-3 items-center">
            {/* Processing status */}
            {processingStatus && (
              <div className="text-sm text-blue-500">
                {processingStatus}
              </div>
            )}
            {/* Parameters button */}
            <button
              className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
              onClick={toggleParameters}
            >
              {showParameters ? 'Hide Parameters' : 'Show Parameters'}
            </button>
            {availableModels.length > 0 && (
              <select
                className="text-sm border border-gray-300 dark:border-gray-700 rounded px-2 py-1 bg-white dark:bg-gray-800"
                value={selectedModel}
                onChange={handleModelChange}
                disabled={loading[activeTab]}
              >
                {availableModels.map(model => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            )}
            {/* Export button */}
            <ExportButton 
              content={content[activeTab]} 
              filename={`${document?.name || 'book'}_${activeTab}`}
              disabled={loading[activeTab] || !content[activeTab]} 
            />
            <button
              className="px-3 py-1 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
              onClick={handleRegenerate}
              disabled={loading[activeTab]}
            >
              {loading[activeTab] ? 'Generating...' : 'Regenerate'}
            </button>
          </div>
        </div>
        
        {/* Parameters panel */}
        {showParameters && (
          <div className="mb-4 p-4 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-900">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-medium">Generation Parameters</h3>
              <button
                className="text-sm text-blue-500 hover:text-blue-600"
                onClick={resetParameters}
              >
                Reset to Defaults
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Focus Area
                </label>
                <input
                  type="text"
                  name="focus"
                  value={parameters.focus}
                  onChange={handleParameterChange}
                  placeholder="E.g., Chapter 3, character development"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Specific area of the book to focus on
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Character Emphasis
                </label>
                <input
                  type="text"
                  name="emphasis"
                  value={parameters.emphasis}
                  onChange={handleParameterChange}
                  placeholder="E.g., protagonist, antagonist"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Character or theme to emphasize
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tone
                </label>
                <select
                  name="tone"
                  value={parameters.tone}
                  onChange={handleParameterChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                >
                  <option value="casual">Casual</option>
                  <option value="professional">Professional</option>
                  <option value="academic">Academic</option>
                  <option value="humorous">Humorous</option>
                  <option value="critical">Critical</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Overall tone of the generated content
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Depth
                </label>
                <select
                  name="depth"
                  value={parameters.depth}
                  onChange={handleParameterChange}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                >
                  <option value="light">Light</option>
                  <option value="standard">Standard</option>
                  <option value="in-depth">In-depth</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Level of detail in the generated content
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Content display */}
        <div className="relative min-h-[200px]">
          {/* Loading indicator */}
          {loading[activeTab] && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-gray-900/80 z-10">
              <div className="mb-2">Generating {activeTab} content...</div>
              <div className="w-64 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all duration-300 ease-out"
                  style={{ width: `${generationProgress[activeTab]}%` }}
                ></div>
              </div>
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {generationProgress[activeTab] < 25 && "Analyzing book content..."}
                {generationProgress[activeTab] >= 25 && generationProgress[activeTab] < 50 && "Structuring discussion..."}
                {generationProgress[activeTab] >= 50 && generationProgress[activeTab] < 75 && "Generating personalities..."}
                {generationProgress[activeTab] >= 75 && generationProgress[activeTab] < 100 && "Finalizing content..."}
              </div>
            </div>
          )}
          
          {/* Platform-specific content */}
          <div className={`${loading[activeTab] ? 'opacity-20' : ''}`}>
            {renderPlatformContent(activeTab, content[activeTab])}
          </div>
        </div>
      </div>
    </div>
  );
} 