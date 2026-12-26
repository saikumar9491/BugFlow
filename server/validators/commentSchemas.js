import { z } from 'zod';
import { COMMENT_TYPES } from '../models/Comment.js';

export const createCommentSchema = z.object({
  body: z.object({
    body: z
      .string()
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(4000, 'Comment cannot exceed 4000 characters'),
    type: z.enum(COMMENT_TYPES).default('comment'),
  }),
});

export const updateCommentSchema = z.object({
  body: z.object({
    body: z
      .string()
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(4000, 'Comment cannot exceed 4000 characters'),
  }),
});
