"use client";

import { useState, useEffect } from 'react';

interface LMStudioStatusProps {
  className?: string;
}

export default function LMStudioStatus({ className = '' }: LMStudioStatusProps) {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('Checking connection...');
  const [isChecking, setIsChecking] = useState<boolean>(true);
  
  useEffect(() => {
    const checkConnection = async () => {
      try {
        setIsChecking(true);
        const response = await fetch('/api/lmstudio');
        
        if (response.ok) {
          const data = await response.json();
          setIsConnected(data.connected);
          setStatusText(data.connected 
            ? `LM Studio connected (${data.models.length} models)`
            : 'LM Studio disconnected');
        } else {
          setIsConnected(false);
          setStatusText('LM Studio API error');
        }
      } catch (error) {
        setIsConnected(false);
        setStatusText('Failed to check LM Studio connection');
        console.error('Error checking LM Studio status:', error);
      } finally {
        setIsChecking(false);
      }
    };
    
    // Check connection immediately
    checkConnection();
    
    // Set up polling to periodically check connection
    const intervalId = setInterval(checkConnection, 30000); // Every 30 seconds
    
    return () => {
      clearInterval(intervalId);
    };
  }, []);
  
  return (
    <div className={`flex items-center ${className}`}>
      <div className={`w-3 h-3 rounded-full mr-2 ${
        isChecking 
          ? 'bg-yellow-400'
          : isConnected 
            ? 'bg-green-500' 
            : 'bg-red-500'
      }`}></div>
      <span className="text-sm font-medium">{statusText}</span>
    </div>
  );
} 