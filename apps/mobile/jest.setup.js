// Jest setup file
require('@testing-library/jest-native/extend-expect');

// Mock Expo modules
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock('expo/src/winter/installGlobal', () => ({}));
jest.mock('expo/src/winter/runtime.native', () => ({}));

// Mock @react-three/fiber
jest.mock('@react-three/fiber', () => ({
  Canvas: 'Canvas',
  useFrame: jest.fn(),
  useThree: jest.fn(),
}));

// Mock three
jest.mock('three', () => ({
  Vector3: jest.fn(),
  BufferGeometry: jest.fn(),
  LineBasicMaterial: jest.fn(),
  Line: jest.fn(),
  DoubleSide: 2,
  BackSide: 1,
  Mesh: jest.fn(),
}));

// Suppress console warnings during tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
  log: jest.fn(),
};
