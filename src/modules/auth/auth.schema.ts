import { z } from 'zod';

// ============================================================================
// 1. Signup Schema (User Registration)
// ============================================================================
export const signupSchema = z.object({
    email: z
        .email('Invalid email address format'),

    username: z
        .string({ message: 'Username is required' })
        .trim()
        .min(3, 'Username must be at least 3 characters long')
        .max(30, 'Username cannot exceed 30 characters')
        .regex(
            /^[a-zA-Z0-9_]+$/,
            'Username can only contain letters, numbers, and underscores'
        ),

    password: z
        .string({ message: 'Password is required' })
        .min(6, 'Password must be at least 6 characters long')
        .max(100, 'Password cannot exceed 100 characters'),
});

// ============================================================================
// 2. Login Schema (User Authentication)
// ============================================================================
export const loginSchema = z.object({
    email: z
        .email('Invalid email address format'),

    password: z
        .string({ message: 'Password is required' })
        .min(1, 'Password is required'),
});

// ============================================================================
// 3. Inferred TypeScript Types
// ============================================================================
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
