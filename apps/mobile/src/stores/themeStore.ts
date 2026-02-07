import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ColorScheme, getThemeColors, getThemeShadows } from '../theme/colors';

const THEME_STORAGE_KEY = '@noteverse_theme';

interface ThemeStore {
  colorScheme: ColorScheme;
  colors: ReturnType<typeof getThemeColors>;
  shadows: ReturnType<typeof getThemeShadows>;
  isLoading: boolean;

  toggleTheme: () => Promise<void>;
  setTheme: (scheme: ColorScheme) => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  colorScheme: 'light',
  colors: getThemeColors('light'),
  shadows: getThemeShadows('light'),
  isLoading: true,

  toggleTheme: async () => {
    const newScheme: ColorScheme = get().colorScheme === 'light' ? 'dark' : 'light';
    await get().setTheme(newScheme);
  },

  setTheme: async (scheme: ColorScheme) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, scheme);
      set({
        colorScheme: scheme,
        colors: getThemeColors(scheme),
        shadows: getThemeShadows(scheme),
      });
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  },

  loadTheme: async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      const scheme = (savedTheme as ColorScheme) || 'light';
      set({
        colorScheme: scheme,
        colors: getThemeColors(scheme),
        shadows: getThemeShadows(scheme),
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to load theme:', error);
      set({ isLoading: false });
    }
  },
}));
