import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../../../src/app';

describe('Auth Module Integration Tests (HTTP REST)', () => {
    const timestamp = Date.now();
    const testUser = {
        email: `integration_user_${timestamp}@chatforge.com`,
        username: `integ_user_${timestamp}`,
        password: 'Password123!',
    };

    let authToken: string;
    let createdUserId: string;

    describe('GET /health', () => {
        it('should return 200 and health status', async () => {
            const res = await request(app).get('/health');
            expect(res.status).toBe(200);
            expect(res.body.status).toBe('ok');
            expect(res.body).toHaveProperty('timestamp');
            expect(res.body).toHaveProperty('uptime');
        });
    });

    describe('POST /api/auth/signup', () => {
        it('should successfully register a new user with 201 Created and return token', async () => {
            const res = await request(app)
                .post('/api/auth/signup')
                .send(testUser);

            expect(res.status).toBe(201);
            expect(res.body.status).toBe('success');
            expect(res.body.data).toHaveProperty('token');
            expect(res.body.data.user).toHaveProperty('id');
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.username).toBe(testUser.username);
            expect(res.body.data.user).not.toHaveProperty('passwordHash');

            // Store for subsequent tests
            authToken = res.body.data.token;
            createdUserId = res.body.data.user.id;
        });

        it('should return 409 Conflict when attempting to register duplicate email', async () => {
            const res = await request(app)
                .post('/api/auth/signup')
                .send({
                    email: testUser.email,
                    username: `diff_user_${Date.now()}`,
                    password: 'password123',
                });

            expect(res.status).toBe(409);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('email already exists');
        });

        it('should return 409 Conflict when attempting to register duplicate username', async () => {
            const res = await request(app)
                .post('/api/auth/signup')
                .send({
                    email: `unique_${Date.now()}@chatforge.com`,
                    username: testUser.username,
                    password: 'password123',
                });

            expect(res.status).toBe(409);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('username is already taken');
        });

        it('should return 400 Bad Request when payload is invalid (Zod validation)', async () => {
            const res = await request(app)
                .post('/api/auth/signup')
                .send({
                    email: 'invalid-email',
                    username: 'u', // too short (<3)
                    password: '123', // too short (<6)
                });

            expect(res.status).toBe(400);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toBe('Validation failed');
            expect(res.body.details).toBeInstanceOf(Array);
            expect(res.body.details.length).toBeGreaterThanOrEqual(1);
        });
    });

    describe('POST /api/auth/login', () => {
        it('should successfully log in with valid credentials and return a new JWT', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: testUser.password,
                });

            expect(res.status).toBe(200);
            expect(res.body.status).toBe('success');
            expect(res.body.data).toHaveProperty('token');
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.id).toBe(createdUserId);

            // Update token with login token
            authToken = res.body.data.token;
        });

        it('should return 401 Unauthorized for incorrect password', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: testUser.email,
                    password: 'wrong_password_here',
                });

            expect(res.status).toBe(401);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('Invalid email or password');
        });

        it('should return 401 Unauthorized for non-existent email', async () => {
            const res = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'nonexistent_user@chatforge.com',
                    password: 'password123',
                });

            expect(res.status).toBe(401);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('Invalid email or password');
        });
    });

    describe('GET /api/auth/me (Protected Route)', () => {
        it('should return 200 and the user profile when valid Bearer token is provided', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.status).toBe(200);
            expect(res.body.status).toBe('success');
            expect(res.body.data.user).toBeDefined();
            expect(res.body.data.user.id).toBe(createdUserId);
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.username).toBe(testUser.username);
            expect(res.body.data.user).not.toHaveProperty('passwordHash');
        });

        it('should return 401 Unauthorized when Authorization header is missing', async () => {
            const res = await request(app).get('/api/auth/me');

            expect(res.status).toBe(401);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('No token provided');
        });

        it('should return 401 Unauthorized when token is invalid or malformed', async () => {
            const res = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer invalid.token.payload');

            expect(res.status).toBe(401);
            expect(res.body.status).toBe('fail');
            expect(res.body.message).toContain('Invalid authentication token');
        });
    });
});
