import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { eq } from 'drizzle-orm';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import apiRouter from './src/server/routes.ts';
import bookmarksRouter from './src/server/bookmarks.ts';

import { seedDatabase } from './src/db/seed.ts';
import { verifyToken } from './src/server/auth.ts';
import { db } from './src/db/index.ts';
import { conversations } from './src/db/schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Same-origin by default (this server also serves the frontend).
  // Set CORS_ORIGIN only if the frontend is hosted elsewhere.
  const allowedOrigin = process.env.CORS_ORIGIN || false;

  // Socket.IO: every connection must present a valid JWT. Messages are saved
  // through the REST API and broadcast by the server, so clients cannot forge
  // messages for other users.
  const io = new SocketIOServer(server, {
    cors: allowedOrigin ? { origin: allowedOrigin, methods: ['GET', 'POST'] } : undefined,
  });

  io.use((socket, next) => {
    const user = verifyToken(socket.handshake.auth?.token);
    if (!user) return next(new Error('Authentication required'));
    socket.data.user = user;
    next();
  });

  io.on('connection', (socket) => {
    socket.on('join_conversation', async (convoId) => {
      try {
        const id = Number(convoId);
        if (!Number.isInteger(id)) return;
        const user = socket.data.user;
        const [convo] = await db.select().from(conversations).where(eq(conversations.id, id));
        if (!convo) return;
        const isParticipant = convo.clientId === user.id || convo.freelancerId === user.id;
        if (!isParticipant && user.role !== 'admin') return;
        socket.join(`conversation_${id}`);
      } catch (err) {
        console.error('join_conversation failed:', err);
      }
    });
  });

  // Make io available to REST handlers (they broadcast newly saved messages)
  app.set('io', io);

  // Middleware
  // CSP is disabled because Vite's dev server injects inline scripts; enable and tune it before real deployment.
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: allowedOrigin }));
  app.use(express.json({ limit: '200kb' }));

  // Rate limiting: strict on login/register (brute force), generous on the rest
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please slow down.' },
    })
  );

  // Mount API
  app.use('/api', apiRouter);
  app.use('/api/bookmarks', bookmarksRouter);


  // Seed DB with Pakistani marketplace data on startup
  seedDatabase().catch((err) => {
    console.error('Initial DB seeding check failed:', err);
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // In dev: attach Vite middleware to Express on port 3000
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PakFreelance server is active on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PakFreelance server:', err);
  process.exit(1);
});
