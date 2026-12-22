import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  console.log('GET /api/llm: Routing to /api/koboldcpp');

  try {
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000';
    const response = await fetch(new URL('/api/koboldcpp', baseUrl));
    const data = await response.json();

    return NextResponse.json({
      available: data.connected,
      models: data.models,
      message: data.message,
      provider: 'koboldcpp',
    });
  } catch (error) {
    console.error('Error in /api/llm GET:', error);
    return NextResponse.json({
      available: false,
      models: [],
      provider: 'koboldcpp',
    });
  }
}

export async function POST(request: NextRequest) {
  console.log('POST /api/llm: Routing to /api/koboldcpp');

  try {
    const body = await request.json();

    const providerBody = {
      prompt: body.messages?.[body.messages.length - 1]?.content || '',
      systemPrompt: body.messages?.[0]?.role === 'system' ? body.messages[0].content : undefined,
      model: body.model,
      temperature: body.temperature,
      maxTokens: body.max_tokens
    };

    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000';
    const response = await fetch(new URL('/api/koboldcpp', baseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(providerBody)
    });

    const data = await response.json();

    if (data.error) {
      return NextResponse.json({ error: data.error }, { status: response.status });
    }

    return NextResponse.json({
      text: data.content,
      references: undefined,
      provider: 'koboldcpp',
    });
  } catch (error) {
    console.error('Error in /api/llm POST:', error);
    return NextResponse.json({ error: 'Failed to process the request' }, { status: 500 });
  }
}
