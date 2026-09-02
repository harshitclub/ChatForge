import dotenv from 'dotenv';
import { z } from 'zod';

// 1. Load the raw .env file into process.env
dotenv.config();

// 2. Define the schema with types and default values
const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(5000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    JWT_SECRET: z.string().min(10, 'JWT_SECRET must be at least 10 characters'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    CORS_ORIGIN: z.string().default('http://localhost:3000'),
});

// 3. Validate process.env against the schema
const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error('Invalid environment variables:');
    console.error(JSON.stringify(parsedEnv.error.format(), null, 2));
    process.exit(1); // Stop the server immediately
}

// 4. Export the typed, validated configuration object
export const env = parsedEnv.data;
export type Env = z.infer<typeof envSchema>;
