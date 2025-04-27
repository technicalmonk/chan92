import { useState, useRef, useEffect } from 'react';
import { uploadToLocalDocs, UploadProgress } from '@/services/localDocs';
import { Document } from '@/services/book';

// Props for the DocumentUploader component
interface DocumentUploaderProps {
  onUploadComplete: (document: Document) => void;
}

// Component for uploading documents
export default function DocumentUploader({ onUploadComplete }: DocumentUploaderProps) {
  // Ref for the file input
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropAreaRef = useRef<HTMLDivElement>(null);
  
  // State for upload progress
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle'
  });
  
  // State for selected file
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // State for drag active
  const [dragActive, setDragActive] = useState<boolean>(false);
  
  // State for metadata preview
  const [metadata, setMetadata] = useState<{
    title: string;
    author: string;
  }>({
    title: '',
    author: ''
  });
  
  // State for estimated processing time
  const [estimatedTime, setEstimatedTime] = useState<string>('');
  
  // Effect to calculate estimated processing time based on file size
  useEffect(() => {
    if (selectedFile) {
      // Calculate estimated time based on file size
      // Rough estimate: 1 MB takes about 10 seconds to process
      const fileSizeMB = selectedFile.size / (1024 * 1024);
      const estimatedSeconds = Math.round(fileSizeMB * 10);
      
      if (estimatedSeconds < 60) {
        setEstimatedTime(`Approximately ${estimatedSeconds} seconds`);
      } else {
        const minutes = Math.floor(estimatedSeconds / 60);
        const seconds = estimatedSeconds % 60;
        setEstimatedTime(`Approximately ${minutes} minute${minutes !== 1 ? 's' : ''} ${seconds > 0 ? `and ${seconds} seconds` : ''}`);
      }
      
      // Extract metadata from filename
      let title = selectedFile.name.replace(/\.[^/.]+$/, ''); // Remove extension
      let author = '';
      
      // Check if filename contains author information (e.g., "Title - Author.pdf")
      const authorMatch = title.match(/(.+)\s+-\s+(.+)/);
      if (authorMatch) {
        title = authorMatch[1].trim();
        author = authorMatch[2].trim();
      }
      
      setMetadata({
        title,
        author
      });
    }
  }, [selectedFile]);
  
  // Handle drag events
  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };
  
  // Handle drop event
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };
  
  // Function to handle selected files
  const handleFiles = (files: FileList) => {
    const file = files[0];
    
    // Get file extension
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    // Check file type
    if (!extension || !['pdf', 'epub', 'mobi'].includes(extension)) {
      setUploadProgress({
        progress: 0,
        status: 'error',
        message: 'Only PDF, EPUB, and MOBI files are supported'
      });
      return;
    }
    
    setSelectedFile(file);
    setUploadProgress({
      progress: 0,
      status: 'idle'
    });
  };
  
  // Function to handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    
    if (files && files.length > 0) {
      handleFiles(files);
    }
  };
  
  // Function to handle metadata change
  const handleMetadataChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setMetadata(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Function to handle upload
  const handleUpload = async () => {
    if (!selectedFile) return;
    
    // Update the metadata for upload
    const result = await uploadToLocalDocs(
      selectedFile, 
      setUploadProgress, 
      metadata.title, 
      metadata.author
    );
    
    if (result) {
      onUploadComplete(result);
      setSelectedFile(null);
      setMetadata({ title: '', author: '' });
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  // Function to open file selector
  const openFileSelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  // Function to cancel upload
  const handleCancel = () => {
    setSelectedFile(null);
    setMetadata({ title: '', author: '' });
    setUploadProgress({
      progress: 0,
      status: 'idle'
    });
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-4">
      <h2 className="text-lg font-semibold mb-4">Upload Document</h2>
      
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept=".pdf,.epub,.mobi"
        className="hidden"
      />
      
      {/* File selection area */}
      {!selectedFile ? (
        <div
          ref={dropAreaRef}
          className={`border-2 border-dashed ${
            dragActive 
              ? 'border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/10' 
              : 'border-gray-300 dark:border-gray-700'
          } rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 transition-colors`}
          onClick={openFileSelector}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Click to select a file or drag and drop
          </p>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            Supported formats: PDF, EPUB, MOBI
          </p>
        </div>
      ) : (
        <div className="mt-4">
          <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">File Selected</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
          </p>
          
          {/* Metadata edit form */}
          <div className="space-y-3 mb-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={metadata.title}
                onChange={handleMetadataChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                placeholder="Book Title"
              />
            </div>
            <div>
              <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Author
              </label>
              <input
                type="text"
                id="author"
                name="author"
                value={metadata.author}
                onChange={handleMetadataChange}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
                placeholder="Author Name"
              />
            </div>
          </div>
          
          {/* Estimated processing time */}
          {estimatedTime && (
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              <span className="font-medium">Estimated processing time:</span> {estimatedTime}
            </div>
          )}
          
          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50"
              onClick={handleUpload}
              disabled={uploadProgress.status === 'uploading'}
            >
              Process Document
            </button>
            <button
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
              onClick={handleCancel}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      {/* Upload progress */}
      {uploadProgress.status !== 'idle' && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {uploadProgress.status === 'uploading'
                ? 'Uploading...'
                : uploadProgress.status === 'success'
                ? 'Upload Complete'
                : 'Upload Failed'}
            </span>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {uploadProgress.progress}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
            <div
              className={`h-2 rounded-full ${
                uploadProgress.status === 'error'
                  ? 'bg-red-500'
                  : uploadProgress.status === 'success'
                  ? 'bg-green-500'
                  : 'bg-blue-500'
              }`}
              style={{ width: `${uploadProgress.progress}%` }}
            ></div>
          </div>
          {uploadProgress.message && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {uploadProgress.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
} 