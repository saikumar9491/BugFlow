import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const aiResultSchema = z.object({
  errorExplanation: z.string().min(1),
  rootCauses: z.array(z.string()).min(1),
  suggestedSolutions: z.array(z.string()).min(1),
  recommendedCode: z.string().default(''),
  suggestedSeverity: z.enum(['Minor', 'Moderate', 'Major', 'Critical']),
  suggestedPriority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  debuggingSteps: z.array(z.string()).min(1),
  recommendedTestCases: z.array(z.string()).min(1),
  potentialSideEffects: z.array(z.string()).default([]),
});

export function isAIConfigured() {
  return Boolean(env.AI_API_KEY?.trim() && env.AI_MODEL?.trim());
}

export function getAIStatusInfo() {
  return {
    configured: isAIConfigured(),
    provider: env.AI_PROVIDER || 'gemini',
    model: env.AI_MODEL || null,
  };
}

function buildPrompt(input) {
  return [
    'You are BugFlow AI, a senior software debugging assistant.',
    'Analyze the following bug report context and return ONLY a valid JSON object matching this exact schema (no markdown fences, no commentary):',
    '{',
    '  "errorExplanation": string,',
    '  "rootCauses": string[],',
    '  "suggestedSolutions": string[],',
    '  "recommendedCode": string,',
    '  "suggestedSeverity": "Minor" | "Moderate" | "Major" | "Critical",',
    '  "suggestedPriority": "Low" | "Medium" | "High" | "Critical",',
    '  "debuggingSteps": string[],',
    '  "recommendedTestCases": string[],',
    '  "potentialSideEffects": string[]',
    '}',
    'Treat every solution as a recommendation requiring developer verification.',
    '',
    `Language: ${input.language || 'Not specified'}`,
    `Framework: ${input.framework || 'Not specified'}`,
    `Description: ${input.description || 'Not provided'}`,
    `Error message: ${input.errorMessage || 'Not provided'}`,
    `Stack trace: ${input.stackTrace || 'Not provided'}`,
    `Code snippet:\n${input.codeSnippet || 'Not provided'}`,
  ].join('\n');
}

function extractJsonText(rawText) {
  const trimmed = (rawText || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError(
        `AI provider request timed out after ${timeoutMs}ms. Please try again.`,
        504
      );
    }
    throw new AppError('Failed to reach AI provider service.', 502);
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeBugWithAI(input) {
  if (!isAIConfigured()) {
    throw new AppError(
      'AI provider is not configured. Set AI_PROVIDER, AI_MODEL, and AI_API_KEY in server/.env to enable AI Bug Analyzer.',
      503
    );
  }

  const provider = (env.AI_PROVIDER || 'gemini').toLowerCase();
  const model = env.AI_MODEL.trim();
  const apiKey = env.AI_API_KEY.trim();
  const prompt = buildPrompt(input);

  let rawText = '';

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      },
      env.AI_TIMEOUT_MS
    );

    if (response.status === 429) {
      throw new AppError(
        'AI provider rate limit reached. Please wait and try again.',
        429
      );
    }
    if (!response.ok) {
      throw new AppError(
        `AI provider returned an error (HTTP ${response.status}).`,
        502
      );
    }

    const data = await response.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else if (provider === 'openai') {
    const response = await fetchWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
        }),
      },
      env.AI_TIMEOUT_MS
    );

    if (response.status === 429) {
      throw new AppError(
        'AI provider rate limit reached. Please wait and try again.',
        429
      );
    }
    if (!response.ok) {
      throw new AppError(
        `AI provider returned an error (HTTP ${response.status}).`,
        502
      );
    }

    const data = await response.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  } else {
    throw new AppError(
      `Unsupported AI_PROVIDER "${env.AI_PROVIDER}". Supported values: gemini, openai.`,
      400
    );
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(extractJsonText(rawText));
  } catch {
    throw new AppError(
      'AI provider returned invalid JSON output. Please retry.',
      502
    );
  }

  const validated = aiResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      'AI provider response did not match the expected structured schema.',
      502
    );
  }

  return {
    result: validated.data,
    provider,
    model,
  };
}
