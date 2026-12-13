module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/pages/**/*.test.jsx'],
  moduleNameMapper: { '\\.css$': '<rootDir>/tests/styleMock.cjs' },
  setupFilesAfterEnv: ['<rootDir>/tests/jest.setup.js']
};
