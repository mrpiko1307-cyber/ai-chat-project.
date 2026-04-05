# AI Chat App — Design Spec

## Overview

A full-stack AI chat application with Google OAuth authentication, conversation history, and streaming AI responses.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14+ (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Auth + DB | Supabase (PostgreSQL + Google OAuth) |
| AI | OpenAI API via Vercel AI SDK (`ai` package) |
| Form Validation | React Hook Form + Zod |
| Hosting | Vercel |

## Pages

| Route | Access | Description |
|---|---|---|
| `/login` | Public | "Sign in with Google" button |
| `/chat` | Protected | Conversation list + "New Chat" button |
| `/chat/[id]` | Protected | Individual conversation with streaming chat |

## Database Schema (Supabase PostgreSQL)

User data is managed by Supabase Auth (auth.users).

### `conversations`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| user_id | uuid | FK → auth.users(id) |
| title | text | Auto-generated from first message |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | default now() |

### `messages`

| Column | Type | Notes |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| conversation_id | uuid | FK → conversations(id) ON DELETE CASCADE |
| role | text | 'user' or 'assistant' |
| content | text | Message content |
| created_at | timestamptz | default now() |

### Row Level Security (RLS)

- Users can only SELECT/INSERT/UPDATE/DELETE their own conversations
- Users can only SELECT/INSERT messages in their own conversations
- Enforced via `auth.uid() = user_id` policy on conversations
- Enforced via conversation ownership check on messages

## API Routes

| Endpoint | Method | Description |
|---|---|---|
| `POST /api/chat` | POST | Streams AI response via Vercel AI SDK. Saves user message before streaming, saves assistant message after completion. |
| `GET /api/conversations` | GET | Returns list of user's conversations |
| `POST /api/conversations` | POST | Creates a new conversation |
| `GET /api/conversations/[id]/messages` | GET | Returns messages for a conversation |

## Authentication Flow

1. User clicks "Sign in with Google" on `/login`
2. Supabase handles OAuth redirect to Google
3. On callback, Supabase creates/updates user in auth.users
4. Supabase session token stored in cookies via `@supabase/ssr`
5. Middleware checks auth on protected routes, redirects to `/login` if unauthenticated

## Chat Data Flow

1. User navigates to `/chat` — sees conversation list from Supabase
2. Clicks "New Chat" → POST `/api/conversations` → redirect to `/chat/[id]`
3. Types message → React Hook Form + Zod validates (non-empty, max 4000 chars)
4. Submit → `useChat` hook sends POST to `/api/chat` with `conversationId` + messages
5. API route: validates auth → saves user message to Supabase → streams OpenAI response
6. Frontend renders streamed tokens in real-time (typing effect)
7. After stream completes → API saves assistant message to Supabase

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=        # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # Supabase anonymous key (public)
SUPABASE_SERVICE_ROLE_KEY=       # Supabase service role key (server-only)
OPENAI_API_KEY=                  # OpenAI API key (server-only)
```

## Git Workflow

- `main` — stable branch
- Feature branches: `feat/setup`, `feat/auth`, `feat/chat-ui`, `feat/chat-api`, etc.
- Merge via PR or direct merge after feature completion

## Key Libraries

- `next` — framework
- `typescript` — type safety
- `@supabase/supabase-js` — Supabase client
- `@supabase/ssr` — Supabase SSR helpers for Next.js
- `ai` — Vercel AI SDK
- `@ai-sdk/openai` — OpenAI provider for Vercel AI SDK
- `react-hook-form` — form management
- `zod` — schema validation
- `@hookform/resolvers` — Zod resolver for React Hook Form
- `tailwindcss` — utility-first CSS
- `shadcn/ui` — component library (installed via CLI)
