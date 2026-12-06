# Music library and fan sync

The background worker owns the extension-origin IndexedDB database `bcx-library` (version 4). Content scripts and extension views send validated `MUSIC_LIBRARY` and `FAN_LIBRARY` requests. During sync the worker calls its database handler directly.

**Upgrading from an older schema requires recreating the database and syncing lists again.** Clearing records leaves old key paths and indexes in place. The database is created from scratch and has no legacy import. [Schema definition](../../src/bandcamp/domain/storage/database.ts)

## Object stores

| Object store | Key | Indexes |
| --- | --- | --- |
| bands | data.id | nameKey (keys.name, non-unique), savedOrder (storage.savedOrder) |
| albums | data.id | bandId (data.bandId), artistKeys (keys.artists, multi-entry), titleArtist (keys.title + keys.artistCredit), savedOrder (storage.savedOrder) |
| tracks | data.id | albumId (data.albumId), savedOrder (storage.savedOrder) |
| urlRefs | URL UUID | entity (store + id) |
| meta | key | none |
| fanAccounts | fanId | none |
| fanLists | fanId + dataset | account, datasetOrder (dataset + updatedOrder) |
| fanCollection | fanId + entityKey | account, current (fanId + current) |
| fanWishlist | fanId + entityKey | account, current (fanId + current) |
| fanFollowingBands | fanId + entityKey | account, current (fanId + current) |
| fanFollowingGenres | fanId + entityKey | account, current (fanId + current) |
| fanAvailability | fanId + entityKey | account |

## Music records

- **Shape.** Bands, albums, and tracks use `{ data, keys, storage }`. Reads return model data. Each save regenerates normalized search keys from the merged record, updates `savedAt`, and preserves the initial `savedOrder`.
- **Identity.** A band ID identifies a profile, including label profiles. Artist credits belong to the release. Multiple profiles may share a normalized name. URL references map canonical URL UUIDs to entities and preserve earlier aliases.
- **Order.** A band's `releases` array contains ordered album and track references. An omitted array preserves the saved catalog. An explicitly empty array clears it. Albums retain their own ordered track IDs.
- **Commit.** A transaction saves related entities, URL references, and a durable music revision together. List summaries fill missing fields and refresh valid prices while preserving richer page details and track lists. Unknown publication dates stay unknown.

## Fan lists

Each dataset has its own membership store. One record per fan and entity carries current membership, source order, stable history order, first/last seen times, and list-provided details. An explicit fan ID scopes reads to that account. Without account context, each dataset uses its most recently saved list.

| Entity | Membership key |
| --- | --- |
| Album or track | `a:{id}` or `t:{id}` |
| Band | `b:{band_id}` |
| Genre | `g:{path}{query}` with the origin, leading slash, leading `discover/`, and fragment removed. Query parameters sort by name. The source item retains the original URL. |

## Sync and recovery

1. Sync verifies the worker protocol and signed-in account, then requests complete datasets through a temporary inactive Collection tab in the originating window.
2. Pagination must complete before saving. Following Bands accepts the API's terminal `more_available: false` even if the page count is higher. Missing or repeated continuation tokens fail validation. Other datasets also check the expected count.
3. Each dataset transaction updates membership, counts, account metadata, and revisions together. Missing items become former members. Collection and Wishlist also save music summaries and URL references in that transaction.
4. After commit, the worker publishes `/fan-data/revision` and, for music changes, `/music-library/revision` in session storage. Mounted panels refresh affected views. See [subtree freshness](main-tree-data-cache.md).
5. Cancellation or failure preserves previously committed datasets. Cleanup closes a temporary tab only while it remains inactive and on its original URL. Worker recovery marks interrupted jobs in the local `/fan-data/sync-job` record for retry. For a worker protocol mismatch, reload BCX in `chrome://extensions` and refresh the Bandcamp page.

## Availability and diagnostics

- **Availability.** Checks process unattempted or oldest entries first and flush completed results in batches, including on cancellation. HTTP 404 or 410 at the requested URL confirms unavailability. An accessible page clears it. Redirects, challenges, and request failures preserve the previous confirmed result. Membership history is independent of availability.
- **Storage panel.** Current and History report counts for each database store from a single readonly transaction. Byte usage and quota are extension-origin estimates from `navigator.storage.estimate()`. Chrome local, session, and sync usage are measured separately.
- **Sync debugging.** With the extension built by `make dev`, open service worker DevTools from `chrome://extensions` and filter the console for `/debug/fan-sync/`. The `page-data` entry contains the original page blob. Each decoded API response has a dataset, UTC run ID, and response number starting at `0001`. Expand `data` for the payload before validation or enrichment. Output is console-only.
