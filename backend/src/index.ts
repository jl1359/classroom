import app from './app';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { initializeSocket } from './socket';
import { env } from './config/env';

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: env.FRONTEND_URL,
    credentials: true,
  },
});

initializeSocket(io);

httpServer.listen(env.PORT, () => {
  console.log(`🚀 Server running on http://localhost:${env.PORT}`);
  console.log(`📦 Environment: ${env.NODE_ENV}`);
});

export { io };
