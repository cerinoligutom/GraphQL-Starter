import { defineConfig } from 'oxlint';

export default defineConfig({
  ignorePatterns: ['docker-volumes', '.husky', 'src/generated', 'src/db/types.ts'],

  options: {
    reportUnusedDisableDirectives: 'warn',
    typeAware: true,
  },

  categories: {
    correctness: 'error',
  },

  rules: {
    'no-console': [
      'warn',
      {
        allow: ['info', 'error'],
      },
    ],

    'arrow-body-style': ['error', 'as-needed'],

    'no-unused-vars': [
      'error',
      {
        argsIgnorePattern: 'ctx|args|req|res|next|^_',
      },
    ],

    // Node only strips types, it doesn't know which imports are types. Importing them with `import type`
    // makes sure they're gone at runtime.
    'typescript/consistent-type-imports': 'error',
    'typescript/no-import-type-side-effects': 'error',

    // Recommended by ESLint but not part of the `correctness` category
    'no-case-declarations': 'error',
    'no-empty': 'error',
    'no-fallthrough': 'error',
    'no-prototype-builtins': 'error',
    'no-regex-spaces': 'error',
    'preserve-caught-error': 'error',

    // Same for the strict config of typescript-eslint
    'no-array-constructor': 'error',
    'no-useless-constructor': 'error',
    'no-var': 'error',
    'prefer-const': 'error',
    'prefer-rest-params': 'error',
    'prefer-spread': 'error',
    'typescript/ban-ts-comment': [
      'error',
      {
        minimumDescriptionLength: 10,
      },
    ],
    'typescript/no-dynamic-delete': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-extraneous-class': 'error',
    'typescript/no-invalid-void-type': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-nullish-coalescing': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/prefer-literal-enum-member': 'error',
    'typescript/unified-signatures': 'error',

    // These need type information, see `typeAware` above. The ones in the `correctness` category
    // are already on, e.g. `typescript/no-floating-promises`.
    'typescript/no-deprecated': 'warn',
    'typescript/no-misused-promises': 'error',
    'typescript/only-throw-error': 'error',
    'typescript/prefer-promise-reject-errors': 'error',
    'typescript/return-await': ['error', 'error-handling-correctness-only'],
  },

  overrides: [
    {
      files: ['src/**/*.error.ts', 'src/**/*.handler.ts', 'src/**/*.factory.ts', 'src/db/migrations/*.ts'],

      rules: {
        'typescript/no-explicit-any': 'off',
      },
    },
  ],
});
