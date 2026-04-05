"use client";

import { useEffect, useState, useCallback } from "react";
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

  const fetchConversations = useCallback(async () => {
    const res = await fetch("/api/conversations");
    if (res.ok) {
      const data = await res.json();
      setConversations(data);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch("/api/conversations")
      .then((res) => res.ok ? res.json() : [])
      .then((data) => {
        if (!ignore) setConversations(data);
      });
    return () => { ignore = true; };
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
