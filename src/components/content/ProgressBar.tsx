import React from 'react';

interface ProgressBarProps {
  progress: number;
  status?: string;
  showPercentage?: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ 
  progress, 
  status = '', 
  showPercentage = true 
}) => {
  // Ensure progress is between 0 and 100
  const clampedProgress = Math.min(Math.max(0, progress), 100);
  
  return (
    <div className="space-y-1 w-full">
      {status && (
        <div className="flex justify-between items-center">
          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{status}</span>
          {showPercentage && (
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{Math.round(clampedProgress)}%</span>
          )}
        </div>
      )}
      <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
        <div 
          className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300 ease-in-out"
          style={{ width: `${clampedProgress}%` }}
        ></div>
      </div>
    </div>
  );
};

export default ProgressBar; 