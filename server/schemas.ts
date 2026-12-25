/**
 * Zod request and response schemas for validating all API payloads.
 */
import { z } from 'zod';
import { PARAMETER_LIMITS } from './config.ts';

export const MessageRoleSchema = z.enum(['user', 'model']);

export const ChatMessageInputSchema = z.object({
  role: MessageRoleSchema,
  content: z
    .string()
    .trim()
    .min(1, 'Message content cannot be empty.')
    .max(
      PARAMETER_LIMITS.messageMaxLength,
      `Message exceeds the maximum length of ${PARAMETER_LIMITS.messageMaxLength.toLocaleString()} characters.`
    ),
});

export const ModelConfigInputSchema = z.object({
  model: z.string().trim().min(1, 'Model selection is required.'),
  temperature: z
    .number()
    .finite('Temperature must be a valid number.')
    .min(PARAMETER_LIMITS.temperature.min, `Temperature must be at least ${PARAMETER_LIMITS.temperature.min}.`)
    .max(PARAMETER_LIMITS.temperature.max, `Temperature cannot exceed ${PARAMETER_LIMITS.temperature.max}.`),
  maxOutputTokens: z
    .number()
    .int('Maximum output tokens must be a whole number.')
    .min(
      PARAMETER_LIMITS.maxOutputTokens.min,
      `Maximum output tokens must be at least ${PARAMETER_LIMITS.maxOutputTokens.min}.`
    )
    .max(
      PARAMETER_LIMITS.maxOutputTokens.max,
      `Maximum output tokens cannot exceed ${PARAMETER_LIMITS.maxOutputTokens.max}.`
    ),
  thinkingLevel: z.enum(['minimal', 'low', 'medium', 'high']).optional(),
});

export const ChatRequestSchema = z.object({
  messages: z
    .array(ChatMessageInputSchema)
    .min(1, 'At least one message is required.')
    .max(
      PARAMETER_LIMITS.maxConversationMessages,
      `Conversation history cannot exceed ${PARAMETER_LIMITS.maxConversationMessages} messages per request.`
    )
    .refine(
      (msgs) => msgs[msgs.length - 1]?.role === 'user',
      'The latest message in the conversation must come from the user.'
    ),
  systemInstruction: z
    .string()
    .max(
      PARAMETER_LIMITS.systemInstructionMaxLength,
      `Custom instructions cannot exceed ${PARAMETER_LIMITS.systemInstructionMaxLength.toLocaleString()} characters.`
    )
    .optional(),
  config: ModelConfigInputSchema,
});

export type ChatRequestPayload = z.infer<typeof ChatRequestSchema>;
