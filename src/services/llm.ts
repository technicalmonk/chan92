import axios from 'axios';
import { generatePlatformContent, checkLMStudioConnection, getAvailableModels as getLMStudioModels } from './lmstudio';

// Interface for LLM request parameters
interface LLMRequestParams {
  prompt: string;
  max_tokens?: number;
  temperature?: number;
  stop?: string[];
}

// Interface for Chat message
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// Interface for LLM chat request parameters
interface LLMChatRequestParams {
  messages: ChatMessage[];
  max_tokens?: number;
  temperature?: number;
  stop?: string[];
  model?: string;
}

// Interface for LLM response
interface LLMResponse {
  text: string;
  status: 'success' | 'error';
  error?: string;
  references?: Array<{
    text: string;
    author?: string;
    date?: string;
    page?: number;
    title?: string;
  }>;
}

// LM Studio API base URL and endpoints
const BASE_URL = 'http://localhost:1234/v1';
const COMPLETIONS_ENDPOINT = `${BASE_URL}/completions`;
const CHAT_COMPLETIONS_ENDPOINT = `${BASE_URL}/chat/completions`;

/**
 * Test if a URL is reachable
 * @param url The URL to test
 * @param timeout Timeout in milliseconds
 * @returns Promise<boolean> - True if the URL is reachable, false otherwise
 */
export async function isUrlReachable(url: string, timeout: number = 5000): Promise<boolean> {
  try {
    console.log(`Testing URL reachability: ${url}`);
    // Check for URL reachability using models endpoint instead of base URL
    // This avoids the "Unexpected endpoint" errors in LM Studio logs
    const testUrl = url.endsWith('/models') ? url : `${url}/models`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    const response = await fetch(testUrl, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    }).finally(() => clearTimeout(timeoutId));
    
    console.log(`URL reachability test response: ${response.status}`);
    return response.status < 500; // Consider anything below 500 as "reachable"
  } catch (error) {
    console.error(`Error testing URL ${url}:`, error);
    return false;
  }
}

/**
 * Check if the LM Studio API is available
 * @returns Promise<boolean> - True if the API is available, false otherwise
 */
export async function checkLLMAvailability(): Promise<boolean> {
  try {
    console.log('Checking LLM availability');
    return await checkLMStudioConnection();
  } catch (error) {
    console.error('Error checking LLM availability:', error);
    return false;
  }
}

/**
 * Get available models from LM Studio
 * @returns Promise<string[]> - List of available model names
 */
export async function getAvailableModels(): Promise<string[]> {
  return getLMStudioModels();
}

/**
 * Generate text using the LM Studio completions API
 * @param params LLMRequestParams - The parameters for the text generation
 * @returns Promise<LLMResponse> - The generated text or error
 */
export async function generateText(params: LLMRequestParams): Promise<LLMResponse> {
  try {
    // Get available models
    const models = await getAvailableModels();
    
    // Default to the first available model if we have any
    const model = models.length > 0 ? models[0] : 'model-identifier';
    
    // If max_tokens is not provided, set a default value
    const max_tokens = params.max_tokens || 4000;
    
    // If temperature is not provided, set a default value
    const temperature = params.temperature || 0.9;
    
    const response = await axios.post(COMPLETIONS_ENDPOINT, {
      model: model,
      prompt: params.prompt,
      max_tokens,
      temperature,
      stop: params.stop || []
    });
    
    return {
      text: response.data.choices[0].text,
      status: 'success'
    };
  } catch (error) {
    console.error('Error generating text:', error);
    return {
      text: '',
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Generate chat response using the LM Studio chat completions API
 * @param params LLMChatRequestParams - The parameters for the chat completion
 * @returns Promise<LLMResponse> - The generated response or error
 */
export async function generateChatResponse(params: LLMChatRequestParams): Promise<LLMResponse> {
  try {
    // First check if the API is available
    console.log('Checking LLM availability before chat request');
    const isAvailable = await checkLLMAvailability();
    if (!isAvailable) {
      console.warn('LLM API is not available, cannot generate chat response');
      
      // Try one more time with a direct ping to the API endpoint
      try {
        console.log('Attempting direct ping to chat endpoint');
        const pingResponse = await fetch(`${BASE_URL}/models`, { 
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        });
        console.log('Direct ping response:', pingResponse.status);
        
        if (pingResponse.ok) {
          console.log('Direct ping succeeded, proceeding with chat request despite availability check failure');
        } else {
          return {
            text: '',
            status: 'error',
            error: 'LLM API is not available. Please ensure LM Studio is running with the API server enabled on port 1234.'
          };
        }
      } catch (pingError) {
        console.error('Direct ping failed:', pingError);
        return {
          text: '',
          status: 'error',
          error: 'LLM API is not available. Please ensure LM Studio is running with the API server enabled on port 1234.'
        };
      }
    }
    
    // Use specified model or get available models
    let model = params.model;
    
    if (!model) {
      console.log('No model specified, fetching available models');
      const models = await getAvailableModels();
      console.log('Available models:', models);
      if (models.length > 0) {
        model = models[0];
        console.log('Selected model:', model);
      } else {
        console.error('No models available from the API');
        return {
          text: '',
          status: 'error',
          error: 'No models available from the LLM API. Please ensure a model is loaded in LM Studio.'
        };
      }
    } else {
      console.log(`Using specified model: ${model}`);
      // Validate that the model exists in the available models
      const models = await getAvailableModels();
      if (!models.includes(model)) {
        console.warn(`Specified model "${model}" not in available models list. Available models:`, models);
        if (models.length > 0) {
          console.log(`Falling back to first available model: ${models[0]}`);
          model = models[0];
        } else {
          console.error('No models available from the API');
          return {
            text: '',
            status: 'error',
            error: 'No models available from the LLM API. Please ensure a model is loaded in LM Studio.'
          };
        }
      }
    }
    
    // If max_tokens is not provided, use -1 for unlimited tokens
    const max_tokens = params.max_tokens === undefined ? -1 : params.max_tokens;
    
    // If temperature is not provided, set a default value
    const temperature = params.temperature || 0.7;
    
    console.log('Sending chat request to:', CHAT_COMPLETIONS_ENDPOINT);
    console.log('Request payload:', {
      model,
      messagesCount: params.messages.length,
      max_tokens,
      temperature,
      stop: params.stop || []
    });
    
    // Try using fetch first, which often handles CORS better
    try {
      const response = await fetch(CHAT_COMPLETIONS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: model,
          messages: params.messages,
          max_tokens,
          temperature,
          stop: params.stop || []
        })
      });
      
      console.log('Chat response received with fetch, status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        
        if (!data || !data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
          console.error('Invalid response structure:', data);
          return {
            text: '',
            status: 'error',
            error: 'Received invalid response structure from the LLM API'
          };
        }
        
        if (!data.choices[0].message || !data.choices[0].message.content) {
          console.error('Missing message content in response:', data.choices[0]);
          return {
            text: '',
            status: 'error',
            error: 'Received response with missing message content from the LLM API'
          };
        }
        
        const responseData: LLMResponse = {
          text: data.choices[0].message.content,
          status: 'success'
        };
        
        // Add references if they exist (from LocalDocs integration)
        if (data.choices[0].references) {
          responseData.references = data.choices[0].references;
        }
        
        return responseData;
      } else {
        console.error('Fetch returned error status:', response.status);
        throw new Error(`Fetch error: ${response.status}`);
      }
    } catch (fetchError) {
      console.warn('Fetch approach failed, falling back to axios:', fetchError);
    }
    
    // Fall back to axios if fetch fails
    const response = await axios.post(CHAT_COMPLETIONS_ENDPOINT, {
      model: model,
      messages: params.messages,
      max_tokens,
      temperature,
      stop: params.stop || []
    }, {
      timeout: 60000, // Increased timeout for generation requests
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Chat response received with axios:', response.status);
    
    if (!response.data || !response.data.choices || !Array.isArray(response.data.choices) || response.data.choices.length === 0) {
      console.error('Invalid response structure:', response.data);
      return {
        text: '',
        status: 'error',
        error: 'Received invalid response structure from the LLM API'
      };
    }
    
    if (!response.data.choices[0].message || !response.data.choices[0].message.content) {
      console.error('Missing message content in response:', response.data.choices[0]);
      return {
        text: '',
        status: 'error',
        error: 'Received response with missing message content from the LLM API'
      };
    }
    
    const responseData: LLMResponse = {
      text: response.data.choices[0].message.content,
      status: 'success'
    };
    
    // Add references if they exist (from LocalDocs integration)
    if (response.data.choices[0].references) {
      responseData.references = response.data.choices[0].references;
    }
    
    return responseData;
  } catch (error) {
    console.error('Error generating chat response:', error);
    let errorMessage = 'Unknown error occurred';
    
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNREFUSED' || error.message.includes('Network Error')) {
        errorMessage = 'Could not connect to the LLM API. Please ensure LM Studio is running with the API server enabled on port 1234.';
      } else if (error.response) {
        errorMessage = `Server responded with error: ${error.response.status} - ${error.response.statusText}`;
        console.error('Response data:', error.response.data);
      } else if (error.request) {
        errorMessage = 'No response received from the LLM API server. Check if it is running correctly.';
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    return {
      text: '',
      status: 'error',
      error: errorMessage
    };
  }
}

/**
 * Generate mock content when the LLM is not available
 * @param type The type of content to generate
 * @returns A string of mock content
 */
export function generateMockContent(type: 'reddit' | '4chan' | 'twitter' | 'blog'): string {
  const setupInstructions = `
## LM Studio Server Not Connected

The application cannot connect to the LM Studio local LLM server. Please follow these steps to set it up:

1. Download and install LM Studio from [the official website](https://lmstudio.ai)
2. Launch the LM Studio application
3. Load your preferred model
4. Enable the local API server
5. Make sure the server is running on port 1234
6. Ensure no firewall is blocking the connection
7. Restart this application

If the problem persists, check if another application might be using port 1234.
`;

  const mockContent = {
    reddit: `# No LLM Connection Available

**Posted by u/system_status • just now • 0 upvotes**

The LM Studio local LLM server is currently not available. Please make sure it's running on port 1234.

**Comments:**

**u/helper_bot • 1 point**
To connect, open the LM Studio application and enable the API server.

${setupInstructions}`,
    
    '4chan': `>>12345678 (OP)
No LLM connection available. Please make sure the LM Studio application is running with the API server enabled on port 1234.

>>12345679
>not having your LLM running
ngmi anon

${setupInstructions}`,
    
    twitter: `@AIAssistant
Unable to connect to local LLM. Please make sure LM Studio is running with the API server enabled on port 1234. #LocalAI

@TechSupport
For help connecting to your local LLM, check the LM Studio documentation at https://lmstudio.ai/docs

${setupInstructions}`,
    
    blog: `## Connection Error

The local LLM connection is currently unavailable. This means the application cannot generate content based on your document.

To fix this issue:

1. Open the LM Studio desktop application
2. Load your preferred model
3. Enable the API server
4. Make sure it's running on port 1234
5. Refresh this page

${setupInstructions}`
  };
  
  return mockContent[type];
}

/**
 * Format references from LLM for display
 * @param references Array of reference objects
 * @returns Formatted string with references or empty string if no references
 */
export function formatReferences(references?: Array<{
  text: string;
  author?: string;
  date?: string;
  page?: number;
  title?: string;
}>): string {
  if (!references || references.length === 0) {
    return '';
  }

  let formattedRefs = '## References\n\n';
  
  references.forEach((ref, index) => {
    formattedRefs += `### Source ${index + 1}${ref.title ? `: ${ref.title}` : ''}\n\n`;
    
    if (ref.author) {
      formattedRefs += `**Author**: ${ref.author}\n\n`;
    }
    
    if (ref.date) {
      formattedRefs += `**Date**: ${ref.date}\n\n`;
    }
    
    if (ref.page) {
      formattedRefs += `**Page**: ${ref.page}\n\n`;
    }
    
    formattedRefs += `${ref.text}\n\n`;
  });
  
  return formattedRefs;
}

/**
 * Generate content based on the book text for a specific platform
 * @param bookText Text extracted from the book
 * @param type Platform type to generate content for
 * @param model Optional model ID to use
 * @returns Promise<string> - Generated content
 */
export async function generateContent(
  bookText: string, 
  type: 'reddit' | '4chan' | 'twitter' | 'blog',
  model?: string
): Promise<string> {
  try {
    // Check if the LLM API is available
    const isAvailable = await checkLLMAvailability();
    
    if (!isAvailable) {
      console.log('LLM API not available, using mock data');
      return generateMockContent(type);
    }
    
    console.log(`Generating ${type} content with ${model || 'default'} model`);
    
    // Get user preferences for style if available
    let style = 'casual';
    try {
      // Check if we're in a browser environment
      if (typeof window !== 'undefined') {
        const storedPrefs = localStorage.getItem('user-preferences');
        if (storedPrefs) {
          const prefs = JSON.parse(storedPrefs);
          if (prefs.contentGeneration) {
            switch (type) {
              case 'reddit':
                style = prefs.contentGeneration.redditStyle || 'casual';
                break;
              case '4chan':
                style = prefs.contentGeneration.chanStyle || 'neutral';
                break;
              case 'blog':
                style = prefs.contentGeneration.blogStyle || 'professional';
                break;
              // Twitter doesn't have a style setting, but uses max length
            }
          }
        }
      }
    } catch (error) {
      console.error('Error getting user preferences:', error);
    }
    
    // Call the platform-specific content generation
    return await generatePlatformContent(bookText, type, model, style);
  } catch (error) {
    console.error(`Error generating ${type} content:`, error);
    // Return mock content if generation fails
    return generateMockContent(type);
  }
} 