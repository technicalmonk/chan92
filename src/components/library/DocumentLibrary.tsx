import { useState, useEffect, useMemo } from 'react';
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
  
  // State for search query
  const [searchQuery, setSearchQuery] = useState('');
  
  // State for sort option
  const [sortOption, setSortOption] = useState<'name' | 'createdAt' | 'size'>('createdAt');
  
  // State for sort direction
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc'); // eslint-disable-line @typescript-eslint/no-unused-vars
  
  // State for filter status
  const [filterStatus, setFilterStatus] = useState<'all' | 'new' | 'processing' | 'ready' | 'error'>('all');
  
  // State for view mode
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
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
    return date.toLocaleDateString();
  };
  
  // Get status for a document
  const getDocumentStatus = (doc: Document): 'new' | 'processing' | 'ready' | 'error' => {
    if (!doc.markdownAvailable) return 'processing';
    if (doc.markdownAvailable && doc.markdownPath) return 'ready';
    return 'new';
  };
  
  // Get status color
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'processing': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'ready': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'error': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };
  
  // Filter and sort documents
  const filteredAndSortedDocuments = useMemo(() => {
    let filtered = documents;
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(doc => 
        doc.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(doc => getDocumentStatus(doc) === filterStatus);
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let compareValue = 0;
      
      switch (sortOption) {
        case 'name':
          compareValue = a.name.localeCompare(b.name);
          break;
        case 'createdAt':
          compareValue = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'size':
          compareValue = a.size - b.size;
          break;
      }
      
      return sortDirection === 'asc' ? compareValue : -compareValue;
    });
    
    return filtered;
  }, [documents, searchQuery, filterStatus, sortOption, sortDirection]);
  
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
        <h2 className="text-lg font-semibold">Document Library</h2>
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-700 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
            onClick={loadDocuments}
          >
            Refresh
          </button>
        </div>
      </div>
      
      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {/* Search */}
        <div>
          <label className="block text-sm font-medium mb-1">Search</label>
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm"
          />
        </div>
        
        {/* Filter */}
        <div>
          <label className="block text-sm font-medium mb-1">Filter</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'new' | 'processing' | 'ready' | 'error')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm"
          >
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="processing">Processing</option>
            <option value="ready">Ready</option>
            <option value="error">Error</option>
          </select>
        </div>
        
        {/* Sort */}
        <div>
          <label className="block text-sm font-medium mb-1">Sort By</label>
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as 'name' | 'createdAt' | 'size')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm"
          >
            <option value="createdAt">Date</option>
            <option value="name">Name</option>
            <option value="size">Size</option>
          </select>
        </div>
        
        {/* View Mode */}
        <div>
          <label className="block text-sm font-medium mb-1">View</label>
          <div className="flex">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-l-md ${
                viewMode === 'grid' ? 'bg-blue-500 text-white' : 'bg-gray-100 dark:bg-gray-700'
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-r-md ${
                viewMode === 'list' ? 'bg-blue-500 text-white' : 'bg-gray-100 dark:bg-gray-700'
              }`}
            >
              List
            </button>
          </div>
        </div>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : filteredAndSortedDocuments.length > 0 ? (
        <div className={`${
          viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' 
            : 'space-y-2'
        } max-h-[500px] overflow-y-auto pr-1`}>
          {filteredAndSortedDocuments.map(doc => (
            <div
              key={doc.id}
              className={`border ${
                selectedDocumentId === doc.id
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-800'
              } rounded-lg p-3 cursor-pointer hover:border-blue-500 transition-colors`}
              onClick={() => handleDocumentSelect(doc)}
            >
              <div className={`flex ${viewMode === 'list' ? 'items-center' : 'flex-col'} justify-between`}>
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'flex-col'} overflow-hidden`}>
                  <svg
                    className={`h-6 w-6 text-gray-400 ${viewMode === 'list' ? 'mr-2' : 'mb-2'} flex-shrink-0`}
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
                  <div className={`${viewMode === 'list' ? 'flex items-center' : ''}`}>
                    <h3 className={`font-medium ${viewMode === 'list' ? 'truncate max-w-xs' : ''}`}>{doc.name}</h3>
                    <div className={`text-xs text-gray-500 dark:text-gray-400 ${viewMode === 'list' ? 'ml-4' : ''}`}>
                      {formatFileSize(doc.size)} • {formatDate(doc.createdAt)}
                    </div>
                    <div className={`mt-1 ${viewMode === 'list' ? 'ml-4' : ''}`}>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(getDocumentStatus(doc))}`}>
                        {getDocumentStatus(doc).charAt(0).toUpperCase() + getDocumentStatus(doc).slice(1)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className={`flex ${viewMode === 'list' ? 'items-center' : 'flex-col'} ${viewMode === 'list' ? 'ml-auto' : 'mt-2'}`}>
                  {doc.markdownAvailable && doc.markdownPath && (
                    <div className={`${viewMode === 'list' ? 'mr-4' : 'mb-2'}`}>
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
                        Download
                      </a>
                    </div>
                  )}
                  <button
                    className="p-1 text-gray-500 hover:text-red-500 flex-shrink-0"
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
            No documents found matching your criteria.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Try adjusting your search or filters.
          </p>
        </div>
      )}
    </div>
  );
}
