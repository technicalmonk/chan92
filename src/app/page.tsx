'use client';

import { useState } from 'react';
import DocumentUploader from '@/components/library/DocumentUploader';
import DocumentLibrary from '@/components/library/DocumentLibrary';
import ContentExperience from '@/components/content/ContentExperience';
import LLMStatus from '@/components/layout/LLMStatus';
import { Document } from '@/services/book';

export default function Home() {
  // State for selected document
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  
  // Function to handle document selection
  const handleDocumentSelect = (document: Document) => {
    setSelectedDocument(document);
  };
  
  // Function to handle document upload
  const handleUploadComplete = (document: Document) => {
    setSelectedDocument(document);
  };
  
  return (
    <div className="flex flex-col gap-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Chan92 Book Transformer</h1>
        <LLMStatus />
      </div>
      
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <DocumentUploader onUploadComplete={handleUploadComplete} />
          <DocumentLibrary onDocumentSelect={handleDocumentSelect} />
        </div>
        
        <div className="md:col-span-2">
          <ContentExperience document={selectedDocument} />
        </div>
      </div>
    </div>
  );
}
