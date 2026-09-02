import { describe, it, expect } from 'vitest';
import { signupSchema, loginSchema } from '../../../src/modules/auth/auth.schema';

describe('Auth Schema Unit Tests', () => {
    describe('signupSchema', () => {
        it('should validate successfully for valid signup data', () => {
            const validData = {
                email: 'testuser@example.com',
                username: 'valid_user123',
                password: 'securePassword123!',
            };

            const result = signupSchema.safeParse(validData);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.email).toBe('testuser@example.com');
                expect(result.data.username).toBe('valid_user123');
                expect(result.data.password).toBe('securePassword123!');
            }
        });

        it('should reject invalid email formats', () => {
            const invalidEmails = ['plainaddress', '@missingusername.com', 'user@.com', 'user@domain'];
            for (const email of invalidEmails) {
                const result = signupSchema.safeParse({
                    email,
                    username: 'john_doe',
                    password: 'password123',
                });
                expect(result.success).toBe(false);
            }
        });

        it('should reject usernames shorter than 3 characters', () => {
            const result = signupSchema.safeParse({
                email: 'test@example.com',
                username: 'ab',
                password: 'password123',
            });
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0]?.message).toContain('at least 3 characters');
            }
        });

        it('should reject usernames longer than 30 characters', () => {
            const result = signupSchema.safeParse({
                email: 'test@example.com',
                username: 'a'.repeat(31),
                password: 'password123',
            });
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0]?.message).toContain('cannot exceed 30 characters');
            }
        });

        it('should reject usernames with invalid characters (spaces, special chars)', () => {
            const invalidUsernames = ['user name', 'user@name', 'user#1', 'user!'];
            for (const username of invalidUsernames) {
                const result = signupSchema.safeParse({
                    email: 'test@example.com',
                    username,
                    password: 'password123',
                });
                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0]?.message).toContain('only contain letters, numbers, and underscores');
                }
            }
        });

        it('should reject passwords shorter than 6 characters', () => {
            const result = signupSchema.safeParse({
                email: 'test@example.com',
                username: 'validuser',
                password: '123',
            });
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0]?.message).toContain('at least 6 characters');
            }
        });

        it('should reject passwords longer than 100 characters', () => {
            const result = signupSchema.safeParse({
                email: 'test@example.com',
                username: 'validuser',
                password: 'a'.repeat(101),
            });
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0]?.message).toContain('cannot exceed 100 characters');
            }
        });
    });

    describe('loginSchema', () => {
        it('should validate successfully for valid login data', () => {
            const validData = {
                email: 'alex@example.com',
                password: 'password123',
            };

            const result = loginSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it('should reject missing or invalid email', () => {
            const result = loginSchema.safeParse({
                email: 'invalid-email',
                password: 'password123',
            });
            expect(result.success).toBe(false);
        });

        it('should reject empty password', () => {
            const result = loginSchema.safeParse({
                email: 'alex@example.com',
                password: '',
            });
            expect(result.success).toBe(false);
        });
    });
});
