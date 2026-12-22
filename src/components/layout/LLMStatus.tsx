"use client";

import { useState, useEffect } from 'react';

export default function LLMStatus() {
  const [connected, setConnected] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkConnection = async () => {
      setLoading(true);
      try {
        let data: { connected?: boolean; models?: string[] } = {};

        try {
          const response = await fetch('/api/koboldcpp');
          if (response.ok) {
            data = await response.json();
          }
        } catch {
          data = { connected: false, models: [] };
        }

        setConnected(data.connected === true);
        setModels(data.models || []);
      } catch (error) {
        console.error('Error checking LLM status:', error);
        setConnected(false);
        setModels([]);
      } finally {
        setLoading(false);
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, []);

  let statusText: string;
  if (loading) {
    statusText = 'Checking LLM...';
  } else if (connected) {
    statusText = 'Koboldcpp Connected';
  } else {
    statusText = 'No LLM Connected';
  }

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${
            connected ? 'bg-green-500' : 'bg-red-500'
          }`}
        ></span>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {statusText}
        </span>
      </div>

      {connected && models.length > 0 && (
        <div className="text-xs text-gray-400 mt-1">
          Available models: {models.slice(0, 2).join(', ')}
          {models.length > 2 && ` +${models.length - 2} more`}
        </div>
      )}
    </div>
  );
}
