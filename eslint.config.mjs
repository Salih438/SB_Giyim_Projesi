import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettierConfig from 'eslint-config-prettier';

/**
 * ESLint config for SB_Giyim_Projesi.
 * - next/core-web-vitals: Next.js + React rules
 * - next/typescript: TypeScript-specific rules
 * - eslint-config-prettier: disables all formatting rules that conflict with Prettier
 */
const eslintConfig = defineConfig([
  // Global ignores — processed before all other configs
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'node_modules/**',
    'playwright-report/**',
    'playwright.config.ts',
    'vitest.config.ts',
    'tests/**',
    'public/**',
    'prisma/**',
    'docs/**',
    '*.md',
  ]),
  ...nextVitals,
  ...nextTs,
  // Disable ESLint formatting rules so Prettier owns formatting.
  // Must be last so it overrides previous configs.
  prettierConfig,
]);

export default eslintConfig;
