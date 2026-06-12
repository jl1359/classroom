/* eslint-disable react-refresh/only-export-components, react-hooks/set-state-in-effect */
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

interface SocketContextType {
  socket: Socket | null;
  joinClass: (classId: string) => void;
  leaveClass: (classId: string) => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  joinClass: () => {},
  leaveClass: () => {},
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (isAuthenticated && token) {
      const newSocket = io('http://localhost:3001', {
        auth: { token },
        withCredentials: true,
      });

      newSocket.on('connect', () => {
        console.log('Socket connected');
      });

      // Listen for notification events
      newSocket.on('new_post', () => {
        toast.success(`Nuevo anuncio en la clase`);
        queryClient.invalidateQueries({ queryKey: ['posts'] });
      });

      newSocket.on('new_assignment', (data: { assignment?: { title: string } }) => {
        toast.success(`Nueva tarea publicada: ${data.assignment?.title}`);
        queryClient.invalidateQueries({ queryKey: ['assignments'] });
      });

      newSocket.on('submission_graded', () => {
        toast.success('¡Han calificado tu tarea!');
        queryClient.invalidateQueries({ queryKey: ['assignment'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      });
      
      newSocket.on('submission_returned', () => {
        toast.success('Tu tarea ha sido devuelta');
        queryClient.invalidateQueries({ queryKey: ['assignment'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      });

      setSocket(newSocket);

      return () => {
        newSocket.disconnect();
      };
    }
  }, [isAuthenticated, queryClient]);

  const joinClass = (classId: string) => {
    if (socket) socket.emit('join_class', classId);
  };

  const leaveClass = (classId: string) => {
    if (socket) socket.emit('leave_class', classId);
  };

  return (
    <SocketContext.Provider value={{ socket, joinClass, leaveClass }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
