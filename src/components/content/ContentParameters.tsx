import React from 'react';

// Generation parameters interface
export interface GenerationParameters {
  focus: string;
  emphasis: string;
  tone: string;
  depth: 'light' | 'standard' | 'in-depth';
  stylePreference: 'default' | 'dramatic' | 'humorous' | 'serious';
}

// Default generation parameters
export const defaultParameters: GenerationParameters = {
  focus: '',
  emphasis: '',
  tone: 'casual',
  depth: 'standard',
  stylePreference: 'default'
};

interface ContentParametersProps {
  parameters: GenerationParameters;
  onParameterChange: (name: string, value: string) => void;
  onReset: () => void;
  onApply: () => void;
}

const ContentParameters: React.FC<ContentParametersProps> = ({
  parameters,
  onParameterChange,
  onReset,
  onApply
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    onParameterChange(name, value);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-md">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Content Generation Parameters</h3>
      
      <div className="space-y-4">
        <div>
          <label htmlFor="focus" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Focus Area
          </label>
          <input
            type="text"
            id="focus"
            name="focus"
            value={parameters.focus}
            onChange={handleChange}
            placeholder="E.g., Character development, plot points, themes..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Specify what aspects of the book to focus on</p>
        </div>

        <div>
          <label htmlFor="emphasis" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Character Emphasis
          </label>
          <input
            type="text"
            id="emphasis"
            name="emphasis"
            value={parameters.emphasis}
            onChange={handleChange}
            placeholder="E.g., Character names or relationships"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Character names or relationships to emphasize</p>
        </div>

        <div>
          <label htmlFor="tone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Tone
          </label>
          <select
            id="tone"
            name="tone"
            value={parameters.tone}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="casual">Casual</option>
            <option value="formal">Formal</option>
            <option value="enthusiastic">Enthusiastic</option>
            <option value="critical">Critical</option>
            <option value="analytical">Analytical</option>
          </select>
        </div>

        <div>
          <label htmlFor="depth" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Content Depth
          </label>
          <select
            id="depth"
            name="depth"
            value={parameters.depth}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="light">Light</option>
            <option value="standard">Standard</option>
            <option value="in-depth">In-depth</option>
          </select>
        </div>

        <div>
          <label htmlFor="stylePreference" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Style Preference
          </label>
          <select
            id="stylePreference"
            name="stylePreference"
            value={parameters.stylePreference}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="default">Default</option>
            <option value="dramatic">Dramatic</option>
            <option value="humorous">Humorous</option>
            <option value="serious">Serious</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex justify-end space-x-3">
        <button
          onClick={onReset}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
        >
          Reset
        </button>
        <button
          onClick={onApply}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none dark:bg-indigo-700 dark:hover:bg-indigo-800"
        >
          Apply & Generate
        </button>
      </div>
    </div>
  );
};

export default ContentParameters; 