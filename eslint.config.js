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
      // 第三方模板 pure-admin-thin（MIT）原样引入的目录，不按本项目规则检查
      'apps/web/build/**',
      'apps/web/types/**',
      'apps/web/src/layout/**',
      'apps/web/src/plugins/**',
      'apps/web/src/directives/**',
      'apps/web/src/store/**',
      'apps/web/src/style/**',
      'apps/web/src/assets/**',
      'apps/web/src/components/Re*/**',
      'apps/web/src/utils/http/**',
      'apps/web/src/utils/{auth,globalPolyfills,message,mitt,preventDefault,print,propTypes,responsive,sso,tree}.ts',
      'apps/web/src/utils/{localforage,progress}/**',
      'apps/web/src/views/error/**',
      'apps/web/src/views/login-template/**',
      'apps/web/src/router/utils.ts',
      'apps/web/src/router/index.ts',
      'apps/web/src/router/modules/**',
      'apps/web/src/config/index.ts',
      'apps/web/src/api/user.ts',
      'apps/web/src/api/routes.ts',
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
    files: ['apps/web/src/main.ts'],
    rules: { 'vue/multi-word-component-names': 'off' },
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
