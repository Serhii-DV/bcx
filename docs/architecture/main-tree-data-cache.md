# Side panel subtree cache

BCX stores individual section trees in `chrome.storage.session` so opening one catalog can reuse its data independently of the others. The durable music library lives in [IndexedDB](music-data-storage.md).

## Keys and freshness

All keys start with `/cache/tree-item/`. A fan key uses the verified numeric fan ID when available and otherwise uses the section builder's user key.

| Key suffix | Lifetime | Revision checked on read |
| --- | --- | --- |
| `band/{bandId}` | 24 hours | Music library |
| `{fan}/collection`, `{fan}/wishlist` | 30 minutes | Saved dataset and music library |
| `{fan}/following-bands` | 1 hour | Saved dataset and music library |
| `{fan}/following-genres` | 1 hour | Saved dataset only |

The current band's music page builds directly from its band model. History and Release also bypass this cache. See the [Band section](../../src/features/treeview/sections/BandSidePanelSection.ts), [fan section builder](../../src/features/treeview/sections/createFanDataSubtreeSection.ts), and [section lifetimes](../../src/features/treeview/sections/cacheTtl.ts).

## Snapshot lifecycle

1. Read the snapshot and check its version, expiry, and revision. Remove expired or incompatible snapshots. A revision mismatch also triggers a rebuild.
2. On a miss, build the subtree and save its serialized item, version, revision, creation time, and expiry. The default lifetime for callers without an explicit TTL is 15 minutes.
3. On a hit, restore rows and link buttons from data. Snapshots retain fields such as paths, counts, timestamps, preview identities, and country flag codes. Runtime functions must be reattached.
4. Explicit loader refreshes call `invalidateAll()` to remove session entries with the cache prefix. For diagnostics, look for `TreeItemCache.get:<key>` hit/miss timings.

Snapshot version 33 is defined alongside the serializer. Review both serialization and restoration when changing the shape or meaning of a cached row. [TreeItemCache](../../src/features/treeview/items/TreeItemCache.ts)

## Catalog restoration

- **Band.** Rebuild About, Tags, and release browsing from current band data. Typed album and standalone-track references preserve the original mixed catalog order.
- **Collection and Wishlist.** The serialized `releaseCatalog` retains raw release data, list prices, added dates, and grouping options. Restoration rebuilds preview, sorting, and pagination callbacks. Added year and release year remain distinct. Missing dates stay unknown.
- **Following Bands.** Stored rows carry band preview identities and grouping data. The UI derives year and country filters from these roots.
- **Archives.** The fan section builder attaches archive roots after restoration so rows use current membership and availability. Stable paths preserve selection when groups change. Catalog navigation URLs include releases beyond the loaded page.

[Release catalog implementation](../../src/features/treeview/items/releaseCatalog.ts)
