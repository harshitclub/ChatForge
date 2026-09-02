import { describe, it, expect, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodIssue } from 'zod';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { errorHandler } from '../../../src/shared/errors/errorHandler';
import { AppError } from '../../../src/shared/errors/AppError';

describe('errorHandler Middleware Unit Tests', () => {
    const mockRequest = {} as Request;

    const createMockResponse = () => {
        const res = {} as Response;
        res.status = vi.fn().mockReturnValue(res);
        res.json = vi.fn().mockReturnValue(res);
        return res;
    };

    const mockNext = vi.fn() as NextFunction;

    it('should handle AppError correctly', () => {
        const res = createMockResponse();
        const appError = AppError.notFound('Room not found');

        errorHandler(appError, mockRequest, res, mockNext);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'fail',
                message: 'Room not found',
            })
        );
    });

    it('should handle ZodError with formatted details', () => {
        const res = createMockResponse();
        const issues: ZodIssue[] = [
            {
                code: 'invalid_type',
                expected: 'string',
                received: 'number',
                path: ['email'],
                message: 'Invalid email address format',
            },
        ];
        const zodError = new ZodError(issues);

        errorHandler(zodError, mockRequest, res, mockNext);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'fail',
                message: 'Validation failed',
                details: [
                    {
                        field: 'email',
                        message: 'Invalid email address format',
                    },
                ],
            })
        );
    });

    it('should handle TokenExpiredError as 401 Unauthorized', () => {
        const res = createMockResponse();
        const tokenErr = new TokenExpiredError('jwt expired', new Date());

        errorHandler(tokenErr, mockRequest, res, mockNext);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'fail',
                message: 'Your session has expired. Please log in again.',
            })
        );
    });

    it('should handle JsonWebTokenError as 401 Unauthorized', () => {
        const res = createMockResponse();
        const tokenErr = new JsonWebTokenError('invalid signature');

        errorHandler(tokenErr, mockRequest, res, mockNext);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'fail',
                message: 'Invalid authentication token. Please log in again.',
            })
        );
    });

    it('should handle unexpected generic Error as 500 Internal Server Error', () => {
        const res = createMockResponse();
        const genericError = new Error('Database connection failed');

        errorHandler(genericError, mockRequest, res, mockNext);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'error',
            })
        );
    });
});
