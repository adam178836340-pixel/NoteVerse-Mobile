import { apiClient, Note as ApiNote } from './apiClient';
// import { useNoteStore } from '../stores/noteStore'; // ❌ 移除顶层导入，避免循环依赖
import { Note as LocalNote } from '../utils/database';
import { offlineQueue } from './offlineQueue';
import { conflictResolver } from './conflictResolver';

// 辅助函数：延迟获取 store，打破循环依赖
const getNoteStore = () => require('../stores/noteStore').useNoteStore;

export interface SyncResult {
  success: boolean;
  synced: number;
  failed: number;
  conflicts: number;
  errors: string[];
}

class SyncService {
  private isSyncing = false;
  private lastSyncTime: Date | null = null;

  async init(): Promise<void> {
    await offlineQueue.init();
  }

  /**
   * 处理离线队列
   */
  async processOfflineQueue(): Promise<SyncResult> {
    const queue = offlineQueue.getQueue();
    let synced = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const op of queue) {
      try {
        switch (op.type) {
          case 'create':
            await apiClient.createNote(op.data);
            await offlineQueue.dequeue(op.id);
            synced++;
            break;
          case 'update':
            await apiClient.updateNote(op.noteId, op.data);
            await offlineQueue.dequeue(op.id);
            synced++;
            break;
          case 'delete':
            await apiClient.deleteNote(op.noteId);
            await offlineQueue.dequeue(op.id);
            synced++;
            break;
        }
      } catch (error) {
        const canRetry = await offlineQueue.incrementRetry(op.id);
        if (!canRetry) {
          failed++;
          errors.push(`Failed to sync operation ${op.id} after max retries`);
        }
      }
    }

    return { success: errors.length === 0, synced, failed, conflicts: 0, errors };
  }

  /**
   * 将本地笔记同步到云端（带冲突检测）
   */
  async syncToCloud(): Promise<SyncResult> {
    if (this.isSyncing) {
      return {
        success: false,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: ['Sync already in progress'],
      };
    }

    if (!apiClient.isAuthenticated()) {
      // 离线时，加入队列
      return {
        success: true,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: [],
      };
    }

    this.isSyncing = true;
    const errors: string[] = [];
    let synced = 0;
    let failed = 0;
    let conflicts = 0;

    try {
      // 先处理离线队列
      const queueResult = await this.processOfflineQueue();
      synced += queueResult.synced;
      failed += queueResult.failed;
      errors.push(...queueResult.errors);

      // 获取所有本地笔记
      const localNotes = getNoteStore().getState().getAllNotes();

      // 获取云端笔记
      const cloudNotes = await apiClient.getNotes();
      const cloudNotesMap = new Map(cloudNotes.map((n: ApiNote) => [n.id, n]));

      // 同步每个本地笔记
      for (const localNote of localNotes) {
        try {
          const cloudNote = cloudNotesMap.get(String(localNote.id));

          if (!cloudNote) {
            // 云端不存在，创建新笔记
            const keywordsArray = localNote.keywords ? localNote.keywords.split(',').map(k => k.trim()) : [];
            await apiClient.createNote({
              title: localNote.title,
              content: localNote.content,
              keywords: keywordsArray,
            });
            synced++;
          } else {
            // 检测冲突
            const conflict = conflictResolver.detectConflict(localNote, cloudNote as any);

            if (conflict) {
              // 自动解决冲突（Last Write Wins）
              const resolved = conflictResolver.autoResolve(conflict);
              const keywordsArray = resolved.keywords ? resolved.keywords.split(',').map(k => k.trim()) : [];
              await apiClient.updateNote(String(localNote.id), {
                title: resolved.title,
                content: resolved.content,
                keywords: keywordsArray,
              });
              conflicts++;
              synced++;
            } else {
              // 比较更新时间，上传较新的版本
              const localTime = new Date(localNote.updatedAt || localNote.createdAt).getTime();
              const cloudTime = new Date(cloudNote.updatedAt).getTime();

              if (localTime > cloudTime) {
                const keywordsArray = localNote.keywords ? localNote.keywords.split(',').map(k => k.trim()) : [];
                await apiClient.updateNote(String(localNote.id), {
                  title: localNote.title,
                  content: localNote.content,
                  keywords: keywordsArray,
                });
                synced++;
              }
            }
          }
        } catch (error) {
          failed++;
          errors.push(`Failed to sync note ${localNote.id}: ${error}`);
        }
      }

      this.lastSyncTime = new Date();

      return {
        success: errors.length === 0,
        synced,
        failed,
        conflicts,
        errors,
      };
    } catch (error) {
      return {
        success: false,
        synced,
        failed,
        conflicts,
        errors: [`Sync failed: ${error}`],
      };
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * 从云端拉取笔记到本地
   */
  async syncFromCloud(): Promise<SyncResult> {
    if (this.isSyncing) {
      return {
        success: false,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: ['Sync already in progress'],
      };
    }

    if (!apiClient.isAuthenticated()) {
      return {
        success: false,
        synced: 0,
        failed: 0,
        conflicts: 0,
        errors: ['User not authenticated'],
      };
    }

    this.isSyncing = true;
    const errors: string[] = [];
    let synced = 0;
    let failed = 0;

    try {
      // 获取云端笔记
      const cloudNotes = await apiClient.getNotes();

      // 获取本地笔记
      const localNotes = getNoteStore().getState().getAllNotes();
      const localNotesMap = new Map(localNotes.map((n: LocalNote) => [n.id, n]));

      // 同步每个云端笔记
      for (const cloudNote of cloudNotes) {
        try {
          const localNote = localNotesMap.get(Number(cloudNote.id));

          const noteData: LocalNote = {
            id: Number(cloudNote.id),
            title: cloudNote.title,
            content: cloudNote.content,
            keywords: cloudNote.keywords
              ? (typeof cloudNote.keywords === 'string' ? cloudNote.keywords : '')
              : '',
            createdAt: cloudNote.createdAt,
            updatedAt: cloudNote.updatedAt,
          };

          if (!localNote) {
            // 本地不存在，添加新笔记
            getNoteStore().getState().addNote(noteData);
            synced++;
          } else {
            // 比较更新时间，下载较新的版本
            const existingLocalNote = localNote as LocalNote;
            const localTime = new Date(existingLocalNote.updatedAt || existingLocalNote.createdAt).getTime();
            const cloudTime = new Date((cloudNote as any).updatedAt).getTime();

            if (cloudTime > localTime) {
              // 云端更新，下载到本地
              await getNoteStore().getState().updateNote(Number(cloudNote.id), noteData);
              synced++;
            }
          }
        } catch (error) {
          failed++;
          errors.push(`Failed to sync note ${cloudNote.id}: ${error}`);
        }
      }

      this.lastSyncTime = new Date();

      return {
        success: errors.length === 0,
        synced,
        failed,
        conflicts: 0,
        errors,
      };
    } catch (error) {
      return {
        success: false,
        synced,
        failed,
        conflicts: 0,
        errors: [`Sync failed: ${error}`],
      };
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * 双向同步：先从云端拉取，再上传本地修改
   */
  async fullSync(): Promise<SyncResult> {
    const pullResult = await this.syncFromCloud();
    const pushResult = await this.syncToCloud();

    return {
      success: pullResult.success && pushResult.success,
      synced: pullResult.synced + pushResult.synced,
      failed: pullResult.failed + pushResult.failed,
      conflicts: pullResult.conflicts + pushResult.conflicts,
      errors: [...pullResult.errors, ...pushResult.errors],
    };
  }

  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }

  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}

export const syncService = new SyncService();
