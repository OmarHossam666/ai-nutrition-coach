# AI Nutrition Coach

Upload a meal photo to receive estimated calories, protein, carbs, fat, and friendly coaching feedback rendered cleanly from Markdown using the Google AI Studio Gemini API (`@google/genai`).

## Environment Variables

Copy `.env.example` to `.env.local` and add your Google AI Studio API key:

```bash
cp .env.example .env.local
```

- `GEMINI_API_KEY`: Your Google AI Studio Gemini API key (required, server-only).
- `GEMINI_MODEL`: Optional override for the Gemini model (defaults to `gemini-3.8-flash`).

Never commit `.env.local` or expose `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix.

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verification

```bash
npm run lint
npx tsc --noEmit
npm run build
```
