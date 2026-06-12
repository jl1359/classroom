import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './config/env';

export const initializeSocket = (io: Server) => {
  // Auth middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth['token'];
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { id: string };
      (socket as Socket & { userId?: string }).userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = (socket as Socket & { userId?: string }).userId;
    console.log(`🔌 User connected: ${userId}`);

    // Join personal room for notifications
    if (userId) {
      socket.join(`user:${userId}`);
    }

    // Join class rooms
    socket.on('join_class', (classId: string) => {
      socket.join(`class:${classId}`);
      console.log(`👥 User ${userId} joined class ${classId}`);
    });

    socket.on('leave_class', (classId: string) => {
      socket.leave(`class:${classId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${userId}`);
    });
  });
};
