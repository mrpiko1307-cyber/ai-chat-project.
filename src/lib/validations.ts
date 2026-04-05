import { z } from "zod";

export const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, "Message cannot be empty")
    .max(4000, "Message must be under 4000 characters"),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
