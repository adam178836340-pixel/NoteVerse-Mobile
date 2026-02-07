import { useNoteStore } from '../noteStore';
import * as database from '../../utils/database';
import * as aiService from '../../services/aiService';

// Mock dependencies
jest.mock('../../utils/database');
jest.mock('../../services/aiService');
jest.mock('../../services/authService', () => ({
  authService: {
    isAuthenticated: jest.fn().mockReturnValue(true),
  },
}));
jest.mock('../../services/syncService', () => ({
  syncService: {
    fullSync: jest.fn().mockResolvedValue({ success: true, errors: [] }),
  },
}));

const mockDatabase = database as jest.Mocked<typeof database>;
const mockAiService = aiService as jest.Mocked<typeof aiService>;

describe('Note Store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset store state
    useNoteStore.setState({
      notes: [],
      isLoading: false,
      error: null,
      initialized: false,
      isSyncing: false,
      lastSyncAt: null,
      searchQuery: '',
    });
  });

  describe('initialize', () => {
    it('should initialize store successfully', async () => {
      mockDatabase.initDatabase.mockResolvedValue();
      mockDatabase.getNotes.mockResolvedValue([]);

      await useNoteStore.getState().initialize();

      expect(mockDatabase.initDatabase).toHaveBeenCalled();
      expect(mockDatabase.getNotes).toHaveBeenCalled();
      expect(useNoteStore.getState().initialized).toBe(true);
      expect(useNoteStore.getState().isLoading).toBe(false);
    });

    it('should not reinitialize if already initialized', async () => {
      mockDatabase.initDatabase.mockResolvedValue();
      mockDatabase.getNotes.mockResolvedValue([]);

      // First init
      await useNoteStore.getState().initialize();
      const firstCallCount = mockDatabase.initDatabase.mock.calls.length;

      // Second init
      await useNoteStore.getState().initialize();

      expect(mockDatabase.initDatabase.mock.calls.length).toBe(firstCallCount);
    });

    it('should handle initialization error', async () => {
      const error = new Error('Init failed');
      mockDatabase.initDatabase.mockRejectedValue(error);

      try {
        await useNoteStore.getState().initialize();
      } catch (e) {
        // Expected error
      }

      expect(useNoteStore.getState().error).toBe('Init failed');
      expect(useNoteStore.getState().isLoading).toBe(false);
      expect(useNoteStore.getState().initialized).toBe(false);
    });
  });

  describe('loadNotes', () => {
    it('should load notes successfully', async () => {
      const mockNotes = [
        {
          id: 1,
          title: 'Note 1',
          content: 'Content 1',
          keywords: 'key1',
          createdAt: '2024-01-01',
          updatedAt: '2024-01-01',
        },
        {
          id: 2,
          title: 'Note 2',
          content: 'Content 2',
          keywords: 'key2',
          createdAt: '2024-01-02',
          updatedAt: '2024-01-02',
        },
      ];

      mockDatabase.getNotes.mockResolvedValue(mockNotes as any);

      await useNoteStore.getState().loadNotes();

      expect(useNoteStore.getState().notes).toEqual(mockNotes);
      expect(useNoteStore.getState().isLoading).toBe(false);
      expect(useNoteStore.getState().error).toBeNull();
    });

    it('should handle load error', async () => {
      const error = new Error('Load failed');
      mockDatabase.getNotes.mockRejectedValue(error);

      try {
        await useNoteStore.getState().loadNotes();
      } catch (e) {
        // Expected error
      }

      expect(useNoteStore.getState().error).toBe('Load failed');
      expect(useNoteStore.getState().isLoading).toBe(false);
    });
  });

  describe('createNote', () => {
    it('should create note successfully', async () => {
      const noteInput = {
        title: 'New Note',
        content: 'New Content',
        keywords: 'new',
      };

      const createdNote = {
        id: 1,
        ...noteInput,
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
      };

      mockDatabase.createNote.mockResolvedValue(createdNote as any);

      await useNoteStore.getState().createNote(noteInput);

      const notes = useNoteStore.getState().notes;
      expect(notes).toContainEqual(createdNote);
      expect(notes[0]).toEqual(createdNote);
      expect(useNoteStore.getState().isLoading).toBe(false);
      expect(useNoteStore.getState().error).toBeNull();
    });

    it('should handle create error', async () => {
      const error = new Error('Create failed');
      mockDatabase.createNote.mockRejectedValue(error);

      try {
        await useNoteStore.getState().createNote({
          title: 'Test',
          content: 'Test',
          keywords: 'test',
        });
      } catch (e) {
        // Expected error
      }

      expect(useNoteStore.getState().error).toBe('Create failed');
      expect(useNoteStore.getState().isLoading).toBe(false);
    });
  });

  describe('updateNote', () => {
    it('should update note successfully', async () => {
      const existingNote = {
        id: 1,
        title: 'Old Title',
        content: 'Old Content',
        keywords: 'old',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
      };

      const updatedNote = {
        ...existingNote,
        title: 'New Title',
        updatedAt: '2024-01-02',
      };

      mockDatabase.updateNote.mockResolvedValue(updatedNote as any);

      // Set initial state
      useNoteStore.setState({ notes: [existingNote as any] });

      await useNoteStore.getState().updateNote(1, { title: 'New Title' });

      expect(useNoteStore.getState().notes[0]).toEqual(updatedNote);
      expect(useNoteStore.getState().isLoading).toBe(false);
      expect(useNoteStore.getState().error).toBeNull();
    });

    it('should handle null return from update', async () => {
      mockDatabase.updateNote.mockResolvedValue(null);

      await useNoteStore.getState().updateNote(999, { title: 'Test' });

      expect(useNoteStore.getState().isLoading).toBe(false);
    });

    it('should handle update error', async () => {
      const error = new Error('Update failed');
      mockDatabase.updateNote.mockRejectedValue(error);

      try {
        await useNoteStore.getState().updateNote(1, { title: 'Test' });
      } catch (e) {
        // Expected error
      }

      expect(useNoteStore.getState().error).toBe('Update failed');
      expect(useNoteStore.getState().isLoading).toBe(false);
    });
  });

  describe('deleteNote', () => {
    it('should delete note successfully', async () => {
      const note1 = {
        id: 1,
        title: 'Note 1',
        content: 'Content 1',
        keywords: 'key1',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
      };

      const note2 = {
        id: 2,
        title: 'Note 2',
        content: 'Content 2',
        keywords: 'key2',
        createdAt: '2024-01-02',
        updatedAt: '2024-01-02',
      };

      mockDatabase.deleteNote.mockResolvedValue();

      // Set initial state
      useNoteStore.setState({ notes: [note1 as any, note2 as any] });

      await useNoteStore.getState().deleteNote(1);

      expect(useNoteStore.getState().notes).toEqual([note2]);
      expect(useNoteStore.getState().notes.length).toBe(1);
      expect(useNoteStore.getState().isLoading).toBe(false);
      expect(useNoteStore.getState().error).toBeNull();
    });

    it('should handle delete error', async () => {
      const error = new Error('Delete failed');
      mockDatabase.deleteNote.mockRejectedValue(error);

      try {
        await useNoteStore.getState().deleteNote(1);
      } catch (e) {
        // Expected error
      }

      expect(useNoteStore.getState().error).toBe('Delete failed');
      expect(useNoteStore.getState().isLoading).toBe(false);
    });
  });

  describe('getNote', () => {
    it('should get note by id', () => {
      const note1 = {
        id: 1,
        title: 'Note 1',
        content: 'Content 1',
        keywords: 'key1',
        createdAt: '2024-01-01',
        updatedAt: '2024-01-01',
      };

      const note2 = {
        id: 2,
        title: 'Note 2',
        content: 'Content 2',
        keywords: 'key2',
        createdAt: '2024-01-02',
        updatedAt: '2024-01-02',
      };

      useNoteStore.setState({ notes: [note1 as any, note2 as any] });

      const found = useNoteStore.getState().getNote(1);
      expect(found).toEqual(note1);
    });

    it('should return undefined for non-existent note', () => {
      const found = useNoteStore.getState().getNote(999);
      expect(found).toBeUndefined();
    });
  });

  describe('analyzeNote', () => {
    it('should analyze note and return keywords', async () => {
      mockAiService.analyzeNoteContent.mockResolvedValue({
        keywords: ['keyword1', 'keyword2', 'keyword3'],
        summary: 'Test summary',
      });

      const keywords = await useNoteStore.getState().analyzeNote('Test Title', 'Test Content');

      expect(mockAiService.analyzeNoteContent).toHaveBeenCalledWith('Test Title', 'Test Content');
      expect(keywords).toBe('keyword1, keyword2, keyword3');
    });

    it('should return empty string on analysis error', async () => {
      const error = new Error('Analysis failed');
      mockAiService.analyzeNoteContent.mockRejectedValue(error);

      const keywords = await useNoteStore.getState().analyzeNote('Test', 'Test');

      expect(keywords).toBe('');
    });
  });
});
