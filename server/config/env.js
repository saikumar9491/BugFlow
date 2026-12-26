import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required').default('mongodb://127.0.0.1:27017/bugflow_ai'),
  MONGODB_TEST_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/bugflow_ai_test'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters').optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  UPLOAD_MAX_MB: z.coerce.number().positive().default(5),
  AI_PROVIDER: z.string().default('gemini'),
  AI_MODEL: z.string().default(''),
  AI_API_KEY: z.string().default(''),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  ADMIN_NAME: z.string().default(''),
  ADMIN_EMAIL: z.string().default(''),
  ADMIN_PASSWORD: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${formatted}`);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
  activeMongoUri:
    parsed.data.NODE_ENV === 'test'
      ? parsed.data.MONGODB_TEST_URI
      : parsed.data.MONGODB_URI,
};
