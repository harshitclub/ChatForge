import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate } from '../../../src/shared/middlewares/auth.middleware';
import { env } from '../../../src/config/env';
import { AppError } from '../../../src/shared/errors/AppError';

describe('Auth Middleware Unit Tests', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        mockReq = {
            headers: {},
        };
        mockRes = {};
        mockNext = vi.fn();
    });

    it('should pass error to next() when Authorization header is missing', () => {
        authenticate(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
        const error = (mockNext as any).mock.calls[0][0];
        expect(error.statusCode).toBe(401);
        expect(error.message).toContain('No token provided');
    });

    it('should pass error to next() when Authorization header does not start with Bearer', () => {
        mockReq.headers = { authorization: 'Basic 123456' };

        authenticate(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
        const error = (mockNext as any).mock.calls[0][0];
        expect(error.statusCode).toBe(401);
    });

    it('should pass error to next() when Bearer token is invalid', () => {
        mockReq.headers = { authorization: 'Bearer invalid.jwt.token' };

        authenticate(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should attach user to req and call next() when Bearer token is valid', () => {
        const payload = {
            userId: 'user-uuid-123',
            email: 'test@chatforge.com',
            username: 'testuser',
        };

        const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: '1h' });
        mockReq.headers = { authorization: `Bearer ${token}` };

        authenticate(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith();
        expect(mockReq.user).toEqual({
            userId: 'user-uuid-123',
            email: 'test@chatforge.com',
            username: 'testuser',
        });
    });
});
