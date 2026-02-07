import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = __DEV__
  ? 'https://bacon-accompanying-scoring-kijiji.trycloudflare.com'
  : 'https://api.noteverse.com'; // 生产环境 API 地址

const TOKEN_KEY = '@noteverse_auth_token';
const USER_KEY = '@noteverse_user';

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  keywords?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ApiError {
  error: string;
  details?: any;
}

class ApiClient {
  private token: string | null = null;
  public readonly baseURL = API_BASE_URL;

  async init() {
    // 从本地存储加载 token
    this.token = await AsyncStorage.getItem(TOKEN_KEY);
  }

  async setToken(token: string) {
    this.token = token;
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }

  async clearToken() {
    this.token = null;
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  }

  async getUser(): Promise<User | null> {
    const userJson = await AsyncStorage.getItem(USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  }

  async setUser(user: User) {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  // 认证 API
  async register(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    await this.setToken(response.token);
    await this.setUser(response.user);

    return response;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    await this.setToken(response.token);
    await this.setUser(response.user);

    return response;
  }

  async logout() {
    await this.clearToken();
  }

  // 笔记 API
  async getNotes(): Promise<Note[]> {
    return this.request<Note[]>('/notes');
  }

  async getNote(id: string): Promise<Note> {
    return this.request<Note>(`/notes/${id}`);
  }

  async createNote(note: {
    title: string;
    content: string;
    keywords?: string[];
  }): Promise<Note> {
    return this.request<Note>('/notes', {
      method: 'POST',
      body: JSON.stringify({
        ...note,
        keywords: note.keywords ? JSON.stringify(note.keywords) : undefined,
      }),
    });
  }

  async updateNote(
    id: string,
    note: {
      title?: string;
      content?: string;
      keywords?: string[];
    }
  ): Promise<Note> {
    return this.request<Note>(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...note,
        keywords: note.keywords ? JSON.stringify(note.keywords) : undefined,
      }),
    });
  }

  async deleteNote(id: string): Promise<{ message: string }> {
    return this.request(`/notes/${id}`, {
      method: 'DELETE',
    });
  }

  async syncNotes(localNotes: Note[]): Promise<Note[]> {
    return this.request<Note[]>('/notes/sync', {
      method: 'POST',
      body: JSON.stringify({ notes: localNotes }),
    });
  }

  // Graph API
  async getGraph(): Promise<{ nodes: any[]; edges: any[] }> {
    return this.request('/graph');
  }

  async saveLayout(nodes: { id: string; x: number; y: number }[]): Promise<{ message: string }> {
    return this.request('/graph/layout', {
      method: 'POST',
      body: JSON.stringify({ nodes }),
    });
  }

  async autoLink(): Promise<{ message: string; linksCreated: number }> {
    return this.request('/graph/auto-link', {
      method: 'POST',
    });
  }

  // 健康检查
  async healthCheck(): Promise<{ status: string; message: string; timestamp: string }> {
    return this.request('/health');
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }
}

export const apiClient = new ApiClient();
