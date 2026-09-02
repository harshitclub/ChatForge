import { describe, it, expect } from 'vitest';
import { AppError } from '../../../src/shared/errors/AppError';

describe('AppError Unit Tests', () => {
    it('should correctly initialize with message and status code', () => {
        const error = new AppError('Something went wrong', 400);

        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(AppError);
        expect(error.message).toBe('Something went wrong');
        expect(error.statusCode).toBe(400);
        expect(error.status).toBe('fail');
        expect(error.isOperational).toBe(true);
    });

    it('should assign status "error" for 5xx status codes', () => {
        const error = new AppError('Server error', 500);
        expect(error.status).toBe('error');
        expect(error.statusCode).toBe(500);
    });

    it('should support static factory methods', () => {
        const badReq = AppError.badRequest('Invalid parameter');
        expect(badReq.statusCode).toBe(400);
        expect(badReq.status).toBe('fail');

        const unauthorized = AppError.unauthorized('No token');
        expect(unauthorized.statusCode).toBe(401);
        expect(unauthorized.status).toBe('fail');

        const forbidden = AppError.forbidden('Access denied');
        expect(forbidden.statusCode).toBe(403);
        expect(forbidden.status).toBe('fail');

        const notFound = AppError.notFound('User not found');
        expect(notFound.statusCode).toBe(404);
        expect(notFound.status).toBe('fail');

        const conflict = AppError.conflict('Email exists');
        expect(conflict.statusCode).toBe(409);
        expect(conflict.status).toBe('fail');

        const internal = AppError.internal('Database crash');
        expect(internal.statusCode).toBe(500);
        expect(internal.status).toBe('error');
    });
});
