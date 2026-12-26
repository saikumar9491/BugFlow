import { z } from 'zod';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../models/Project.js';

const optionalRepoUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Repository URL must be a valid http(s) URL' }
  )
  .optional();

const optionalDate = z
  .union([z.string().trim(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? 'INVALID' : d;
  })
  .refine((val) => val !== 'INVALID', { message: 'Invalid date format' });

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(100),
    description: z.string().trim().min(4, 'Description must be at least 4 characters').max(2000),
    category: z.enum(PROJECT_CATEGORIES).default('Web App'),
    status: z.enum(PROJECT_STATUSES).default('Active'),
    repositoryUrl: optionalRepoUrl,
    startDate: optionalDate.optional(),
    dueDate: optionalDate.optional(),
    memberIds: z.array(z.string().trim()).optional(),
  }),
});

export const updateProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(4).max(2000).optional(),
    category: z.enum(PROJECT_CATEGORIES).optional(),
    status: z.enum(PROJECT_STATUSES).optional(),
    repositoryUrl: optionalRepoUrl,
    startDate: optionalDate.optional(),
    dueDate: optionalDate.optional(),
  }),
});

export const addMemberSchema = z.object({
  body: z
    .object({
      userId: z.string().trim().optional(),
      email: z.string().trim().email().toLowerCase().optional(),
      projectRole: z.enum(['manager', 'developer', 'tester']).optional(),
    })
    .refine((data) => Boolean(data.userId || data.email), {
      message: 'Provide either userId or email to add a team member',
    }),
});
