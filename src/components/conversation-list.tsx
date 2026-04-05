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
  onSelect?: () => void;
}

export function ConversationList({
  conversations,
  onNewChat,
  onSelect,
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
              onClick={onSelect}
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
