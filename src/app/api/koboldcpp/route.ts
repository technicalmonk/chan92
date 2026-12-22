import { NextRequest, NextResponse } from 'next/server';
import { checkKoboldcppConnection, getAvailableModels, generateChatCompletion } from '@/services/koboldcpp';

export async function GET() {
  try {
    console.log('API: Checking Koboldcpp connection status');
    const isConnected = await checkKoboldcppConnection();

    if (!isConnected) {
      console.log('API: Koboldcpp connection failed');
      return NextResponse.json({
        connected: false,
        message: 'Could not connect to Koboldcpp API. Please make sure the server is running on port 5001.',
        models: [],
      });
    }

    console.log('API: Koboldcpp connection successful, fetching models');
    const models = await getAvailableModels();
    console.log(`API: Found ${models.length} models:`, models);

    return NextResponse.json({
      connected: true,
      message: 'Connected to Koboldcpp API',
      models,
    });
  } catch (error) {
    console.error('API: Error checking Koboldcpp connection:', error);
    return NextResponse.json(
      {
        connected: false,
        message: 'Error checking Koboldcpp connection',
        models: [],
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('API: Received Koboldcpp content generation request');
    const { prompt, systemPrompt, model, temperature, maxTokens } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    console.log('API: Checking Koboldcpp connection before generating content');
    const isConnected = await checkKoboldcppConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: 'Koboldcpp API is not available. Please make sure the server is running on port 5001.' },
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
    console.error('API: Error generating content via Koboldcpp:', error);
    return NextResponse.json(
      { error: `Error generating content: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}
