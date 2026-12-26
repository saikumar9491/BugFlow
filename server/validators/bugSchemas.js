import { z } from 'zod';
import {
  BUG_CATEGORIES,
  BUG_ENVIRONMENTS,
  BUG_PRIORITIES,
  BUG_SEVERITIES,
  BUG_STATUSES,
} from '../models/Bug.js';

const optionalDate = z
  .union([z.string().trim(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? 'INVALID' : d;
  })
  .refine((val) => val !== 'INVALID', { message: 'Invalid due date' });

export const createBugSchema = z.object({
  body: z.object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(160),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(5000),
    project: z.string().trim().min(1, 'Project is required'),
    category: z.enum(BUG_CATEGORIES).default('Functional Bug'),
    severity: z.enum(BUG_SEVERITIES).default('Moderate'),
    priority: z.enum(BUG_PRIORITIES).default('Medium'),
    aiRecommendedPriority: z.enum(BUG_PRIORITIES).nullable().optional(),
    aiPriorityReason: z.string().trim().max(500).optional(),
    stepsToReproduce: z.string().trim().max(4000).optional(),
    expectedBehavior: z.string().trim().max(2000).optional(),
    actualBehavior: z.string().trim().max(2000).optional(),
    errorMessage: z.string().trim().max(10000).optional(),
    codeSnippet: z.string().max(15000).optional(),
    browserOrOs: z.string().trim().max(160).optional(),
    environment: z.enum(BUG_ENVIRONMENTS).default('development'),
    assignedTo: z.string().trim().nullable().optional(),
    dueDate: optionalDate.optional(),
  }),
});

export const updateBugSchema = z.object({
  body: z.object({
    title: z.string().trim().min(4).max(160).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    category: z.enum(BUG_CATEGORIES).optional(),
    severity: z.enum(BUG_SEVERITIES).optional(),
    priority: z.enum(BUG_PRIORITIES).optional(),
    stepsToReproduce: z.string().trim().max(4000).optional(),
    expectedBehavior: z.string().trim().max(2000).optional(),
    actualBehavior: z.string().trim().max(2000).optional(),
    errorMessage: z.string().trim().max(10000).optional(),
    codeSnippet: z.string().max(15000).optional(),
    browserOrOs: z.string().trim().max(160).optional(),
    environment: z.enum(BUG_ENVIRONMENTS).optional(),
    dueDate: optionalDate.optional(),
    resolutionDetails: z.string().trim().max(4000).optional(),
  }),
});

export const assignBugSchema = z.object({
  body: z.object({
    assignedTo: z.string().trim().nullable(),
    note: z.string().trim().max(1000).optional(),
  }),
});

export const transitionStatusSchema = z.object({
  body: z.object({
    status: z.enum(BUG_STATUSES),
    note: z.string().trim().max(2000).optional(),
    resolutionDetails: z.string().trim().max(4000).optional(),
    assignedTo: z.string().trim().optional(),
    duplicateOf: z.string().trim().nullable().optional(),
  }),
});
