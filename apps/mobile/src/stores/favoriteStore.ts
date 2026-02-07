import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FAVORITES_STORAGE_KEY = '@noteverse_favorites';
const PINNED_STORAGE_KEY = '@noteverse_pinned';

interface FavoriteStore {
  favorites: Set<number>;
  pinned: Set<number>;
  isLoading: boolean;

  toggleFavorite: (noteId: number) => Promise<void>;
  togglePin: (noteId: number) => Promise<void>;
  isFavorite: (noteId: number) => boolean;
  isPinned: (noteId: number) => boolean;
  loadFavorites: () => Promise<void>;
}

export const useFavoriteStore = create<FavoriteStore>((set, get) => ({
  favorites: new Set(),
  pinned: new Set(),
  isLoading: true,

  toggleFavorite: async (noteId: number) => {
    const newFavorites = new Set(get().favorites);
    if (newFavorites.has(noteId)) {
      newFavorites.delete(noteId);
    } else {
      newFavorites.add(noteId);
    }

    try {
      await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...newFavorites]));
      set({ favorites: newFavorites });
    } catch (error) {
      console.error('Failed to save favorites:', error);
    }
  },

  togglePin: async (noteId: number) => {
    const newPinned = new Set(get().pinned);
    if (newPinned.has(noteId)) {
      newPinned.delete(noteId);
    } else {
      newPinned.add(noteId);
    }

    try {
      await AsyncStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify([...newPinned]));
      set({ pinned: newPinned });
    } catch (error) {
      console.error('Failed to save pinned notes:', error);
    }
  },

  isFavorite: (noteId: number) => get().favorites.has(noteId),
  isPinned: (noteId: number) => get().pinned.has(noteId),

  loadFavorites: async () => {
    try {
      const [favoritesData, pinnedData] = await Promise.all([
        AsyncStorage.getItem(FAVORITES_STORAGE_KEY),
        AsyncStorage.getItem(PINNED_STORAGE_KEY),
      ]);

      const favorites = new Set<number>(favoritesData ? JSON.parse(favoritesData) : []);
      const pinned = new Set<number>(pinnedData ? JSON.parse(pinnedData) : []);

      set({ favorites, pinned, isLoading: false });
    } catch (error) {
      console.error('Failed to load favorites:', error);
      set({ isLoading: false });
    }
  },
}));
