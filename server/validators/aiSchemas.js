import { z } from 'zod';

export const analyzeBugSchema = z.object({
  body: z
    .object({
      bugId: z.string().trim().nullable().optional(),
      errorMessage: z.string().trim().max(10000).optional(),
      stackTrace: z.string().trim().max(15000).optional(),
      description: z.string().trim().max(5000).optional(),
      codeSnippet: z.string().max(15000).optional(),
      language: z.string().trim().max(60).optional(),
      framework: z.string().trim().max(60).optional(),
    })
    .refine(
      (data) =>
        Boolean(
          data.errorMessage?.trim() ||
            data.stackTrace?.trim() ||
            data.description?.trim() ||
            data.codeSnippet?.trim()
        ),
      {
        message:
          'Provide at least an error message, stack trace, description, or code snippet to analyze.',
      }
    ),
});

export const checkDuplicatesSchema = z.object({
  body: z.object({
    project: z.string().trim().min(1, 'Project is required'),
    title: z.string().trim().max(160).default(''),
    description: z.string().trim().max(5000).default(''),
    excludeBugId: z.string().trim().optional(),
  }),
});

export const recommendPrioritySchema = z.object({
  body: z.object({
    title: z.string().trim().max(160).default(''),
    description: z.string().trim().max(5000).default(''),
    errorMessage: z.string().trim().max(10000).default(''),
    category: z.string().trim().max(60).default(''),
  }),
});
