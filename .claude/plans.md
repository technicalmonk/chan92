# Chan92: Project Architecture & Technical Plan

## Project Context

Chan92 is a Next.js-based content transformation platform that converts book content into engaging social media formats using local Large Language Models (LLMs). The application bridges the gap between traditional literature and contemporary digital discourse by simulating how books might be discussed across various online communities.

## Technology Stack

### Frontend
- **Framework**: Next.js 15.3.1 with App Router
- **Language**: TypeScript 5.x
- **Styling**: TailwindCSS 4.x
- **State Management**: Local React state (useState/useEffect)
- **Build Tool**: Next.js with Turbopack

### Backend
- **Runtime**: Node.js 18.x
- **API Framework**: Next.js API Routes
- **Database**: None (filesystem-based storage)
- **File Storage**: Local filesystem (public/uploads directory)

### LLM Integration
- **Primary**: LM Studio API (port 1234)
- **Fallback**: oLlama API
- **Supported Models**: 70B parameter models (LLaMA, Falcon, MPT)
- **Context Management**: Intelligent chunking with 3500-7000 token windows

### External Dependencies
- **Document Processing**: pdf2md, pdfjs-dist (PDF only)
- **HTTP Client**: Axios
- **Markdown Rendering**: react-markdown with rehype-sanitize
- **Icons**: react-icons
- **Export**: Basic text/markdown export (via browser download)

## Architectural Approach

### Microservices Architecture
The system follows a modular microservices approach with clear separation of concerns:

1. **Document Service**: Handles file uploads, parsing, and metadata extraction
2. **LLM Service**: Manages local LLM connections and content generation
3. **Content Service**: Transforms book content into social media formats
4. **Storage Service**: Manages document storage and retrieval
5. **Export Service**: Handles content export in multiple formats

### Event-Driven Processing
- Asynchronous content generation with progress tracking
- Real-time updates via Server-Sent Events (SSE)
- Queue-based processing for large documents
- Caching layer for frequently accessed content

### Security Model
- **Authentication**: None required (local-first application)
- **Authorization**: File-level permissions based on local filesystem
- **Data Privacy**: All processing happens locally, no external API calls
- **Content Security**: Input validation and sanitization for all user inputs

## Environment Specifications

### Development Environment
```bash
# Required tools
- Node.js 18.x
- npm 9.x
- Git
- LM Studio (local LLM server)

# Environment variables (optional - defaults work for local development)
LMSTUDIO_API_URL=http://localhost:1234
UPLOAD_DIR=./public/uploads
```

### Production Environment
```bash
# Cloud deployment
- Vercel (recommended) or AWS
- No database required (filesystem-based)
- Local file storage or S3-compatible storage for uploads
- Environment variables for production (if needed)
```

## Development Standards

### Code Quality
- **TypeScript**: Strict mode enabled
- **Linting**: ESLint with Next.js configuration
- **Formatting**: Code follows consistent style patterns
- **Testing**: Not yet implemented (planned)
- **Documentation**: Inline comments and JSDoc (in progress)

### API Design
- **RESTful**: Standard REST conventions
- **Versioning**: No versioning currently (flat API structure)
- **Error Handling**: Consistent JSON error responses
- **Rate Limiting**: Not implemented (local-first application)

### Performance Standards
- **Response Time**: Varies by model (typically 10-60s for content generation)
- **Memory Usage**: < 500MB for typical book processing
- **Concurrent Users**: Optimized for single-user local use
- **Caching**: In-memory caching via React state

## Infrastructure & Deployment

### Local Development
```bash
# Setup
npm install
npm run dev

# No database setup required - uses filesystem storage
```

### Production Deployment
```bash
# Build
npm run build

# Deploy to Vercel
vercel --prod

# Or deploy to AWS
npm run deploy:aws
```

### Monitoring & Observability
- **Logging**: Structured logging with Winston
- **Metrics**: Performance monitoring via Vercel Analytics
- **Error Tracking**: Sentry for production error monitoring
- **Health Checks**: /api/health endpoint for uptime monitoring

## Integration Points

### External Systems
- **LM Studio**: Local LLM server on port 1234
- **oLlama**: Alternative LLM provider
- **File System**: Local document storage
- **Browser APIs**: File API, Local Storage, IndexedDB

### Internal APIs
- **Document API**: /api/local-docs/*
- **LLM API**: /api/lmstudio/*
- **Content API**: /api/content/*
- **Export API**: /api/export/*

## Data Flow Architecture

```mermaid
graph TD
    User[User Browser] --> NextApp[Next.js App]
    NextApp --> API[API Routes]
    
    API --> DocService[Document Service]
    API --> LLMService[LLM Service]
    API --> ContentService[Content Service]
    
    DocService --> Storage[(File Storage)]

    LLMService --> LMStudio[LM Studio API]
    
    ContentService --> Generator[Content Generator]
    Generator --> Templates[Prompt Templates]
    
    ContentService --> ExportService[Export Service]
    ExportService --> Formats[Export Formats]
```

## Security Considerations

### Data Protection
- All processing happens locally
- No external API calls for content generation
- User data stored only on local machine
- Optional encryption for sensitive documents

### Content Safety
- Input validation for all file uploads
- Content filtering for inappropriate material
- Rate limiting to prevent abuse
- Secure file handling with virus scanning

## Scalability Planning

### Horizontal Scaling
- Stateless API design for easy scaling
- Database connection pooling
- CDN integration for static assets
- Load balancing for multiple instances

### Performance Optimization
- Lazy loading for large documents
- Progressive enhancement for content generation
- Background processing for heavy operations
- Caching strategies for repeated content

## Future Considerations

### Phase 2 Enhancements
- Multi-user support with authentication
- Cloud synchronization of preferences
- Advanced content filtering
- Collaborative content generation
- Mobile app development

### Technical Debt Management
- Regular dependency updates
- Code refactoring based on usage patterns
- Performance profiling and optimization
- Security audits and updates
