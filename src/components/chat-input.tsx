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
      className="border-t bg-background p-3 md:p-4"
    >
      <div className="mx-auto flex max-w-3xl gap-2">
        <div className="flex-1 min-w-0">
          <Input
            {...register("message")}
            placeholder="Type your message..."
            disabled={isLoading}
            autoComplete="off"
            className="text-base md:text-sm"
          />
          {errors.message && (
            <p className="mt-1 text-xs text-destructive">
              {errors.message.message}
            </p>
          )}
        </div>
        <Button type="submit" disabled={isLoading} className="shrink-0">
          {isLoading ? "..." : "Send"}
        </Button>
      </div>
    </form>
  );
}
