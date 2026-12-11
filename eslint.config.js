import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'docs/**',
      'tools/**',
      'coverage/**',
      '.ai-runs/**',
      '**/*.gen.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ['apps/web/**/*.{ts,vue}'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    // 除数据库层、repository、测试与脚本外，禁止直接 import pg。
    files: ['**/*.{ts,mts,cts}'],
    ignores: [
      'apps/api/src/db/**',
      'apps/api/src/**/*.repository.ts',
      'apps/api/test/**',
      'apps/api/scripts/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'pg',
              message: '仅允许在 apps/api/src/db、repository、测试与脚本中直接使用 pg。',
            },
          ],
        },
      ],
    },
  },
  {
    // 页面与组件不得直接发起 HTTP，统一经 src/api/client.ts。
    files: ['apps/web/src/views/**/*.{ts,vue}', 'apps/web/src/components/**/*.{ts,vue}'],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: '请通过 src/api/client.ts 发起请求，不要在页面/组件中直接使用 fetch。',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'axios',
              message: '请通过 src/api/client.ts 发起请求，不要在页面/组件中直接使用 axios。',
            },
          ],
        },
      ],
    },
  },
  prettier,
];
