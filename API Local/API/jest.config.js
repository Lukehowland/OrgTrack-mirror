/**
 * Jest Configuration
 * Configuración para testing automatizado de la API OrgTrack
 */

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  testTimeout: 10000,
  verbose: true,
  forceExit: true,
  maxWorkers: '50%'
};
