import { Document, uploadDocument, fetchDocuments, deleteDocument } from './book';

/**
 * Interface for upload progress
 */
export interface UploadProgress {
  progress: number;
  status: 'idle' | 'uploading' | 'success' | 'error';
  message?: string;
}

/**
 * Upload a file to LocalDocs with progress tracking
 * @param file File - The file to upload
 * @param onProgress Function - Callback for upload progress updates
 * @param title string - Optional title for the document
 * @param author string - Optional author for the document
 * @returns Promise<Document | null> - The uploaded document or null if failed
 */
export async function uploadToLocalDocs(
  file: File,
  onProgress?: (progress: UploadProgress) => void,
  title?: string,
  author?: string
): Promise<Document | null> {
  try {
    // Initial progress state
    onProgress?.({
      progress: 0,
      status: 'uploading',
      message: 'Starting upload...'
    });
    
    // Check file size limit (100MB)
    const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File size exceeds the limit of 100MB. Your file: ${(file.size / (1024 * 1024)).toFixed(2)}MB`);
    }

    // Update progress to show processing
    setTimeout(() => {
      onProgress?.({
        progress: 20,
        status: 'uploading',
        message: 'Processing document...'
      });
    }, 500);
    
    // Try to upload the document with metadata
    let result: Document | null = null;
    try {
      result = await uploadDocument(file, title, author);
    } catch (uploadError) {
      // Check if this is a network error
      if (uploadError instanceof Error && uploadError.message.includes('Network Error')) {
        throw new Error('Network error: Failed to connect to the server. Please check your connection and try again.');
      }
      
      // Check if this is a 400 error (bad request)
      if (uploadError instanceof Error && uploadError.message.includes('400')) {
        throw new Error('Server rejected the upload. The file might be corrupted or unsupported.');
      }
      
      // For other errors, rethrow with more context
      throw new Error(`Upload failed: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}`);
    }
    
    // If no result but no error thrown, handle gracefully
    if (!result) {
      throw new Error('Upload failed: Server returned no data. Please try again.');
    }
    
    // Update progress to show extraction
    // Simulate a processing step with progress updates
    const steps = [
      { progress: 40, message: 'Extracting text...' },
      { progress: 60, message: 'Analyzing content...' },
      { progress: 80, message: 'Finalizing...' }
    ];
    
    // Apply each progress step with a delay
    for (const step of steps) {
      await new Promise(resolve => setTimeout(resolve, 500));
      onProgress?.({
        progress: step.progress,
        status: 'uploading',
        message: step.message
      });
    }
    
    // Final progress state
    onProgress?.({
      progress: 100,
      status: 'success',
      message: 'Processing complete!'
    });
    
    return result;
  } catch (error) {
    // Error progress state
    onProgress?.({
      progress: 0,
      status: 'error',
      message: error instanceof Error ? error.message : 'Unknown error during upload'
    });
    
    console.error('Error uploading to LocalDocs:', error);
    return null;
  }
}

/**
 * List all documents in LocalDocs
 * @returns Promise<Document[]> - List of available documents
 */
export async function listLocalDocs(): Promise<Document[]> {
  try {
    return await fetchDocuments();
  } catch (error) {
    console.error('Error listing documents:', error);
    // Return empty array on error
    return [];
  }
}

/**
 * Delete a document from LocalDocs
 * @param id string - The ID of the document to delete
 * @returns Promise<boolean> - True if successful, false otherwise
 */
export async function deleteLocalDoc(id: string): Promise<boolean> {
  try {
    return await deleteDocument(id);
  } catch (error) {
    console.error(`Error deleting document ${id}:`, error);
    return false;
  }
} 