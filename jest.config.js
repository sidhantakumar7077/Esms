module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: { '\.ttf$': '<rootDir>/__mocks__/fileMock.js' },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|@react-native-vector-icons|@react-native-async-storage|@react-native-documents|react-native-image-picker|react-native-screens|react-native-svg|react-native-linear-gradient|react-native-safe-area-context)/)',
  ],
};
