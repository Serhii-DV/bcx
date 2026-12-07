import path from 'node:path';
import { defineConfig } from '@rsbuild/core';
import { pluginSvelte } from '@rsbuild/plugin-svelte';
import pkg from './package.json';
import { manifestPlugin } from './src/build/manifestPlugin';
import { thirdPartyLicenseFiles } from './src/build/thirdPartyLicenses';
import manifest from './src/manifest.json';

export default function ({ command }: { command?: string } = {}) {
  const isDevelopment = command === 'dev';

  return defineConfig({
    splitChunks: false, // Disable code splitting for browser extensions
    plugins: [
      pluginSvelte(),
      manifestPlugin({
        appendDevData: isDevelopment,
        minify: !isDevelopment,
        customFields: {
          version: pkg.version,
          description: pkg.description,
          ...(isDevelopment && {
            web_accessible_resources: [
              ...manifest.web_accessible_resources,
              {
                resources: ['static/js/bcx.js'],
                matches: manifest.content_scripts[0].matches,
              },
            ],
          }),
        },
      }),
    ],
    source: {
      define: { __BCX_DEVTOOLS__: JSON.stringify(isDevelopment) },
      entry: {
        ...(isDevelopment && {
          bcx: { import: './src/app/bcx/bcx.ts', html: false },
        }),
        popup: './src/popup/main.ts',
        sidepanel: './src/sidepanel/main.ts',
        background: {
          import: './src/background.ts',
          html: false,
        },
        'bandcamp.content.app': {
          import: './src/bandcamp/content/app.ts',
          html: false,
        },
        'bandcamp.content.page.music': {
          import: './src/bandcamp/content/pages/app.pageMusic.ts',
          html: false,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        $lib: path.resolve(__dirname, './src/lib'),
      },
    },
    output: {
      filename: {
        js: '[name].js?v=[contenthash:8]',
        css: '[name].css?v=[contenthash:8]',
      },
      assetPrefix: './',
      copy: [
        { from: './LICENSE' },
        { from: './THIRD_PARTY_NOTICES.md' },
        ...thirdPartyLicenseFiles,
        {
          from: './src/assets',
          to: './assets',
        },
      ],
    },
    dev: {
      writeToDisk: true, // Write files to disk for browser extension development
      hmr: false, // Disable HMR for browser extension content scripts
      liveReload: false, // Disable live reload to prevent WebSocket connections
    },

    tools: {
      rspack: (config) => {
        // Just ignore specific warning patterns
        config.ignoreWarnings = [
          /state_referenced_locally/,
          /node_modules/,
          /runed/,
          /mode-watcher/,
        ];

        return config;
      },

      postcss: (opts) => {
        opts.postcssOptions = {
          plugins: ['@tailwindcss/postcss', 'autoprefixer'],
        };
      },
    },
  });
}
