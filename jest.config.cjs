module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.test.jsx', '<rootDir>/tests/**/*.test.js'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/tests/styleMock.cjs',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/jest.setup.js'],
};
