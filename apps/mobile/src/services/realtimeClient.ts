// import { authService } from './authService';
// import { useNoteStore } from '../stores/noteStore';

class RealtimeClientService {
  // private socket: Socket | null = null;
  private reconnectAttempts = 0;
  // private readonly MAX_RECONNECT_ATTEMPTS = 5;
  private readonly API_URL = 'https://employment-anime-steve-control.trycloudflare.com'; // Public Tunnel URL

  async connect(): Promise<void> {
    return;
  }

  /*
  private setupListeners(): void {
  }
  */

  private async handleNoteCreated(data: any): Promise<void> {
    // 刷新笔记列表（避免重复创建）
    const { useNoteStore } = require('../stores/noteStore');
    await useNoteStore.getState().loadNotes();
  }

  private async handleNoteUpdated(data: any): Promise<void> {
    // 刷新笔记列表
    const { useNoteStore } = require('../stores/noteStore');
    await useNoteStore.getState().loadNotes();
  }

  private async handleNoteDeleted(data: any): Promise<void> {
    // 刷新笔记列表
    const { useNoteStore } = require('../stores/noteStore');
    await useNoteStore.getState().loadNotes();
  }

  // 发送笔记操作事件
  emitNoteCreate(noteId: string, noteData: any): void {
    // this.socket?.emit('note:create', { noteId, ...noteData });
  }

  emitNoteUpdate(noteId: string, noteData: any): void {
    // this.socket?.emit('note:update', { noteId, ...noteData });
  }

  emitNoteDelete(noteId: string): void {
    // this.socket?.emit('note:delete', { noteId });
  }

  // 心跳检测
  startHeartbeat(interval = 30000): void {
    /*
    setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('ping');
      }
    }, interval);
    */
  }

  disconnect(): void {
    /*
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    */
  }

  isConnected(): boolean {
    return false; // this.socket?.connected || false;
  }

  getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }
}

export const realtimeClient = new RealtimeClientService();
