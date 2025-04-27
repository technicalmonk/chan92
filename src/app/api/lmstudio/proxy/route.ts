import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { Agent as HttpAgent } from 'http';

// LM Studio API configuration
const LMSTUDIO_API_URL = 'http://localhost:1234/v1';
const API_KEY = 'lm-studio';
const REQUEST_TIMEOUT = 120000; // Increased to 120 seconds for LLM requests

// Create a custom axios instance with keep-alive settings
const axiosInstance = axios.create({
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`,
    'Connection': 'keep-alive'
  },
  // Keep connection alive to prevent disconnects
  httpAgent: new HttpAgent({ keepAlive: true }),
});

/**
 * Proxy API endpoint for LM Studio API
 * This avoids CORS issues by having the server make requests to LM Studio
 */
export async function POST(request: NextRequest) {
  try {
    // Get the request body
    const body = await request.json();
    const { endpoint, payload } = body;
    
    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint is required' }, { status: 400 });
    }
    
    console.log(`API Proxy: Forwarding request to LM Studio API endpoint: ${endpoint}`);

    // For chat completions, modify the payload to reduce the risk of disconnection
    if (endpoint === 'chat/completions') {
      // Ensure a reasonable max_tokens value if not set
      if (!payload.max_tokens || payload.max_tokens > 4000) {
        payload.max_tokens = 4000;
      }
      
      // Add streaming option to reduce risk of disconnection
      payload.stream = false;
      
      console.log(`API Proxy: Configured request with max_tokens=${payload.max_tokens}, stream=false`);
    }
    
    // Forward the request to LM Studio API with retry logic
    let retries = 2;
    let response;
    
    while (retries >= 0) {
      try {
        response = await axiosInstance.post(`${LMSTUDIO_API_URL}/${endpoint}`, payload);
        break; // Success, exit the retry loop
      } catch (retryError) {
        if (retries > 0) {
          console.log(`API Proxy: Request failed, retrying (${retries} retries left)`);
          // Wait before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, (3 - retries) * 2000));
          retries--;
        } else {
          // No more retries, throw the error
          throw retryError;
        }
      }
    }
    
    if (!response) {
      throw new Error('Failed to get response from LM Studio after retries');
    }
    
    // For chat completions, extract just the content
    if (endpoint === 'chat/completions' && response.data?.choices?.[0]?.message?.content) {
      const content = response.data.choices[0].message.content;
      console.log(`API Proxy: Successfully received content (${content.length} chars)`);
      return NextResponse.json({ content });
    }
    
    // For other endpoints, return the full response data
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error in LM Studio API proxy:', error);
    
    let errorMessage = 'Error connecting to LM Studio API';
    let statusCode = 500;
    
    if (axios.isAxiosError(error)) {
      console.error('Axios error details:', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // Handle network errors specifically
      if (!error.response) {
        if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Cannot connect to LM Studio. Make sure it is running with the API server enabled on port 1234.';
          statusCode = 503; // Service Unavailable
        } else if (error.code === 'ECONNRESET') {
          errorMessage = 'Connection to LM Studio was reset unexpectedly. This can happen if the LM Studio process is overloaded or unstable. Try restarting LM Studio.';
          statusCode = 503; // Service Unavailable
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
          errorMessage = 'Request to LM Studio timed out after ' + (REQUEST_TIMEOUT/1000) + ' seconds. The model might be processing a large request or the server is overloaded.';
          statusCode = 504; // Gateway Timeout
        } else if (error.message.includes('Network Error')) {
          errorMessage = 'Network error when connecting to LM Studio. Please check your network connection and ensure LM Studio is running properly.';
          statusCode = 503; // Service Unavailable
        } else if (error.message.includes('disconnected')) {
          errorMessage = 'LM Studio disconnected during generation. This can happen with large requests. Try again with a smaller chunk or restart LM Studio.';
          statusCode = 503; // Service Unavailable
        }
      } else if (error.response) {
        statusCode = error.response.status;
        errorMessage = error.response.data?.error || error.message;
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }
    
    console.log(`API Proxy: Returning error response: ${errorMessage} (${statusCode})`);
    return NextResponse.json({ 
      error: errorMessage
    }, { status: statusCode });
  }
} 