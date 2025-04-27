import { useState, useEffect } from 'react';
import { Document, fetchDocuments, deleteDocument } from '@/services/book';

// Props for the DocumentLibrary component
interface DocumentLibraryProps {
  onDocumentSelect: (document: Document) => void;
}

// Component for displaying and managing documents
export default function DocumentLibrary({ onDocumentSelect }: DocumentLibraryProps) {
  // State for documents
  const [documents, setDocuments] = useState<Document[]>([]);
  
  // State for loading status
  const [loading, setLoading] = useState(true);
  
  // State for selected document
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  
  // Effect to fetch documents on component mount
  useEffect(() => {
    loadDocuments();
  }, []);
  
  // Function to load documents
  const loadDocuments = async () => {
    setLoading(true);
    
    const docs = await fetchDocuments();
    setDocuments(docs);
    
    setLoading(false);
  };
  
  // Function to handle document selection
  const handleDocumentSelect = (document: Document) => {
    setSelectedDocumentId(document.id);
    onDocumentSelect(document);
  };
  
  // Function to handle document deletion
  const handleDocumentDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (confirm('Are you sure you want to delete this document?')) {
      const success = await deleteDocument(id);
      
      if (success) {
        // Remove document from list
        setDocuments(docs => docs.filter(doc => doc.id !== id));
        
        // Clear selection if the deleted document was selected
        if (selectedDocumentId === id) {
          setSelectedDocumentId(null);
        }
      }
    }
  };
  
  // Format file size for display
  const formatFileSize = (size: number): string => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };
  
  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };
  
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Document Library</h2>
        <button
          className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
          onClick={loadDocuments}
        >
          Refresh
        </button>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : documents.length > 0 ? (
        <div className="grid gap-4 max-h-[500px] overflow-y-auto pr-1">
          {documents.map(doc => (
            <div
              key={doc.id}
              className={`border ${
                selectedDocumentId === doc.id
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-800'
              } rounded-lg p-3 cursor-pointer hover:border-blue-500 transition-colors`}
              onClick={() => handleDocumentSelect(doc)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center overflow-hidden">
                  <svg
                    className="h-6 w-6 text-gray-400 mr-2 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <div>
                    <h3 className="font-medium truncate max-w-[200px] md:max-w-xs">{doc.name}</h3>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[200px] md:max-w-xs">
                      {formatFileSize(doc.size)} • {formatDate(doc.createdAt)}
                    </div>
                    {doc.markdownAvailable && doc.markdownPath && (
                      <div className="mt-1">
                        <a 
                          href={doc.markdownPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-500 hover:text-blue-700 inline-flex items-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg 
                            className="w-3 h-3 mr-1 flex-shrink-0" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24" 
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              strokeWidth={2} 
                              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" 
                            />
                          </svg>
                          Download Markdown
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center">
                  <button
                    className="p-1 text-gray-500 hover:text-red-500 flex-shrink-0 ml-2"
                    onClick={(e) => handleDocumentDelete(doc.id, e)}
                    aria-label="Delete document"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">
            No documents uploaded yet.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Upload a document to get started.
          </p>
        </div>
      )}
    </div>
  );
} 