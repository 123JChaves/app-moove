/**
 * Testes de unidade do app dos motoristas (regras puras das telas, datas e textos).
 * @type {import('jest').Config}
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { tsconfig: { strict: true, esModuleInterop: true, module: 'commonjs', target: 'es2020', types: ['jest', 'node'] }, diagnostics: { ignoreCodes: [151001] } }] },
  moduleFileExtensions: ['ts', 'js', 'json'],
};
