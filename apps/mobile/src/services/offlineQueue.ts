import AsyncStorage from '@react-native-async-storage/async-storage';

export type OfflineOperation = {
  id: string;
  type: 'create' | 'update' | 'delete';
  noteId: string;
  data?: any;
  timestamp: number;
  retryCount: number;
};

class OfflineQueueService {
  private queue: OfflineOperation[] = [];
  private readonly QUEUE_KEY = '@noteverse_offline_queue';
  private readonly MAX_RETRIES = 5; // 增加重试次数
  private processing = false;

  async init(): Promise<void> {
    await this.loadQueue();
  }

  private async loadQueue(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.QUEUE_KEY);
      this.queue = stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load offline queue:', error);
      this.queue = [];
    }
  }

  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(this.queue));
    } catch (error) {
      console.error('Failed to save offline queue:', error);
    }
  }

  async enqueue(operation: Omit<OfflineOperation, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const op: OfflineOperation = {
      ...operation,
      id: `${Date.now()}-${Math.random()}`,
      timestamp: Date.now(),
      retryCount: 0,
    };
    this.queue.push(op);
    await this.saveQueue();
  }

  async dequeue(operationId: string): Promise<void> {
    this.queue = this.queue.filter(op => op.id !== operationId);
    await this.saveQueue();
  }

  async incrementRetry(operationId: string): Promise<boolean> {
    const op = this.queue.find(o => o.id === operationId);
    if (!op) return false;

    op.retryCount++;
    if (op.retryCount >= this.MAX_RETRIES) {
      await this.dequeue(operationId);
      return false;
    }
    await this.saveQueue();
    return true;
  }

  getQueue(): OfflineOperation[] {
    return [...this.queue];
  }

  hasQueuedOperations(): boolean {
    return this.queue.length > 0;
  }

  async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueue();
  }

  isProcessing(): boolean {
    return this.processing;
  }

  setProcessing(state: boolean): void {
    this.processing = state;
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  getOldestOperation(): OfflineOperation | null {
    return this.queue.length > 0 ? this.queue[0] : null;
  }
}

export const offlineQueue = new OfflineQueueService();
