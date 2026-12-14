import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import apiRouter from './src/server/routes.ts';
import { seedDatabase } from './src/db/seed.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Initialize Socket.IO for real-time client-freelancer collaboration
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('join_conversation', (convoId) => {
      socket.join(`conversation_${convoId}`);
    });

    socket.on('send_message', (data) => {
      io.to(`conversation_${data.conversationId}`).emit('new_message', data);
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
    console.log(`PakFreelance server is active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PakFreelance server:', err);
  process.exit(1);
});
