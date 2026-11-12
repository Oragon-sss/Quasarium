/**
 * Quasarium ESLint configuration.
 *
 * Two rules here are not style preferences but project invariants, and they are
 * errors on purpose:
 *
 *  1. No setState inside the frame loop (docs/07-performance.md).
 *     This is the single most common cause of catastrophic frame drops in R3F.
 *
 *  2. Layer boundaries (docs/04-architecture.md).
 *     core/ and data/ must not depend on visual/ or components/. Two agents work
 *     in parallel here; a boundary that is only written down in prose gets crossed.
 */
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  plugins: ['@typescript-eslint', 'react-hooks'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  // Raw third-party JS is archived evidence, never application code. Importers remain linted.
  ignorePatterns: ['dist', 'build', 'coverage', 'node_modules', 'backups', 'restores', 'outputs/**', 'data/raw-snapshots/**', '*.cjs'],

  rules: {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',

    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],

    'no-restricted-syntax': [
      'error',
      {
        selector: "CallExpression[callee.name='useFrame'] CallExpression[callee.name=/^set[A-Z]/]",
        message:
          'No setState inside useFrame. Fast-changing values belong in useRef or a zustand store with a direct subscription. See docs/07-performance.md.',
      },
      {
        selector: "CallExpression[callee.name='useFrame'] NewExpression[callee.name=/Material$|Geometry$/]",
        message:
          'Do not create materials or geometry inside the frame loop. Create once, reuse, and give it a path to dispose(). See docs/04-architecture.md.',
      },
    ],

    eqeqeq: ['error', 'always', { null: 'ignore' }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
  },

  overrides: [
    {
      files: ['src/core/**/*.ts', 'src/core/**/*.tsx'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['@visual/*', '@components/*', '../visual/*', '../components/*'],
                message:
                  'core/ owns the engine and must not depend on presentation. Dependencies point downward only. See docs/04-architecture.md.',
              },
            ],
          },
        ],
      },
    },
    {
      files: ['src/data/**/*.ts'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['@visual/*', '@components/*', '@core/*', 'three', 'three/*'],
                message:
                  'data/ holds scientific data and must know nothing about rendering. See docs/04-architecture.md.',
              },
            ],
          },
        ],
      },
    },
    {
      // Tests, build scripts and ingestion tools are command-line programs:
      // printing to the console is their interface, not a stray debug statement.
      files: ['src/tests/**/*.ts', 'src/tests/**/*.tsx', 'scripts/**/*.ts', 'scripts/heap-soak.mjs', 'scripts/heap-native-soak.mjs', 'scripts/heap-diff.mjs', 'scripts/heap-diff.test.mjs', 'scripts/p0-stability.mjs', 'scripts/e2-structures-qa.mjs', 'scripts/e3-dwarfs-qa.mjs', 'src/data/ingestion/**/*.ts'],
      rules: {
        'no-console': 'off',
        '@typescript-eslint/no-explicit-any': 'warn',
      },
    },
    { files: ['scripts/e4-small-bodies-qa.mjs', 'scripts/e5a-four-moons-qa.mjs', 'scripts/e5b-catalogue-qa.mjs'], rules: { 'no-console': 'off' } },
  ],
};
