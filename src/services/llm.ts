import axios from 'axios';
import {
  getActiveProviderName,
  getAvailableProviderWithFallback,
} from './llm-provider';
import { generatePlatformContent as generatePlatformContentKoboldcpp } from './koboldcpp';

interface LLMRequestParams {
  prompt: string;
  max_tokens?: number;
  temperature?: number;
  stop?: string[];
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface LLMChatRequestParams {
  messages: ChatMessage[];
  max_tokens?: number;
  temperature?: number;
  stop?: string[];
  model?: string;
}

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

export async function isUrlReachable(url: string, timeout: number = 5000): Promise<boolean> {
  try {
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

    return response.status < 500;
  } catch (error) {
    console.error(`Error testing URL ${url}:`, error);
    return false;
  }
}

export async function checkLLMAvailability(): Promise<boolean> {
  try {
    console.log('Checking LLM availability');
    const provider = await getAvailableProviderWithFallback();
    return provider !== null;
  } catch (error) {
    console.error('Error checking LLM availability:', error);
    return false;
  }
}

export async function getAvailableModels(): Promise<string[]> {
  try {
    const provider = await getAvailableProviderWithFallback();
    if (provider) {
      return provider.getAvailableModels();
    }
    return [];
  } catch (error) {
    console.error('Error getting available models:', error);
    return [];
  }
}

export async function generateText(params: LLMRequestParams): Promise<LLMResponse> {
  try {
    const provider = await getAvailableProviderWithFallback();
    if (!provider) {
      return { text: '', status: 'error', error: 'No LLM provider available' };
    }

    const models = await provider.getAvailableModels();
    const model = models.length > 0 ? models[0] : 'model-identifier';
    const max_tokens = params.max_tokens || 4000;
    const temperature = params.temperature || 0.9;

    const baseUrl = provider.baseUrl;
    const response = await axios.post(`${baseUrl}/completions`, {
      model,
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

export async function generateChatResponse(params: LLMChatRequestParams): Promise<LLMResponse> {
  try {
    const provider = await getAvailableProviderWithFallback();
    if (!provider) {
      return {
        text: '',
        status: 'error',
        error: 'No LLM provider available. Please ensure Koboldcpp (port 5001) is running.'
      };
    }

    let model = params.model;

    if (!model) {
      const models = await provider.getAvailableModels();
      if (models.length > 0) {
        model = models[0];
      } else {
        return {
          text: '',
          status: 'error',
          error: `No models available from ${provider.displayName}. Please ensure a model is loaded.`
        };
      }
    }

    const max_tokens = params.max_tokens === undefined ? -1 : params.max_tokens;
    const temperature = params.temperature || 0.7;
    const baseUrl = provider.baseUrl;

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: params.messages,
          max_tokens,
          temperature,
          stop: params.stop || []
        })
      });

      if (response.ok) {
        const data = await response.json();

        if (!data?.choices?.[0]?.message?.content) {
          return {
            text: '',
            status: 'error',
            error: 'Received invalid response structure from the LLM API'
          };
        }

        const responseData: LLMResponse = {
          text: data.choices[0].message.content,
          status: 'success'
        };

        if (data.choices[0].references) {
          responseData.references = data.choices[0].references;
        }

        return responseData;
      }
    } catch (fetchError) {
      console.warn('Fetch approach failed, falling back to axios:', fetchError);
    }

    const response = await axios.post(`${baseUrl}/chat/completions`, {
      model,
      messages: params.messages,
      max_tokens,
      temperature,
      stop: params.stop || []
    }, {
      timeout: 60000,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });

    if (!response.data?.choices?.[0]?.message?.content) {
      return {
        text: '',
        status: 'error',
        error: 'Received invalid response structure from the LLM API'
      };
    }

    const responseData: LLMResponse = {
      text: response.data.choices[0].message.content,
      status: 'success'
    };

    if (response.data.choices[0].references) {
      responseData.references = response.data.choices[0].references;
    }

    return responseData;
  } catch (error) {
    console.error('Error generating chat response:', error);
    let errorMessage = 'Unknown error occurred';

    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNREFUSED' || error.message.includes('Network Error')) {
        errorMessage = 'Could not connect to Koboldcpp. Please ensure it is running on port 5001.';
      } else if (error.response) {
        errorMessage = `Server responded with error: ${error.response.status} - ${error.response.statusText}`;
      } else if (error.request) {
        errorMessage = 'No response received from the LLM API server.';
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

export function generateMockContent(type: 'reddit' | '4chan' | 'twitter' | 'blog'): string {
  const setupInstructions = `
## Koboldcpp Server Not Connected

The application cannot connect to the Koboldcpp local LLM server. Please follow these steps to set it up:

1. Download koboldcpp.exe from [the releases page](https://github.com/lostruins/koboldcpp/releases/latest)
2. Run koboldcpp.exe and load a GGUF model
3. The server will start on port 5001 by default
4. Make sure the server is running on port 5001
5. Ensure no firewall is blocking the connection
6. Restart this application

If the problem persists, check if another application might be using port 5001.
`;

  const mockContent = {
    reddit: `# No LLM Connection Available

**Posted by u/system_status • just now • 0 upvotes**

The Koboldcpp local LLM server is currently not available. Please make sure it's running on port 5001.

**Comments:**

**u/helper_bot • 1 point**
To connect, run koboldcpp.exe and load a model.

${setupInstructions}`,

    '4chan': `>>12345678 (OP)
No LLM connection available. Please make sure Koboldcpp is running on port 5001.

>>12345679
>not having your LLM running
ngmi anon

${setupInstructions}`,

    twitter: `@AIAssistant
Unable to connect to local LLM. Please make sure Koboldcpp is running on port 5001. #LocalAI

@TechSupport
For help connecting to your local LLM, check the Koboldcpp documentation at https://github.com/lostruins/koboldcpp

${setupInstructions}`,

    blog: `## Connection Error

The local LLM connection is currently unavailable. This means the application cannot generate content based on your document.

To fix this issue:

1. Run koboldcpp.exe and load a GGUF model
2. The server starts on port 5001 by default
3. Refresh this page

${setupInstructions}`
  };

  return mockContent[type];
}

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

export async function generateContent(
  bookText: string,
  type: 'reddit' | '4chan' | 'twitter' | 'blog',
  model?: string
): Promise<string> {
  try {
    const isAvailable = await checkLLMAvailability();

    if (!isAvailable) {
      console.log('LLM API not available, using mock data');
      return generateMockContent(type);
    }

    let style = 'casual';
    try {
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
            }
          }
        }
      }
    } catch (error) {
      console.error('Error getting user preferences:', error);
    }

    return await generatePlatformContentKoboldcpp(bookText, type, model, style);
  } catch (error) {
    console.error(`Error generating ${type} content:`, error);
    return generateMockContent(type);
  }
}
