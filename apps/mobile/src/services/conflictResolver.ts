import { Note } from '../utils/database';

export type ConflictResolution = 'local' | 'remote' | 'merge';

export interface ConflictInfo {
  noteId: string;
  localNote: Note;
  remoteNote: Note;
  conflictFields: string[];
}

class ConflictResolverService {
  /**
   * 检测冲突
   */
  detectConflict(local: Note, remote: Note): ConflictInfo | null {
    const localTime = new Date(local.updatedAt).getTime();
    const remoteTime = new Date(remote.updatedAt).getTime();

    // 如果时间戳相同，无冲突
    if (localTime === remoteTime) return null;

    const conflictFields: string[] = [];
    if (local.title !== remote.title) conflictFields.push('title');
    if (local.content !== remote.content) conflictFields.push('content');
    if (local.keywords !== remote.keywords) conflictFields.push('keywords');

    if (conflictFields.length === 0) return null;

    return {
      noteId: String(local.id),
      localNote: local,
      remoteNote: remote,
      conflictFields,
    };
  }

  /**
   * 自动解决冲突 - Last Write Wins (LWW)
   */
  autoResolve(conflict: ConflictInfo): Note {
    const localTime = new Date(conflict.localNote.updatedAt).getTime();
    const remoteTime = new Date(conflict.remoteNote.updatedAt).getTime();

    // 返回更新时间较晚的版本
    return localTime > remoteTime ? conflict.localNote : conflict.remoteNote;
  }

  /**
   * 合并策略 - 智能合并内容
   */
  merge(conflict: ConflictInfo): Note {
    const { localNote, remoteNote } = conflict;
    const localTime = new Date(localNote.updatedAt).getTime();
    const remoteTime = new Date(remoteNote.updatedAt).getTime();

    // 基础合并：较新的覆盖较旧的
    const merged: Note = { ...localNote };

    // 标题：使用较新的
    if (conflict.conflictFields.includes('title')) {
      merged.title = localTime > remoteTime ? localNote.title : remoteNote.title;
    }

    // 内容：智能合并
    if (conflict.conflictFields.includes('content')) {
      if (localTime > remoteTime) {
        merged.content = localNote.content;
      } else {
        merged.content = remoteNote.content;
      }
    }

    // 关键词：合并去重
    if (conflict.conflictFields.includes('keywords')) {
      const localKw = localNote.keywords.split(',').map(k => k.trim()).filter(Boolean);
      const remoteKw = remoteNote.keywords.split(',').map(k => k.trim()).filter(Boolean);
      const allKw = [...new Set([...localKw, ...remoteKw])];
      merged.keywords = allKw.join(', ');
    }

    merged.updatedAt = new Date().toISOString();
    return merged;
  }

  /**
   * 应用解决策略
   */
  resolve(conflict: ConflictInfo, strategy: ConflictResolution = 'merge'): Note {
    switch (strategy) {
      case 'local':
        return conflict.localNote;
      case 'remote':
        return conflict.remoteNote;
      case 'merge':
        return this.merge(conflict);
      default:
        return this.autoResolve(conflict);
    }
  }
}

export const conflictResolver = new ConflictResolverService();
