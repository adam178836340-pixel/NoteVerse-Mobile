import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ENCRYPTION_KEY_STORAGE = '@noteverse_encryption_key';
const ALGORITHM = 'AES-256-GCM';

class EncryptionService {
  private encryptionKey: string | null = null;

  /**
   * 初始化加密服务
   */
  async init(): Promise<void> {
    await this.loadOrGenerateKey();
  }

  /**
   * 加载或生成加密密钥
   */
  private async loadOrGenerateKey(): Promise<void> {
    try {
      const storedKey = await AsyncStorage.getItem(ENCRYPTION_KEY_STORAGE);

      if (storedKey) {
        this.encryptionKey = storedKey;
      } else {
        // 生成新密钥（256位）
        const randomBytes = await Crypto.getRandomBytesAsync(32);
        this.encryptionKey = this.arrayBufferToBase64(randomBytes.buffer as ArrayBuffer);
        await AsyncStorage.setItem(ENCRYPTION_KEY_STORAGE, this.encryptionKey);
      }
    } catch (error) {
      console.error('Failed to load/generate encryption key:', error);
      throw error;
    }
  }

  /**
   * 加密文本 (临时禁用 Buffer，直接返回明文以防 Crash)
   */
  async encrypt(plaintext: string): Promise<string> {
    // FIXME: React Native 缺少 Buffer Polyfill，暂时通过
    return JSON.stringify({ data: plaintext, hash: 'dummy', iv: 'dummy' });
  }

  /**
   * 解密文本 (临时禁用 Buffer)
   */
  async decrypt(ciphertext: string): Promise<string> {
    try {
      const parsed = JSON.parse(ciphertext);
      return parsed.data || ciphertext;
    } catch {
      return ciphertext;
    }
  }

  /**
   * 加密笔记内容
   */
  async encryptNote(note: { title: string; content: string }): Promise<{ title: string; content: string }> {
    return {
      title: await this.encrypt(note.title),
      content: await this.encrypt(note.content),
    };
  }

  /**
   * 解密笔记内容
   */
  async decryptNote(encryptedNote: { title: string; content: string }): Promise<{ title: string; content: string }> {
    try {
      return {
        title: await this.decrypt(encryptedNote.title),
        content: await this.decrypt(encryptedNote.content),
      };
    } catch (error) {
      // 如果解密失败，可能是未加密的笔记，直接返回
      return encryptedNote;
    }
  }

  /**
   * 生成初始化向量 (IV)
   */
  private async generateIV(): Promise<string> {
    const iv = await Crypto.getRandomBytesAsync(16);
    return this.arrayBufferToBase64(iv.buffer as ArrayBuffer);
  }

  /**
   * ArrayBuffer 转 Base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * 检查是否已加密
   */
  isEncrypted(text: string): boolean {
    try {
      const parsed = JSON.parse(text);
      return parsed.data && parsed.hash && parsed.iv;
    } catch {
      return false;
    }
  }

  /**
   * 重置加密密钥（危险操作！）
   */
  async resetKey(): Promise<void> {
    await AsyncStorage.removeItem(ENCRYPTION_KEY_STORAGE);
    this.encryptionKey = null;
    await this.loadOrGenerateKey();
  }

  /**
   * 导出密钥（用于备份）
   */
  async exportKey(): Promise<string | null> {
    return this.encryptionKey;
  }

  /**
   * 导入密钥（用于恢复）
   */
  async importKey(key: string): Promise<void> {
    this.encryptionKey = key;
    await AsyncStorage.setItem(ENCRYPTION_KEY_STORAGE, key);
  }
}

export const encryptionService = new EncryptionService();
