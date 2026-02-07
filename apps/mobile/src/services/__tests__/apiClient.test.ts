import { apiClient, User, AuthResponse } from '../apiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: jest.fn(() => Promise.resolve()),
    getItem: jest.fn(() => Promise.resolve(null)),
    removeItem: jest.fn(() => Promise.resolve()),
    clear: jest.fn(() => Promise.resolve()),
  },
}));

// Mock global fetch
global.fetch = jest.fn() as jest.Mock;

describe('ApiClient', () => {
  const mockUser: User = {
    id: '1',
    email: 'test@example.com',
    createdAt: '2024-01-01',
  };

  const mockToken = 'mock-token';

  const mockAuthResponse: AuthResponse = {
    message: 'Success',
    token: mockToken,
    user: mockUser,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    apiClient.clearToken();
    (global.fetch as jest.Mock).mockClear();
  });

  describe('init', () => {
    it('should initialize with token from storage', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(mockToken);

      await apiClient.init();

      expect(AsyncStorage.getItem).toHaveBeenCalledWith('@noteverse_auth_token');
      expect(apiClient.getToken()).toBe(mockToken);
    });

    it('should initialize without token if storage is empty', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      await apiClient.init();

      expect(apiClient.getToken()).toBeNull();
    });
  });

  describe('Authentication', () => {
    it('should register successfully', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockAuthResponse),
      });

      const response = await apiClient.register('test@example.com', 'password');

      expect(response).toEqual(mockAuthResponse);
      expect(apiClient.getToken()).toBe(mockToken);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@noteverse_auth_token', mockToken);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@noteverse_user', JSON.stringify(mockUser));
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/auth/register'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'test@example.com', password: 'password' }),
        })
      );
    });

    it('should login successfully', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockAuthResponse),
      });

      const response = await apiClient.login('test@example.com', 'password');

      expect(response).toEqual(mockAuthResponse);
      expect(apiClient.getToken()).toBe(mockToken);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@noteverse_auth_token', mockToken);
    });

    it('should handle login failure', async () => {
      const errorResponse = { error: 'Invalid credentials' };
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiClient.login('test@example.com', 'wrong')).rejects.toThrow('Invalid credentials');
    });

    it('should logout successfully', async () => {
      await apiClient.setToken(mockToken);
      await apiClient.logout();

      expect(apiClient.getToken()).toBeNull();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@noteverse_auth_token');
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@noteverse_user');
    });
  });

  describe('Note Operations', () => {
    beforeEach(async () => {
      await apiClient.setToken(mockToken);
    });

    it('should get notes', async () => {
      const mockNotes = [{ id: '1', title: 'Note 1', content: 'Content' }];
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockNotes),
      });

      const notes = await apiClient.getNotes();

      expect(notes).toEqual(mockNotes);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes'),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockToken}`,
          }),
        })
      );
    });

    it('should create note', async () => {
      const newNote = { title: 'New Note', content: 'Content', keywords: ['k1'] };
      const createdNote = { id: '1', ...newNote, userId: 'u1', createdAt: 'date', updatedAt: 'date' };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(createdNote),
      });

      const result = await apiClient.createNote(newNote);

      expect(result).toEqual(createdNote);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('New Note'),
        })
      );
    });

    it('should get single note', async () => {
      const mockNote = { id: '1', title: 'Note 1', content: 'Content' };
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockNote),
      });

      const note = await apiClient.getNote('1');

      expect(note).toEqual(mockNote);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes/1'),
        expect.anything()
      );
    });

    it('should update note', async () => {
      const updateData = { title: 'Updated Title' };
      const updatedNote = { id: '1', title: 'Updated Title', content: 'Content' };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(updatedNote),
      });

      const result = await apiClient.updateNote('1', updateData);

      expect(result).toEqual(updatedNote);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes/1'),
        expect.objectContaining({
          method: 'PUT',
          body: expect.stringContaining('Updated Title'),
        })
      );
    });

    it('should delete note', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ message: 'Deleted' }),
      });

      const result = await apiClient.deleteNote('1');

      expect(result).toEqual({ message: 'Deleted' });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes/1'),
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });

    it('should sync notes', async () => {
      const localNotes = [{ id: '1', title: 'Local', content: 'Content', userId: 'u1', createdAt: 'd', updatedAt: 'd' }];
      const syncedNotes = [localNotes[0]];

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(syncedNotes),
      });

      const result = await apiClient.syncNotes(localNotes);

      expect(result).toEqual(syncedNotes);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/notes/sync'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Local'),
        })
      );
    });
  });

  describe('Graph Operations', () => {
    beforeEach(async () => {
      await apiClient.setToken(mockToken);
    });

    it('should get graph data', async () => {
      const mockGraph = { nodes: [], edges: [] };
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockGraph),
      });

      const result = await apiClient.getGraph();
      expect(result).toEqual(mockGraph);
    });

    it('should save layout', async () => {
      const nodes = [{ id: '1', x: 10, y: 10 }];
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ message: 'Saved' }),
      });

      await apiClient.saveLayout(nodes);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/graph/layout'),
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"x":10'),
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should throw default error if api returns generic error', async () => {
       (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({}),
      });

      await expect(apiClient.getNotes()).rejects.toThrow('API request failed');
    });

    it('should throw specific error message from API', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ error: 'Custom API Error' }),
      });

      await expect(apiClient.getNotes()).rejects.toThrow('Custom API Error');
    });

    it('should handle network errors (fetch throws)', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network request failed'));
      await expect(apiClient.getNotes()).rejects.toThrow('Network request failed');
    });

    it('should handle 401 Unauthorized errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: 'Unauthorized' }),
      });

      await expect(apiClient.getNotes()).rejects.toThrow('Unauthorized');
    });

    it('should handle 500 Server errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Internal Server Error' }),
      });

      await expect(apiClient.getNotes()).rejects.toThrow('Internal Server Error');
    });

    it('should handle non-JSON error responses (e.g. 502 Bad Gateway)', async () => {
      // Simulate a response that fails to parse as JSON
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 502,
        json: () => Promise.reject(new SyntaxError('Unexpected token < in JSON at position 0')),
      });

      // It should throw the parsing error
      await expect(apiClient.getNotes()).rejects.toThrow(SyntaxError);
    });
  });
});
