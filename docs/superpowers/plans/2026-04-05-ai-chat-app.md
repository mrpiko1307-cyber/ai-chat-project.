# AI Chat App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack AI chat application with Google OAuth, conversation history in Supabase, and streaming OpenAI responses.

**Architecture:** Next.js 14 App Router serves both frontend and API routes. Supabase provides PostgreSQL database with Row Level Security and Google OAuth. Vercel AI SDK handles streaming between OpenAI and the client via the `useChat` hook.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, Supabase, OpenAI, Vercel AI SDK, React Hook Form, Zod

---

## File Structure

```
src/
├── app/
│   ├── layout.tsx              — Root layout with font + providers
│   ├── page.tsx                — Redirect to /chat or /login
│   ├── login/
│   │   └── page.tsx            — Google sign-in button
│   ├── auth/
│   │   └── callback/
│   │       └── route.ts        — Supabase OAuth callback handler
│   ├── chat/
│   │   ├── layout.tsx          — Sidebar with conversation list
│   │   ├── page.tsx            — Empty state / new chat prompt
│   │   └── [id]/
│   │       └── page.tsx        — Individual conversation with streaming
│   └── api/
│       ├── chat/
│       │   └── route.ts        — POST: stream AI response via Vercel AI SDK
│       └── conversations/
│           ├── route.ts        — GET: list conversations, POST: create new
│           └── [id]/
│               └── messages/
│                   └── route.ts — GET: messages for a conversation
├── components/
│   ├── ui/                     — shadcn/ui components (button, input, card, etc.)
│   ├── chat-message.tsx        — Single message bubble (user/assistant)
│   ├── chat-input.tsx          — Message input with RHF + Zod validation
│   ├── conversation-list.tsx   — Sidebar list of conversations
│   └── providers.tsx           — Client-side providers wrapper
├── lib/
│   ├── supabase/
│   │   ├── client.ts           — Browser Supabase client
│   │   ├── server.ts           — Server Supabase client (cookies)
│   │   └── admin.ts            — Service role client for API routes
│   ├── validations.ts          — Zod schemas for chat input
│   └── types.ts                — Database types
├── middleware.ts                — Auth check, redirect unauthenticated users
supabase/
└── migrations/
    └── 001_create_tables.sql   — conversations + messages tables + RLS
.env.local                      — Environment variables
```

---

## Task 0: Prerequisites — API Keys

Before starting, collect these credentials:

1. **Supabase:** Create project at https://supabase.com → Settings → API:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

2. **Supabase Google OAuth:** Authentication → Providers → Google → Enable:
   - Create OAuth credentials in Google Cloud Console (https://console.cloud.google.com)
   - Set authorized redirect URI to: `<SUPABASE_URL>/auth/v1/callback`
   - Paste Client ID and Client Secret into Supabase Google provider settings

3. **OpenAI:** https://platform.openai.com/api-keys:
   - `OPENAI_API_KEY`

---

## Task 1: Project Scaffolding + Git Init

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `.env.local`, `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`

- [ ] **Step 1: Create Next.js project**

```bash
cd /Users/artem/Desktop/andry
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

Select defaults: Yes to all prompts.

- [ ] **Step 2: Initialize git and create GitHub repo**

```bash
cd /Users/artem/Desktop/andry
git init
git add -A
git commit -m "chore: scaffold Next.js project with TypeScript + Tailwind"
gh repo create andry-chat --public --source=. --push
```

- [ ] **Step 3: Create `.env.local` with placeholder structure**

Create `.env.local`:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# OpenAI
OPENAI_API_KEY=
```

Make sure `.env.local` is in `.gitignore` (Next.js includes it by default).

- [ ] **Step 4: Create `.env.example` for reference**

Create `.env.example`:
```env
# Supabase (from https://supabase.com dashboard → Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI (from https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-your-key
```

- [ ] **Step 5: Commit**

```bash
git add .env.example
git commit -m "chore: add .env.example with required environment variables"
```

---

## Task 2: Install Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install core dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr ai @ai-sdk/openai react-hook-form zod @hookform/resolvers
```

- [ ] **Step 2: Initialize shadcn/ui**

```bash
npx shadcn@latest init -d
```

Select: New York style, Zinc color, CSS variables: yes.

- [ ] **Step 3: Add shadcn components**

```bash
npx shadcn@latest add button input card avatar scroll-area separator
```

- [ ] **Step 4: Commit**

```bash
git checkout -b feat/setup
git add -A
git commit -m "chore: install Supabase, Vercel AI SDK, shadcn/ui, RHF + Zod"
```

---

## Task 3: Supabase Client Setup

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`, `src/lib/types.ts`

- [ ] **Step 1: Create browser Supabase client**

Create `src/lib/supabase/client.ts`:
```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: Create server Supabase client**

Create `src/lib/supabase/server.ts`:
```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component — ignore
          }
        },
      },
    }
  );
}
```

- [ ] **Step 3: Create admin Supabase client (service role)**

Create `src/lib/supabase/admin.ts`:
```typescript
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

- [ ] **Step 4: Create database types**

Create `src/lib/types.ts`:
```typescript
export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Supabase client setup (browser, server, admin) and DB types"
```

---

## Task 4: Auth Middleware

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Create Next.js middleware for auth**

Create `src/middleware.ts`:
```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Redirect unauthenticated users to login
  if (
    !user &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !request.nextUrl.pathname.startsWith("/auth")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from login
  if (user && request.nextUrl.pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/chat";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add auth middleware — protect routes, redirect logic"
```

---

## Task 5: Login Page + OAuth Callback

**Files:**
- Create: `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/page.tsx`

- [ ] **Step 1: Create OAuth callback route**

Create `src/app/auth/callback/route.ts`:
```typescript
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/chat";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
```

- [ ] **Step 2: Create login page**

Create `src/app/login/page.tsx`:
```typescript
"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const handleGoogleLogin = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">AI Chat</CardTitle>
          <p className="text-muted-foreground">Sign in to start chatting</p>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleGoogleLogin}
            variant="outline"
            className="w-full"
            size="lg"
          >
            <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Continue with Google
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Update root page to redirect**

Replace `src/app/page.tsx`:
```typescript
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/chat");
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Google OAuth login page and callback route"
```

- [ ] **Step 5: Merge setup branch to main**

```bash
git checkout main
git merge feat/setup
git push
```

---

## Task 6: Database Schema (Supabase Migration)

**Files:**
- Create: `supabase/migrations/001_create_tables.sql`

- [ ] **Step 1: Write SQL migration**

Create `supabase/migrations/001_create_tables.sql`:
```sql
-- Conversations table
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL DEFAULT 'New Chat',
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Messages table
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes
CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);

-- RLS: Enable
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS: Conversations — users can only access their own
CREATE POLICY "Users can view own conversations"
  ON conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own conversations"
  ON conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON conversations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
  ON conversations FOR DELETE
  USING (auth.uid() = user_id);

-- RLS: Messages — users can access messages in their own conversations
CREATE POLICY "Users can view messages in own conversations"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages in own conversations"
  ON messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
```

- [ ] **Step 2: Run migration in Supabase**

Go to Supabase Dashboard → SQL Editor → paste and run the migration SQL.

- [ ] **Step 3: Commit**

```bash
git checkout -b feat/database
git add -A
git commit -m "feat: add database schema — conversations, messages, RLS policies"
git checkout main
git merge feat/database
git push
```

---

## Task 7: Conversations API Routes

**Files:**
- Create: `src/app/api/conversations/route.ts`, `src/app/api/conversations/[id]/messages/route.ts`

- [ ] **Step 1: Create conversations list + create endpoint**

Create `src/app/api/conversations/route.ts`:
```typescript
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: user.id, title: "New Chat" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
```

- [ ] **Step 2: Create messages endpoint**

Create `src/app/api/conversations/[id]/messages/route.ts`:
```typescript
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
```

- [ ] **Step 3: Commit**

```bash
git checkout -b feat/chat-api
git add -A
git commit -m "feat: add conversations and messages API routes"
```

---

## Task 8: Chat Streaming API Route

**Files:**
- Create: `src/app/api/chat/route.ts`

- [ ] **Step 1: Create streaming chat endpoint**

Create `src/app/api/chat/route.ts`:
```typescript
import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { messages, conversationId } = await req.json();

  if (!conversationId) {
    return new Response("conversationId is required", { status: 400 });
  }

  // Verify conversation belongs to user
  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .single();

  if (!conversation) {
    return new Response("Conversation not found", { status: 404 });
  }

  // Save the user's latest message
  const lastUserMessage = messages[messages.length - 1];
  if (lastUserMessage?.role === "user") {
    await supabase.from("messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: lastUserMessage.content,
    });

    // Update conversation title from first message
    if (messages.filter((m: { role: string }) => m.role === "user").length === 1) {
      const title = lastUserMessage.content.slice(0, 100);
      await supabase
        .from("conversations")
        .update({ title })
        .eq("id", conversationId);
    }
  }

  const result = streamText({
    model: openai("gpt-4o-mini"),
    messages,
    onFinish: async ({ text }) => {
      // Save assistant response after streaming completes
      await supabase.from("messages").insert({
        conversation_id: conversationId,
        role: "assistant",
        content: text,
      });

      // Touch updated_at
      await supabase
        .from("conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", conversationId);
    },
  });

  return result.toDataStreamResponse();
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add streaming chat API route with OpenAI + message persistence"
```

---

## Task 9: Zod Validation Schema

**Files:**
- Create: `src/lib/validations.ts`

- [ ] **Step 1: Create Zod schemas**

Create `src/lib/validations.ts`:
```typescript
import { z } from "zod";

export const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, "Message cannot be empty")
    .max(4000, "Message must be under 4000 characters"),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add Zod validation schema for chat messages"
```

---

## Task 10: Chat UI Components

**Files:**
- Create: `src/components/chat-message.tsx`, `src/components/chat-input.tsx`, `src/components/conversation-list.tsx`, `src/components/providers.tsx`

- [ ] **Step 1: Create providers wrapper**

Create `src/components/providers.tsx`:
```typescript
"use client";

import { type ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
```

- [ ] **Step 2: Create chat message component**

Create `src/components/chat-message.tsx`:
```typescript
"use client";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

export function ChatMessage({ role, content }: ChatMessageProps) {
  return (
    <div
      className={cn(
        "flex gap-3 px-4 py-6",
        role === "assistant" && "bg-muted/50"
      )}
    >
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback
          className={cn(
            "text-xs",
            role === "assistant"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary"
          )}
        >
          {role === "assistant" ? "AI" : "U"}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-2">
        <p className="text-sm font-medium">
          {role === "assistant" ? "Assistant" : "You"}
        </p>
        <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
          {content}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create chat input component with RHF + Zod**

Create `src/components/chat-input.tsx`:
```typescript
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { chatMessageSchema, type ChatMessageInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatInputProps {
  onSubmit: (message: string) => void;
  isLoading: boolean;
}

export function ChatInput({ onSubmit, isLoading }: ChatInputProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChatMessageInput>({
    resolver: zodResolver(chatMessageSchema),
    defaultValues: { message: "" },
  });

  const onFormSubmit = (data: ChatMessageInput) => {
    onSubmit(data.message);
    reset();
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      className="border-t bg-background p-4"
    >
      <div className="mx-auto flex max-w-3xl gap-2">
        <div className="flex-1">
          <Input
            {...register("message")}
            placeholder="Type your message..."
            disabled={isLoading}
            autoComplete="off"
          />
          {errors.message && (
            <p className="mt-1 text-xs text-destructive">
              {errors.message.message}
            </p>
          )}
        </div>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Sending..." : "Send"}
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 4: Create conversation list component**

Create `src/components/conversation-list.tsx`:
```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Conversation } from "@/lib/types";

interface ConversationListProps {
  conversations: Conversation[];
  onNewChat: () => void;
}

export function ConversationList({
  conversations,
  onNewChat,
}: ConversationListProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="p-4">
        <Button onClick={onNewChat} className="w-full">
          + New Chat
        </Button>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1">
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/chat/${conv.id}`}
              className={cn(
                "block rounded-md px-3 py-2 text-sm truncate hover:bg-accent",
                pathname === `/chat/${conv.id}` && "bg-accent"
              )}
            >
              {conv.title}
            </Link>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add chat UI components — message, input (RHF+Zod), conversation list"
```

---

## Task 11: Chat Layout + Pages

**Files:**
- Create: `src/app/chat/layout.tsx`, `src/app/chat/page.tsx`, `src/app/chat/[id]/page.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Update root layout**

Replace `src/app/layout.tsx`:
```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Chat",
  description: "AI Chat Application",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Create chat layout with sidebar**

Create `src/app/chat/layout.tsx`:
```typescript
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ConversationList } from "@/components/conversation-list";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import type { Conversation } from "@/lib/types";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const router = useRouter();
  const supabase = createClient();

  const fetchConversations = async () => {
    const res = await fetch("/api/conversations");
    if (res.ok) {
      const data = await res.json();
      setConversations(data);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const handleNewChat = async () => {
    const res = await fetch("/api/conversations", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      await fetchConversations();
      router.push(`/chat/${data.id}`);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="flex h-screen">
      <aside className="flex w-64 flex-col border-r bg-muted/30">
        <ConversationList
          conversations={conversations}
          onNewChat={handleNewChat}
        />
        <Separator />
        <div className="p-4">
          <Button
            variant="ghost"
            className="w-full justify-start text-sm"
            onClick={handleSignOut}
          >
            Sign Out
          </Button>
        </div>
      </aside>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Create empty state chat page**

Create `src/app/chat/page.tsx`:
```typescript
export default function ChatPage() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-semibold">AI Chat</h2>
        <p className="mt-2 text-muted-foreground">
          Start a new conversation or select an existing one
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create individual conversation page with streaming**

Create `src/app/chat/[id]/page.tsx`:
```typescript
"use client";

import { useEffect, useRef } from "react";
import { useChat } from "ai/react";
import { useParams } from "next/navigation";
import { ChatMessage } from "@/components/chat-message";
import { ChatInput } from "@/components/chat-input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Message as DBMessage } from "@/lib/types";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const bottomRef = useRef<HTMLDivElement>(null);

  const { messages, append, isLoading, setMessages } = useChat({
    api: "/api/chat",
    body: { conversationId: id },
  });

  // Load existing messages from DB
  useEffect(() => {
    const loadMessages = async () => {
      const res = await fetch(`/api/conversations/${id}/messages`);
      if (res.ok) {
        const dbMessages: DBMessage[] = await res.json();
        setMessages(
          dbMessages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
          }))
        );
      }
    };
    loadMessages();
  }, [id, setMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (message: string) => {
    append({ role: "user", content: message });
  };

  return (
    <div className="flex flex-1 flex-col">
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-3xl">
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center py-20">
              <p className="text-muted-foreground">
                Send a message to start the conversation
              </p>
            </div>
          )}
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              role={message.role as "user" | "assistant"}
              content={message.content}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>
      <ChatInput onSubmit={handleSendMessage} isLoading={isLoading} />
    </div>
  );
}
```

- [ ] **Step 5: Commit and merge**

```bash
git add -A
git commit -m "feat: add chat layout, pages — sidebar, conversation view with streaming"
git checkout main
git merge feat/chat-api
git push
```

---

## Task 12: Final Polish + Vercel Deploy

**Files:**
- Modify: `src/app/globals.css` (if needed)

- [ ] **Step 1: Verify the app runs locally**

```bash
npm run dev
```

Open http://localhost:3000 — should redirect to `/login`. Click "Continue with Google", sign in, verify redirect to `/chat`. Create a new chat, send a message, verify streaming response.

- [ ] **Step 2: Verify build succeeds**

```bash
npm run build
```

Fix any TypeScript errors if found.

- [ ] **Step 3: Deploy to Vercel**

```bash
npm i -g vercel
vercel
```

Follow prompts: link to project, confirm settings.

Then set environment variables in Vercel dashboard (Settings → Environment Variables):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`

- [ ] **Step 4: Update Supabase OAuth redirect**

In Supabase Dashboard → Authentication → URL Configuration:
- Add the Vercel production URL to "Redirect URLs": `https://your-app.vercel.app/auth/callback`

- [ ] **Step 5: Final commit + push**

```bash
git add -A
git commit -m "chore: final polish and Vercel deployment setup"
git push
```

Then trigger redeploy: `vercel --prod`
