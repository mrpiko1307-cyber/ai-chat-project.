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
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!ignore) setConversations(data);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleNewChat = async () => {
    const res = await fetch("/api/conversations", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      await fetchConversations();
      setSidebarOpen(false);
      router.push(`/chat/${data.id}`);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="flex h-screen relative">
      {/* Mobile header */}
      <div className="fixed top-0 left-0 right-0 z-30 flex items-center border-b bg-background px-4 py-3 md:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="mr-3 p-1"
          aria-label="Toggle sidebar"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <span className="font-semibold">AI Chat</span>
      </div>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-background transition-transform duration-200 ease-in-out
          md:static md:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <ConversationList
          conversations={conversations}
          onNewChat={handleNewChat}
          onSelect={() => setSidebarOpen(false)}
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

      {/* Main content */}
      <main className="flex flex-1 flex-col pt-12 md:pt-0">{children}</main>
    </div>
  );
}
