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
