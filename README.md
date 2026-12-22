# Chan92

Chan92 is an innovative content transformation platform that uses local large language models (LLMs) to convert book content into engaging social media-style formats. Upload books in PDF format (with EPUB and MOBI support in development), process them through local LLMs, and generate multiple content types - Reddit-style posts with comments, 4chan-style threads, tweets, and blog posts.

## Overview

Chan92 reimagines the solitary reading experience by creating a bridge between traditional literature and contemporary digital discourse. It transforms static text into dynamic conversations, giving readers the chance to see how their favorite books might be discussed across various online communities.

### Key Features

- **Document Library**: Upload and manage books in PDF format (EPUB and MOBI coming soon)
- **Content Generation**: Transform books into Reddit posts/comments, 4chan threads, tweets, and blog posts
- **LLM Integration**: Powered by local large language models for privacy and customization
- **Content Persistence**: Save generated content for future reference

## Getting Started

### Prerequisites

1. **Choose a Local LLM Backend** — Chan92 supports two local LLM backends:
   - **LM Studio** — Download from [https://lmstudio.ai/](https://lmstudio.ai/), load a model, and enable the API server on port 1234
   - **Koboldcpp** — Download `koboldcpp.exe` from [https://github.com/lostruins/koboldcpp/releases/latest](https://github.com/lostruins/koboldcpp/releases/latest), run it with a GGUF model, and it serves on port 5001 by default
2. **Load your preferred model** (recommended: LLaMA 3 8B or larger Q4_K_M quantization)
3. **Ensure the API server is running** — LM Studio on port 1234, Koboldcpp on port 5001

Select your preferred backend in the application's **Preferences > LLM Provider** dropdown. If your selected provider is unavailable, the other will be tried automatically.

### Installation

```powershell
# Clone the repository
git clone https://github.com/yourusername/chan92.git
cd chan92

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## Usage

1. **Upload a Book**: Add a book in PDF format to your library
2. **Process Content**: Select a book and start the transformation process
3. **Explore Formats**: View your book content reimagined as Reddit posts, 4chan threads, tweets, or blog posts
4. **Regenerate or Save**: Regenerate specific content types or save outputs for later reference

## Utility Scripts

The application includes several utility scripts for working with LM Studio:

- `src/scripts/check-llm-server.ps1`: Check if the LM Studio server is running
- `src/scripts/lmstudio_example.py`: Example Python script for using the LM Studio API
- `src/scripts/lmstudio_curl_examples.ps1`: Example PowerShell script with curl commands
- `src/scripts/chat_assistant.py`: Interactive chat assistant using LM Studio

## Technical Details

Chan92 is built with:

- [Next.js 15.3.1](https://nextjs.org) with App Router and Turbopack
- TypeScript for type safety
- TailwindCSS 4.x for styling
- React 19 for UI components
- Local LLM integration via LM Studio API and Koboldcpp (OpenAI-compatible API)
- PDF document parsing with pdf2md and pdfjs-dist
- Asynchronous content generation with progress tracking
- Filesystem-based document storage

## Deployment

### Local Development

```powershell
npm run dev
```

### Production Build

```powershell
npm run build
npm start
```

### Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new) from the creators of Next.js.

## License

[MIT](LICENSE)
