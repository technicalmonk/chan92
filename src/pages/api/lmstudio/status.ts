import type { NextApiRequest, NextApiResponse } from 'next';
import { checkLMStudioConnection, getAvailableModels } from '@/services/lmstudio';

/**
 * API endpoint to check LM Studio connection status
 * GET /api/lmstudio/status
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Set CORS headers to allow requests from any origin
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Handle OPTIONS request (CORS preflight)
  if (req.method === 'OPTIONS') {
    console.log('Handling CORS preflight request for status endpoint');
    return res.status(200).end();
  }
  
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('Checking LM Studio connection status');
    
    // Check if LM Studio is connected with proper message payload
    const isConnected = await checkLMStudioConnection();
    console.log('LM Studio connection check result:', isConnected);
    
    let models: string[] = [];
    
    if (isConnected) {
      // Try to get available models
      try {
        models = await getAvailableModels();
        console.log('Available models:', models);
      } catch (modelError) {
        console.error('Error fetching models:', modelError);
      }
    }
    
    // Return connection status and models
    return res.status(200).json({
      connected: isConnected,
      models: models,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking LM Studio status:', error);
    
    return res.status(500).json({
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
} 