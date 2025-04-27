import { useState } from 'react';

interface ExportButtonProps {
  content: string;
  filename?: string;
  disabled?: boolean;
}

export default function ExportButton({ content, filename = 'content', disabled = false }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  
  const handleExport = async (format: 'text' | 'markdown' | 'html') => {
    if (!content || isExporting) return;
    
    try {
      setIsExporting(true);
      
      // Get the content type and create a filename
      const exportFilename = `${filename.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${format}`;
      
      // Call the export API
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          format,
          filename: exportFilename,
        }),
      });
      
      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`);
      }
      
      // Get the blob from the response
      const blob = await response.blob();
      
      // Create a download link and trigger it
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exportFilename}.${format === 'html' ? 'html' : format === 'markdown' ? 'md' : 'txt'}`;
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      // Hide the options menu
      setShowOptions(false);
    } catch (error) {
      console.error('Export error:', error);
      alert(`Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsExporting(false);
    }
  };
  
  return (
    <div className="relative">
      <button
        className="px-3 py-1 text-sm bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50 flex items-center gap-1"
        onClick={() => setShowOptions(!showOptions)}
        disabled={disabled || !content || isExporting}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        {isExporting ? 'Exporting...' : 'Export'}
      </button>
      
      {showOptions && (
        <div className="absolute right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-10">
          <ul className="py-1">
            <li>
              <button
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 w-full text-left"
                onClick={() => handleExport('text')}
                disabled={isExporting}
              >
                Plain Text (.txt)
              </button>
            </li>
            <li>
              <button
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 w-full text-left"
                onClick={() => handleExport('markdown')}
                disabled={isExporting}
              >
                Markdown (.md)
              </button>
            </li>
            <li>
              <button
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 w-full text-left"
                onClick={() => handleExport('html')}
                disabled={isExporting}
              >
                HTML (.html)
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
} 