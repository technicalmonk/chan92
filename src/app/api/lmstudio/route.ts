import { NextRequest, NextResponse } from 'next/server';
import { checkLMStudioConnection, getAvailableModels, generateChatCompletion } from '@/services/lmstudio';

/**
 * GET endpoint to check connection status and available models
 * @route GET /api/lmstudio
 */
export async function GET() {
  try {
    console.log('API: Checking LM Studio connection status');
    const isConnected = await checkLMStudioConnection();
    
    if (!isConnected) {
      console.log('API: LM Studio connection failed');
      return NextResponse.json({
        connected: false,
        message: 'Could not connect to LM Studio API. Please make sure the server is running on port 1234.',
        models: ['fallback_model'],
      });
    }
    
    console.log('API: LM Studio connection successful, fetching models');
    const models = await getAvailableModels();
    console.log(`API: Found ${models.length} models:`, models);
    
    return NextResponse.json({
      connected: true,
      message: 'Connected to LM Studio API',
      models,
    });
  } catch (error) {
    console.error('API: Error checking LM Studio connection:', error);
    // Even on error, return fallback models to prevent UI from breaking
    return NextResponse.json(
      {
        connected: false,
        message: 'Error checking LM Studio connection',
        models: ['fallback_model'],
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST endpoint to generate content
 * @route POST /api/lmstudio
 */
export async function POST(request: NextRequest) {
  try {
    console.log('API: Received content generation request');
    const { prompt, systemPrompt, model, temperature, maxTokens } = await request.json();
    
    if (!prompt) {
      console.log('API: Missing prompt in request');
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }
    
    console.log('API: Checking LM Studio connection before generating content');
    const isConnected = await checkLMStudioConnection();
    if (!isConnected) {
      console.log('API: LM Studio connection failed, cannot generate content');
      return NextResponse.json(
        { error: 'LM Studio API is not available. Please make sure the server is running on port 1234.' },
        { status: 503 }
      );
    }
    
    console.log(`API: Generating content with model: ${model || 'default'}`);
    const content = await generateChatCompletion(
      prompt,
      systemPrompt || 'You are a helpful assistant.',
      model,
      temperature || 0.7,
      maxTokens || 2000
    );
    
    console.log('API: Content generation successful');
    return NextResponse.json({ content });
  } catch (error) {
    console.error('API: Error generating content:', error);
    return NextResponse.json(
      { error: `Error generating content: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
} 