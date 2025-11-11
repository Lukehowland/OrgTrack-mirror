/**
 * Jest Configuration
 * Configuración para testing automatizado de la API OrgTrack
 */

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/setup/jest.setup.js'],
  testTimeout: 30000,
  verbose: true,
  forceExit: true,
  maxWorkers: '50%'
};
