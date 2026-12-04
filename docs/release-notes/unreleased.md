# Unreleased feature notes

For the short list of changes, see the [changelog](../../CHANGELOG.md).

## Dashboard and calendar

Dashboard opens by default outside Bandcamp. Recently visited shows the last ten unique bands and releases and links to History. The calendar widget switches between the next three releases and the three most recently released.

Release Calendar uses publication dates from saved albums and standalone tracks. Upcoming starts tomorrow. Recently Released includes today and the past 30-day window. Both views refresh after library changes and at local midnight.

## Catalog filters

| Catalog | Filter categories | Behavior |
| --- | --- | --- |
| Band Releases and Band preview | Artist, release year, tag, price | Each category remembers its sort order. Release row menus can apply an artist, year, or price directly. |
| Collection and Wishlist | Artist, release year, year added, price | Missing dates appear under Unknown year. Collection filtering includes releases beyond the loaded page. |
| Following Bands | Year followed, country | Year and country can be combined. Recognized countries show flags. |

The Filters pane remembers its visibility across catalogs. Selections stay local. Filter settings exposes value search, sorting, and selection mode. Single selects one value overall. Multiple accepts any selected value within a category and requires a match in every active category.

Prices group by currency and exact amount. Zero appears as **name your price** and missing prices appear last. Collection and Wishlist use the price from the fan's list entry. Bandcamp music pages also offer exact-price badges and search suggestions.

## Opening, previewing, and pinning

- **Preview** shows a band, release, or track in the resizable bottom panel. The header shows the selected item's name and a close button. The panel remembers its size.
- **Open in side panel** selects a main view under **Open items** or a matching pin. Catalog filters, sorting, and scroll position survive switching views.
- **Pin** keeps a destination across sessions. Drag pins or use Alt + Up/Down to reorder them. Double-click a pin to open its Bandcamp page.
- **Tree rows** select on click. Double-click opens a linked page or expands a group. Ctrl+Enter opens the selected parent's page when available. The three-dot menu groups navigation, copy, search, and applicable filter actions.

## Band and release details

- **Band.** Releases opens by default. About includes artwork, Bandcamp and external links, location, creation date, catalog years, and biography. About remains available for profiles without external links.
- **Release.** Release Info groups artwork, metadata, price, notes, and credits. Artists lists collaborators detected from the release and its tracks. Select an artist to see their profile and related saved releases. Artists without a saved profile still support copying and searching by name.
- **Copy and search.** Release actions include artist, title, year, date, and URL formats. Artist and label menus support Telegram-ready hashtags where available. Bandcamp search uses the release's artist and title or the selected artist or label name.

## Library, sync, and diagnostics

**Upgrade:** Recreate the IndexedDB database and sync lists again when moving from the old storage schema. Collection and Wishlist sync saves album and track summaries, including artwork and prices, without visiting each release. Former memberships remain available in archive views.

Storage shows current usage and up to a year of daily measurements. The Activity log shows sync progress, availability checks, and storage operations. Sync timestamps show relative times with exact local times on hover. For pagination rules, recovery, and raw response logging, see the [library and sync guide](../architecture/music-data-storage.md).
