# AI Short-Film – AI-Powered Short-Film Production Assistant

AI Short-Film helps students, beginner filmmakers and content creators turn a single topic into a
complete short-film screenplay: title, logline, synopsis, characters, scenes with location and time,
visual descriptions, character actions, dialogue, camera directions, transitions and ending.
Screenplays can be edited in place, copied, regenerated and downloaded as a PDF.

## Features

- **Home** (`/`) – introduction and "Create Your Film" call to action.
- **Create** (`/create`) – topic, genre (Drama, Comedy, Thriller, Horror, Romance, Sci-Fi),
  mood, duration (1, 3, 5, 10 minutes) and language, with input validation.
- **Screenplay** (`/screenplay`) – formatted screenplay page, inline editing (add/remove
  characters, scenes, actions, dialogue and camera beats), Copy, Regenerate, and Download PDF. The current screenplay is
  saved in the browser (localStorage) so it survives reloads.
- **AI generation** – `POST /api/generate` validates the request with Zod, calls the Lovable AI
  Gateway server-side and streams progress back as NDJSON, ending with a schema-validated screenplay.
- **PDF export** – Latin-script screenplays use real PDF text in Courier; other scripts (Hindi,
  Malayalam, Tamil, Japanese, …) are rendered page by page through the browser canvas so every
  script shapes correctly.

## Tech stack

TanStack Start (React 19, SSR, server routes) · Vite · Tailwind CSS v4 · shadcn/ui ·
Vercel AI SDK (`ai`, `@ai-sdk/openai`) · Zod · jsPDF.

## Security

- If `LOVABLE_API_KEY` is missing, the app shows a message explaining how to add it instead of
  generating anything.
- The AI key (`LOVABLE_API_KEY`) is read only on the server inside the `/api/generate` handler
  (`src/lib/generate.server.ts`). It is never sent to, or bundled into, the browser.
- All input is validated in the browser and again on the server (`src/lib/film.ts`).

## Running locally

Requirements: Node.js 20+ (or Bun).

```sh
bun install          # or: npm install
# Provide the AI key to the server process
export LOVABLE_API_KEY=your-key-here
bun run dev          # or: npm run dev  → http://localhost:8080
```

Run the tests:

```sh
bun run test         # or: npx vitest run
```

## Deploying

- **On Lovable:** click **Publish** in the Lovable editor. `LOVABLE_API_KEY` is managed for you.
- **Elsewhere:** `bun run build` produces a Cloudflare Workers–compatible build (via Nitro).
  Deploy it with your platform's tooling and set `LOVABLE_API_KEY` as a secret environment
  variable on the server (never as a `VITE_*` variable).

## Project structure

```
src/routes/index.tsx            Home page
src/routes/create.tsx           Film creation form
src/routes/screenplay.tsx       Results: view, edit, regenerate, download
src/routes/api/generate.ts      Server route → AI generation
src/lib/generate.server.ts      AI Gateway call, error mapping, streaming
src/lib/film.ts                 Options, validation & screenplay schema, prompt
src/lib/pdf.ts                  PDF export
src/lib/screenplay-store.ts     Local save/load
src/components/film/*           Header, logo, loading overlay, screenplay document
```
