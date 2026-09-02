import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { AppError } from './AppError';
import { env } from '@config/env';

export const errorHandler = (
    err: Error | AppError | ZodError | unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    // 1. Default Error State (Internal Server Error)
    let statusCode = 500;
    let status: 'fail' | 'error' = 'error';
    let message = 'Internal server error. Please try again later.';
    let details: unknown = undefined;

    // -------------------------------------------------------------
    // 2. Handle Custom Operational AppError
    // -------------------------------------------------------------
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        status = err.status;
        message = err.message;
    }

    // -------------------------------------------------------------
    // 3. Handle Zod Validation Errors (Invalid Input from Client)
    // -------------------------------------------------------------
    else if (err instanceof ZodError) {
        statusCode = 400;
        status = 'fail';
        message = 'Validation failed';
        // Format field-level validation errors cleanly
        details = err.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
        }));
    }

    // -------------------------------------------------------------
    // 4. Handle JWT Token Errors (Auth Failures)
    // -------------------------------------------------------------
    else if (err instanceof TokenExpiredError) {
        statusCode = 401;
        status = 'fail';
        message = 'Your session has expired. Please log in again.';
    } else if (err instanceof JsonWebTokenError) {
        statusCode = 401;
        status = 'fail';
        message = 'Invalid authentication token. Please log in again.';
    }

    // -------------------------------------------------------------
    // 5. Handle Unknown / Programmer Errors (Bugs, DB Crashes)
    // -------------------------------------------------------------
    else if (err instanceof Error) {
        // Only use raw Error message in development; hide in production
        if (env.NODE_ENV === 'development') {
            message = err.message;
        }
        // Always log unexpected bugs to the server console
        console.error('UNEXPECTED SERVER ERROR:', err);
    } else {
        console.error('UNKNOWN THROWN VALUE:', err);
    }

    // -------------------------------------------------------------
    // 6. Send the Structured JSON Response
    // -------------------------------------------------------------
    res.status(statusCode).json({
        status,
        message,
        ...(details !== undefined && { details }),
        ...(env.NODE_ENV === 'development' && err instanceof Error && {
            stack: err.stack,
        }),
    });
};
