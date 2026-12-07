// Packages whose code or generated CSS is included in the extension.
const bundledPackages = [
  '@floating-ui/core',
  '@floating-ui/dom',
  '@floating-ui/utils',
  '@github/relative-time-element',
  '@lucide/svelte',
  '@rsbuild/core',
  '@swc/helpers',
  '@tailwindcss/typography',
  'bits-ui',
  'clsx',
  'country-flag-icons',
  'esm-env',
  'inline-style-parser',
  'mode-watcher',
  'runed',
  'style-to-object',
  'svelte',
  'svelte-toolbelt',
  'tabbable',
  'tailwind-merge',
  'tailwind-variants',
  'tailwindcss',
  'tw-animate-css',
  'uuid',
];

export const thirdPartyLicenseFiles = bundledPackages.map((name) => ({
  context: './node_modules/.pnpm',
  from: `${name.replace('/', '+')}@*/node_modules/${name}/{LICENSE,LICENSE.*,license,NOTICE,NOTICE.*}`,
  to: 'licenses/[path][name][ext]',
}));
