# bcx

## Unreleased

[Detailed release notes](docs/release-notes/unreleased.md)

### Minor Changes

- Added a Dashboard with recently visited bands and releases after you allow Bandcamp history access.
- Added a Release Calendar for upcoming releases and the past 30 days, with a Dashboard widget.
- Added persistent, reorderable sidebar pins for bands, releases, and tracks.
- Added responsive side-panel navigation with saved item counts and direct access to catalog views.
- Open bands, releases, and tracks in the main panel or preview them in a resizable bottom panel.
- Band profiles and previews now show biographies, links, catalog dates, and searchable releases.
- Release views now show credits, tracks, tags, prices, and related saved releases by artist.
- Tree rows now group preview, open, pin, copy, search, and filter actions in one menu.
- Release and Band menus can copy Telegram-ready artist and label hashtags.
- Catalogs share Filters pane visibility and support searching, sorting, and combining filter values.
- Filter Band releases by artist, year, tag, or price, and apply matching filters from release rows.
- Filter Collection and Wishlist by artist, release year, year added, or price.
- Filter Following Bands by year or country.
- Tree filters show matching and total item counts.
- Bandcamp music pages now support exact price filters, unknown release years, and per-album year counts.
- Bandcamp music pages show release years, artists, and keywords, with filter badges and query counts.
- Bandcamp music page filters accept a query from the URL.
- Added support for Various Artists releases and local storage of Bandcamp band and release data.
- Collection and Wishlist sync now save album and track details, including artwork and list prices.
- Added shared fan-list sync with access to unavailable releases and former follows.
- History now supports search, previews, visit timestamps, and progressive loading.
- The switch to IndexedDB requires recreating the database and syncing lists again after upgrading.
- Removed the unlimited storage permission.
- Added storage usage charts and daily history for the past year.
- Added a local activity log for sync, availability checks, and storage operations.

### Patch Changes

- GitHub Actions runs tests on pull requests and provides a downloadable Chrome extension build for pushes to `main`.
- The pre-commit hook stages Biome fixes and protects unstaged edits, including edits to newly added files.
- Band profiles now show About even when they have no external links.
- Sidebar navigation defaults to expanded at 700px and above, and expands on hover without shifting content.
- Band catalogs preserve the original order of albums and standalone tracks.
- Navigation between Bandcamp pages preserves panel context, selection, and cached previews.
- Fixed fan-list pagination, account validation, sync recovery, and panel refreshes.
- Following Bands sync now completes when Bandcamp reports more bands than its API returns.
- Music-library reads now use IndexedDB directly, removing legacy serialization.
- Release builds request fewer browser permissions and reserve page and sync debugging tools for development.
- Tree rows now select on click and expand or open on double-click, with consistent keyboard controls and focus styling.
- Tree View shows release prices after the timestamps in the same row.
- Improved release preview performance and preserved completed availability checks when interrupted.
- Temporarily hide third-party `.b2d-widget-container` widgets on Bandcamp pages.
- Improved artwork fallbacks and History recognition of band artist pages.
- Added navigation and link hints and aligned Release Info scrolling with tree lists.
- Extension Info now shows feature summaries, the keyboard shortcut, and the extension version.
- Sync now explains history retention and shows relative timestamps with exact times on hover.
- Fixed relative-time initialization and Svelte and TypeScript compatibility issues.

## 0.1.0

### Minor Changes

- c28edde: Svelte and TS is used by default for popup and content scripts
- 392300c: Added central command console
- 392300c: Album or artist search widget on the music bandcamp page
- c28edde: rsbuild integration
- c28edde: rstest initialization
