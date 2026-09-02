import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { db } from '../../../src/prisma/db';
import { AppError } from '../../../src/shared/errors/AppError';

describe('AuthService Unit Tests', () => {
    let authService: AuthService;

    beforeEach(() => {
        authService = new AuthService();
        vi.restoreAllMocks();
    });

    describe('signup', () => {
        it('should successfully register a new user and return user + token', () => {
            return new Promise<void>(async (resolve) => {
                // Mock: no existing email or username
                const whereSpy = vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                    first: vi.fn().mockResolvedValue(null),
                } as any);

                // Mock: create user
                const mockCreatedUser = {
                    id: 'new-user-id',
                    email: 'newuser@chatforge.com',
                    username: 'newuser',
                    passwordHash: 'hashed_pw',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                const createSpy = vi.spyOn(db.orm.public.User, 'create').mockResolvedValue(mockCreatedUser as any);
                const hashSpy = vi.spyOn(bcrypt, 'hash').mockResolvedValue('hashed_pw' as never);

                const result = await authService.signup({
                    email: 'newuser@chatforge.com',
                    username: 'newuser',
                    password: 'password123',
                });

                expect(result).toHaveProperty('token');
                expect(result.user).toEqual({
                    id: 'new-user-id',
                    email: 'newuser@chatforge.com',
                    username: 'newuser',
                    createdAt: mockCreatedUser.createdAt,
                });
                expect((result.user as any).passwordHash).toBeUndefined();

                resolve();
            });
        });

        it('should throw 409 conflict if email already exists', async () => {
            vi.spyOn(db.orm.public.User, 'where').mockImplementation((filter: any) => {
                if (filter.email) {
                    return { first: vi.fn().mockResolvedValue({ id: 'existing-id', email: 'existing@chatforge.com' }) } as any;
                }
                return { first: vi.fn().mockResolvedValue(null) } as any;
            });

            await expect(
                authService.signup({
                    email: 'existing@chatforge.com',
                    username: 'newuser',
                    password: 'password123',
                })
            ).rejects.toThrowError(AppError);
        });

        it('should throw 409 conflict if username already exists', async () => {
            vi.spyOn(db.orm.public.User, 'where').mockImplementation((filter: any) => {
                if (filter.username) {
                    return { first: vi.fn().mockResolvedValue({ id: 'existing-id', username: 'existinguser' }) } as any;
                }
                return { first: vi.fn().mockResolvedValue(null) } as any;
            });

            await expect(
                authService.signup({
                    email: 'newuser@chatforge.com',
                    username: 'existinguser',
                    password: 'password123',
                })
            ).rejects.toThrowError(AppError);
        });
    });

    describe('login', () => {
        it('should successfully login and return user + token for valid credentials', async () => {
            const mockUser = {
                id: 'user-id-123',
                email: 'alex@chatforge.com',
                username: 'alex',
                passwordHash: '$2b$10$hashedpassword',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                first: vi.fn().mockResolvedValue(mockUser),
            } as any);

            vi.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

            const result = await authService.login({
                email: 'alex@chatforge.com',
                password: 'correctpassword',
            });

            expect(result).toHaveProperty('token');
            expect(result.user.email).toBe('alex@chatforge.com');
            expect(result.user.id).toBe('user-id-123');
        });

        it('should throw 401 unauthorized if user does not exist', async () => {
            vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                first: vi.fn().mockResolvedValue(null),
            } as any);

            await expect(
                authService.login({
                    email: 'unknown@chatforge.com',
                    password: 'password123',
                })
            ).rejects.toThrowError(AppError);
        });

        it('should throw 401 unauthorized if password is wrong', async () => {
            const mockUser = {
                id: 'user-id-123',
                email: 'alex@chatforge.com',
                username: 'alex',
                passwordHash: '$2b$10$hashedpassword',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                first: vi.fn().mockResolvedValue(mockUser),
            } as any);

            vi.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

            await expect(
                authService.login({
                    email: 'alex@chatforge.com',
                    password: 'wrongpassword',
                })
            ).rejects.toThrowError(AppError);
        });
    });

    describe('getMe', () => {
        it('should return user profile if user exists', async () => {
            const mockUser = {
                id: 'user-id-123',
                email: 'alex@chatforge.com',
                username: 'alex',
                passwordHash: '$2b$10$hashedpassword',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                first: vi.fn().mockResolvedValue(mockUser),
            } as any);

            const user = await authService.getMe('user-id-123');
            expect(user.id).toBe('user-id-123');
            expect(user.email).toBe('alex@chatforge.com');
            expect(user.username).toBe('alex');
            expect((user as any).passwordHash).toBeUndefined();
        });

        it('should throw 404 not found if user does not exist', async () => {
            vi.spyOn(db.orm.public.User, 'where').mockReturnValue({
                first: vi.fn().mockResolvedValue(null),
            } as any);

            await expect(authService.getMe('non-existent-id')).rejects.toThrowError(AppError);
        });
    });
});
