import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { Agent as HttpAgent } from 'http';

const KOBOLDCPP_API_URL = 'http://localhost:5001/v1';
const API_KEY = 'koboldcpp';
const REQUEST_TIMEOUT = 300000;

const axiosInstance = axios.create({
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`,
    'Connection': 'keep-alive'
  },
  httpAgent: new HttpAgent({ keepAlive: true }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { endpoint, payload, method } = body;

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint is required' }, { status: 400 });
    }

    console.log(`API Proxy: Forwarding request to Koboldcpp API endpoint: ${endpoint}`);

    if (endpoint === 'chat/completions') {
      if (!payload.max_tokens || payload.max_tokens > 4000) {
        payload.max_tokens = 4000;
      }
      payload.stream = false;
      console.log(`API Proxy: Configured request with max_tokens=${payload.max_tokens}, stream=false`);
    }

    let retries = 2;
    let response;

    while (retries >= 0) {
      try {
        if (method === 'GET' || endpoint === 'models') {
          response = await axiosInstance.get(`${KOBOLDCPP_API_URL}/${endpoint}`);
        } else {
          response = await axiosInstance.post(`${KOBOLDCPP_API_URL}/${endpoint}`, payload);
        }
        break;
      } catch (retryError) {
        if (retries > 0) {
          console.log(`API Proxy: Request failed, retrying (${retries} retries left)`);
          await new Promise(resolve => setTimeout(resolve, (3 - retries) * 2000));
          retries--;
        } else {
          throw retryError;
        }
      }
    }

    if (!response) {
      throw new Error('Failed to get response from Koboldcpp after retries');
    }

    if (endpoint === 'chat/completions' && response.data?.choices?.[0]?.message?.content) {
      const content = response.data.choices[0].message.content;
      console.log(`API Proxy: Successfully received content (${content.length} chars)`);
      return NextResponse.json({ content });
    }

    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error in Koboldcpp API proxy:', error);

    let errorMessage = 'Error connecting to Koboldcpp API';
    let statusCode = 500;

    if (axios.isAxiosError(error)) {
      if (!error.response) {
        if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Cannot connect to Koboldcpp. Make sure it is running on port 5001.';
          statusCode = 503;
        } else if (error.code === 'ECONNRESET') {
          errorMessage = 'Connection to Koboldcpp was reset unexpectedly. Try restarting Koboldcpp.';
          statusCode = 503;
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
          errorMessage = 'Request to Koboldcpp timed out after ' + (REQUEST_TIMEOUT / 1000) + ' seconds.';
          statusCode = 504;
        } else if (error.message.includes('Network Error')) {
          errorMessage = 'Network error when connecting to Koboldcpp. Please check if it is running properly.';
          statusCode = 503;
        }
      } else if (error.response) {
        statusCode = error.response.status;
        errorMessage = error.response.data?.error || error.message;
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    console.log(`API Proxy: Returning error response: ${errorMessage} (${statusCode})`);
    return NextResponse.json({ error: errorMessage }, { status: statusCode });
  }
}
