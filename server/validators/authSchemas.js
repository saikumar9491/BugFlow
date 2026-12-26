import { z } from 'zod';
import { PUBLIC_REGISTER_ROLES, USER_ROLES } from '../models/User.js';

const optionalHttpUrl = z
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
    { message: 'Avatar must be a valid http(s) URL' }
  )
  .optional();

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password is too long')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    role: z
      .enum(PUBLIC_REGISTER_ROLES, {
        errorMap: () => ({
          message: 'Public registration allows only developer or tester accounts',
        }),
      })
      .default('developer'),
    jobTitle: z.string().trim().max(80).optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    jobTitle: z.string().trim().max(80).optional(),
    avatar: optionalHttpUrl,
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'Password is too long')
      .regex(/[A-Za-z]/, 'New password must include at least one letter')
      .regex(/[0-9]/, 'New password must include at least one number'),
  }),
});

export const updateUserRoleSchema = z.object({
  body: z.object({
    role: z.enum(USER_ROLES),
  }),
});

export const updateUserStatusSchema = z.object({
  body: z.object({
    isActive: z.boolean(),
  }),
});
