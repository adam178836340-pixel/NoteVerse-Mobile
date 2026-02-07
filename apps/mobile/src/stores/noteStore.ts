import { create } from 'zustand';
import {
  Note,
  NoteInput,
  NoteUpdate,
  initDatabase,
  createNote as dbCreateNote,
  getNotes as dbGetNotes,
  getNote as dbGetNote,
  updateNote as dbUpdateNote,
  deleteNote as dbDeleteNote,
} from '../utils/database';
import { syncService } from '../services/syncService';
import { authService } from '../services/authService';

// Export Note type for use in other modules
export type { Note } from '../utils/database';

interface NoteStore {
  notes: Note[];
  isLoading: boolean;
  error: string | null;
  initialized: boolean;
  isSyncing: boolean;
  lastSyncAt: Date | null;
  searchQuery: string;

  initialize: () => Promise<void>;
  loadNotes: () => Promise<void>;
  createNote: (note: NoteInput) => Promise<Note>;
  updateNote: (id: number, updates: NoteUpdate) => Promise<Note | null>;
  deleteNote: (id: number) => Promise<void>;
  getNote: (id: number) => Note | undefined;
  analyzeNote: (title: string, content: string) => Promise<string>;
  syncNotes: () => Promise<void>;
  getAllNotes: () => Note[];
  addNote: (note: Note) => void;
  setSearchQuery: (query: string) => void;
  getFilteredNotes: () => Note[];
  getRelatedNotes: (noteId: number) => Array<{ id: number; title: string; reason: 'backlink' | 'keyword' | 'recent' }>;
  getStats: () => { total: number; byKeyword: Record<string, number>; recentCount: number };
  getRandomOldNote: () => Note | null;
}

export const useNoteStore = create<NoteStore>((set, get) => ({
  notes: [],
  isLoading: false,
  error: null,
  initialized: false,
  isSyncing: false,
  lastSyncAt: null,
  searchQuery: '',

  initialize: async () => {
    if (get().initialized) return;

    try {
      set({ isLoading: true, error: null });
      await initDatabase();
      await get().loadNotes();
      set({ initialized: true, isLoading: false });

      // Auto-sync if user is authenticated
      if (authService.isAuthenticated()) {
        await get().syncNotes();
      }
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  loadNotes: async () => {
    try {
      set({ isLoading: true, error: null });
      const notes = await dbGetNotes();
      set({ notes, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  createNote: async (noteInput: NoteInput) => {
    try {
      set({ isLoading: true, error: null });
      const note = await dbCreateNote(noteInput);
      set((state) => ({
        notes: [note, ...state.notes],
        isLoading: false,
      }));
      return note;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  updateNote: async (id: number, updates: NoteUpdate) => {
    try {
      set({ isLoading: true, error: null });
      const updatedNote = await dbUpdateNote(id, updates);
      if (updatedNote) {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id ? updatedNote : note
          ),
          isLoading: false,
        }));
      } else {
        set({ isLoading: false });
      }
      return updatedNote;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  deleteNote: async (id: number) => {
    try {
      set({ isLoading: true, error: null });
      await dbDeleteNote(id);
      set((state) => ({
        notes: state.notes.filter((note) => note.id !== id),
        isLoading: false,
      }));
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      throw error;
    }
  },

  getNote: (id: number) => {
    return get().notes.find((note) => note.id === id);
  },

  analyzeNote: async (title: string, content: string) => {
    try {
      const { analyzeNoteContent } = await import('../services/aiService'); const analysis = await analyzeNoteContent(title, content);
      // 返回逗号分隔的关键词字符串
      return analysis.keywords.join(', ');
    } catch (error) {
      console.error('Analyze note error:', error);
      return ''; // 分析失败返回空字符串
    }
  },

  syncNotes: async () => {
    if (!authService.isAuthenticated()) {
      return;
    }

    try {
      set({ isSyncing: true, error: null });
      const result = await syncService.fullSync();

      if (result.success) {
        await get().loadNotes();
        set({
          isSyncing: false,
          lastSyncAt: new Date(),
          error: null
        });
      } else {
        set({
          isSyncing: false,
          error: result.errors.join(', ')
        });
      }
    } catch (error) {
      set({
        isSyncing: false,
        error: (error as Error).message
      });
      throw error;
    }
  },

  getAllNotes: () => {
    return get().notes;
  },

  addNote: (note: Note) => {
    set((state) => ({
      notes: [note, ...state.notes],
    }));
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  getFilteredNotes: () => {
    const { notes, searchQuery } = get();
    if (!searchQuery.trim()) {
      return notes;
    }

    const lowerQuery = searchQuery.toLowerCase();
    return notes.filter((note) => {
      const titleMatch = note.title.toLowerCase().includes(lowerQuery);
      const contentMatch = note.content.toLowerCase().includes(lowerQuery);
      const keywordsMatch = note.keywords.toLowerCase().includes(lowerQuery);
      return titleMatch || contentMatch || keywordsMatch;
    });
  },

  getRelatedNotes: (noteId: number) => {
    const { notes } = get();
    const currentNote = notes.find(n => n.id === noteId);
    if (!currentNote) return [];

    const related: Array<{ id: number; title: string; reason: 'backlink' | 'keyword' | 'recent' }> = [];

    // Find backlinks - notes that link to this note
    notes.forEach(note => {
      if (note.id !== noteId && note.content.includes(`[[${currentNote.title}]]`)) {
        related.push({ id: note.id, title: note.title, reason: 'backlink' });
      }
    });

    // Find notes with shared keywords
    const currentKeywords = currentNote.keywords.toLowerCase().split(',').map(k => k.trim()).filter(Boolean);
    if (currentKeywords.length > 0) {
      notes.forEach(note => {
        if (note.id !== noteId && !related.find(r => r.id === note.id)) {
          const noteKeywords = note.keywords.toLowerCase().split(',').map(k => k.trim());
          const hasSharedKeyword = currentKeywords.some(k => noteKeywords.includes(k));
          if (hasSharedKeyword) {
            related.push({ id: note.id, title: note.title, reason: 'keyword' });
          }
        }
      });
    }

    // Add recent notes (max 3)
    const recentNotes = [...notes]
      .filter(n => n.id !== noteId && !related.find(r => r.id === n.id))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 3);

    recentNotes.forEach(note => {
      related.push({ id: note.id, title: note.title, reason: 'recent' });
    });

    return related.slice(0, 10); // Max 10 related notes
  },

  getStats: () => {
    const { notes } = get();
    const byKeyword: Record<string, number> = {};

    notes.forEach(note => {
      const keywords = note.keywords.split(',').map(k => k.trim()).filter(Boolean);
      keywords.forEach(keyword => {
        byKeyword[keyword] = (byKeyword[keyword] || 0) + 1;
      });
    });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentCount = notes.filter(
      note => new Date(note.createdAt) > sevenDaysAgo
    ).length;

    return {
      total: notes.length,
      byKeyword,
      recentCount,
    };
  },

  getRandomOldNote: () => {
    const { notes } = get();
    if (notes.length === 0) return null;

    // Get notes older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const oldNotes = notes.filter(
      note => new Date(note.createdAt) < sevenDaysAgo
    );

    if (oldNotes.length === 0) {
      // If no old notes, return any random note
      return notes[Math.floor(Math.random() * notes.length)];
    }

    return oldNotes[Math.floor(Math.random() * oldNotes.length)];
  },
}));
