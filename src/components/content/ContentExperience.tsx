import { useState, useEffect } from 'react';
import { Document, extractTextFromDocument } from '@/services/book';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import ExportButton from './ExportButton';
import { generatePlatformContent as generatePlatformContentKoboldcpp } from '@/services/koboldcpp';
import { usePreferences } from '@/contexts/PreferencesContext';
import './ContentStyles.css';
import ContentParameters, { GenerationParameters, defaultParameters } from './ContentParameters';
import ProgressBar from './ProgressBar';
import RegenerationControls from './RegenerationControls';
// Import new platform-specific components
import RedditView from './platforms/RedditView';
import ChanView from './platforms/ChanView';
import TwitterView from './platforms/TwitterView';
import BlogView from './platforms/BlogView';
// Import content types
import { ContentType as PlatformContentType } from '@/types/content';

// Content types
type ContentType = PlatformContentType;
type RegenerationLevel = 'all' | 'section' | 'element';

// Props for the ContentExperience component
interface ContentExperienceProps {
  document: Document | null;
}

// Content generation history interface for tracking iterations
interface ContentHistory {
  timestamp: number;
  content: string;
  parameters: GenerationParameters;
}

// Component for displaying content in a tabbed interface
export default function ContentExperience({ document }: ContentExperienceProps) {
  const { preferences } = usePreferences();
  const [activeProvider] = useState<'koboldcpp'>('koboldcpp');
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
  
  // State for content history (for iteration tracking and reverting)
  const [_contentHistory, setContentHistory] = useState<{
    [key in ContentType]: ContentHistory[];
  }>({
    reddit: [],
    '4chan': [],
    twitter: [],
    blog: []
  });

  // State for current iteration index
  const [_currentIteration, setCurrentIteration] = useState<{
    [key in ContentType]: number;
  }>({
    reddit: 0,
    '4chan': 0,
    twitter: 0,
    blog: 0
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
  
  // State for showing comparison view
  const [_showComparison, _setShowComparison] = useState<boolean>(false);

  // State for comparison iterations
  const [_comparisonIterations, _setComparisonIterations] = useState<{
    first: number;
    second: number;
  }>({
    first: 0,
    second: 0
  });
  
  useEffect(() => {
    const fetchModels = async () => {
      try {
        console.log('Fetching available models from API');
        setProcessingStatus('Connecting to Koboldcpp...');

        let data: { connected?: boolean; models?: string[] } | null = null;

        try {
          const response = await fetch('/api/koboldcpp');
          if (response.ok) {
            data = await response.json();
          }
        } catch {
          data = null;
        }

        if (data?.connected && data.models && Array.isArray(data.models) && data.models.length > 0) {
          setAvailableModels(data.models);
          setSelectedModel(data.models[0]);
          setProcessingStatus('Connected to Koboldcpp');
          setTimeout(() => setProcessingStatus(''), 2000);
        } else {
          setAvailableModels([]);
          setSelectedModel('');
          setProcessingStatus('Koboldcpp not available - using offline mode');
          setTimeout(() => setProcessingStatus(''), 3000);
        }
      } catch (error) {
        console.error('Error fetching models:', error);
        setAvailableModels([]);
        setSelectedModel('');
        setProcessingStatus('LLM provider not available - using offline mode');
        setTimeout(() => setProcessingStatus(''), 3000);
      }
    };

    fetchModels();
    const modelCheckInterval = setInterval(fetchModels, 30000);
    return () => clearInterval(modelCheckInterval);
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
  const _handleParameterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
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
  
  // Function to handle targeted content regeneration
  const handleTargetedRegeneration = async (level: RegenerationLevel, targetId?: string) => {
    if (!document || !markdownContent) {
      console.log("Cannot regenerate: no document or markdown content available");
      setProcessingStatus("No document or content available");
      setTimeout(() => setProcessingStatus(""), 3000);
      return;
    }
    
    try {
      console.log(`Regenerating ${activeTab} content with level: ${level}${targetId ? `, target: ${targetId}` : ''}`);
      setProcessingStatus(`Regenerating ${activeTab} content...`);
      await generateContentForType(activeTab, markdownContent, level, targetId);
      setProcessingStatus(`Content regenerated successfully at ${level} level`);
      setTimeout(() => setProcessingStatus(""), 3000);
    } catch (error) {
      console.error("Regeneration error:", error);
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      setProcessingStatus(`Error: ${errorMsg}`);
      setTimeout(() => setProcessingStatus(""), 5000);
    }
  };
  
  // Function to regenerate content (keeping for backward compatibility)
  const handleRegenerate = async () => {
    await handleTargetedRegeneration('all');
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
  const generateContentForType = async (type: ContentType, markdown?: string, level: RegenerationLevel = 'all', targetId?: string) => {
    if (!document) return;
    
    try {
      // Set loading state for this content type
      setLoading(prev => ({ ...prev, [type]: true }));
      
      // Start progress simulation
      simulateProgress(type);
      
      // Use provided markdown or existing markdown content
      const contentMarkdown = markdown || markdownContent;
      
      if (!contentMarkdown) {
        throw new Error('No content available for generation');
      }
      
      console.log(`Generating ${type} content`);
      
      // For targeted regeneration, we need to modify the prompt accordingly
      const _prompt = '';
      let result = '';
      
      if (level === 'all') {
        // Generate complete content for this platform
        const genFn = generatePlatformContentKoboldcpp;
        result = await genFn({
          platform: type,
          markdown: contentMarkdown,
          model: selectedModel || undefined,
          parameters: {
            focus: parameters.focus,
            emphasis: parameters.emphasis,
            tone: parameters.tone,
            depth: parameters.depth,
            stylePreference: parameters.stylePreference
          }
        });
      } else if (level === 'section' || level === 'element') {
        const existingContent = content[type];

        if (!existingContent) {
          const genFn = generatePlatformContentKoboldcpp;
          result = await genFn({
            platform: type,
            markdown: contentMarkdown,
            model: selectedModel || undefined,
            parameters
          });
        } else {
          const genFn = generatePlatformContentKoboldcpp;
          result = await genFn({
            platform: type,
            markdown: contentMarkdown,
            model: selectedModel || undefined,
            parameters,
            existingContent,
            regenerationLevel: level,
            targetId
          });
        }
      }
      
      // Store content and update history
      setContent(prev => ({ ...prev, [type]: result }));
      
      // Add to history for this content type
      setContentHistory(prev => {
        const typeHistory = [...(prev[type] || [])];
        typeHistory.push({
          timestamp: Date.now(),
          content: result,
          parameters: { ...parameters }
        });
        
        // Limit history to 10 items per content type
        if (typeHistory.length > 10) {
          typeHistory.shift(); // Remove oldest
        }
        
        return { ...prev, [type]: typeHistory };
      });
      
      // Update current iteration to point to the latest
      setCurrentIteration(prev => ({
        ...prev,
        [type]: Math.max(0, (prev[type] || 0) + 1)
      }));
      
      // Clear progress and loading state
      setGenerationProgress(prev => ({ ...prev, [type]: 100 }));
      setTimeout(() => {
        setGenerationProgress(prev => ({ ...prev, [type]: 0 }));
      }, 1000);
      
      setLoading(prev => ({ ...prev, [type]: false }));
      
      return result;
    } catch (error) {
      console.error(`Error generating ${type} content:`, error);
      setLoading(prev => ({ ...prev, [type]: false }));
      setGenerationProgress(prev => ({ ...prev, [type]: 0 }));
      throw error;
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
        return <RedditView content={content} />;
        
      case '4chan':
        return <ChanView content={content} />;
        
      case 'twitter':
        return <TwitterView content={content} />;
        
      case 'blog':
        return <BlogView content={content} />;
        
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
          </div>
        </div>
        
        {/* Parameters panel */}
        {showParameters && (
          <div className="mb-4">
            <ContentParameters
              parameters={parameters}
              onParameterChange={(name, value) => 
                setParameters(prev => ({ ...prev, [name]: value }))
              }
              onReset={resetParameters}
              onApply={handleRegenerate}
            />
          </div>
        )}

        {/* Regeneration controls */}
        {content[activeTab] && (
          <div className="mb-4">
            <RegenerationControls
              contentType={activeTab}
              onRegenerate={handleTargetedRegeneration}
              isLoading={loading[activeTab]}
            />
          </div>
        )}
        
        {/* Progress bar */}
        {generationProgress[activeTab] > 0 && generationProgress[activeTab] < 100 && (
          <div className="mb-4">
            <ProgressBar 
              progress={generationProgress[activeTab]} 
              status={`Generating ${activeTab} content...`} 
            />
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