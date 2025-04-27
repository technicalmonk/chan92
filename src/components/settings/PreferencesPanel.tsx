import { useState } from 'react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { defaultPreferences } from '@/contexts/PreferencesContext';

interface PreferencesPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PreferencesPanel({ isOpen, onClose }: PreferencesPanelProps) {
  const { preferences, updatePreferences } = usePreferences();
  
  // Local state to track form values before saving
  const [formValues, setFormValues] = useState({ ...preferences });
  
  // Handle saving changes
  const handleSave = () => {
    updatePreferences(formValues);
    onClose();
  };
  
  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (name.includes('.')) {
      // Handle nested properties (for content generation settings)
      const [parentKey, childKey] = name.split('.');
      setFormValues(prev => ({
        ...prev,
        [parentKey]: {
          ...(prev[parentKey as keyof typeof prev] as Record<string, unknown>),
          [childKey]: type === 'checkbox' 
            ? (e.target as HTMLInputElement).checked 
            : type === 'number' 
              ? Number(value) 
              : value
        }
      }));
    } else {
      // Handle top-level properties
      setFormValues(prev => ({
        ...prev,
        [name]: type === 'checkbox' 
          ? (e.target as HTMLInputElement).checked 
          : type === 'number' 
            ? Number(value) 
            : value
      }));
    }
  };
  
  // Handle reset
  const handleReset = () => {
    setFormValues(defaultPreferences);
  };
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">User Preferences</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="space-y-6">
            {/* Interface Settings */}
            <div>
              <h3 className="text-lg font-medium mb-2">Interface Settings</h3>
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="darkMode"
                    name="darkMode"
                    checked={formValues.darkMode}
                    onChange={handleChange}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <label htmlFor="darkMode" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Dark Mode
                  </label>
                </div>
              </div>
            </div>
            
            {/* Export Settings */}
            <div>
              <h3 className="text-lg font-medium mb-2">Export Settings</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="defaultExportFormat" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Default Export Format
                  </label>
                  <select
                    id="defaultExportFormat"
                    name="defaultExportFormat"
                    value={formValues.defaultExportFormat}
                    onChange={handleChange}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="text">Plain Text (.txt)</option>
                    <option value="markdown">Markdown (.md)</option>
                    <option value="html">HTML (.html)</option>
                  </select>
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="includeTimestampInExports"
                    name="includeTimestampInExports"
                    checked={formValues.includeTimestampInExports}
                    onChange={handleChange}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <label htmlFor="includeTimestampInExports" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Include Timestamp in Exported Files
                  </label>
                </div>
              </div>
            </div>
            
            {/* Content Generation Settings */}
            <div>
              <h3 className="text-lg font-medium mb-2">Content Generation</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="contentGeneration.twitterMaxLength" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Twitter/X Max Length
                  </label>
                  <input
                    type="number"
                    id="contentGeneration.twitterMaxLength"
                    name="contentGeneration.twitterMaxLength"
                    value={formValues.contentGeneration.twitterMaxLength}
                    onChange={handleChange}
                    min="140"
                    max="4000"
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div>
                  <label htmlFor="contentGeneration.redditStyle" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Reddit Style
                  </label>
                  <select
                    id="contentGeneration.redditStyle"
                    name="contentGeneration.redditStyle"
                    value={formValues.contentGeneration.redditStyle}
                    onChange={handleChange}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="casual">Casual</option>
                    <option value="formal">Formal</option>
                    <option value="academic">Academic</option>
                  </select>
                </div>
                
                <div>
                  <label htmlFor="contentGeneration.chanStyle" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    4chan Style
                  </label>
                  <select
                    id="contentGeneration.chanStyle"
                    name="contentGeneration.chanStyle"
                    value={formValues.contentGeneration.chanStyle}
                    onChange={handleChange}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="casual">Casual</option>
                    <option value="edgy">Edgy</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                
                <div>
                  <label htmlFor="contentGeneration.blogStyle" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Blog Style
                  </label>
                  <select
                    id="contentGeneration.blogStyle"
                    name="contentGeneration.blogStyle"
                    value={formValues.contentGeneration.blogStyle}
                    onChange={handleChange}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="casual">Casual</option>
                    <option value="professional">Professional</option>
                    <option value="technical">Technical</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border border-gray-300 rounded-md dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
            >
              Reset to Default
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border border-gray-300 rounded-md dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border border-transparent rounded-md shadow-sm"
            >
              Save Preferences
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 