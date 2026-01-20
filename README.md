# LLM Compare - MVP

A modern side-by-side comparison tool for large language models with blind evaluation mode. Compare responses from multiple LLMs without knowing which model produced each answer.

## 🚀 Quick Start

**See [SETUP.md](./SETUP.md) for detailed setup instructions.**

### TL;DR

```bash
# 1. Copy env template and add your API keys
cp .env.example .env.local
# Edit .env.local with your API keys from:
# - OpenAI: https://platform.openai.com/api-keys
# - Anthropic: https://console.anthropic.com/

# 2. Install and run
npm install
npm run dev
```

Visit `http://localhost:8081/` and start comparing!

## ✨ Features

- **🎭 Blind Evaluation** - Compare answers labeled A, B, C without knowing which model produced them
- **⚡ Real-time Streaming** - Watch responses appear in real-time as APIs send them
- **🗳️ Fair Voting** - Vote for the best response, then reveal which model it came from
- **🔄 Fair Shuffle** - Answers are shuffled each time to prevent ordering bias
- **📊 Category Selection** - Compare models across different types of questions
- **🛡️ Error Handling** - Graceful error display for API issues

## 🏗️ Architecture

### Tech Stack
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **Framer Motion** - Animations

### Key Components

```
src/
├── lib/
│   ├── env.ts              # Environment configuration & validation
│   └── llm-client.ts       # LLM API client with streaming
├── types/
│   └── llm.ts              # TypeScript types
├── pages/
│   └── Index.tsx           # Main app (real API calls)
└── components/
    ├── PromptInput.tsx     # Prompt & model selector
    ├── ComparisonGrid.tsx  # Answer comparison view
    └── AnswerCard.tsx      # Individual answer display
```

## 🔧 Supported Models

### OpenAI
- `gpt-4-turbo` ⭐ Default, recommended
- `gpt-4`
- `gpt-3.5-turbo`

### Anthropic
- `claude-3-5-sonnet-20241022` ⭐ Default, recommended
- `claude-3-opus-20240229`

Add more models by:
1. Getting API keys for new providers
2. Extending `src/lib/llm-client.ts` with new `call*` methods
3. Updating model detection in `callLLM()`

## 📝 Configuration
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
