import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { db } from '../../prisma/db';
import { env } from '@config/env';
import { AppError } from '@shared/errors/AppError';
import { JWTPayload } from '@shared/types';
import { SignupInput, LoginInput } from './auth.schema';

export class AuthService {
    // Helper to generate stateless JWT
    private generateToken(payload: JWTPayload): string {
        const options: SignOptions = {
            expiresIn: env.JWT_EXPIRES_IN as any,
        };
        return jwt.sign(payload, env.JWT_SECRET, options);
    }

    // 1. User Registration
    async signup(input: SignupInput) {
        const { email, username, password } = input;

        // Check if email is already taken
        const existingEmail = await db.orm.public.User.where({ email }).first();
        if (existingEmail) {
            throw AppError.conflict('An account with this email already exists.');
        }

        // Check if username is already taken
        const existingUsername = await db.orm.public.User.where({ username }).first();
        if (existingUsername) {
            throw AppError.conflict('This username is already taken.');
        }

        // Hash password with bcrypt (salt rounds = 10)
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Create user in PostgreSQL via Prisma 8
        const newUser = await db.orm.public.User.create({
            email,
            username,
            passwordHash,
        });

        // Generate JWT Token
        const token = this.generateToken({
            userId: newUser.id,
            email: newUser.email,
            username: newUser.username,
        });

        return {
            user: {
                id: newUser.id,
                email: newUser.email,
                username: newUser.username,
                createdAt: newUser.createdAt,
            },
            token,
        };
    }

    // 2. User Login
    async login(input: LoginInput) {
        const { email, password } = input;

        // Find user by email
        const user = await db.orm.public.User.where({ email }).first();
        if (!user) {
            throw AppError.unauthorized('Invalid email or password.');
        }

        // Compare passwords
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            throw AppError.unauthorized('Invalid email or password.');
        }

        // Generate JWT Token
        const token = this.generateToken({
            userId: user.id,
            email: user.email,
            username: user.username,
        });

        return {
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                createdAt: user.createdAt,
            },
            token,
        };
    }

    // 3. Get Current Authenticated User Profile
    async getMe(userId: string) {
        const user = await db.orm.public.User.where({ id: userId }).first();

        if (!user) {
            throw AppError.notFound('User not found.');
        }

        return {
            id: user.id,
            email: user.email,
            username: user.username,
            createdAt: user.createdAt,
        };
    }
}

export const authService = new AuthService();
