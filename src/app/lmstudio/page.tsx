'use client';

import { useState } from 'react';
import axios from 'axios';

export default function LMStudioTestPage() {
  const [systemPrompt, setSystemPrompt] = useState('You are an intelligent assistant. You always provide well-reasoned answers that are both correct and helpful.');
  const [message, setMessage] = useState('Hello, introduce yourself to someone opening this program for the first time. Be concise.');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const result = await axios.post('/api/lmstudio', {
        message,
        systemPrompt
      });
      
      setResponse(result.data.choices[0].message.content);
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to communicate with LM Studio. Make sure it is running on localhost:1234');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">LM Studio Test Interface</h1>
      
      <div className="mb-8 p-4 bg-gray-50 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Message Format:</h2>
        <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">
          {`<|start_header_id|>system<|end_header_id|>
{System}
<|eot_id|><|start_header_id|>user<|end_header_id|>
{User}
<|eot_id|><|start_header_id|>assistant<|end_header_id|>`}
        </pre>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-2 font-medium">System Prompt</label>
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            className="w-full p-2 border rounded-md"
            rows={3}
          />
        </div>
        
        <div>
          <label className="block mb-2 font-medium">User Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-2 border rounded-md"
            rows={3}
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400"
        >
          {loading ? 'Sending...' : 'Send to LM Studio'}
        </button>
      </form>
      
      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      {response && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-2">Response:</h2>
          <div className="p-4 bg-gray-100 rounded-md whitespace-pre-wrap">
            {response}
          </div>
        </div>
      )}
    </div>
  );
} 