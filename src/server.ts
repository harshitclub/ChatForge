import http from 'http';
import dotenv from 'dotenv';
import app from './app';
import { env } from '@config/env';

// Load environment variables
dotenv.config();

// 1. Create the unified Node.js HTTP server wrapping Express
const server = http.createServer(app);

// 2. Attach WebSocket Server (we will plug wsServer here in Milestone 3)
// initWebSocketServer(server);

// 3. Start listening for HTTP & WebSocket connections
server.listen(env.PORT, () => {
    console.log(`ChatForge server running on http://localhost:${env.PORT}`);
    console.log(`WebSocket server ready on ws://localhost:${env.PORT}`);
});

// 4. Graceful Shutdown Management
const gracefulShutdown = (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);

    server.close(() => {
        console.log('HTTP & WebSocket server closed.');
        process.exit(0);
    });

    // Force close if it takes longer than 10 seconds
    setTimeout(() => {
        console.error('Forced shutdown due to timeout.');
        process.exit(1);
    }, 10000);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
