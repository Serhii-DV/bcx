# BCX - Bandcamp Extension

A browser extension for enhancing the Bandcamp music discovery experience with filtering and enhanced navigation capabilities.

[Privacy policy](PRIVACY.md)

## Tech Stack

- **Framework**: Svelte 5 with TypeScript
- **Build Tool**: Rsbuild
- **Styling**: TailwindCSS v4 + shadcn-svelte components
- **Testing**: RSTest (Jest-based)
- **Package Manager**: pnpm
- **Code Quality**: Biome (linting & formatting)

## Setup

Install the dependencies:

```bash
pnpm install
```

Run `make setup` to install dependencies and enable the repository's pre-commit
hook. The hook runs Biome on staged files, stages its fixes, and stops if those
files have unstaged edits or Biome reports errors it cannot fix automatically.

## Development

Start the dev server, and the app will be available at [http://localhost:3000](http://localhost:3000).

```bash
pnpm dev
```

Load `dist/` in Chrome for local development. The development build includes the BCX page and sync debugging tools.

Stop the development server before building for production. Both commands write to `dist/`.

```bash
pnpm build
```

Preview the production build locally:

```bash
pnpm preview
```

## GitHub Actions

**Run Tests** runs `make test` on pull requests and on pushes to `dev` and `main`.

**Build Chrome Extension** runs `make build` on pushes to `main`. Download the
`bcx-extension-<tag-or-commit>` artifact from the workflow run, extract it, and
select the extracted folder with **Load unpacked** at `chrome://extensions`
with Developer mode enabled. The artifact name uses the nearest reachable Git
tag or, if there is no tag, the short commit SHA.

The matching `-source` artifact contains the source tree from the same commit.
`SOURCE.txt` in the built extension links to the public source archive.
For store submissions, use the [release licensing instructions](docs/release-licensing.md).

## License

BCX is licensed under the [GNU General Public License, version 3](LICENSE).
Third-party components retain the licenses listed in the [third-party notices](THIRD_PARTY_NOTICES.md).

## Development Guidelines

### Code Style & Quality

- Use **TypeScript** for all new code
- Follow **Biome** configuration for linting and formatting
- Run `pnpm check` before committing
- Use `pnpm fix` to auto-fix formatting issues

### Component Architecture

- Use **Svelte 5** with the new runes syntax
- Follow **shadcn-svelte** patterns for UI components
- Store reusable components in `src/lib/components/`
- Use **TailwindCSS** for styling with utility classes

### File Structure

- `src/bandcamp/` - Core Bandcamp integration logic
- `src/lib/components/` - Reusable UI components
- `src/utils/` - Utility functions with comprehensive tests
- `src/popup/` - Extension popup interface
- `src/background.ts` - Background script functionality

### Testing

- Write tests for all utility functions
- Use **RSTest** (Jest-based) testing framework
- Run tests with `pnpm test`
- Aim for comprehensive coverage of business logic

### Browser Extension Specifics

- Follow Chrome Extension Manifest V3 standards
- Use proper content script injection patterns
- Implement proper message passing between contexts
- Respect Bandcamp's UI/UX patterns when injecting content

## Learn more

To learn more about Rsbuild, check out the following resources:

- [Rsbuild documentation](https://rsbuild.rs) - explore Rsbuild features and APIs.
- [Rsbuild GitHub repository](https://github.com/web-infra-dev/rsbuild) - your feedback and contributions are welcome!

## Architecture Notes

- Main tree subtree-caching strategy (`TreeItemCache`): `docs/architecture/main-tree-data-cache.md`
