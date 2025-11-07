## Agentic Media Studio

Agentic Media Studio is a Next.js application that turns rough creative briefs into refined AI prompts and renders. The workflow elevates your input with structured prompt engineering, generates images or animated storyboard loops, and surfaces guidance plus variations for rapid iteration.

### Features
- Prompt engineering via OpenAI Responses API for images or multi-frame storyboards.
- One-click rendering that returns either a 1024px image or an animated loop composed of AI-generated frames.
- Clipboard-friendly enhanced prompt, creative guidance bullets, and alternative prompt explorations.
- Responsive, glassmorphism-inspired UI designed for Vercel deployment.

### Prerequisites
- Node.js 20+
- NPM 10+
- OpenAI API access with image generation enabled

Create a `.env.local` based on `.env.example`:

```bash
cp .env.example .env.local
```

Fill in the required keys:

```
OPENAI_API_KEY=sk-...
REPLICATE_API_TOKEN=optional-if-you-extend
```

> The current implementation relies on OpenAI for both prompt engineering and frame rendering. The `REPLICATE_API_TOKEN` placeholder is reserved for future integrations.

### Development

Install dependencies:

```bash
npm install
```

Run the local dev server:

```bash
npm run dev
```

Visit `http://localhost:3000` to experiment with the studio.

### Production Build

```bash
npm run build
npm start
```

### Deployment

The project is configured for Vercel. With the required environment variables configured in Vercel, deploy with:

```bash
vercel deploy --prod --yes --name agentic-3a95dd4e
```

### License

MIT
