// 1. Structure of the payload stored inside our JWT token
export interface JWTPayload {
    userId: string;
    email: string;
    username: string;
}

// 2. Structure of the authenticated user attached to Express Request
export interface AuthUser {
    userId: string;
    email: string;
    username: string;
}

// 3. TypeScript Declaration Merging: Extends Express.Request globally
declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}
