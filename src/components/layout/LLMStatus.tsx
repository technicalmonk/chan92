import { useState, useEffect } from 'react';

// Component for displaying LLM connection status
export default function LLMStatus() {
  // State for LLM connection status
  const [connected, setConnected] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Effect to check LLM availability and models on component mount
  useEffect(() => {
    const checkConnection = async () => {
      setLoading(true);
      try {
        // Use the new API endpoint to get both availability and models
        const response = await fetch('/api/llm');
        
        if (response.ok) {
          const data = await response.json();
          setConnected(data.available);
          setModels(data.models || []);
        } else {
          setConnected(false);
          setModels([]);
        }
      } catch (error) {
        console.error('Error checking LLM status:', error);
        setConnected(false);
        setModels([]);
      } finally {
        setLoading(false);
      }
    };
    
    // Check connection immediately
    checkConnection();
    
    // Setup interval to check connection every 30 seconds
    const interval = setInterval(checkConnection, 30000);
    
    // Clean up interval on component unmount
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${
            connected ? 'bg-green-500' : 'bg-red-500'
          }`}
        ></span>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {loading 
            ? 'Checking LLM...' 
            : connected 
              ? 'LM Studio Connected' 
              : 'LM Studio Disconnected'}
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