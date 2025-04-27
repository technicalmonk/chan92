import { NextRequest, NextResponse } from 'next/server';

/**
 * Redirect GET requests to the lmstudio API endpoint
 */
export async function GET() {
  console.log('GET /api/llm: Redirecting to /api/lmstudio');
  
  // Forward to the LM Studio endpoint
  const response = await fetch(new URL('/api/lmstudio', process.env.VERCEL_URL || 'http://localhost:3000'));
  const data = await response.json();
  
  // Return the response with "available" property for backward compatibility
  return NextResponse.json({
    available: data.connected,
    models: data.models,
    message: data.message
  });
}

/**
 * Redirect POST requests to the lmstudio API endpoint
 */
export async function POST(request: NextRequest) {
  console.log('POST /api/llm: Redirecting to /api/lmstudio');
  
  try {
    const body = await request.json();
    
    // Rename fields if necessary for compatibility with lmstudio API
    const lmStudioBody = {
      prompt: body.messages?.[body.messages.length - 1]?.content || '',
      systemPrompt: body.messages?.[0]?.role === 'system' ? body.messages[0].content : undefined,
      model: body.model,
      temperature: body.temperature,
      maxTokens: body.max_tokens
    };
    
    // Forward to the LM Studio endpoint
    const response = await fetch(new URL('/api/lmstudio', process.env.VERCEL_URL || 'http://localhost:3000'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(lmStudioBody)
    });
    
    const data = await response.json();
    
    // Format the response to match expected structure
    if (data.error) {
      return NextResponse.json({ error: data.error }, { status: response.status });
    }
    
    return NextResponse.json({ 
      text: data.content,
      references: undefined
    });
  } catch (error) {
    console.error('Error forwarding request to /api/lmstudio:', error);
    return NextResponse.json({ 
      error: 'Failed to process the request' 
    }, { status: 500 });
  }
} 