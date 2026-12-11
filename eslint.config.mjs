import {
  default as javascript,
} from '@eslint/js';
import {
  default as stylistic,
} from '@stylistic/eslint-plugin';
import {
  defineConfig,
  globalIgnores,
} from 'eslint/config';
import {
  default as simpleImportSort,
} from 'eslint-plugin-simple-import-sort';
import {
  default as vue,
} from 'eslint-plugin-vue';
import {
  default as typescript,
} from 'typescript-eslint';
import {
  default as vueParser,
} from 'vue-eslint-parser';

export default defineConfig(
  globalIgnores(['dist/**', 'coverage/**']),
  javascript.configs.recommended,
  {
    files: ['scripts/**/*.mjs', 'experiments/**/*.mjs', 'qa/**/*.mjs'],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        EventTarget: 'readonly',
        File: 'readonly',
        URL: 'readonly',
        clearInterval: 'readonly',
        console: 'readonly',
        process: 'readonly',
        setImmediate: 'readonly',
        setInterval: 'readonly',
        structuredClone: 'readonly',
      },
    },
  },
  {
    files: ['**/*.{ts,vue}'],
    extends: [typescript.configs.strict],
  },
  {
    files: ['**/*.vue'],
    extends: [vue.configs['flat/recommended']],
    languageOptions: {
      parser: vueParser,
      globals: {
        DragEvent: 'readonly',
        Event: 'readonly',
        getComputedStyle: 'readonly',
        HTMLButtonElement: 'readonly',
        HTMLCanvasElement: 'readonly',
        HTMLDivElement: 'readonly',
        HTMLSelectElement: 'readonly',
        KeyboardEvent: 'readonly',
        MouseEvent: 'readonly',
        localStorage: 'readonly',
        window: 'readonly',
      },
      parserOptions: {
        parser: typescript.parser,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      'vue/attributes-order': 'error',
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/component-name-in-template-casing': ['error', 'PascalCase'],
      'vue/define-props-declaration': ['error', 'type-based'],
      'vue/enforce-style-attribute': ['error', { allow: ['scoped'] }],
      'vue/first-attribute-linebreak': ['error', { singleline: 'below', multiline: 'below' }],
      'vue/html-closing-bracket-newline': ['error', { multiline: 'always' }],
      'vue/max-attributes-per-line': ['error', { singleline: 1, multiline: 1 }],
      'vue/no-static-inline-styles': 'error',
      'vue/no-restricted-syntax': [
        'error',
        {
          selector: 'VAttribute[directive=true][key.name.name=bind][key.argument.name=style]',
          message: 'Use classes with scoped styles.',
        },
      ],
      'vue/no-use-v-if-with-v-for': 'error',
      'vue/require-v-for-key': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,ts,vue}'],
    plugins: {
      '@stylistic': stylistic,
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/indent': ['error', 2, { SwitchCase: 1 }],
      '@stylistic/list-style': [
        'error',
        { overrides: { ImportDeclaration: { singleLine: { maxItems: 0 } } } },
      ],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/quotes': ['error', 'single', { avoidEscape: false }],
      '@stylistic/semi': ['error', 'always'],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportDefaultSpecifier, ImportNamespaceSpecifier',
          message: 'Use a multiline named import, including default as Name for a default export.',
        },
      ],
      camelcase: 'error',
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
);
