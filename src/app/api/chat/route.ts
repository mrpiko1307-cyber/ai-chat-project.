import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;

// Extract text content from AI SDK v6 message (parts-based) or v3 (content string)
function getMessageText(message: Record<string, unknown>): string {
  if (typeof message.content === "string") return message.content;
  if (Array.isArray(message.parts)) {
    return (message.parts as Array<{ type: string; text?: string }>)
      .filter((p) => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text)
      .join("");
  }
  return "";
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
  const lastMessage = messages[messages.length - 1];
  if (lastMessage?.role === "user") {
    const userText = getMessageText(lastMessage);

    await supabase.from("messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: userText,
    });

    // Update conversation title from first message
    const userMessages = messages.filter(
      (m: { role: string }) => m.role === "user"
    );
    if (userMessages.length === 1) {
      await supabase
        .from("conversations")
        .update({ title: userText.slice(0, 100) })
        .eq("id", conversationId);
    }
  }

  // Convert parts-based messages to content-based for OpenAI
  const formattedMessages = messages.map(
    (m: Record<string, unknown>) => ({
      role: m.role as string,
      content: getMessageText(m),
    })
  );

  const result = streamText({
    model: openai("gpt-4o-mini"),
    messages: formattedMessages,
    onFinish: async ({ text }) => {
      await supabase.from("messages").insert({
        conversation_id: conversationId,
        role: "assistant",
        content: text,
      });

      await supabase
        .from("conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", conversationId);
    },
  });

  return result.toTextStreamResponse();
}
