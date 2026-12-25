/**
 * Express API router handling health checks, model catalog, and chat completions.
 */
import { Router, type Request, type Response } from 'express';
import {
  DEFAULT_MODEL_ID,
  DEFAULT_SYSTEM_INSTRUCTION,
  PARAMETER_LIMITS,
  SUPPORTED_MODELS,
  getServerConfig,
} from '../config.ts';
import { AppError, mapUpstreamError, toErrorResponse } from '../errors.ts';
import { ChatRequestSchema } from '../schemas.ts';
import { generateChatCompletion } from '../services/geminiService.ts';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  const { hasApiKey } = getServerConfig();
  res.json({
    status: 'ok',
    apiConfigured: hasApiKey,
    defaultModel: DEFAULT_MODEL_ID,
  });
});

apiRouter.get('/models', (_req: Request, res: Response) => {
  res.json({
    models: SUPPORTED_MODELS,
    defaultModel: DEFAULT_MODEL_ID,
    defaultSystemInstruction: DEFAULT_SYSTEM_INSTRUCTION,
    limits: PARAMETER_LIMITS,
  });
});

apiRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new AppError({
        code: 'VALIDATION_ERROR',
        statusCode: 400,
        message: firstIssue?.message || 'Invalid chat request payload.',
        retryable: false,
      });
    }

    const result = await generateChatCompletion(parsed.data);
    res.json(result);
  } catch (err) {
    const appError = mapUpstreamError(err);
    res.status(appError.statusCode).json(toErrorResponse(appError));
  }
});
