import React, { useState } from 'react';

type ContentType = 'reddit' | '4chan' | 'twitter' | 'blog';
type RegenerationLevel = 'all' | 'section' | 'element';

interface RegenerationControlsProps {
  contentType: ContentType;
  onRegenerate: (level: RegenerationLevel, targetId?: string) => void;
  isLoading: boolean;
}

const RegenerationControls: React.FC<RegenerationControlsProps> = ({
  contentType,
  onRegenerate,
  isLoading
}) => {
  const [regenerationLevel, setRegenerationLevel] = useState<RegenerationLevel>('all');
  const [targetId, setTargetId] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const handleRegenerationLevelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRegenerationLevel(e.target.value as RegenerationLevel);
  };

  const handleTargetIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTargetId(e.target.value);
  };

  const handleRegenerate = () => {
    if (regenerationLevel === 'element' && !targetId) {
      alert('Please enter a target ID for element-level regeneration');
      return;
    }
    
    onRegenerate(regenerationLevel, regenerationLevel === 'element' ? targetId : undefined);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <h3 className="text-sm font-medium text-gray-900 dark:text-white">Regeneration Options</h3>
        <svg 
          className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'transform rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isExpanded && (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="regenerationLevel" className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
              Regeneration Level
            </label>
            <select
              id="regenerationLevel"
              value={regenerationLevel}
              onChange={handleRegenerationLevelChange}
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="all">Entire Content</option>
              <option value="section">Section</option>
              <option value="element">Specific Element</option>
            </select>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {regenerationLevel === 'all' && `Regenerate all ${contentType} content`}
              {regenerationLevel === 'section' && `Regenerate a section of ${contentType} content`}
              {regenerationLevel === 'element' && `Regenerate a specific element in ${contentType} content`}
            </p>
          </div>

          {regenerationLevel === 'element' && (
            <div>
              <label htmlFor="targetId" className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                Target ID
              </label>
              <input
                type="text"
                id="targetId"
                value={targetId}
                onChange={handleTargetIdChange}
                placeholder="Enter element ID"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                ID of the specific element to regenerate
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleRegenerate}
              disabled={isLoading}
              className={`px-3 py-1 text-sm rounded-md shadow-sm text-white ${
                isLoading 
                  ? 'bg-indigo-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none'
              }`}
            >
              {isLoading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Regenerating...
                </span>
              ) : (
                'Regenerate'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegenerationControls; 