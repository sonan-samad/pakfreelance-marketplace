import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { eq } from 'drizzle-orm';
import apiRouter from './src/server/routes.ts';
import { seedDatabase } from './src/db/seed.ts';
import { verifyToken } from './src/server/auth.ts';
import { db } from './src/db/index.ts';
import { conversations } from './src/db/schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Initialize Socket.IO with JWT authentication
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  app.set('io', io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const user = verifyToken(token);
    if (!user) return next(new Error('Authentication required'));
    (socket as any).user = user;
    next();
  });

  io.on('connection', (socket) => {
    socket.on('join_conversation', async (convoId) => {
      const uid = (socket as any).user?.id;
      const [convo] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, Number(convoId)));
      if (convo && (convo.clientId === uid || convo.freelancerId === uid)) {
        socket.join(`conversation_${convoId}`);
      }
    });

    socket.on('disconnect', () => {});
  });

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Mount API
  app.use('/api', apiRouter);

  // Seed DB with Pakistani marketplace data on startup
  seedDatabase().catch((err) => {
    console.error('Initial DB seeding check failed:', err);
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, () => {
    console.log(`PakFreelance server is active on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PakFreelance server:', err);
  process.exit(1);
});
