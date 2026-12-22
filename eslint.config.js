// @ts-check

import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['docker-volumes', '.husky', 'src/generated', 'src/db/types.ts']),
  {
    languageOptions: {
      globals: {
        process: 'writable',
        console: 'readonly',
      },
    },
  },
  eslint.configs.recommended,
  tseslint.configs.strict,
  {
    rules: {
      'no-console': [
        'warn',
        {
          allow: ['info', 'error'],
        },
      ],

      'arrow-body-style': ['error', 'as-needed'],

      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: 'ctx|args|req|res|next|^_',
        },
      ],

      // Node only strips types, it doesn't know which imports are types. Importing them with `import type`
      // makes sure they're gone at runtime.
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
    },
  },
  {
    files: ['src/**/*.error.ts', 'src/**/*.handler.ts', 'src/**/*.factory.ts', 'src/db/migrations/*.ts'],

    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  // ESLint Config last
  eslintConfigPrettier,
);
