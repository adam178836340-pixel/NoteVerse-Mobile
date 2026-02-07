import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verify } from 'jsonwebtoken';
import { JWTPayload } from '../types';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

class RealtimeSyncService {
  private io: SocketIOServer | null = null;
  private userSockets: Map<string, Set<string>> = new Map();

  init(httpServer: HTTPServer): void {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
    });

    this.io.use(this.authenticate.bind(this));
    this.io.on('connection', this.handleConnection.bind(this));
  }

  private async authenticate(socket: AuthenticatedSocket, next: (err?: Error) => void): Promise<void> {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication token missing'));
      }

      const decoded = verify(token, process.env.JWT_SECRET || 'default-secret') as JWTPayload;
      socket.userId = decoded.userId;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  }

  private handleConnection(socket: AuthenticatedSocket): void {
    const userId = socket.userId!;

    // 记录用户的 socket 连接
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId)!.add(socket.id);

    // 加入用户专属房间
    socket.join(`user:${userId}`);

    // 监听笔记操作事件
    socket.on('note:create', (data) => this.handleNoteCreate(userId, data));
    socket.on('note:update', (data) => this.handleNoteUpdate(userId, data));
    socket.on('note:delete', (data) => this.handleNoteDelete(userId, data));

    // 心跳检测
    socket.on('ping', () => socket.emit('pong'));

    // 断开连接
    socket.on('disconnect', () => {
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          this.userSockets.delete(userId);
        }
      }
    });
  }

  private handleNoteCreate(userId: string, data: any): void {
    this.broadcastToUser(userId, 'note:created', data);
  }

  private handleNoteUpdate(userId: string, data: any): void {
    this.broadcastToUser(userId, 'note:updated', data);
  }

  private handleNoteDelete(userId: string, data: any): void {
    this.broadcastToUser(userId, 'note:deleted', data);
  }

  // 广播给用户的所有设备（除了发送者）
  private broadcastToUser(userId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, data);
  }

  // 主动推送笔记变更到客户端
  notifyNoteChange(userId: string, event: 'create' | 'update' | 'delete', noteData: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(`note:${event}d`, noteData);
  }

  getConnectedUsers(): number {
    return this.userSockets.size;
  }

  getUserConnections(userId: string): number {
    return this.userSockets.get(userId)?.size || 0;
  }
}

export const realtimeSync = new RealtimeSyncService();
