import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@config/env';
import { AppError } from '@shared/errors/AppError';
import { JWTPayload } from '@shared/types';

export const authenticate = (
    req: Request,
    _res: Response,
    next: NextFunction
): void => {
    try {
        // 1. Extract Authorization header (e.g., "Bearer eyJhbGciOi...")
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw AppError.unauthorized('Access denied. No token provided.');
        }

        // 2. Extract raw token string
        const token = authHeader.split(' ')[1];

        if (!token) {
            throw AppError.unauthorized('Authentication token is missing.');
        }

        // 3. Verify and decode token
        const decoded = jwt.verify(token, env.JWT_SECRET) as JWTPayload;

        // 4. Attach authenticated user to request context
        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            username: decoded.username,
        };

        // 5. Proceed to the next handler
        next();
    } catch (error) {
        // Pass error to our centralized errorHandler
        next(error);
    }
};
