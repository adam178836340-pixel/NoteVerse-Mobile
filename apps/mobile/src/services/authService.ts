import { apiClient, User } from './apiClient';
// import { syncService } from './syncService'; // ❌ 移除顶层导入，彻底斩断循环依赖

// 辅助函数：延迟获取 syncService
const getSyncService = () => require('./syncService').syncService;

class AuthService {
  private currentUser: User | null = null;

  async init() {
    await apiClient.init();
    this.currentUser = await apiClient.getUser();
  }

  async register(email: string, password: string): Promise<User> {
    try {
      const response = await apiClient.register(email, password);
      this.currentUser = response.user;

      // 注册成功后，立即同步本地数据到云端
      await getSyncService().syncToCloud();

      return response.user;
    } catch (error) {
      throw new Error(`Registration failed: ${error}`);
    }
  }

  async login(email: string, password: string): Promise<User> {
    try {
      const response = await apiClient.login(email, password);
      this.currentUser = response.user;

      // 登录成功后，从云端同步数据
      await getSyncService().syncFromCloud();

      return response.user;
    } catch (error) {
      throw new Error(`Login failed: ${error}`);
    }
  }

  async logout() {
    await apiClient.logout();
    this.currentUser = null;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return apiClient.isAuthenticated();
  }

  async checkHealth(): Promise<boolean> {
    try {
      const health = await apiClient.healthCheck();
      return health.status === 'ok';
    } catch (error) {
      return false;
    }
  }

  async getToken(): Promise<string | null> {
    return apiClient.getToken();
  }
}

export const authService = new AuthService();
