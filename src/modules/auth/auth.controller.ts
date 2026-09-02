import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { signupSchema, loginSchema } from './auth.schema';
import { AppError } from '@shared/errors/AppError';

export class AuthController {
    // POST /api/auth/signup
    async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const validatedData = signupSchema.parse(req.body);
            const result = await authService.signup(validatedData);

            res.status(201).json({
                status: 'success',
                message: 'Account created successfully',
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    // POST /api/auth/login
    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const validatedData = loginSchema.parse(req.body);
            const result = await authService.login(validatedData);

            res.status(200).json({
                status: 'success',
                message: 'Logged in successfully',
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    // GET /api/auth/me (Protected Route)
    async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.user?.userId) {
                throw AppError.unauthorized();
            }

            const user = await authService.getMe(req.user.userId);

            res.status(200).json({
                status: 'success',
                data: { user },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const authController = new AuthController();
