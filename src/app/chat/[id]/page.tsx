"use client";

import { useEffect, useRef, useMemo } from "react";
import { useChat } from "@ai-sdk/react";
import { TextStreamChatTransport } from "ai";
import { useParams } from "next/navigation";
import { ChatMessage } from "@/components/chat-message";
import { ChatInput } from "@/components/chat-input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Message as DBMessage } from "@/lib/types";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  const bottomRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new TextStreamChatTransport({
        api: "/api/chat",
        body: { conversationId: id },
      }),
    [id]
  );

  const { messages, sendMessage, status, setMessages } = useChat({
    transport,
  });

  const isLoading = status === "streaming" || status === "submitted";

  // Load existing messages from DB
  useEffect(() => {
    const loadMessages = async () => {
      const res = await fetch(`/api/conversations/${id}/messages`);
      if (res.ok) {
        const dbMessages: DBMessage[] = await res.json();
        setMessages(
          dbMessages.map((m) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            parts: [{ type: "text" as const, text: m.content }],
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
    sendMessage({ text: message });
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
          {messages.map((message) => {
            const textContent = message.parts
              .filter((p): p is { type: "text"; text: string } => p.type === "text")
              .map((p) => p.text)
              .join("");
            return (
              <ChatMessage
                key={message.id}
                role={message.role as "user" | "assistant"}
                content={textContent}
              />
            );
          })}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>
      <ChatInput onSubmit={handleSendMessage} isLoading={isLoading} />
    </div>
  );
}
