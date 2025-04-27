import axios from 'axios';
import { selectBookChunk } from './book';

// LM Studio API configuration
const LMSTUDIO_API_URL = 'http://localhost:1234/v1';
const API_KEY = 'lm-studio'; // Default API key for LM Studio

// Use the Next.js API endpoint to proxy requests to LM Studio
const NEXT_API_ENDPOINT = '/api/lmstudio/proxy';

// Types for the LM Studio API
export interface LMStudioChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// Note: This interface defines the payload structure used in the POST requests
// but is not directly referenced as a type annotation in the code
// It's kept for documentation purposes

interface ModelInfo {
  id: string;
  object: string;
  owned_by: string;
  permission: Record<string, unknown>[];
}

interface ModelsResponse {
  data: ModelInfo[];
  object: string;
}

/**
 * Check if LM Studio API is available
 */
export async function checkLMStudioConnection(retryCount = 2): Promise<boolean> {
  try {
    // Define the messages payload - needed for both POST and OPTIONS
    const payload = {
      model: "empty_model_check",
      messages: [
        { role: 'system', content: 'Connection test' },
        { role: 'user', content: 'Connection test message' }
      ]
    };
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    };
    
    // Skip OPTIONS and directly try POST for connection check
    console.log('Testing LM Studio connection with direct POST');
    
    try {
      // Then send the actual POST request with timeout
      await axios.post(
        `${LMSTUDIO_API_URL}/chat/completions`, 
        payload,
        { 
          headers, 
          withCredentials: false,
          timeout: 10000 // 10 second timeout to prevent hanging requests
        }
      );
      
      return true;
    } catch (connectionError: unknown) {
      // Even if we get a model-related error, if we can connect, return true
      if (axios.isAxiosError(connectionError) && connectionError.response && 
         (connectionError.response.status === 400 || connectionError.response.status === 404)) {
        // The server is running but the model might not be loaded or found
        // This is still a successful connection
        console.log('Connection test failed with 400/404, but server is responsive');
        return true;
      }
      
      // For connection reset or timeout errors, retry if we have retries left
      if (axios.isAxiosError(connectionError) && 
         (connectionError.code === 'ECONNRESET' || 
          connectionError.code === 'ECONNABORTED' || 
          connectionError.code === 'ETIMEDOUT') && 
          retryCount > 0) {
        console.log(`Connection issue (${connectionError.code}) detected, retrying (${retryCount} retries left)`);
        // Wait a short time before retrying
        await new Promise(resolve => setTimeout(resolve, 2000));
        return checkLMStudioConnection(retryCount - 1);
      }
      
      throw connectionError;
    }
  } catch (error: unknown) {
    console.error('Error connecting to LM Studio API:', error);
    return false;
  }
}

/**
 * Get available models from LM Studio
 */
export async function getAvailableModels(): Promise<string[]> {
  try {
    // Add timeout to avoid hanging requests
    const response = await axios.get<ModelsResponse>(`${LMSTUDIO_API_URL}/models`, {
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
      },
      timeout: 5000, // 5 second timeout
    });
    
    if (response.data && response.data.data && Array.isArray(response.data.data)) {
      return response.data.data.map(model => model.id);
    }
    
    // If we didn't get a proper response with models, provide a fallback model
    console.warn('No models returned from LM Studio API, using fallback model');
    return ['llama3'];
  } catch (error: unknown) {
    console.error('Error getting available models:', error);
    
    // Add specific handling for network errors
    if (axios.isAxiosError(error) && !error.response) {
      console.error('Network error when connecting to LM Studio. Is it running?');
      // This is likely a network connection error (server not available)
      if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || error.message.includes('Network Error')) {
        console.error('Cannot connect to LM Studio server. Please ensure it is running on port 1234 with API access enabled.');
      }
    }
    
    // If we can't get models, return a fallback model name
    return ['llama3'];
  }
}

/**
 * Save a chat response to a markdown file via API call
 */
async function saveChatToMarkdown(prompt: string, response: string): Promise<string> {
  try {
    const result = await axios.post('/api/posts/save', {
      prompt,
      response
    });
    
    console.log('Chat saved to markdown via API');
    return result.data.path;
  } catch (error) {
    console.error('Error saving chat to markdown:', error);
    return '';
  }
}

/**
 * Generate content using the chat completions endpoint
 */
export async function generateChatCompletion(
  prompt: string,
  systemPrompt: string = 'You are a helpful assistant.',
  model: string = '',
  temperature: number = 0.7,
  maxTokens: number = 2000,
  retryCount = 1
): Promise<string> {
  try {
    // If no model specified, get the first available model
    if (!model) {
      console.log('No model specified, fetching available models');
      const models = await getAvailableModels();
      if (models.length === 0) {
        throw new Error('No models available in LM Studio');
      }
      model = models[0];
      console.log(`Selected model: ${model}`);
    } else {
      console.log(`Using specified model: ${model}`);
    }
    
    console.log(`Attempting to generate chat completion with model: ${model}`);
    
    // Prepare the request payload
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ];
    
    const payload = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    
    console.log(`API Request payload structure:`, {
      model: payload.model,
      temperature: payload.temperature,
      max_tokens: payload.max_tokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `${prompt.substring(0, 50)}... (${prompt.length} chars)` }
      ]
    });
    
    // Use Next.js API as a proxy to avoid CORS issues
    console.log('Making POST request via Next.js API proxy');
    
    try {
      // Make the actual request through our proxy with timeout
      const response = await axios.post(NEXT_API_ENDPOINT, {
        endpoint: 'chat/completions',
        payload
      }, {
        timeout: 30000 // 30 second timeout for generation requests
      });
      
      // Detailed logging of the response
      console.log('Received response from API proxy:', {
        status: response.status,
        statusText: response.statusText,
        hasData: !!response.data,
        dataType: typeof response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        dataStringified: JSON.stringify(response.data).substring(0, 200) + '...'
      });
      
      // More robust checking of response structure
      if (!response.data) {
        console.error('Empty response data from API proxy');
        throw new Error('Empty response from API proxy');
      }
      
      if (!response.data.content && !response.data.error) {
        console.error('Invalid response structure - missing both content and error:', response.data);
        throw new Error('Invalid response structure from API proxy - missing content');
      }
      
      // Check if there's an error in the response
      if (response.data.error) {
        console.error('Error in API proxy response:', response.data.error);
        throw new Error(`API error: ${response.data.error}`);
      }
      
      const content = response.data.content;
      
      if (!content) {
        console.error('Content field is empty in API response');
        throw new Error('Empty content in API response');
      }
      
      console.log(`Successfully generated content - received ${content.length} characters`);
      
      // Save the chat to a markdown file via API
      await saveChatToMarkdown(prompt, content);
      
      return content;
    } catch (requestError: unknown) {
      // If we get a network-related error and have retries left, try again
      if (axios.isAxiosError(requestError)) {
        // Log detailed info about the error
        console.error('Axios error in generateChatCompletion:', {
          message: requestError.message,
          code: requestError.code,
          isAxiosError: true,
          request: requestError.request ? 'Request present' : 'No request object',
          response: requestError.response ? {
            status: requestError.response.status,
            statusText: requestError.response.statusText,
            data: requestError.response.data
          } : 'No response object',
          config: requestError.config ? {
            url: requestError.config.url,
            method: requestError.config.method,
            timeout: requestError.config.timeout,
            headers: requestError.config.headers
          } : 'No config object'
        });
        
        if ((requestError.code === 'ECONNRESET' || 
             requestError.code === 'ECONNABORTED' || 
             requestError.message.includes('Network Error')) && 
            retryCount > 0) {
          
          console.log(`Network error (${requestError.code || 'network error'}) during content generation, retrying (${retryCount} retries left)`);
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, 3000));
          return generateChatCompletion(prompt, systemPrompt, model, temperature, maxTokens, retryCount - 1);
        }
        
        // Check if the response contains the actual error message
        if (requestError.response && requestError.response.data) {
          const responseData = requestError.response.data;
          if (responseData.error) {
            throw new Error(`API error: ${responseData.error}`);
          }
        }
      } else {
        // For non-Axios errors, log what we can
        console.error('Non-Axios error in request:', requestError);
      }
      
      // Otherwise, rethrow the error
      throw requestError;
    }
  } catch (error: unknown) {
    console.error('Error generating chat completion:', error);
    
    // Provide a helpful error message
    let errorMessage = 'Failed to generate content';
    
    if (axios.isAxiosError(error)) {
      // Log detailed error information
      console.error('Axios error details:', {
        code: error.code,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
        request: error.request ? 'Request present' : 'No request object'
      });
      
      // Network error specific handling
      if (!error.response) {
        if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Cannot connect to LM Studio server. Please ensure it is running on port 1234 with API access enabled.';
        } else if (error.code === 'ECONNABORTED') {
          errorMessage = 'Request to LM Studio timed out. The server might be overloaded or not responding.';
        } else if (error.code === 'ECONNRESET') {
          errorMessage = 'Connection was reset. LM Studio server may have closed the connection unexpectedly.';
        } else if (error.message.includes('Network Error')) {
          errorMessage = 'Network error when connecting to LM Studio. Please check if the server is running properly.';
        }
      } else if (error.response?.status === 500) {
        errorMessage = 'The server encountered an error processing your request. Check if LM Studio is running correctly.';
      } else if (error.response?.status === 404) {
        errorMessage = 'API endpoint not found. The proxy endpoint may be misconfigured.';
      } else {
        errorMessage = `Error: ${error.response?.data?.error || error.message}`;
      }
    } else if (error instanceof Error) {
      errorMessage = `Error: ${error.message}`;
    }
    
    // Add a specific message to help users get LM Studio running
    if (errorMessage.includes('Cannot connect') || errorMessage.includes('Network error')) {
      errorMessage += ' Please install and run LM Studio from https://lmstudio.ai/ and enable the local server in Settings > API Server.';
    }
    
    throw new Error(errorMessage);
  }
}

/**
 * Generate content for replies/comments based on an original post
 * @param originalPost The original post content to generate replies for
 * @param platform The platform being used (reddit, 4chan, twitter)
 * @param model The model to use for generation
 * @param style The style to use for generation
 * @param numReplies Number of replies to generate
 * @returns Generated replies content
 */
export async function generateReplies(
  originalPost: string,
  platform: string,
  model: string = '',
  style: string = 'casual',
  numReplies: number = 3
): Promise<string> {
  console.log(`Generating ${numReplies} ${platform} replies to original post`);
  
  let systemPrompt = '';
  let prompt = '';
  
  switch (platform) {
    case 'reddit':
      systemPrompt = `You are an expert at creating realistic Reddit comments with proper formatting.`;
      prompt = `Create ${numReplies} Reddit comments in response to the following post. Use a ${style} style.
      Make the comments feel authentic with different perspectives and writing styles as if from different users.
      
      FORMAT INSTRUCTIONS:
      1. Number each comment as "Comment 1: [Brief description of the perspective]", "Comment 2: [Brief description]", etc.
      2. Format each comment with a username like "Username: username123456"
      3. Make usernames look realistic and vary the styles (some with numbers, some without, etc.)
      4. Each comment should have different writing styles, lengths, and tones
      5. Include some formatting like *italics*, **bold**, or bullet points as appropriate
      6. Some comments should agree with the post, others should disagree or ask questions
      7. Make sure there's clear separation between comments
      
      ORIGINAL REDDIT POST:
      ${originalPost}`;
      break;
      
    case '4chan':
      systemPrompt = `You are an expert at creating realistic 4chan replies with proper formatting.`;
      prompt = `Create ${numReplies} 4chan replies to the following post. Use a ${style} style.
      Make the replies feel authentic to 4chan culture with different perspectives and writing styles.
      
      FORMAT INSTRUCTIONS:
      1. Number each reply as "Reply 1: [Brief description of the replier]", "Reply 2: [Brief description]", etc.
      2. Each reply should have different writing styles, lengths, and tones
      3. Use 4chan-specific language and formats including occasional greentext (>) for storytelling or quoting
      4. Some replies should be sarcastic, some serious, some questioning
      5. Include typical 4chan abbreviations and speech patterns
      6. Make sure there's clear separation between replies
      
      ORIGINAL 4CHAN POST:
      ${originalPost}`;
      break;
      
    case 'twitter':
      systemPrompt = `You are an expert at creating engaging Twitter/X replies with proper formatting.`;
      prompt = `Create ${numReplies} Twitter/X replies to the following tweet. Use a ${style} style.
      Include a variety of reply types such as agreements, disagreements, questions, and quote tweets.
      
      FORMAT INSTRUCTIONS:
      1. Format each reply as "Reply 1: [Type of reply, e.g. Agreement]", "Reply 2: [Type]", etc.
      2. Replies should be short and concise (under 280 characters each) 
      3. Include occasional @mentions, hashtags, and emojis where appropriate
      4. For quote tweets, use the format "Quote Tweet 3: [Brief description]" and then show how the quote would look
      5. Vary between short quippy replies and slightly longer thoughts
      6. Some replies should ask questions to the original poster
      7. Make sure there's clear separation between replies
      
      ORIGINAL TWEET:
      ${originalPost}`;
      break;
      
    default:
      throw new Error(`Unsupported platform for replies: ${platform}`);
  }
  
  try {
    const result = await generateChatCompletion(
      prompt,
      systemPrompt,
      model,
      0.75, // Slightly higher temperature for more diverse replies
      1500  // Smaller token limit for replies
    );
    
    console.log(`Successfully generated ${platform} replies - received ${result.length} characters`);
    return result;
  } catch (error) {
    console.error(`Error generating ${platform} replies:`, error);
    
    // Provide a simple fallback for replies if generation fails
    return `**Unable to generate replies**\n\nThe system encountered an error while generating replies to the original post.`;
  }
}

/**
 * Generate specific platform content from book text
 * @param bookText The book text to generate content from
 * @param platform The platform to generate content for (reddit, 4chan, twitter, blog)
 * @param model The model to use for generation
 * @param style The style to use for generation (casual, professional, etc.)
 * @param focus Optional focus area within the book
 * @param documentId The document ID for tracking chunk selection
 * @param emphasis Optional character or theme emphasis
 * @param depth Optional depth of content (light, standard, in-depth)
 * @returns Generated content as markdown string
 */
export async function generatePlatformContent(
  bookText: string, 
  platform: string,
  model: string = '',
  style: string = 'casual',
  focus: string = '',
  documentId: string = '',
  emphasis: string = '',
  depth: 'light' | 'standard' | 'in-depth' = 'standard'
): Promise<string> {
  // Ensure we have actual content to process
  if (!bookText || bookText.trim().length < 10) {
    console.error('Insufficient book content provided to generatePlatformContent');
    return `Error: Insufficient content to generate ${platform} content. Please provide a longer document.`;
  }

  console.log(`Generating ${platform} content with ${bookText.length} characters of book text`);
  console.log(`Generation parameters - model: ${model}, style: ${style}, focus: ${focus}, emphasis: ${emphasis}, depth: ${depth}`);
  
  // Get max size to include based on platform and depth - use smaller chunks to avoid disconnections
  let maxContentSize = 2000; // Default reduced to 2000
  
  // Adjust content size based on depth, but keep sizes smaller to prevent LM Studio disconnections
  switch (depth) {
    case 'light':
      maxContentSize = 1500;
      break;
    case 'standard':
      maxContentSize = 2000;
      break;
    case 'in-depth':
      maxContentSize = 3000; // Reduced from 6000
      break;
  }
  
  console.log(`Using max content size: ${maxContentSize} characters based on depth: ${depth}`);
  
  // Use the selectBookChunk function to get a random chunk from the middle of the book
  // If documentId is not provided, generate a random one to ensure different chunks
  const chunkDocumentId = documentId || `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  const bookChunk = selectBookChunk(bookText, chunkDocumentId, maxContentSize);
  
  // Log the actual size of content being sent
  console.log(`Selected book chunk length: ${bookChunk.length} characters (original was ${bookText.length})`);
  
  // Create platform-specific prompt
  let systemPrompt = '';
  let prompt = '';
  
  // Build focus and emphasis parts if provided
  const focusPart = focus ? `Focus on this specific area: ${focus}.` : '';
  const emphasisPart = emphasis ? `Emphasize this character or theme: ${emphasis}.` : '';
  const depthPart = `Use a ${depth} level of detail and analysis.`;
  
  // Set a more specific instruction to help the model understand what to do with a smaller context
  const sizeConstraint = `Since you're working with a limited excerpt, focus on creating quality content based on this specific chunk rather than the entire book.`;
  
  // For recursive generation, we'll modify prompts for social platforms to only generate the original post
  switch (platform) {
    case 'reddit':
      systemPrompt = `You are an expert at creating realistic Reddit content with proper formatting and structure.`;
      prompt = `Create ONLY the original post for a Reddit thread based on the following book excerpt. Use a ${style} style.
      Do not include any comments or replies - just create a compelling main post that would generate discussion.
      
      FORMAT INSTRUCTIONS:
      1. Start with a clear, engaging title using the format "Title: [Your Title]"
      2. Then include "Hey fellow Redditors," or a similar greeting
      3. Write a well-structured post with paragraphs, bullet points, or numbered lists as appropriate
      4. End with a question or call for discussion
      5. Make sure the post looks exactly like a real Reddit post with proper spacing and formatting
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;
      
    case '4chan':
      systemPrompt = `You are an expert at creating realistic 4chan content with proper formatting and structure.`;
      prompt = `Create ONLY the original post for a 4chan thread based on the following book excerpt. Use a ${style} style.
      Do not include any replies - just create an authentic original post that would generate responses.
      
      FORMAT INSTRUCTIONS:
      1. Start with a thread title using the format "Title: OP got tired of [something]" or similar
      2. Then write "Hey guys," or a similar casual greeting
      3. Write the post in a casual, conversational style using paragraphs as needed
      4. Use greentext (>) sparingly if appropriate for the content
      5. End with a question to encourage replies
      6. Make sure the post looks exactly like a real 4chan post with proper spacing and formatting
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;
      
    case 'twitter':
      systemPrompt = `You are an expert at creating engaging Twitter/X content with proper formatting.`;
      prompt = `Create ONLY the main tweet thread based on the following book excerpt. Use a ${style} style.
      Do not include any replies or comments - just create compelling original tweets that would generate engagement.
      
      FORMAT INSTRUCTIONS:
      1. Start with "Tweet 1:" for the first tweet
      2. If you need to create a thread, continue with "Tweet 2:", "Tweet 3:", etc.
      3. Keep each tweet under 280 characters
      4. Use appropriate hashtags (like #BookInsights or topic-relevant tags)
      5. Use line breaks strategically for readability
      6. Include questions or calls to action to encourage engagement
      7. Make sure the tweets look exactly like real tweets with proper spacing and formatting
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;
      
    case 'blog':
      // Blog post remains unchanged - generate complete content
      systemPrompt = `You are an expert blogger who creates compelling, well-structured content.`;
      prompt = `Create a blog post based on the following book excerpt. Use a ${style} style.
      
      FORMAT INSTRUCTIONS:
      1. Start with a compelling title (format: "Title: [Your Title]")
      2. Include a brief introduction that hooks the reader
      3. Structure the post with clear headings (use Markdown: # for main title, ## for section titles, ### for subsections)
      4. Use appropriate formatting like bullet points, numbered lists, and emphasis where needed
      5. Include a "Takeaways:" section at the end with key points as bullet points
      6. Add an "Additional Resources:" section if relevant
      7. Make sure the blog post is visually well-structured with proper spacing between sections
      
      Your blog post should be substantial and informative.
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;
      
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
  
  // Log prompt details without exposing the full content
  console.log(`Generated prompt for ${platform} content - length: ${prompt.length} characters`);
  console.log(`System prompt: "${systemPrompt}"`);
  console.log(`User prompt begins with: "${prompt.substring(0, 100)}..."`);
  
  // Try with multiple retries to handle potential disconnections
  const MAX_RETRIES = 2;
  let retriesLeft = MAX_RETRIES;
  let lastError = null;
  
  while (retriesLeft >= 0) {
    try {
      // Try to generate content
      console.log(`Calling generateChatCompletion for ${platform} content (retries left: ${retriesLeft})`);
      
      // If we're retrying, consider reducing the complexity further
      const retryTemperature = retriesLeft < MAX_RETRIES ? 0.5 : 0.7; // Lower temperature on retries
      const retryMaxTokens = 2000 - ((MAX_RETRIES - retriesLeft) * 500); // Reduce token count on retries
      
      const originalContent = await generateChatCompletion(
        prompt, 
        systemPrompt, 
        model, 
        retryTemperature,
        retryMaxTokens
      );
      
      // Log success
      console.log(`Successfully generated ${platform} original content - received ${originalContent.length} characters`);
      
      // For blog posts, return as is (no recursive generation needed)
      if (platform === 'blog') {
        return originalContent;
      }
      
      // For platforms that need recursive generation, generate the replies based on original content
      try {
        console.log(`Starting recursive generation for ${platform} replies...`);
        
        // Number of replies to generate based on depth
        const numReplies = depth === 'light' ? 2 : (depth === 'standard' ? 4 : 6);
        
        // Generate replies to the original post
        const replies = await generateReplies(
          originalContent,
          platform,
          model,
          style,
          numReplies
        );
        
        // Combine original content with replies
        const fullContent = `${originalContent}\n\n---\n\n${replies}`;
        
        console.log(`Completed recursive generation - final content is ${fullContent.length} characters`);
        
        return fullContent;
      } catch (replyError) {
        console.error(`Error during recursive reply generation:`, replyError);
        
        // If reply generation fails, still return the original content with an error note
        return `${originalContent}\n\n---\n\n**Note:** Could not generate replies due to an error.`;
      }
      
    } catch (error) {
      lastError = error;
      console.error(`Error in generatePlatformContent for ${platform} (retry ${MAX_RETRIES - retriesLeft}):`, error);
      
      // Check if the error is due to disconnection or network issues
      const errorStr = String(error);
      if (
        errorStr.includes('disconnect') || 
        errorStr.includes('Network Error') || 
        errorStr.includes('timeout') ||
        errorStr.includes('reset')
      ) {
        if (retriesLeft > 0) {
          // Add exponential backoff
          const waitTime = 1000 * Math.pow(2, MAX_RETRIES - retriesLeft);
          console.log(`Waiting ${waitTime}ms before retry ${MAX_RETRIES - retriesLeft + 1}...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          retriesLeft--;
          continue;
        }
      }
      
      // For other types of errors or if we've exhausted retries, break the loop
      break;
    }
  }
  
  // If we get here, all retries failed
  // Generate a fallback simple response to avoid completely failing
  if (lastError) {
    console.warn(`All retries failed for ${platform} content. Using fallback content generation.`);
    
    // Provide a simple fallback response that explains the issue to the user
    return `# Could not generate complete ${platform} content
    
Unfortunately, the content generation was interrupted due to connection issues with the LM Studio model.

**Error details:** ${lastError instanceof Error ? lastError.message : 'Unknown error'}

**What you can try:**
- Run this generation again with a smaller chunk size
- Restart LM Studio and ensure its API Server is running properly
- Try selecting a different model in LM Studio that requires less memory

**About the book excerpt:**
The selected excerpt was ${bookChunk.length} characters long, from a position about ${Math.round((bookChunk.indexOf(bookChunk.substring(0, 50)) / bookText.length) * 100)}% into the book.

**First few lines of the excerpt:**
> ${bookChunk.split('\n').slice(0, 3).join('\n> ')}`;
  }
  
  // Re-throw with more context
  if (lastError instanceof Error) {
    throw new Error(`Failed to generate ${platform} content: ${lastError.message}`);
  } else {
    throw new Error(`Failed to generate ${platform} content: Unknown error`);
  }
} 