# Document Upload & Conversion Pipeline Fixes

## Summary

Fixed issues in the document upload → conversion → LM Studio processing pipeline to ensure proper handling of metadata, error reporting, and JSON validation.

---

## Changes Applied

### 1. ✅ Fixed Metadata Storage

**Problem:** Title and author metadata from upload form wasn't being stored or retrieved.

**Files Modified:**
- [src/app/api/local-docs/upload/route.ts](src/app/api/local-docs/upload/route.ts)
- [src/app/api/local-docs/route.ts](src/app/api/local-docs/route.ts)

**Changes:**
- Extract `title` and `author` from FormData during upload
- Store metadata in `.metadata.json` files alongside uploaded documents
- Return metadata in document listings
- Delete metadata files when documents are removed

**Example metadata file:**
```json
{
  "title": "A Tale of Two Cities",
  "author": "Charles Dickens",
  "uploadedAt": "2025-10-08T12:34:56.789Z",
  "conversionStatus": "completed",
  "conversionMethod": "markitdown-cli",
  "convertedAt": "2025-10-08T12:35:10.123Z"
}
```

---

### 2. ✅ Enhanced Error Handling

**Problem:** Conversion failures weren't properly reported, making debugging difficult.

**File Modified:**
- [src/app/api/local-docs/convert/route.ts](src/app/api/local-docs/convert/route.ts)

**Changes:**
- Added detailed error tracking for each conversion method attempt
- Return informative error messages with attempted methods
- Detect file type and provide specific guidance for EPUB/MOBI files
- Include stack traces in development mode
- Better validation of conversion output

**Error Response Example:**
```json
{
  "error": "Conversion failed",
  "details": "EPUB/MOBI files require MarkItDown to be installed",
  "fileType": ".epub",
  "attemptedMethods": [
    "MarkItDown CLI: command not found",
    "MarkItDown Python: ModuleNotFoundError"
  ]
}
```

---

### 3. ✅ Diagnostic Scripts

**Problem:** No easy way to check if conversion tools are properly installed.

**Files Created:**
- [scripts/check-markitdown.js](scripts/check-markitdown.js) - Node.js version
- [scripts/check-markitdown.ps1](scripts/check-markitdown.ps1) - PowerShell version

**Features:**
- Check Python installation
- Check MarkItDown CLI availability
- Check MarkItDown Python API
- Check PDF.js fallback
- Verify required directories
- Test existing document conversions
- Provide installation instructions

**Usage:**
```bash
# Node.js version
node scripts/check-markitdown.js

# PowerShell version (Windows)
.\scripts\check-markitdown.ps1
```

---

### 4. ✅ JSON Schema Validation

**Problem:** LM Studio JSON responses weren't validated, leading to rendering errors.

**Files Created:**
- [src/schemas/platformContent.ts](src/schemas/platformContent.ts)

**File Modified:**
- [src/services/lmstudio.ts](src/services/lmstudio.ts)

**Changes:**
- Added Zod schema definitions for all platform types (Reddit, 4chan, Twitter, Blog)
- Implemented `validatePlatformContent()` function
- Implemented `extractJSON()` to handle markdown code blocks
- Graceful fallback to plain text if validation fails
- Type-safe content structures

**Schema Example:**
```typescript
const RedditContentSchema = z.object({
  title: z.string(),
  post: z.object({
    content: z.string(),
    author: z.string(),
    score: z.number()
  }),
  comments: z.array(RedditCommentSchema).optional()
});
```

---

### 5. ✅ Document Interface Updates

**Problem:** No tracking of conversion status or method used.

**File Modified:**
- [src/services/book.ts](src/services/book.ts)

**Changes:**
- Added `ConversionStatus` type
- Extended `Document` interface with conversion tracking fields
- Track conversion method (CLI, Python, or fallback)
- Store conversion errors for troubleshooting

**Updated Interface:**
```typescript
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
  conversionMethod?: 'markitdown-cli' | 'markitdown-python' | 'pdfjs-fallback';
  conversionError?: string;
}
```

---

## Installation Requirements

### Required

1. **Node.js packages** (already installed):
   ```bash
   npm install
   ```

### Recommended (for full format support)

2. **MarkItDown** (for PDF, EPUB, MOBI):
   ```bash
   pip install markitdown
   ```

### Optional

3. **Verify installation:**
   ```bash
   node scripts/check-markitdown.js
   ```

---

## Expected Workflow

### 1. Document Upload
```
User uploads PDF/EPUB/MOBI
  ↓
Frontend sends file + metadata (title, author)
  ↓
Backend saves file to public/uploads/
  ↓
Backend saves metadata to public/uploads/{filename}.metadata.json
  ↓
Returns document info with metadata
```

### 2. Document Conversion
```
User selects document
  ↓
Frontend requests conversion via /api/local-docs/convert
  ↓
Backend tries conversion methods in order:
  1. MarkItDown CLI
  2. MarkItDown Python API
  3. PDF.js fallback (PDF only)
  ↓
Saves markdown to public/markdown/{filename}.md
  ↓
Updates metadata with conversion status
  ↓
Returns markdown content
```

### 3. Content Generation
```
Frontend sends markdown to LM Studio via /api/lmstudio/proxy
  ↓
LM Studio generates platform-specific JSON
  ↓
Backend validates JSON against Zod schema
  ↓
Returns validated JSON or falls back to plain text
  ↓
Frontend renders content using platform-specific components
```

---

## Testing

### 1. Check Installation
```bash
node scripts/check-markitdown.js
```

### 2. Upload a Document
- Go to the Library tab
- Upload a PDF/EPUB/MOBI file
- Enter title and author
- Check that metadata appears in document list

### 3. Test Conversion
- Select an uploaded document
- Check browser console for conversion method used
- Verify markdown content is generated
- Check `public/markdown/` directory for output

### 4. Test Content Generation
- Ensure LM Studio is running with a loaded model
- Switch between platform tabs (Reddit, 4chan, Twitter, Blog)
- Check browser console for JSON validation messages
- Verify content renders correctly

---

## Troubleshooting

### "MarkItDown not installed"
```bash
pip install markitdown
```

### "Only PDF.js fallback available"
- This is fine for PDF files
- Install MarkItDown for EPUB/MOBI support

### "Conversion failed: Empty content"
- Check if the PDF is encrypted or scanned images
- Try a different PDF file
- Check console logs for detailed errors

### "JSON validation failed"
- Check LM Studio console for model errors
- Verify the model is loaded and responding
- The system will fall back to plain text rendering

### Metadata not showing
- Delete and re-upload documents
- New uploads will have metadata
- Existing documents can be manually updated

---

## File Structure

```
chan92/
├── public/
│   ├── uploads/              # Uploaded documents
│   │   ├── {timestamp}-{filename}.pdf
│   │   └── {timestamp}-{filename}.metadata.json
│   └── markdown/             # Converted markdown
│       └── {timestamp}-{filename}.pdf.md
├── scripts/
│   ├── check-markitdown.js   # Diagnostic script (Node.js)
│   └── check-markitdown.ps1  # Diagnostic script (PowerShell)
├── src/
│   ├── app/api/local-docs/
│   │   ├── route.ts          # List/delete documents
│   │   ├── upload/route.ts   # Upload handler
│   │   └── convert/route.ts  # Conversion handler
│   ├── schemas/
│   │   └── platformContent.ts # Zod validation schemas
│   └── services/
│       ├── book.ts           # Document interface & utilities
│       └── lmstudio.ts       # LM Studio integration
└── package.json              # Added: zod dependency
```

---

## Next Steps (Optional)

### Additional Improvements

1. **Batch Processing**
   - Process multiple documents at once
   - Background queue for large files

2. **Progress Tracking**
   - WebSocket for real-time conversion updates
   - Progress bars during conversion

3. **Enhanced Caching**
   - Cache LM Studio responses
   - Implement cache invalidation

4. **UI Improvements**
   - Show conversion status badges in library
   - Display conversion method used
   - Show validation errors in UI

5. **Testing**
   - Add unit tests for validation schemas
   - Integration tests for conversion pipeline
   - E2E tests for complete workflow

---

## Summary of Benefits

✅ **Better User Experience**
- Clear error messages
- Metadata preservation
- Status tracking

✅ **Improved Reliability**
- Multiple fallback methods
- Robust error handling
- JSON validation

✅ **Easier Debugging**
- Diagnostic scripts
- Detailed error logs
- Conversion method tracking

✅ **Type Safety**
- Zod schema validation
- TypeScript interfaces
- Prevents runtime errors
