import axios from 'axios';
import { selectBookChunk } from './book';

const KOBOLDCPP_API_URL = 'http://localhost:5001/v1';
const API_KEY = 'koboldcpp';
const NEXT_API_ENDPOINT = '/api/koboldcpp/proxy';

export interface KoboldcppChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ModelInfo {
  id: string;
  object: string;
  owned_by: string;
}

interface ModelsResponse {
  data: ModelInfo[];
  object: string;
}

export interface GenerationParams {
  focus?: string;
  emphasis?: string;
  tone?: string;
  depth?: 'light' | 'standard' | 'in-depth';
  stylePreference?: 'default' | 'dramatic' | 'humorous' | 'serious';
}

export interface PlatformContentOptions {
  platform: string;
  markdown: string;
  model?: string;
  parameters?: GenerationParams;
  existingContent?: string;
  regenerationLevel?: 'all' | 'section' | 'element';
  targetId?: string;
}

export async function checkKoboldcppConnection(retryCount = 2): Promise<boolean> {
  try {
    const response = await axios.post(NEXT_API_ENDPOINT, {
      endpoint: 'models',
      payload: {},
      method: 'GET'
    }, {
      timeout: 10000
    });

    return !!(response.data && (response.data.content || response.data?.data));
  } catch (error: unknown) {
    if (axios.isAxiosError(error) &&
      (error.code === 'ECONNRESET' ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT') &&
      retryCount > 0) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      return checkKoboldcppConnection(retryCount - 1);
    }
    console.error('Error connecting to Koboldcpp API:', error);
    return false;
  }
}

export async function getAvailableModels(): Promise<string[]> {
  try {
    const response = await axios.post(NEXT_API_ENDPOINT, {
      endpoint: 'models',
      payload: {},
      method: 'GET'
    }, {
      timeout: 10000
    });

    const modelsData = response.data?.content || response.data;
    if (modelsData && modelsData.data && Array.isArray(modelsData.data)) {
      return modelsData.data.map((model: ModelInfo) => model.id);
    }

    console.warn('No models returned from Koboldcpp API, using fallback model');
    return ['koboldcpp'];
  } catch (error: unknown) {
    console.error('Error getting available models from Koboldcpp:', error);

    if (axios.isAxiosError(error) && !error.response) {
      if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || error.message.includes('Network Error')) {
        console.error('Cannot connect to Koboldcpp server. Please ensure it is running on port 5001.');
      }
    }

    return ['koboldcpp'];
  }
}

async function saveChatToMarkdown(prompt: string, response: string): Promise<string> {
  try {
    const result = await axios.post('/api/posts/save', {
      prompt,
      response
    });
    return result.data.path;
  } catch (error) {
    console.error('Error saving chat to markdown:', error);
    return '';
  }
}

export async function generateChatCompletion(
  prompt: string,
  systemPrompt: string = 'You are a helpful assistant.',
  model: string = '',
  temperature: number = 0.7,
  maxTokens: number = 2000,
  retryCount = 1
): Promise<string> {
  try {
    if (!model) {
      const models = await getAvailableModels();
      if (models.length === 0) {
        throw new Error('No models available in Koboldcpp');
      }
      model = models[0];
    }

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

    try {
      const response = await axios.post(NEXT_API_ENDPOINT, {
        endpoint: 'chat/completions',
        payload
      }, {
        timeout: 310000
      });

      if (!response.data) {
        throw new Error('Empty response from API proxy');
      }

      if (!response.data.content && !response.data.error) {
        throw new Error('Invalid response structure from API proxy - missing content');
      }

      if (response.data.error) {
        throw new Error(`API error: ${response.data.error}`);
      }

      const content = response.data.content;

      if (!content) {
        throw new Error('Empty content in API response');
      }

      await saveChatToMarkdown(prompt, content);

      return content;
    } catch (requestError: unknown) {
      if (axios.isAxiosError(requestError)) {
        if ((requestError.code === 'ECONNRESET' ||
          requestError.code === 'ECONNABORTED' ||
          requestError.message.includes('Network Error')) &&
          retryCount > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
          return generateChatCompletion(prompt, systemPrompt, model, temperature, maxTokens, retryCount - 1);
        }

        if (requestError.response && requestError.response.data) {
          const responseData = requestError.response.data;
          if (responseData.error) {
            throw new Error(`API error: ${responseData.error}`);
          }
        }
      }

      throw requestError;
    }
  } catch (error: unknown) {
    console.error('Error generating chat completion via Koboldcpp:', error);

    let errorMessage = 'Failed to generate content';

    if (axios.isAxiosError(error)) {
      if (!error.response) {
        if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Cannot connect to Koboldcpp server. Please ensure it is running on port 5001.';
        } else if (error.code === 'ECONNABORTED') {
          errorMessage = 'Request to Koboldcpp timed out. The server might be overloaded or not responding.';
        } else if (error.code === 'ECONNRESET') {
          errorMessage = 'Connection was reset. Koboldcpp server may have closed the connection unexpectedly.';
        } else if (error.message.includes('Network Error')) {
          errorMessage = 'Network error when connecting to Koboldcpp. Please check if the server is running properly.';
        }
      } else if (error.response?.status === 500) {
        errorMessage = 'The server encountered an error processing your request. Check if Koboldcpp is running correctly.';
      } else if (error.response?.status === 404) {
        errorMessage = 'API endpoint not found. The proxy endpoint may be misconfigured.';
      } else {
        errorMessage = `Error: ${error.response?.data?.error || error.message}`;
      }
    } else if (error instanceof Error) {
      errorMessage = `Error: ${error.message}`;
    }

    if (errorMessage.includes('Cannot connect') || errorMessage.includes('Network error')) {
      errorMessage += ' Please install and run Koboldcpp from https://github.com/lostruins/koboldcpp and ensure the server is running on port 5001.';
    }

    throw new Error(errorMessage);
  }
}

export async function generateReplies(
  originalPost: string,
  platform: string,
  model: string = '',
  style: string = 'casual',
  numReplies: number = 3
): Promise<string> {
  console.log(`Generating ${numReplies} ${platform} replies via Koboldcpp`);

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
      0.75,
      1500
    );

    console.log(`Successfully generated ${platform} replies via Koboldcpp - received ${result.length} characters`);
    return result;
  } catch (error) {
    console.error(`Error generating ${platform} replies via Koboldcpp:`, error);
    return `**Unable to generate replies**\n\nThe system encountered an error while generating replies to the original post.`;
  }
}

export async function generatePlatformContent(
  options: PlatformContentOptions | string,
  ...legacyArgs: [
    platform?: string,
    model?: string,
    style?: string,
    focus?: string,
    documentId?: string,
    emphasis?: string,
    depth?: 'light' | 'standard' | 'in-depth'
  ]
): Promise<string> {
  try {
    if (typeof options === 'string') {
      return generatePlatformContentLegacy(
        options,
        legacyArgs[0] || '',
        legacyArgs[1] || '',
        legacyArgs[2] || 'casual',
        legacyArgs[3] || '',
        legacyArgs[4] || '',
        legacyArgs[5] || '',
        legacyArgs[6] || 'standard'
      );
    }

    const {
      platform,
      markdown,
      model = '',
      parameters = {},
      existingContent = '',
      regenerationLevel = 'all',
      targetId = ''
    } = options;

    const style = parameters.tone || 'casual';
    const focus = parameters.focus || '';
    const emphasis = parameters.emphasis || '';
    const depth = parameters.depth || 'standard';
    const stylePreference = parameters.stylePreference || 'default';

    let systemPrompt: string;
    let userPrompt: string;

    if (existingContent && regenerationLevel !== 'all') {
      [systemPrompt, userPrompt] = getRegenerationPrompts(
        platform, markdown, existingContent, regenerationLevel, targetId, style, focus, emphasis, depth, stylePreference
      );
    } else {
      [systemPrompt, userPrompt] = getPlatformPrompts(platform, markdown, style, focus, emphasis, depth, stylePreference);
    }

    const temperature = 0.8;
    const maxTokens = platform === 'blog' ? 4000 : 2500;

    const response = await generateChatCompletion(
      userPrompt,
      systemPrompt,
      model,
      temperature,
      maxTokens
    );

    try {
      const { validatePlatformContent, extractJSON } = await import('@/schemas/platformContent');
      const jsonString = extractJSON(response);

      if (!jsonString) {
        return response;
      }

      const validationResult = validatePlatformContent(jsonString, platform as 'reddit' | '4chan' | 'twitter' | 'blog');

      if (validationResult.success) {
        return JSON.stringify(validationResult.data);
      } else {
        console.warn('JSON validation failed:', validationResult.error);
        return response;
      }
    } catch {
      return response;
    }
  } catch (error: unknown) {
    console.error('Error generating platform content via Koboldcpp:', error);

    if (axios.isAxiosError(error) && error.message.includes('timeout')) {
      return `Content generation timed out. The model may be busy or unavailable. Please try again later.`;
    }

    return `Error generating content: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

async function generatePlatformContentLegacy(
  bookText: string,
  platform: string,
  model: string = '',
  style: string = 'casual',
  focus: string = '',
  documentId: string = '',
  emphasis: string = '',
  depth: 'light' | 'standard' | 'in-depth' = 'standard'
): Promise<string> {
  try {
    const bookChunk = selectBookChunk(bookText, documentId || `${platform}-${Date.now()}`, 4000);
    const [systemPrompt, userPrompt] = getPlatformPrompts(platform, bookChunk, style, focus, emphasis, depth);
    const result = await generateChatCompletion(userPrompt, systemPrompt, model, 0.7, 4000);
    return result;
  } catch (error) {
    console.error(`Error generating ${platform} content via Koboldcpp:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate ${platform} content: ${errorMessage}`);
  }
}

function getPlatformPrompts(
  platform: string,
  bookChunk: string,
  style: string = 'casual',
  focus: string = '',
  emphasis: string = '',
  depth: 'light' | 'standard' | 'in-depth' = 'standard',
  stylePreference: string = 'default'
): [string, string] {
  const focusPart = focus ? `Focus on this specific area: ${focus}.` : '';
  const emphasisPart = emphasis ? `Emphasize this character or theme: ${emphasis}.` : '';
  const depthPart = `Use a ${depth} level of detail and analysis.`;

  let styleInstruction = '';
  if (stylePreference !== 'default') {
    if (stylePreference === 'dramatic') styleInstruction = 'Make the content dramatic and emotionally engaging.';
    else if (stylePreference === 'humorous') styleInstruction = 'Use humor and wit throughout the content.';
    else if (stylePreference === 'serious') styleInstruction = 'Keep the content serious and analytical.';
  }

  const sizeConstraint = `Since you're working with a limited excerpt, focus on creating quality content based on this specific chunk rather than the entire book.`;

  let systemPrompt = '';
  let userPrompt = '';

  switch (platform) {
    case 'reddit':
      systemPrompt = `You are an expert at creating realistic Reddit content with proper formatting and structure.`;
      userPrompt = `Create a complete Reddit thread based on the following book excerpt. Use a ${style} style.
      
      FORMAT INSTRUCTIONS:
      Return your response as a JSON object with the following structure:
      {
        "title": "The post title",
        "post": {
          "content": "The main post content with paragraphs separated by \\n",
          "author": "Username of the original poster",
          "score": 123
        },
        "comments": [
          {
            "id": "1",
            "author": "Username1",
            "content": "Comment text",
            "score": 45,
            "depth": 0,
            "replies": []
          }
        ]
      }
      
      When creating the content:
      1. Create a clear, engaging title
      2. Write a well-structured post with paragraphs, bullet points, or numbered lists as appropriate
      3. End the post with a question or call for discussion
      4. Include several realistic comments and nested replies with varied opinions
      5. Make sure to follow the exact JSON format specified above
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      ${styleInstruction}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;

    case '4chan':
      systemPrompt = `You are an expert at creating realistic 4chan content with proper formatting and structure.`;
      userPrompt = `Create a complete 4chan thread based on the following book excerpt. Use a ${style} style.
      
      FORMAT INSTRUCTIONS:
      Return your response as a JSON object with the following structure:
      {
        "title": "The thread title",
        "post": {
          "postId": "123456789",
          "content": "The original post text with paragraphs separated by \\n"
        },
        "replies": [
          {
            "id": "1",
            "postNumber": "123456790",
            "content": "Reply text which may include greentext lines starting with >",
            "quotingIds": ["123456789"]
          }
        ]
      }
      
      When creating the content:
      1. Write a thread title in typical 4chan style
      2. Create an original post in a casual, conversational style
      3. Use greentext (lines starting with >) sparingly if appropriate
      4. Include several realistic replies, some quoting previous posts
      5. Make sure to follow the exact JSON format specified above
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      ${styleInstruction}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;

    case 'twitter':
      systemPrompt = `You are an expert at creating engaging Twitter/X content with proper formatting.`;
      userPrompt = `Create a Twitter/X thread with replies based on the following book excerpt. Use a ${style} style.
      
      FORMAT INSTRUCTIONS:
      Return your response as a JSON object with the following structure:
      {
        "mainThread": [
          {
            "id": "1",
            "author": "Username1",
            "username": "username1",
            "content": "Tweet text including hashtags",
            "likes": 42,
            "retweets": 12,
            "time": "2h"
          }
        ],
        "replies": [
          {
            "id": "r1",
            "author": "ReplyUser1",
            "username": "replyuser1",
            "content": "Reply text",
            "likes": 15,
            "retweets": 3,
            "time": "1h",
            "replyTo": "1"
          }
        ]
      }
      
      When creating the content:
      1. Create a thread of 2-4 tweets (keep each under 280 characters)
      2. Use appropriate hashtags (like #BookInsights or topic-relevant tags)
      3. Include several replies from other users
      4. Make sure to follow the exact JSON format specified above
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      ${styleInstruction}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;

    case 'blog':
      systemPrompt = `You are an expert blogger who creates compelling, well-structured content.`;
      userPrompt = `Create a blog post based on the following book excerpt. Use a ${style} style.
      
      FORMAT INSTRUCTIONS:
      Return your response as a JSON object with the following structure:
      {
        "title": "The blog post title",
        "subtitle": "Optional subtitle or tagline",
        "author": "Author Name",
        "publishDate": "Month Day, Year",
        "content": {
          "sections": [
            {
              "id": "intro",
              "level": 1,
              "title": "Optional section title",
              "content": "Section text with markdown formatting"
            }
          ]
        },
        "tags": ["tag1", "tag2", "tag3"]
      }
      
      When creating the content:
      1. Write a compelling title and optional subtitle
      2. Structure the post with clear sections using different heading levels
      3. Use markdown formatting for section content (bold, italic, lists, etc.)
      4. Include a conclusion or takeaways section
      5. Add relevant tags
      6. Make sure to follow the exact JSON format specified above
      
      ${sizeConstraint}
      ${focusPart}
      ${emphasisPart}
      ${depthPart}
      ${styleInstruction}
      
      BOOK EXCERPT:
      ${bookChunk}`;
      break;

    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }

  return [systemPrompt, userPrompt];
}

function getRegenerationPrompts(
  platform: string,
  bookChunk: string,
  existingContent: string,
  regenerationLevel: 'all' | 'section' | 'element',
  targetId?: string,
  style: string = 'casual',
  focus: string = '',
  emphasis: string = '',
  depth: 'light' | 'standard' | 'in-depth' = 'standard',
  stylePreference: string = 'default'
): [string, string] {
  const focusPart = focus ? `Focus on this specific area: ${focus}.` : '';
  const emphasisPart = emphasis ? `Emphasize this character or theme: ${emphasis}.` : '';
  const depthPart = `Use a ${depth} level of detail and analysis.`;

  let styleInstruction = '';
  if (stylePreference !== 'default') {
    if (stylePreference === 'dramatic') styleInstruction = 'Make the content dramatic and emotionally engaging.';
    else if (stylePreference === 'humorous') styleInstruction = 'Use humor and wit throughout the content.';
    else if (stylePreference === 'serious') styleInstruction = 'Keep the content serious and analytical.';
  }

  let systemPrompt = '';

  switch (platform) {
    case 'reddit':
      systemPrompt = `You are an expert at regenerating and improving Reddit content while maintaining overall thread coherence.`;
      break;
    case '4chan':
      systemPrompt = `You are an expert at regenerating and improving 4chan content while maintaining the authentic style and thread flow.`;
      break;
    case 'twitter':
      systemPrompt = `You are an expert at regenerating and improving Twitter/X content while maintaining the thread's authenticity and engagement value.`;
      break;
    case 'blog':
      systemPrompt = `You are an expert blogger who can regenerate and improve blog content while maintaining overall coherence and structure.`;
      break;
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }

  let userPrompt = '';

  if (regenerationLevel === 'section') {
    userPrompt = `Regenerate a section of this ${platform} content while keeping the overall structure and context intact.
    
    INSTRUCTIONS:
    1. Review the existing content below
    2. Identify a coherent section that would benefit from regeneration (about 25-30% of the content)
    3. Create new content only for that section, keeping the rest exactly as is
    4. Ensure the new section flows naturally with the rest of the content
    5. Return the complete content with your regenerated section integrated seamlessly
    
    ${focusPart}
    ${emphasisPart}
    ${depthPart}
    ${styleInstruction}
    
    BOOK EXCERPT FOR REFERENCE:
    ${bookChunk}
    
    EXISTING CONTENT TO PARTIALLY REGENERATE:
    ${existingContent}`;
  } else if (regenerationLevel === 'element' && targetId) {
    userPrompt = `Regenerate a specific element in this ${platform} content identified by "${targetId}" while keeping everything else intact.
    
    INSTRUCTIONS:
    1. Review the existing content below
    2. Locate the element identified by "${targetId}" (this could be a post, comment, tweet, or section)
    3. Create new content only for that specific element, keeping everything else exactly as is
    4. Ensure the new element maintains context and flows with the surrounding content
    5. Return the complete content with just that element regenerated
    
    ${focusPart}
    ${emphasisPart}
    ${depthPart}
    ${styleInstruction}
    
    BOOK EXCERPT FOR REFERENCE:
    ${bookChunk}
    
    EXISTING CONTENT WITH ELEMENT TO REGENERATE:
    ${existingContent}`;
  } else {
    return getPlatformPrompts(platform, bookChunk, style, focus, emphasis, depth, stylePreference);
  }

  return [systemPrompt, userPrompt];
}
