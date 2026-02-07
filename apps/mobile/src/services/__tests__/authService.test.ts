import { authService } from '../authService';
import { apiClient } from '../apiClient';

// Mock apiClient
jest.mock('../apiClient', () => ({
  apiClient: {
    init: jest.fn(),
    getUser: jest.fn(),
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    isAuthenticated: jest.fn(),
    healthCheck: jest.fn(),
    getToken: jest.fn(),
  },
}));

// Mock syncService with its recursive requirement
const mockSyncService = {
  syncToCloud: jest.fn(),
  syncFromCloud: jest.fn(),
};

jest.mock('../syncService', () => ({
  syncService: mockSyncService,
}));

describe('AuthService', () => {
  const mockUser = {
    id: '1',
    email: 'test@example.com',
    createdAt: '2024-01-01',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset private currentUser if possible, but since it's a singleton instance we might need to rely on public methods or just assume isolation via mocks
    // We can simulate state by what getCurrentUser returns if we can't reset it easily without exposing private props.
    // However, authService stores state in `this.currentUser`. We can control it via the flow.
  });

  describe('init', () => {
    it('should initialize api client and load user', async () => {
      (apiClient.getUser as jest.Mock).mockResolvedValue(mockUser);

      await authService.init();

      expect(apiClient.init).toHaveBeenCalled();
      expect(apiClient.getUser).toHaveBeenCalled();
      expect(authService.getCurrentUser()).toEqual(mockUser);
    });
  });

  describe('register', () => {
    it('should register user and sync to cloud', async () => {
      const mockAuthResponse = { user: mockUser, token: 'token' };
      (apiClient.register as jest.Mock).mockResolvedValue(mockAuthResponse);
      (mockSyncService.syncToCloud as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.register('test@example.com', 'password');

      expect(apiClient.register).toHaveBeenCalledWith('test@example.com', 'password');
      expect(user).toEqual(mockUser);
      expect(authService.getCurrentUser()).toEqual(mockUser);
      expect(mockSyncService.syncToCloud).toHaveBeenCalled();
    });

    it('should throw error on registration failure', async () => {
      (apiClient.register as jest.Mock).mockRejectedValue('API Error');

      await expect(authService.register('test@example.com', 'password'))
        .rejects.toThrow('Registration failed: API Error');
    });

    it('should propagate detailed error objects', async () => {
      (apiClient.register as jest.Mock).mockRejectedValue(new Error('Email already exists'));

      // The authService wraps the error, so we expect the stringified error message
      await expect(authService.register('test@example.com', 'password'))
        .rejects.toThrow('Registration failed: Error: Email already exists');
    });

    it('should fail registration if post-registration sync fails', async () => {
      const mockAuthResponse = { user: mockUser, token: 'token' };
      (apiClient.register as jest.Mock).mockResolvedValue(mockAuthResponse);
      (mockSyncService.syncToCloud as jest.Mock).mockRejectedValue(new Error('Network Sync Error'));

      await expect(authService.register('test@example.com', 'password'))
        .rejects.toThrow('Registration failed: Error: Network Sync Error');
    });
  });

  describe('login', () => {
    it('should login user and sync from cloud', async () => {
      const mockAuthResponse = { user: mockUser, token: 'token' };
      (apiClient.login as jest.Mock).mockResolvedValue(mockAuthResponse);
      (mockSyncService.syncFromCloud as jest.Mock).mockResolvedValue(undefined);

      const user = await authService.login('test@example.com', 'password');

      expect(apiClient.login).toHaveBeenCalledWith('test@example.com', 'password');
      expect(user).toEqual(mockUser);
      expect(authService.getCurrentUser()).toEqual(mockUser);
      expect(mockSyncService.syncFromCloud).toHaveBeenCalled();
    });

    it('should throw error on login failure', async () => {
      (apiClient.login as jest.Mock).mockRejectedValue('Invalid credentials');

      await expect(authService.login('test@example.com', 'password'))
        .rejects.toThrow('Login failed: Invalid credentials');
    });

    it('should fail login if post-login sync fails', async () => {
      const mockAuthResponse = { user: mockUser, token: 'token' };
      (apiClient.login as jest.Mock).mockResolvedValue(mockAuthResponse);
      (mockSyncService.syncFromCloud as jest.Mock).mockRejectedValue(new Error('Sync Error'));

      await expect(authService.login('test@example.com', 'password'))
        .rejects.toThrow('Login failed: Error: Sync Error');
    });
  });

  describe('logout', () => {
    it('should logout and clear current user', async () => {
      await authService.logout();

      expect(apiClient.logout).toHaveBeenCalled();
      expect(authService.getCurrentUser()).toBeNull();
    });
  });

  describe('utility methods', () => {
    it('should check authentication status', () => {
      (apiClient.isAuthenticated as jest.Mock).mockReturnValue(true);
      expect(authService.isAuthenticated()).toBe(true);

      (apiClient.isAuthenticated as jest.Mock).mockReturnValue(false);
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should get token', async () => {
      (apiClient.getToken as jest.Mock).mockReturnValue('token');
      expect(await authService.getToken()).toBe('token');
    });

    it('should check health status', async () => {
      (apiClient.healthCheck as jest.Mock).mockResolvedValue({ status: 'ok' });
      expect(await authService.checkHealth()).toBe(true);
    });

    it('should return false on health check failure', async () => {
      (apiClient.healthCheck as jest.Mock).mockRejectedValue(new Error('Network error'));
      expect(await authService.checkHealth()).toBe(false);
    });
  });
});
