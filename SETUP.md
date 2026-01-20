# LLM Compare - MVP

A side-by-side comparison tool for large language models with blind evaluation mode.

## Quick Start

### 1. Setup API Keys

Copy `.env.example` to `.env.local` and fill in your API keys:

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

```env
# OpenAI - Get from https://platform.openai.com/api-keys
VITE_OPENAI_API_KEY=sk-...

# Anthropic Claude - Get from https://console.anthropic.com/
VITE_ANTHROPIC_API_KEY=sk-ant-...

# Enable logging (optional)
VITE_ENABLE_LOGGING=true
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Dev Server

```bash
npm run dev
```

The app will be available at `http://localhost:8081/` (or the next available port).

## Features

✨ **Blind Evaluation** - Compare answers without knowing which model produced them
⚡ **Real-time Streaming** - Watch responses appear in real-time
🎭 **Fair Comparison** - Answers are shuffled to prevent bias
🗳️ **Voting** - Vote for the best response, then reveal which model it came from
📊 **Category Selection** - Compare models across different types of questions

## Architecture

### Key Files

- **`src/lib/env.ts`** - Environment configuration and validation
- **`src/lib/llm-client.ts`** - LLM API client with streaming support
- **`src/types/llm.ts`** - TypeScript types and model definitions
- **`src/pages/Index.tsx`** - Main application component

### Supported Models

Currently supported:
- **OpenAI**: `gpt-4-turbo`, `gpt-4`, `gpt-3.5-turbo`
- **Anthropic**: `claude-3-5-sonnet-20241022`, `claude-3-opus-20240229`

Add more by extending the model detection logic in `src/lib/llm-client.ts`.

## How It Works

1. **User Input** - Enter a prompt and select which models to compare
2. **Blind Evaluation** - Answers are labeled A, B, C, etc. (shuffled)
3. **Streaming** - Real-time streaming from both APIs
4. **Voting** - Vote for the best response
5. **Reveal** - See which model produced which answer

## Error Handling

The app includes robust error handling:
- API key validation on startup
- Network error recovery
- Per-model error display
- Request cancellation on reset

Errors are displayed inline in answer cards for debugging.

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_OPENAI_API_KEY` | No | - | OpenAI API key |
| `VITE_OPENAI_MODEL` | No | `gpt-4-turbo` | OpenAI model to use |
| `VITE_ANTHROPIC_API_KEY` | No | - | Anthropic API key |
| `VITE_ANTHROPIC_MODEL` | No | `claude-3-5-sonnet-20241022` | Anthropic model to use |
| `VITE_GOOGLE_API_KEY` | No | - | Google API key (for future use) |
| `VITE_API_TIMEOUT` | No | `60000` | Request timeout in ms |
| `VITE_ENABLE_LOGGING` | No | `false` | Enable console logging |

## Development

### Build for Production

```bash
npm run build
```

### Lint Code

```bash
npm run lint
```

### Preview Production Build

```bash
npm run preview
```

## API Integration Details

### OpenAI Streaming

- Uses SSE (Server-Sent Events) format
- Parses `data: {...}` lines with chat completion objects
- Stops on `[DONE]` marker

### Anthropic Streaming

- Uses SSE format with Anthropic-specific event types
- Handles `content_block_delta` for text chunks
- Stops on `message_stop` event

Both support request cancellation via AbortController for graceful shutdowns.

## Security Notes

⚠️ **Never commit `.env.local`** to version control
⚠️ **Rotate API keys regularly** if exposed
⚠️ **Use `.env.local` for local development** (already in .gitignore)
⚠️ **Use environment variables in production** (via deployment platform)

## Troubleshooting

### "Configuration error: At least one API key must be configured"

Add at least one API key to `.env.local`:
```env
VITE_OPENAI_API_KEY=your-key-here
```

### "API key appears invalid"

- OpenAI keys should start with `sk-`
- Anthropic keys should start with `sk-ant-`

### Streaming not working

- Check that API keys are correctly set in `.env.local`
- Enable logging: `VITE_ENABLE_LOGGING=true`
- Check browser console for detailed error messages

### Requests timing out

Increase timeout:
```env
VITE_API_TIMEOUT=120000  # 2 minutes
```

## Next Steps for MVP Enhancement

- [ ] Add result persistence to localStorage
- [ ] Add voting history and statistics
- [ ] Implement rate limiting on frontend
- [ ] Add more LLM providers (Google Gemini, etc.)
- [ ] Create comparison history view
- [ ] Add export results feature
- [ ] Mobile-responsive improvements

## License

MIT
