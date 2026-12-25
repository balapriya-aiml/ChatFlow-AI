# ChatFlow AI

**Intelligent LLM Conversation and Management Platform**

ChatFlow AI is a full-stack web application built for the academic module **LLM APIs & Application Development**. It demonstrates practical integration of Google's Gemini API using the official `@google/genai` SDK alongside local conversation management, custom system instructions, model configuration, real token usage monitoring, and structured error handling.

---

## Key Features

- **Dashboard**: Clean welcome screen with quick composer, New Chat button, six suggested prompts, and recent conversations.
- **Gemini AI Chat System**: Real responses from Google Gemini via a secure Express backend, full multi-turn conversation context (`user` / `model` roles plus `system_instruction`), multiline input with Enter-to-send, auto-scrolling, copy response, regenerate response, stop generation, and clear chat.
- **Local Conversation Management**: Automatic title generation, independent message histories, live search by title, rename modal, confirmed deletion, and persistence across page refreshes via browser `LocalStorage` (no Firebase or external database required).
- **Custom AI Instructions**: Editable system instruction text area, default instruction reference, quick preset instructions, live preview, save and reset controls.
- **Model Configuration**: Supported Gemini model selector (`gemini-helium`, `gemini-3.5-flash-lite`, `gemini-4-hydrogen`), reasoning depth (`thinking_level`), temperature slider (with transparent adaptive-decoding note for Gemini 4 / Helium models), and maximum output tokens control with validation.
- **Token Usage Analytics**: Tracks genuine token metadata returned by Gemini API responses (`inputTokens`, `outputTokens`, `totalTokens`), summarizes usage per conversation, displays recent API history, and shows `"Usage information unavailable"` whenever a response omits metadata. No fabricated counts or costs.
- **Robust Error Handling**: Handles missing or invalid API keys, rate limits, network errors, unsupported models, empty messages, invalid parameters, and unexpected server failures with friendly user messages and retry support.

---

## Architecture

```text
ChatFlow AI
├── server.ts                        # Express entry point (API routes + Vite dev / static dist)
├── server/
│   ├── config.ts                    # Supported Gemini models catalog & parameter bounds
│   ├── schemas.ts                   # Zod validation schemas for incoming API payloads
│   ├── errors.ts                    # Safe AppError class & user-facing error mapper
│   ├── routes/api.ts                # GET /api/health, GET /api/models, POST /api/chat
│   └── services/geminiService.ts    # Official @google/genai client (Interactions API)
├── src/
│   ├── components/                  # Logo, Sidebar, ChatInput, MessageItem, MarkdownContent, Modals, Toasts
│   ├── pages/                       # DashboardView, ChatView, SettingsView, UsageAnalyticsView, AboutView
│   ├── hooks/useChatFlow.ts         # Central state, LocalStorage sync & API orchestration
│   ├── services/apiClient.ts        # Typed frontend fetch client (never touches API keys)
│   ├── types/chat.ts                # Shared TypeScript interfaces, defaults & presets
│   ├── utils/storage.ts             # Validated, safe browser LocalStorage helpers
│   ├── utils/format.ts              # Date/time, number, ID & title formatting utilities
│   ├── App.tsx                      # Responsive two-panel workspace layout
│   └── index.css                    # Tailwind CSS v4 styles & Markdown prose rules
├── .env.example                     # Placeholder environment variables (safe for GitHub)
└── package.json                     # Dependencies and npm scripts
```

### Separation of Responsibilities

- **Frontend (React + TypeScript)**: Renders the interface, manages UI state and browser `LocalStorage`, validates drafts, and communicates strictly with `/api/*` endpoints.
- **Backend (Node.js + Express + TypeScript)**: Keeps `GEMINI_API_KEY` solely in server environment variables, validates every payload with Zod, calls Google Gemini via `ai.interactions.create()`, preserves multi-turn context statelessly (`store: false`), extracts real token usage metadata, and maps errors safely without leaking credentials or internals.

---

## Storage & Privacy Note

ChatFlow AI uses **browser `LocalStorage`** only — no Firebase, Supabase, MongoDB, or external database is used.

- Data persists across page refreshes and browser restarts on the **same browser and device**.
- Conversations, custom instructions, model settings, and usage logs **do not automatically synchronize** across different browsers or devices.
- Clearing browser site data removes locally stored history.

---

## Getting Started Locally

### Prerequisites

- **Node.js** v22+ recommended
- A **Google Gemini API key** (from Google AI Studio)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your real API key:

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY="your_real_gemini_api_key_here"
APP_URL="http://localhost:3000"
```

> **Security**: `.env` is listed in `.gitignore` and must never be committed to GitHub.

### 3. Run in Development

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Type Check & Build for Production

```bash
npm run lint
npm run build
npm start
```

The production server serves the compiled frontend from `dist/` and all `/api/*` endpoints from the same origin on port `3000` (or `process.env.PORT`).

---

## API Endpoints

| Method | Endpoint      | Description |
| ------ | ------------- | ----------- |
| `GET`  | `/api/health` | Returns server health and whether `GEMINI_API_KEY` is configured (boolean only). |
| `GET`  | `/api/models` | Returns supported Gemini models, default system instruction, and parameter limits. |
| `POST` | `/api/chat`   | Validates conversation history and settings, calls Gemini API, and returns text + real token usage metadata. |

---

## Deployment Guide

1. Push the repository to GitHub (verify `.env` is **not** staged).
2. Deploy to a Node.js hosting platform (such as Google Cloud Run, Render, Railway, or Fly.io) using:
   - **Build command**: `npm run build`
   - **Start command**: `npm start`
   - **Node version**: 22+
3. Set the required environment variable in your host's secret manager / dashboard:
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `NODE_ENV`: `production`
   - `PORT`: Automatically provided by most hosts (defaults to `3000`)
4. Verify the deployed app:
   - Visit `https://<your-domain>/api/health` and confirm `"apiConfigured": true`.
   - Open the app, send a message, verify a real Gemini response returns, refresh the browser, and confirm history persists in LocalStorage.
   - Check **Usage Analytics** to confirm real input/output token counts appear.

---

## Supported Models

| Model ID                 | Name                   | Temperature Applied | Supported Reasoning Levels |
| ------------------------ | ---------------------- | ------------------- | -------------------------- |
| `gemini-helium`          | Gemini Helium (Default) | Adaptive decoding   | Minimal, Low, Medium, High |
| `gemini-3.5-flash-lite`  | Gemini 3.5 Flash Lite  | Yes (0.0 – 2.0)     | Minimal, Low, Medium, High |
| `gemini-4-hydrogen`      | Gemini 4 Hydrogen      | Adaptive decoding   | Low, Medium, High          |

---

## License

Academic project — Version 1.0.0.
