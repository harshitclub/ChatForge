export class AppError extends Error {
    public readonly statusCode: number;
    public readonly status: 'fail' | 'error';
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number = 500) {
        // 1. Call the parent Error constructor to set the message property
        super(message);

        // 2. Assign the HTTP status code (e.g., 400, 401, 404, 500)
        this.statusCode = statusCode;

        // 3. 'fail' for 4xx client errors, 'error' for 5xx server errors
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';

        // 4. Mark this error as an operational (known/expected) error
        this.isOperational = true;

        // 5. Restore proper prototype chain for instanceof checks
        Object.setPrototypeOf(this, new.target.prototype);

        // 6. Capture clean stack trace, excluding this constructor call
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, this.constructor);
        }
    }

    // --- Optional Helper Factory Methods (Makes code super clean) ---
    static badRequest(message: string): AppError {
        return new AppError(message, 400);
    }

    static unauthorized(message: string = 'Unauthorized'): AppError {
        return new AppError(message, 401);
    }

    static forbidden(message: string = 'Forbidden'): AppError {
        return new AppError(message, 403);
    }

    static notFound(message: string = 'Resource not found'): AppError {
        return new AppError(message, 404);
    }

    static conflict(message: string): AppError {
        return new AppError(message, 409);
    }

    static internal(message: string = 'Internal server error'): AppError {
        return new AppError(message, 500);
    }
}
