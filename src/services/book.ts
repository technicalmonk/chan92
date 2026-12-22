import axios from 'axios';

// Sample book text for demonstration (fallback)
const SAMPLE_BOOK_TEXT = `
It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair, we had everything before us, we had nothing before us, we were all going direct to Heaven, we were all going direct the other way...

In short, the period was so far like the present period, that some of its noisiest authorities insisted on its being received, for good or for evil, in the superlative degree of comparison only.
`;

// Store previous selections for each document to avoid repeating chunks
const previousSelections: Record<string, number[]> = {};

// Conversion status types
export type ConversionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cached';

// Interface for document metadata
export interface Document {
  id: string;
  name: string;
  size: number;
  createdAt: string;
  path: string;
  title?: string;
  author?: string;
  markdownAvailable?: boolean;
  markdownPath?: string | null;
  conversionStatus?: ConversionStatus;
  conversionMethod?: 'markitdown-cli' | 'markitdown-python' | 'pdfjs-fallback' | 'unknown';
  conversionError?: string;
}

/**
 * Fetch all available documents from the API
 * @returns Promise<Document[]> - List of available documents
 */
export async function fetchDocuments(): Promise<Document[]> {
  try {
    const response = await axios.get('/api/local-docs');
    return response.data.documents || [];
  } catch (error) {
    console.error('Error fetching documents:', error);
    return [];
  }
}

/**
 * Fetch a specific document by ID
 * @param id string - The ID of the document to fetch
 * @returns Promise<Document | null> - The document or null if not found
 */
export async function fetchDocumentById(id: string): Promise<Document | null> {
  try {
    const response = await axios.get(`/api/local-docs/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching document ${id}:`, error);
    return null;
  }
}

/**
 * Delete a document by ID
 * @param id string - The ID of the document to delete
 * @returns Promise<boolean> - True if successful, false otherwise
 */
export async function deleteDocument(id: string): Promise<boolean> {
  try {
    await axios.delete('/api/local-docs', { data: { id } });
    return true;
  } catch (error) {
    console.error(`Error deleting document ${id}:`, error);
    return false;
  }
}

/**
 * Upload a document to the server
 * @param file File - The file to upload
 * @param title string - Optional title for the document
 * @param author string - Optional author for the document
 * @returns Promise<Document | null> - The uploaded document or null if failed
 */
export async function uploadDocument(file: File, title?: string, author?: string): Promise<Document | null> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    
    // Add metadata if provided
    if (title) {
      formData.append('title', title);
    }
    
    if (author) {
      formData.append('author', author);
    }
    
    const response = await axios.post('/api/local-docs/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Error uploading document:', error);
    return null;
  }
}

/**
 * Extract text from a document and convert to markdown
 * @param document Document - The document to extract text from
 * @returns Promise<string> - The extracted text as markdown
 */
export async function extractTextFromDocument(document: Document): Promise<string> {
  try {
    console.log(`Extracting text from ${document.name}`);
    
    // Call the server-side API route to convert the document to markdown
    const response = await axios.post('/api/local-docs/convert', {
      documentId: document.id
    });
    
    if (response.data && response.data.markdown) {
      return response.data.markdown;
    }
    
    console.warn('No markdown received from conversion API, using sample text');
    return SAMPLE_BOOK_TEXT;
  } catch (error) {
    console.error(`Error extracting text from ${document.name}:`, error);
    console.warn('Using sample text as fallback');
    return SAMPLE_BOOK_TEXT;
  }
}

/**
 * Select a random chunk of text from the book for submission to LLM
 * Focuses on selecting content from the middle of the book (10%-80%)
 * Ensures different chunks are selected each time the book is accessed
 * 
 * @param bookText The full book text in markdown format
 * @param documentId The ID of the document to track previous selections
 * @param chunkSize The size of the chunk to select (in characters)
 * @returns A chunk of text from the book
 */
export function selectBookChunk(bookText: string, documentId: string, chunkSize: number = 4000): string {
  if (!bookText || bookText.trim().length < chunkSize) {
    console.log('Book text too small for chunking, returning full text');
    return bookText;
  }

  // Calculate content boundaries (10% to 80% of the book)
  const startBoundary = Math.floor(bookText.length * 0.1);
  const endBoundary = Math.floor(bookText.length * 0.8);
  const selectionRange = endBoundary - startBoundary - chunkSize;

  if (selectionRange <= 0) {
    console.log('Selection range too small, returning middle portion');
    return bookText.slice(startBoundary, endBoundary);
  }

  // Initialize tracking for this document if not exists
  if (!previousSelections[documentId]) {
    previousSelections[documentId] = [];
  }

  // Get previous start positions for this document
  const prevSelections = previousSelections[documentId];
  
  // Generate a new random start position
  let startPos: number;
  let attempts = 0;
  const maxAttempts = 10;
  
  do {
    startPos = startBoundary + Math.floor(Math.random() * selectionRange);
    attempts++;
    
    // If we've tried too many times or have used all possible positions, reset history
    if (attempts > maxAttempts || prevSelections.length >= 5) {
      console.log('Resetting selection history for document');
      previousSelections[documentId] = [startPos];
      break;
    }
  } while (
    // Keep trying if this position (or very close to it) was used before
    prevSelections.some(pos => Math.abs(pos - startPos) < chunkSize * 0.5)
  );
  
  // Add this position to history
  if (!previousSelections[documentId].includes(startPos)) {
    previousSelections[documentId].push(startPos);
  }
  
  console.log(`Selected chunk from position ${startPos} (${Math.round((startPos / bookText.length) * 100)}% into book)`);
  
  // Extract the chunk
  return bookText.slice(startPos, startPos + chunkSize);
}
